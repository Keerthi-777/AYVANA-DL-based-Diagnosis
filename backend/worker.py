# backend/worker.py
import asyncio
from app.services import image_inference, whisper
from arq import create_pool
from arq.connections import RedisSettings

async def process_image_task(ctx, image_bytes: bytes, domain: str):
    """Run image inference (CPU/GPU heavy) and return result."""
    from PIL import Image
    import io
    image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    result = await asyncio.to_thread(image_inference.ensemble_inference, image, domain)
    return result

async def transcribe_audio_task(ctx, audio_bytes: bytes):
    """Run Whisper transcription."""
    result = await asyncio.to_thread(whisper.transcribe_audio, audio_bytes)
    return result

class WorkerSettings:
    functions = [process_image_task, transcribe_audio_task]
    redis_settings = RedisSettings(host='localhost', port=6379)