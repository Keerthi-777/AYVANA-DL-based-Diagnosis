from langdetect import detect, DetectorFactory
from langdetect.lang_detect_exception import LangDetectException

DetectorFactory.seed = 0

def detect_language(text: str) -> str | None:
    try:
        return detect(text)
    except LangDetectException:
        return None