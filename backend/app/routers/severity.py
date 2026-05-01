from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from typing import Dict, List, Optional
from datetime import datetime
from ..dependencies import get_db, get_optional_current_user
from ..services.severity_calc import calculate_severity
from ..models.severity import get_questions_for_disease
from ..services.llm import translate_with_gemini
import logging

router = APIRouter(prefix="/api", tags=["severity"])
logger = logging.getLogger(__name__)

class SeverityRequest(BaseModel):
    domain: str
    disease_id: str
    answers: Dict[int, int]

@router.get("/severity-questions/{domain}/{disease_id}")
async def get_severity_questions(
    domain: str,
    disease_id: str,
    lang: str = Query("en", description="Target language code"),
    db = Depends(get_db)
):
    questions = await get_questions_for_disease(db, domain, disease_id)
    if not questions:
        raise HTTPException(status_code=404, detail="Disease not found")

    if lang != "en":
        cache_key = f"{domain}:{disease_id}:questions:{lang}"
        cached = await db.translations.find_one({"key": cache_key})
        if cached and cached.get("translated_data"):
            questions = cached["translated_data"]
        else:
            try:
                logger.info(f"Translating severity questions for {domain}/{disease_id} to {lang}")
                translated_questions = await translate_with_gemini(questions, lang)
                questions = translated_questions
                await db.translations.update_one(
                    {"key": cache_key},
                    {"$set": {
                        "translated_data": translated_questions,
                        "timestamp": datetime.utcnow()
                    }},
                    upsert=True
                )
                logger.info("Translation successful")
            except Exception as e:
                logger.error(f"Translation failed for severity questions: {e}")

    disease_info = await db.diseases.find_one({"domain": domain, "slug": disease_id.lower()})
    image = None
    if disease_info and "image" in disease_info:
        image = disease_info["image"]

    return {"success": True, "data": {"questions": questions, "image": image}}

@router.post("/assess-severity")
async def assess_severity(
    req: SeverityRequest,
    user = Depends(get_optional_current_user),
    db = Depends(get_db)
):
    questions = await get_questions_for_disease(db, req.domain, req.disease_id)
    if not questions:
        raise HTTPException(status_code=404, detail="Disease not found")
    result = calculate_severity(questions, req.answers)

    if user:
        answers_str_keys = {str(k): v for k, v in req.answers.items()}
        await db.severity_assessments.insert_one({
            "user_id": user["_id"],
            "domain": req.domain,
            "disease_id": req.disease_id,
            "answers": answers_str_keys,
            "result": result,
            "timestamp": datetime.utcnow()
        })

    return {"success": True, "data": result}