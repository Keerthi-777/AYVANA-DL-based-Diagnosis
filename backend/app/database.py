import certifi
from motor.motor_asyncio import AsyncIOMotorClient
from decouple import config  # or use os.getenv

# Load MongoDB URI from environment variable (recommended)
MONGO_URI = config("MONGODB_URI")  # e.g., "mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/"

# Create the async client once, with certifi CA bundle
client = AsyncIOMotorClient(MONGO_URI, tlsCAFile=certifi.where())

# Reference your database (replace "ayvana" with your actual database name)
db = client.ayvana