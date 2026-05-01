# backend/seed_questions.py
import asyncio
import json
import os
from pathlib import Path
from motor.motor_asyncio import AsyncIOMotorClient
from app.config import settings

# Default paths relative to this script's location
DEFAULT_DERMA_PATH = Path(__file__).parent.parent / "frontend" / "lib" / "dataDerma.json"
DEFAULT_AGRI_PATH = Path(__file__).parent.parent / "frontend" / "lib" / "dataAgri.json"

# Allow override via environment variables
DERMA_QUESTIONS_PATH = os.getenv("DERMA_QUESTIONS_PATH", str(DEFAULT_DERMA_PATH))
AGRI_QUESTIONS_PATH = os.getenv("AGRI_QUESTIONS_PATH", str(DEFAULT_AGRI_PATH))

async def seed():
    # Connect to MongoDB
    client = AsyncIOMotorClient(settings.mongodb_uri)
    db = client[settings.mongodb_db]

    derma_path = Path(DERMA_QUESTIONS_PATH)
    agri_path = Path(AGRI_QUESTIONS_PATH)

    # Check if files exist
    if not derma_path.exists():
        print(f"Error: Dermatology questions file not found at {derma_path}")
        return
    if not agri_path.exists():
        print(f"Error: Agriculture questions file not found at {agri_path}")
        return

    # Load dermatology questions
    with open(derma_path, "r", encoding="utf-8") as f:
        derma_data = json.load(f)
        for item in derma_data:
            disease_id = item["disease_id"].lower()
            await db.severity_questions.update_one(
                {"disease_id": disease_id, "domain": "dermatology"},
                {"$set": {"questions": item["questions"]}},
                upsert=True
            )
    print(f"Seeded {len(derma_data)} dermatology conditions.")

    # Load agriculture questions
    with open(agri_path, "r", encoding="utf-8") as f:
        agri_data = json.load(f)
        for item in agri_data:
            disease_id = item["disease_id"].lower()
            await db.severity_questions.update_one(
                {"disease_id": disease_id, "domain": "agriculture"},
                {"$set": {"questions": item["questions"]}},
                upsert=True
            )
    print(f"Seeded {len(agri_data)} agriculture conditions.")

    print("Seeding complete.")
    client.close()

if __name__ == "__main__":
    asyncio.run(seed())