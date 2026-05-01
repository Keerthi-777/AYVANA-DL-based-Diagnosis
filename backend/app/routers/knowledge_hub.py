from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import datetime
from ..dependencies import get_db
from ..services.llm import translate_with_gemini
import logging

router = APIRouter(prefix="/api/knowledge-hub", tags=["knowledge-hub"])   # <-- changed
logger = logging.getLogger(__name__)

@router.get("/{domain}/{slug}")
async def get_disease_info(
    domain: str,
    slug: str,
    lang: str = Query("en", description="Target language code"),
    db = Depends(get_db)
):
    query = {"domain": domain, "slug": slug.lower()}
    disease = await db.diseases.find_one(query)
    if disease is None:
        raise HTTPException(status_code=404, detail="Disease not found")

    if "_id" in disease:
        disease["_id"] = str(disease["_id"])

    if lang != "en":
        cache_key = f"{domain}:{slug}:{lang}"
        cached = await db.translations.find_one({"key": cache_key})
        if cached and cached.get("translated_data"):
            disease.update(cached["translated_data"])
        else:
            to_translate = disease.copy()
            to_translate.pop("_id", None)
            to_translate.pop("domain", None)
            to_translate.pop("slug", None)
            to_translate.pop("image", None)

            try:
                logger.info(f"Translating knowledge hub entry for {domain}/{slug} to {lang}")
                translated = await translate_with_gemini(to_translate, lang)
                disease.update(translated)
                await db.translations.update_one(
                    {"key": cache_key},
                    {"$set": {
                        "translated_data": translated,
                        "timestamp": datetime.utcnow()
                    }},
                    upsert=True
                )
                logger.info("Translation successful")
            except Exception as e:
                logger.error(f"Translation failed for knowledge hub: {e}")

    return {"success": True, "data": disease}