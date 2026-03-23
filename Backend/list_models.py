import google.generativeai as genai
from config import Config
import os

if Config.GEMINI_API_KEY:
    genai.configure(api_key=Config.GEMINI_API_KEY)

try:
    print("Listing available models...")
    for model in genai.list_models():
        print(f"Model: {model.name}, Supports: {model.supported_generation_methods}")
except Exception as e:
    print(f"Error listing models: {e}")
