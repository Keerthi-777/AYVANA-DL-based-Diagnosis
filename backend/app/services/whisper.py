# backend/app/services/whisper.py
from faster_whisper import WhisperModel
import logging
import tempfile
import os
import time
from pydub import AudioSegment
from ..config import settings

logger = logging.getLogger(__name__)

_model = None

def get_whisper_model():
    global _model
    if _model is None:
        try:
            logger.info(f"Loading Faster-Whisper model '{settings.whisper_model_size}' on CPU...")
            _model = WhisperModel(
                settings.whisper_model_size,
                device="cpu",
                compute_type="int8",
                cpu_threads=4,
                num_workers=1
            )
            logger.info("Faster-Whisper model loaded successfully.")
        except Exception as e:
            logger.error(f"Failed to load Faster-Whisper model: {e}")
            raise RuntimeError("Could not load speech recognition model") from e
    return _model

def transcribe_audio(file_bytes: bytes) -> tuple[str, str]:
    """
    Synchronously transcribe audio bytes using faster-whisper.
    Returns (transcribed_text, detected_language_code).
    """
    model = get_whisper_model()
    input_path = None
    wav_path = None

    try:
        # Save incoming audio (webm) to temp file
        with tempfile.NamedTemporaryFile(suffix=".webm", delete=False) as tmp:
            tmp.write(file_bytes)
            tmp.flush()
            input_path = tmp.name
            time.sleep(0.1)  # ensure file is written

        # Convert to WAV using pydub
        audio = AudioSegment.from_file(input_path)
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as wav_tmp:
            audio.export(wav_tmp.name, format="wav")
            wav_path = wav_tmp.name

        # Transcribe – let model auto-detect language
        segments, info = model.transcribe(wav_path, beam_size=5, language=None)
        transcription = " ".join([segment.text for segment in segments])
        return transcription, info.language  # e.g., 'te', 'hi', 'fr'

    except Exception as e:
        logger.error(f"Faster-Whisper transcription error: {e}", exc_info=True)
        raise
    finally:
        for path in [input_path, wav_path]:
            if path and os.path.exists(path):
                try:
                    os.unlink(path)
                except OSError as e:
                    logger.warning(f"Failed to delete temp file {path}: {e}")