# backend/app/models/severity.py
from typing import List, Dict, Any, Optional
from motor.motor_asyncio import AsyncIOMotorDatabase

async def get_questions_for_disease(
    db: AsyncIOMotorDatabase,
    domain: str,
    disease_id: str
) -> Optional[List[Dict[str, Any]]]:
    """
    Retrieve severity questions for a given disease from the database.
    Returns None if not found.
    """
    # Look up the document in a collection named 'severity_questions'
    # The document structure should match your JSON files:
    # {
    #   "disease_id": "...",
    #   "domain": "...",
    #   "questions": [ ... ]
    # }

    doc = await db.severity_questions.find_one({
        "disease_id": disease_id.lower(),
        "domain": domain
    })
    if doc:
        return doc.get("questions")
    return None