# backend/app/services/image_inference.py
import torch
import torchvision.transforms as transforms
import torchvision.models as models
from PIL import Image
import numpy as np
import logging
from pathlib import Path
from ..config import settings

logger = logging.getLogger(__name__)

# Global model caches
_derma_models = None
_agri_models = None

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
logger.info(f"Using device: {device}")

DERMA_CLASS_NAMES = [
    "Actinic_keratosis", "Basal_cell_carcinoma", "Benign_keratosis", "Fungal_Infection",
    "Melanocytic_nevus", "Melanoma", "Psoriasis", "Seborrheic_Keratoses",
    "Squamous_cell_carcinoma", "Viral_Infection"
]

AGRI_CLASS_NAMES = [
    "Apple_Black_rot", "Apple_Healthy", "Apple_Rust", "Apple_Scab",
    "Cashew_Anthracnose", "Cashew_Gumosis", "Cashew_Healthy", "Cashew_Leaf_miner", "Cashew_Red_rust",
    "Cassava_Bacterial_blight", "Cassava_Brown_spot", "Cassava_Green_mite", "Cassava_Healthy", "Cassava_Mosaic",
    "Corn_Common_rust", "Corn_Gray_leaf_spot", "Corn_Healthy", "Corn_Northern_Leaf_Blight",
    "Cotton_Bacterial_Blight", "Cotton_Curl_Virus", "Cotton_Healthy", "Cotton_Herbicide_Growth_Damage",
    "Cotton_Leaf_Hopper_Jassids", "Cotton_Leaf_Redding", "Cotton_Leaf_Variegation",
    "Cucumber_Anthracnose", "Cucumber_Bacterial_Wilt", "Cucumber_Downy_Mildew",
    "Cucumber_Gummy_Stem_Blight", "Cucumber_Healthy",
    "Grape_Black_rot", "Grape_Esca", "Grape_Healthy", "Grape_Leaf_blight",
    "Groundnut_Early_leaf_spot", "Groundnut_Early_rust", "Groundnut_Healthy",
    "Groundnut_Late_leaf_spot", "Groundnut_Nutrition_deficiency", "Groundnut_Rust",
    "Lentil_Ascochyta_blight", "Lentil_Healthy", "Lentil_Powdery_Mildew", "Lentil_Rust",
    "Onion_Alternaria", "Onion_Caterpillar", "Onion_Fusarium", "Onion_Healthy",
    "Onion_Iris_yellow_virus", "Onion_Purple_blotch", "Onion_stemphylium_Leaf_Blight",
    "Potato_Early_blight", "Potato_Healthy", "Potato_Late_blight",
    "Rice_Bacterial_blight", "Rice_Blast", "Rice_Brown_spot", "Rice_Healthy", "Rice_Tungro",
    "Soybean_Caterpillar", "Soybean_Diabrotica_speciosa", "Soybean_Healthy",
    "Tomato_Bacterial_spot", "Tomato_Early_blight", "Tomato_Healthy", "Tomato_Late_blight",
    "Tomato_Leaf_Mold", "Tomato_Mosaic_virus", "Tomato_Septoria_leaf_spot",
    "Tomato_Target_Spot", "Tomato_Two_spotted_spider_mite", "Tomato_Yellow_Leaf_Curl_Virus",
    "Wheat_Brown_Rust", "Wheat_Healthy", "Wheat_Leaf_Blight", "Wheat_Mildew",
    "Wheat_Septoria", "Wheat_Tan_spot", "Wheat_Yellow_Rust"
]

def load_derma_models():
    global _derma_models
    if _derma_models is not None:
        return _derma_models

    if not settings.derma_model_efficientnet or not settings.derma_model_densenet:
        error_msg = "Dermatology model paths not configured. Set DERMA_MODEL_EFFICIENTNET and DERMA_MODEL_DENSENET in environment."
        logger.error(error_msg)
        raise RuntimeError(error_msg)

    eff_path = Path(settings.derma_model_efficientnet)
    densenet_path = Path(settings.derma_model_densenet)

    if not eff_path.exists():
        raise FileNotFoundError(f"EfficientNet model not found at {eff_path}")
    if not densenet_path.exists():
        raise FileNotFoundError(f"DenseNet model not found at {densenet_path}")

    try:
        logger.info("Loading dermatology models (torchvision)...")

        # EfficientNet-B5 (torchvision) – classifier is Sequential in training
        model_eff = models.efficientnet_b5(weights=None)
        num_ftrs = model_eff.classifier[1].in_features
        model_eff.classifier = torch.nn.Sequential(
            torch.nn.Dropout(p=0.5, inplace=True),
            torch.nn.Linear(num_ftrs, len(DERMA_CLASS_NAMES))
        )
        state_dict = torch.load(eff_path, map_location=device)
        missing, unexpected = model_eff.load_state_dict(state_dict, strict=False)
        if missing:
            logger.warning(f"Missing keys in EfficientNet: {missing}")
        if unexpected:
            logger.warning(f"Unexpected keys in EfficientNet: {unexpected}")
        model_eff.to(device)
        model_eff.eval()

        # DenseNet-169 (torchvision) – classifier is Sequential in training
        model_dense = models.densenet169(weights=None)
        num_ftrs = model_dense.classifier.in_features
        model_dense.classifier = torch.nn.Sequential(
            torch.nn.Dropout(p=0.5, inplace=True),
            torch.nn.Linear(num_ftrs, len(DERMA_CLASS_NAMES))
        )
        state_dict2 = torch.load(densenet_path, map_location=device)
        missing2, unexpected2 = model_dense.load_state_dict(state_dict2, strict=False)
        if missing2:
            logger.warning(f"Missing keys in DenseNet: {missing2}")
        if unexpected2:
            logger.warning(f"Unexpected keys in DenseNet: {unexpected2}")
        model_dense.to(device)
        model_dense.eval()

        _derma_models = (model_eff, model_dense)
        logger.info("Dermatology models loaded (with possible missing keys).")
        return _derma_models
    except Exception as e:
        logger.error(f"Failed to load dermatology models: {e}")
        raise

def load_agri_models():
    global _agri_models
    if _agri_models is not None:
        return _agri_models

    if not settings.agri_model_efficientnet or not settings.agri_model_inception:
        error_msg = "Agriculture model paths not configured. Set AGRI_MODEL_EFFICIENTNET and AGRI_MODEL_INCEPTION in environment."
        logger.error(error_msg)
        raise RuntimeError(error_msg)

    eff_path = Path(settings.agri_model_efficientnet)
    inception_path = Path(settings.agri_model_inception)

    if not eff_path.exists():
        raise FileNotFoundError(f"EfficientNet model not found at {eff_path}")
    if not inception_path.exists():
        raise FileNotFoundError(f"InceptionV3 model not found at {inception_path}")

    try:
        logger.info("Loading agriculture models (torchvision)...")

        # EfficientNet-B3 (torchvision) – classifier is Sequential in training
        model_eff = models.efficientnet_b3(weights=None)
        num_ftrs = model_eff.classifier[1].in_features
        model_eff.classifier = torch.nn.Sequential(
            torch.nn.Dropout(p=0.5, inplace=True),
            torch.nn.Linear(num_ftrs, len(AGRI_CLASS_NAMES))
        )
        state_dict = torch.load(eff_path, map_location=device)
        missing, unexpected = model_eff.load_state_dict(state_dict, strict=False)
        if missing:
            logger.warning(f"Missing keys in EfficientNet: {missing}")
        if unexpected:
            logger.warning(f"Unexpected keys in EfficientNet: {unexpected}")
        model_eff.to(device)
        model_eff.eval()

        # InceptionV3 (torchvision) – fc layer is Linear (no Sequential wrapper in training)
        model_inc = models.inception_v3(weights=None, transform_input=True)
        num_ftrs = model_inc.fc.in_features
        model_inc.fc = torch.nn.Linear(num_ftrs, len(AGRI_CLASS_NAMES))
        # Inception has an auxiliary classifier; we ignore it during inference.
        state_dict2 = torch.load(inception_path, map_location=device)
        missing2, unexpected2 = model_inc.load_state_dict(state_dict2, strict=False)
        if missing2:
            logger.warning(f"Missing keys in InceptionV3: {missing2}")
        if unexpected2:
            logger.warning(f"Unexpected keys in InceptionV3: {unexpected2}")
        model_inc.to(device)
        model_inc.eval()

        _agri_models = (model_eff, model_inc)
        logger.info("Agriculture models loaded (with possible missing keys).")
        return _agri_models
    except Exception as e:
        logger.error(f"Failed to load agriculture models: {e}")
        raise

def preprocess_image(image: Image.Image, model_type: str):
    if model_type == 'inception':
        size = 299
        mean = [0.5, 0.5, 0.5]
        std = [0.5, 0.5, 0.5]
    else:
        size = 300
        mean = [0.485, 0.456, 0.406]
        std = [0.229, 0.224, 0.225]

    transform = transforms.Compose([
        transforms.Resize((size, size)),
        transforms.ToTensor(),
        transforms.Normalize(mean=mean, std=std)
    ])
    return transform(image).unsqueeze(0).to(device)

def ensemble_inference(image: Image.Image, domain: str):
    if domain == "dermatology":
        models = load_derma_models()
        class_names = DERMA_CLASS_NAMES
        model_types = ['efficientnet', 'densenet']
    else:
        models = load_agri_models()
        class_names = AGRI_CLASS_NAMES
        model_types = ['efficientnet', 'inception']

    probabilities = []
    for model, mtype in zip(models, model_types):
        input_tensor = preprocess_image(image, mtype)
        with torch.no_grad():
            outputs = model(input_tensor)
            if isinstance(outputs, tuple):
                outputs = outputs[0]
            probs = torch.softmax(outputs, dim=1).cpu().numpy().flatten()
        probabilities.append(probs)

    avg_probs = np.mean(probabilities, axis=0)
    predicted_idx = int(np.argmax(avg_probs))
    confidence = float(np.max(avg_probs))

    if predicted_idx >= len(class_names):
        logger.error(f"Predicted index {predicted_idx} out of range for class names (size {len(class_names)}). Using fallback.")
        predicted_class = "Unknown"
    else:
        predicted_class = class_names[predicted_idx]

    return {
        "diagnosis": predicted_class,
        "confidence": confidence,
        "all_probabilities": avg_probs.tolist()
    }