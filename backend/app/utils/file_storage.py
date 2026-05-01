import os
import aiofiles
import uuid
from pathlib import Path
from ..config import settings

async def save_upload(file_bytes: bytes, filename: str, domain: str) -> str:
    upload_dir = Path(settings.upload_dir) / domain
    upload_dir.mkdir(parents=True, exist_ok=True)
    ext = os.path.splitext(filename)[1]
    new_filename = f"{uuid.uuid4().hex}{ext}"
    file_path = upload_dir / new_filename
    async with aiofiles.open(file_path, 'wb') as f:
        await f.write(file_bytes)
    return str(Path(domain) / new_filename)