# backend/seed_encyclopedia.py
import asyncio
import json
import os
import shutil
from pathlib import Path
from motor.motor_asyncio import AsyncIOMotorClient
from app.config import settings

# Default paths relative to this script's location
DEFAULT_DERMA_INFO = Path(__file__).parent.parent / "frontend" / "lib" / "InfoDerma.json"
DEFAULT_AGRI_INFO = Path(__file__).parent.parent / "frontend" / "lib" / "InfoAgri.json"

DERMA_INFO_PATH = os.getenv("DERMA_INFO_PATH", str(DEFAULT_DERMA_INFO))
AGRI_INFO_PATH = os.getenv("AGRI_INFO_PATH", str(DEFAULT_AGRI_INFO))

# Source directory for images (can be overridden via env)
IMAGES_SOURCE_DIR = os.getenv("IMAGES_SOURCE_DIR", "D:/Ayvana/Images")

# Destination directory for static images
STATIC_IMAGES_DIR = Path(settings.static_dir) / "images"
STATIC_IMAGES_DIR.mkdir(parents=True, exist_ok=True)

def copy_image_and_get_url(relative_path: str, domain: str, disease_id: str) -> str | None:
    """
    relative_path: e.g., "dermatology/Actinic_keratosis/1.jpg"
    Returns the URL path to be stored in DB, e.g., "/static/images/dermatology/actinic_keratosis/1.jpg"
    """
    if not relative_path:
        return None
    source = Path(IMAGES_SOURCE_DIR) / relative_path
    if not source.exists():
        print(f"Warning: Image not found at {source}")
        return None
    # Destination: static/images/{domain}/{disease_id}/filename
    dest_dir = STATIC_IMAGES_DIR / domain / disease_id
    dest_dir.mkdir(parents=True, exist_ok=True)
    filename = source.name
    dest_path = dest_dir / filename
    shutil.copy2(source, dest_path)
    return f"{settings.static_url}/images/{domain}/{disease_id}/{filename}"

async def seed():
    client = AsyncIOMotorClient(settings.mongodb_uri)
    db = client[settings.mongodb_db]

    derma_path = Path(DERMA_INFO_PATH)
    agri_path = Path(AGRI_INFO_PATH)

    if not derma_path.exists():
        print(f"Error: Dermatology info file not found at {derma_path}")
        return
    if not agri_path.exists():
        print(f"Error: Agriculture info file not found at {agri_path}")
        return

    # Dermatology
    with open(derma_path, "r", encoding="utf-8") as f:
        derma_data = json.load(f)
        for item in derma_data:
            disease_id = item["disease_id"].lower()
            if "image" in item and item["image"]:
                item["image"] = copy_image_and_get_url(item["image"], "dermatology", disease_id)
            item["domain"] = "dermatology"
            item["slug"] = disease_id
            await db.diseases.update_one(
                {"domain": "dermatology", "slug": item["slug"]},
                {"$set": item},
                upsert=True
            )
    print(f"Seeded {len(derma_data)} dermatology diseases.")

    # Agriculture
    with open(agri_path, "r", encoding="utf-8") as f:
        agri_data = json.load(f)
        for item in agri_data:
            disease_id = item["disease_id"].lower()
            if "image" in item and item["image"]:
                item["image"] = copy_image_and_get_url(item["image"], "agriculture", disease_id)
            item["domain"] = "agriculture"
            item["slug"] = disease_id
            await db.diseases.update_one(
                {"domain": "agriculture", "slug": item["slug"]},
                {"$set": item},
                upsert=True
            )
    print(f"Seeded {len(agri_data)} agriculture diseases.")
    client.close()

if __name__ == "__main__":
    asyncio.run(seed())