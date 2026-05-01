#!/usr/bin/env python3
"""
Check available models for OpenAI and Gemini using multiple API keys.
Reads GEMINI_API_KEYS and OPENAI_API_KEYS from .env file or environment.
"""

import os
import sys
from dotenv import load_dotenv
import google.generativeai as genai
from openai import OpenAI

# Load environment variables from .env file
load_dotenv()

def get_keys_from_env(key_name: str) -> list:
    """Parse comma-separated keys from environment variable."""
    keys_str = os.getenv(key_name, "")
    if not keys_str:
        return []
    return [k.strip() for k in keys_str.split(",") if k.strip()]

def check_gemini_keys(api_keys: list):
    """Test each Gemini API key and list available models."""
    print("\n" + "="*60)
    print("Checking Gemini API Keys")
    print("="*60)
    if not api_keys:
        print("❌ No Gemini API keys found in environment.")
        return

    for idx, key in enumerate(api_keys, start=1):
        print(f"\n--- Key {idx}: {key[:8]}...{key[-4:] if len(key) > 12 else key} ---")
        try:
            genai.configure(api_key=key)
            models = genai.list_models()
            print("✅ Successfully authenticated.")
            print("Available models:")
            model_list = [m.name for m in models]
            for m in model_list:
                print(f"  - {m}")
        except Exception as e:
            print(f"❌ Error: {e}")

def check_openai_keys(api_keys: list):
    """Test each OpenAI API key and list available models."""
    print("\n" + "="*60)
    print("Checking OpenAI API Keys")
    print("="*60)
    if not api_keys:
        print("❌ No OpenAI API keys found in environment.")
        return

    for idx, key in enumerate(api_keys, start=1):
        print(f"\n--- Key {idx}: {key[:8]}...{key[-4:] if len(key) > 12 else key} ---")
        try:
            client = OpenAI(api_key=key)
            models = client.models.list()
            print("✅ Successfully authenticated.")
            print("Available models:")
            model_list = [m.id for m in models]
            # Show first 20 to avoid flooding
            for m in model_list[:20]:
                print(f"  - {m}")
            if len(model_list) > 20:
                print(f"  ... and {len(model_list)-20} more")
        except Exception as e:
            print(f"❌ Error: {e}")

def main():
    # Read keys from environment
    gemini_keys = get_keys_from_env("GEMINI_API_KEY")
    openai_keys = get_keys_from_env("OPENAI_API_KEY")

    print("🔍 Starting API key validation...")
    check_gemini_keys(gemini_keys)
    check_openai_keys(openai_keys)
    print("\n✅ Done.")

if __name__ == "__main__":
    main()