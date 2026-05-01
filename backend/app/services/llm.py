# backend/app/services/llm.py
import google.generativeai as genai
from ..config import settings
from PIL import Image
import io
import logging
import json
import asyncio
from typing import List, Optional

logger = logging.getLogger(__name__)

# -------------------------------------------------------------------
# Gemini Key + Model Manager with fallback (priority based on quota)
# -------------------------------------------------------------------
class GeminiManager:
    def __init__(self, api_keys: List[str]):
        self.api_keys = api_keys
        self.current_key_index = 0
        self._lock = asyncio.Lock()

        # Models ordered by available quota (highest first)
        self.text_models = [
            'models/gemini-3.1-flash-lite' 
            'models/gemini-2.5-flash-lite',          
            'models/gemini-2.5-flash'
        ]
        self.vision_models = [
            'models/gemini-3.1-flash-lite'
            'models/gemini-2.5-flash-lite',
            'models/gemini-2.5-flash',
        ]

        # System instruction to enforce language matching
        self.system_instruction = (
            "You are Ayvana, a helpful assistant for dermatology and agriculture. "
            "You must always respond in the exact same language that the user uses. "
            "If the user speaks Telugu, you must respond in Telugu script. If the user speaks Hindi, respond in Hindi. "
            "Do not switch to English or any other language. Always match the user's language."
        )

    async def generate_content(self, prompt: str, task: str = "text", max_retries: int = 3, image: Optional[Image.Image] = None) -> str:
        models_to_try = self.vision_models if task == "vision" else self.text_models

        for attempt in range(max_retries):
            async with self._lock:
                key = self.api_keys[self.current_key_index]

            # Configure with the current key inside the loop
            genai.configure(api_key=key)

            for model_name in models_to_try:
                try:
                    model = genai.GenerativeModel(
                        model_name=model_name,
                        system_instruction=self.system_instruction
                    )
                    content = [prompt, image] if image else [prompt]
                    response = await model.generate_content_async(content)
                    return response.text
                except Exception as e:
                    logger.error(f"Attempt failed with model {model_name}, key {key[:8]}...: {e}")
                    if "429" in str(e) or "quota" in str(e).lower():
                        logger.info(f"Quota exceeded for key {key[:8]}..., switching key")
                        break  # try next key
                    elif "404" in str(e) or "not found" in str(e).lower():
                        logger.warning(f"Model {model_name} not available, trying next model")
                        continue
                    else:
                        continue

            # If we get here, all models for this key failed – rotate to next key
            async with self._lock:
                self.current_key_index = (self.current_key_index + 1) % len(self.api_keys)
            logger.info(f"Switched to next Gemini key (index {self.current_key_index})")
            await asyncio.sleep(1)  # short delay before retry

        raise Exception("All Gemini keys and models exhausted")

# -------------------------------------------------------------------
# Global manager instance
# -------------------------------------------------------------------
_gemini_manager: Optional[GeminiManager] = None

def get_gemini_manager() -> GeminiManager:
    global _gemini_manager
    if _gemini_manager is None:
        if not settings.gemini_api_keys:
            raise ValueError("No Gemini API keys configured")
        _gemini_manager = GeminiManager(settings.gemini_api_keys)
    return _gemini_manager

# -------------------------------------------------------------------
# Public LLM functions
# -------------------------------------------------------------------
async def call_gemini_for_text(prompt: str, domain: str) -> str:
    manager = get_gemini_manager()
    return await manager.generate_content(prompt, task="text")

async def call_gemini_for_image_analysis(prompt: str, domain: str) -> str:
    manager = get_gemini_manager()
    return await manager.generate_content(prompt, task="vision")

def get_llm(domain: str):
    return lambda prompt: call_gemini_for_text(prompt, domain)

# -------------------------------------------------------------------
# JSON translation (unchanged)
# -------------------------------------------------------------------
async def translate_json_payload(payload: dict, lang: str) -> dict:
    if lang == "en":
        return payload
    prompt = f"""
    Translate the following JSON payload into language code '{lang}'.
    Keep the exact same JSON key names and structure, ONLY translate the string values.
    If a value is an array of strings, translate each string in the array.
    Return ONLY valid JSON.

    Payload:
    {json.dumps(payload, ensure_ascii=False)}
    """
    try:
        manager = get_gemini_manager()
        response_text = await manager.generate_content(prompt, task="text")
        text = response_text.strip()
        if text.startswith("```json"):
            text = text[7:]
        if text.endswith("```"):
            text = text[:-3]
        return json.loads(text.strip())
    except Exception as e:
        logger.error(f"JSON translation failed: {e}")
        return payload

async def translate_with_gemini(data, target_lang: str):
    if target_lang == "en":
        return data
    if isinstance(data, list):
        payload = {"items": data}
        translated_payload = await translate_json_payload(payload, target_lang)
        return translated_payload.get("items", data)
    else:
        return await translate_json_payload(data, target_lang)

# -------------------------------------------------------------------
# Image filter – uses Gemini with fast vision model
# -------------------------------------------------------------------
TARGET_DERMA_CONDITIONS = [
    "Actinic Keratosis", "Basal Cell Carcinoma", "Benign Keratosis",
    "Fungal Infection", "Melanocytic Nevus", "Melanoma", "Psoriasis",
    "Seborrheic Keratoses", "Squamous Cell Carcinoma", "Viral Infection"
]

TARGET_CROP_DISEASES = [
    "apple_black_rot", "apple_rust", "apple_scab",
    "cashew_anthracnose", "cashew_gumosis", "cashew_leaf_miner", "cashew_red_rust",
    "cassava_bacterial_blight", "cassava_brown_spot", "cassava_green_mite", "cassava_mosaic",
    "corn_common_rust", "corn_gray_leaf_spot", "corn_northern_leaf_blight",
    "cotton_bacterial_blight", "cotton_curl_virus", "cotton_herbicide_growth_damage",
    "cotton_leaf_hopper_jassids", "cotton_leaf_redding", "cotton_leaf_variegation",
    "cucumber_anthracnose", "cucumber_bacterial_wilt", "cucumber_downy_mildew", "cucumber_gummy_stem_blight",
    "grape_black_rot", "grape_esca", "grape_leaf_blight",
    "groundnut_early_leaf_spot", "groundnut_early_rust", "groundnut_late_leaf_spot",
    "groundnut_nutrition_deficiency", "groundnut_rust",
    "lentil_ascochyta_blight", "lentil_powdery_mildew", "lentil_rust",
    "onion_alternaria", "onion_caterpillar", "onion_fusarium", "onion_iris_yellow_virus",
    "onion_purple_blotch", "onion_stemphylium_leaf_blight",
    "potato_early_blight", "potato_late_blight",
    "rice_bacterial_blight", "rice_blast", "rice_brown_spot", "rice_tungro",
    "soybean_caterpillar", "soybean_diabrotica_speciosa",
    "tomato_bacterial_spot", "tomato_early_blight", "tomato_late_blight",
    "tomato_leaf_mold", "tomato_mosaic_virus", "tomato_septoria_leaf_spot",
    "tomato_target_spot", "tomato_two_spotted_spider_mite", "tomato_yellow_leaf_curl_virus",
    "wheat_brown_rust", "wheat_leaf_blight", "wheat_mildew", "wheat_septoria",
    "wheat_tan_spot", "wheat_yellow_rust"
]

async def gemini_filter_image(image: Image.Image, domain: str) -> bool:
    manager = get_gemini_manager()
    if not manager.api_keys:
        logger.error("No Gemini API keys available for filter.")
        return True
    genai.configure(api_key=manager.api_keys[manager.current_key_index])

    if domain == "dermatology":
        prompt = (
            "Is this image a clear photograph of a human skin condition or disease? "
            "Examples: rash, mole, acne, psoriasis, eczema, skin lesion, etc. "
            "Answer ONLY with YES or NO."
        )
    else:
        prompt = (
            "Is this image a clear photograph of a plant disease, pest, or crop issue? "
            "Examples: leaf spots, wilting, rust, mildew, insect damage, etc. "
            "Answer ONLY with YES or NO."
        )

    model = genai.GenerativeModel('models/gemini-3.1-flash-lite-preview')  # fastest vision model with quota
    try:
        response = await model.generate_content_async([prompt, image])
        answer = response.text.strip().upper()
        logger.info(f"Image filter for {domain} returned: {answer}")
        return "YES" in answer
    except Exception as e:
        logger.error(f"Gemini filter failed: {e}")
        return True  # fallback