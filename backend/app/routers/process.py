# backend/app/routers/process.py
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from pydantic import BaseModel
from datetime import datetime
from typing import Optional
import asyncio
import io
import logging
import re
from PIL import Image

from ..dependencies import get_current_user, get_db
from ..services import llm, image_inference, whisper
from ..utils.file_storage import save_upload
from ..utils.language import detect_language
from ..config import settings

router = APIRouter(prefix="/api", tags=["process"])

logger = logging.getLogger(__name__)

SUPPORTED_LANGS = {"en", "te", "hi", "ta", "fr", "es", "de"}

# Script ranges for non‑Latin languages
SCRIPT_RANGES = {
    'te': r'[\u0C00-\u0C7F]',   # Telugu
    'hi': r'[\u0900-\u097F]',   # Hindi (Devanagari)
    'ta': r'[\u0B80-\u0BFF]',   # Tamil
}

class TextRequest(BaseModel):
    input: str
    domain: str  # "dermatology" or "agriculture"
    lang: Optional[str] = "en"

def check_language_consistency(response_text: str, expected_lang: str) -> bool:
    """
    Return True if response language matches expected (or expected is unsupported).
    Uses script detection for non‑Latin languages, then falls back to langdetect.
    """
    if expected_lang not in SUPPORTED_LANGS:
        return True

    # If expected language has its own script, check for its presence
    if expected_lang in SCRIPT_RANGES:
        if re.search(SCRIPT_RANGES[expected_lang], response_text):
            return True   # contains native script → accept

    # Fallback to langdetect for Latin‑script languages
    detected = detect_language(response_text)
    if detected == expected_lang:
        return True
    # If detection fails, trust the model for longer responses
    if detected is None and len(response_text) > 30:
        return True
    return False

@router.post("/process-text")
async def process_text(req: TextRequest, user=Depends(get_current_user), db=Depends(get_db)):
    # Use the language passed from frontend as primary
    target_lang = req.lang

    # Optionally, try to detect language and override if confident
    detected_lang = detect_language(req.input)
    if detected_lang and detected_lang in SUPPORTED_LANGS:
        target_lang = detected_lang

    # ----- UNSUPPORTED LANGUAGE CHECK -----
    if target_lang not in SUPPORTED_LANGS:
        response_text = (
            "😊 Thanks for your message! It seems you're writing in a language I don't yet support. "
            "I currently understand English, Telugu, Hindi, Tamil, French, Spanish, and German. "
            "Could you please try again in one of these? I'm here to help!"
        )
        await db.chats.insert_one({
            "user_id": user["_id"],
            "domain": req.domain,
            "input": req.input,
            "response": response_text,
            "timestamp": datetime.utcnow()
        })
        return {"success": True, "data": {"response": response_text}}
    # ---------------------------------------

    if req.domain == "dermatology":
        prompt = f"""
You are DLynx chatbot of DermaLynx AI, a friendly dermatology assistant chatbot.

The user said: "{req.input}"

---

If the input clearly mentions a skin concern (e.g., location, symptom, or appearance), respond with quirky comments but keep it friendly and use this structure:

- <strong>🧠 Likely condition</strong>: (based on common symptoms)<br>
- <strong>⚠️ Severity level</strong>: low / moderate / high<br>
- <strong>💡 Suggested actions</strong>: (home care or doctor visit)<br>
- <strong>📝 Any helpful follow-up questions</strong>: (or ask to upload a photo)


Only if the input is too vague or unrelated, then respond with this clarification template:

Your message: "{req.input}" is a bit unclear. Respond warmly and humorously, while reminding them you're here for skin-related help only.
Gently guide them to describe their skin concern.
Always acknowledge what they said, then politely steer the conversation back to skin health. Keep it short, clear, and charming.

You MUST respond in the same language as the user's input (language code: {target_lang}).
"""
    else:
        prompt = f"""
You are ALynx chatbot of AgriLynx AI, a friendly agriculture assistant chatbot.

The user said: "{req.input}"

---

If the input clearly mentions a crop issue (e.g., leaf spots, wilting, pest damage), respond with friendly and helpful advice using this structure:

- <strong>🌱 Likely issue</strong>: (based on common symptoms)<br>
- <strong>⚠️ Severity level</strong>: low / moderate / high<br>
- <strong>💡 Suggested actions</strong>: (cultural practices, organic remedies, or consult an expert)<br>
- <strong>📝 Any helpful follow-up questions</strong>: (or ask to upload a photo of the affected plant)


Only if the input is too vague or unrelated, then respond with this clarification template:

Your message: "{req.input}" is a bit unclear. Respond warmly and humorously, while reminding them you're here for crop-related help only.
Gently guide them to describe the problem (which crop, what symptoms).
Always acknowledge what they said, then politely steer the conversation back to agriculture. Keep it short, clear, and charming.

You MUST respond in the same language as the user's input (language code: {target_lang}).
"""

    # Get the appropriate Gemini‑based function (both domains use Gemini)
    llm_func = llm.get_llm(req.domain)
    try:
        response_text = await llm_func(prompt)   # llm_func now calls call_gemini_for_text
    except Exception as e:
        logger.error(f"LLM call failed: {e}")
        response_text = "I'm sorry, I'm having trouble connecting to my brain right now. Please try again in a moment."

    # ----- LANGUAGE CONSISTENCY CHECK (RELAXED) -----
    if not check_language_consistency(response_text, target_lang):
        logger.warning(f"LLM response language mismatch. Expected {target_lang}, got {detect_language(response_text)}. Falling back.")
        response_text = (
            "😊 I tried to respond in your language but encountered a small technical hiccup. "
            "Could you please rephrase your question? I'm here to help!"
        )
    # ---------------------------------------

    await db.chats.insert_one({
        "user_id": user["_id"],
        "domain": req.domain,
        "input": req.input,
        "response": response_text,
        "timestamp": datetime.utcnow()
    })

    return {"success": True, "data": {"response": response_text}}


@router.post("/process-image")
async def process_image(
    file: UploadFile = File(...),
    domain: str = Form(...),
    lang: str = Form("en"),
    user=Depends(get_current_user),
    db=Depends(get_db)
):
    try:
        # 1. Validate and read file
        if not file or not file.filename:
            raise HTTPException(status_code=400, detail="No file uploaded")
        contents = await file.read()
        if not contents:
            raise ValueError("Empty file")
        image = Image.open(io.BytesIO(contents)).convert("RGB")

        # 2. Run LLM filter to decide if image is relevant
        is_relevant = True
        if settings.enable_image_filter:
            is_relevant = await llm.gemini_filter_image(image, domain)

        # If not relevant, return a message without further analysis
        if not is_relevant:
            logger.info(f"Image filtered out by LLM for domain {domain}")
            if domain == "dermatology":
                message = (
                    "😊 This doesn't look like a skin condition image. "
                    "Please upload a clear photo of a skin issue (rash, mole, acne, etc.) "
                    "or switch to the agriculture assistant if you have a plant disease."
                )
            else:
                message = (
                    "😊 This doesn't look like a plant disease image. "
                    "Please upload a clear photo of a crop issue (leaf spots, pests, etc.) "
                    "or switch to the dermatology assistant if you have a skin condition."
                )
            return {"success": True, "data": {"expert_analysis": message}}

        # 3. Run ensemble inference if relevant
        inference_result = None
        try:
            inference_result = await asyncio.to_thread(image_inference.ensemble_inference, image, domain)
        except (RuntimeError, FileNotFoundError) as e:
            logger.error(f"Model inference failed: {e}")
            inference_result = None
        except Exception as e:
            logger.error(f"Unexpected inference error: {e}", exc_info=True)
            inference_result = None

        # 4. Get LLM expert analysis (always) – using Gemini's image‑analysis path
        expert_analysis = None
        try:
            if inference_result:
                llm_prompt = f"""
You are an expert {domain} assistant. Describe this image, assess severity, and suggest remedies or if severe recommend a doctor/agriculturist.

The image shows: {inference_result['diagnosis']} with confidence {inference_result['confidence']:.2f}.

Please format your response using HTML tags for clarity:
- Use <strong> for headings like "Description", "Severity assessment", and "Recommended actions".
- For the "Recommended actions" section, use an ordered list (<ol>) with each action as a list item (<li>).
- Use <br> for line breaks between sections.
- Keep the response **concise, friendly, and professional**. Only include the most important aspects. Aim for a few sentences per section, not lengthy paragraphs.
- Respond in the same language as the user (language code: {lang}).
"""
            else:
                llm_prompt = f"""
You are an expert {domain} assistant. Describe this image, assess severity, and suggest remedies or if severe recommend a doctor/agriculturist.

The image could not be analyzed by our automated system, but please provide a general expert analysis based on what you can see.

Please format your response using HTML tags for clarity:
- Use <strong> for headings like "Description", "Severity assessment", and "Recommended actions".
- For the "Recommended actions" section, use an ordered list (<ol>) with each action as a list item (<li>).
- Use <br> for line breaks between sections.
- Keep the response **concise, friendly, and professional**. Only include the most important aspects. Aim for a few sentences per section, not lengthy paragraphs.
- Respond in the same language as the user (language code: {lang}).
"""
            # Use dedicated image analysis function
            expert_analysis = await llm.call_gemini_for_image_analysis(llm_prompt, domain)
        except Exception as e:
            logger.error(f"LLM expert analysis failed: {e}", exc_info=True)
            expert_analysis = "I'm sorry, I couldn't generate an expert analysis right now. Please try again later."

        # ----- LANGUAGE CONSISTENCY CHECK (RELAXED) -----
        if not check_language_consistency(expert_analysis, lang):
            logger.warning(f"LLM image response language mismatch. Expected {lang}, got {detect_language(expert_analysis)}. Falling back.")
            expert_analysis = (
                "😊 I tried to respond in your language but encountered a small technical hiccup. "
                "Could you please try again? I'm here to help!"
            )
        # ---------------------------------------

        # 5. Build response data – FALLBACK LOGIC
        data = {}
        if inference_result and inference_result["confidence"] >= 0.6:
            data["model_diagnosis"] = inference_result["diagnosis"]
            data["model_confidence"] = inference_result["confidence"]
            data["analysis_source"] = "model_and_expert"
        else:
            data["model_diagnosis"] = None
            data["model_confidence"] = None
            if inference_result and inference_result["confidence"] < 0.6:
                data["warning"] = "Automated analysis confidence was low. Relying on expert analysis below."
            else:
                data["warning"] = "Automated analysis not performed or failed. The expert analysis is provided below."
            data["analysis_source"] = "expert_only"

        data["expert_analysis"] = expert_analysis

        # 6. Save image and DB entry (non‑blocking)
        try:
            file_path = await save_upload(contents, file.filename, domain)
            await db.image_analyses.insert_one({
                "user_id": user["_id"],
                "domain": domain,
                "image_path": file_path,
                "model_result": inference_result,
                "expert_analysis": expert_analysis,
                "timestamp": datetime.utcnow()
            })
        except Exception as e:
            logger.error(f"Failed to save image/DB record: {e}")

        return {"success": True, "data": data}

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Image processing failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


# In process.py, replace the voice endpoint with this version

@router.post("/process-voice")
async def process_voice(
    file: UploadFile = File(...),
    domain: str = Form(...),
    user=Depends(get_current_user),
    db=Depends(get_db)
):
    # 1. Validate and read audio
    if not file or not file.filename:
        raise HTTPException(status_code=400, detail="No file uploaded")
    try:
        audio_bytes = await file.read()
        if not audio_bytes:
            raise ValueError("Empty file")
    except Exception as e:
        logger.error(f"Audio read error: {e}")
        raise HTTPException(status_code=400, detail="Invalid audio file")

    # 2. Transcribe with Whisper (returns text and language)
    try:
        text, detected_lang = await asyncio.to_thread(whisper.transcribe_audio, audio_bytes)
    except Exception as e:
        logger.error(f"Whisper transcription failed: {e}")
        raise HTTPException(status_code=500, detail="Speech recognition failed")

    # 3. Check if detected language is supported
    if detected_lang not in SUPPORTED_LANGS:
        response_text = (
            "😊 Thanks for your voice message! It seems you're speaking in a language I don't yet support. "
            "I currently understand English, Telugu, Hindi, Tamil, French, Spanish, and German. "
            "Could you please try again in one of these? I'm here to help!"
        )
        await db.voice_analyses.insert_one({
            "user_id": user["_id"],
            "domain": domain,
            "transcribed_text": text,
            "response": response_text,
            "timestamp": datetime.utcnow()
        })
        return {"success": True, "data": {"transcribed": text, "response": response_text}}

    # 4. Build prompt based on domain and detected language
    target_lang = detected_lang
    if domain == "dermatology":
        prompt = f"""
You are DLynx chatbot of DermaLynx AI, a friendly dermatology assistant chatbot.

The user said (transcribed from voice): "{text}"

---

If the input clearly mentions a skin concern, respond with quirky comments but keep it friendly and use this structure:

- <strong>🧠 Likely condition</strong>: (based on common symptoms)<br>
- <strong>⚠️ Severity level</strong>: low / moderate / high<br>
- <strong>💡 Suggested actions</strong>: (home care or doctor visit)<br>
- <strong>📝 Any helpful follow-up questions</strong>: (or ask to upload a photo)


Only if the input is too vague or unrelated, then respond with this clarification template:

Your message: "{text}" is a bit unclear. Respond warmly and humorously, while reminding them you're here for skin-related help only.
Gently guide them to describe their skin concern.
Always acknowledge what they said, then politely steer the conversation back to skin health. Keep it short, clear, and charming.

You MUST respond in the same language as the user's input (language code: {target_lang}).
"""
    else:
        prompt = f"""
You are ALynx chatbot of AgriLynx AI, a friendly agriculture assistant chatbot.

The user said (transcribed from voice): "{text}"

---

If the input clearly mentions a crop issue, respond with friendly and helpful advice using this structure:

- <strong>🌱 Likely issue</strong>: (based on common symptoms)<br>
- <strong>⚠️ Severity level</strong>: low / moderate / high<br>
- <strong>💡 Suggested actions</strong>: (cultural practices, organic remedies, or consult an expert)<br>
- <strong>📝 Any helpful follow-up questions</strong>: (or ask to upload a photo of the affected plant)


Only if the input is too vague or unrelated, then respond with this clarification template:

Your message: "{text}" is a bit unclear. Respond warmly and humorously, while reminding them you're here for crop-related help only.
Gently guide them to describe the problem (which crop, what symptoms).
Always acknowledge what they said, then politely steer the conversation back to agriculture. Keep it short, clear, and charming.

You MUST respond in the same language as the user's input (language code: {target_lang}).
"""

    llm_func = llm.get_llm(domain)
    try:
        response_text = await llm_func(prompt)
    except Exception as e:
        logger.error(f"LLM call failed for voice: {e}")
        response_text = "I'm sorry, I'm having trouble connecting to my brain right now. Please try again in a moment."

    # ----- LANGUAGE CONSISTENCY CHECK (RELAXED) -----
    if not check_language_consistency(response_text, target_lang):
        logger.warning(f"LLM voice response language mismatch. Expected {target_lang}, got {detect_language(response_text)}. Falling back.")
        # Don't replace with fallback, just log and keep response – trust the AI
        # But you can optionally add a note
        pass
    # ---------------------------------------

    # 6. Save to DB
    await db.voice_analyses.insert_one({
        "user_id": user["_id"],
        "domain": domain,
        "transcribed_text": text,
        "response": response_text,
        "timestamp": datetime.utcnow()
    })

    return {"success": True, "data": {"transcribed": text, "response": response_text}}