import google.generativeai as genai
from config import Config
import os

if Config.GEMINI_API_KEY:
    genai.configure(api_key=Config.GEMINI_API_KEY)
    print(f"API Key configured: {Config.GEMINI_API_KEY[:5]}...")
    
    try:
        print("Listing models...")
        for m in genai.list_models():
            if 'generateContent' in m.supported_generation_methods:
                print(f"Content: {m.name}")
            if 'image' in m.name or 'imagen' in m.name:
                print(f"Image-related: {m.name} - methods: {m.supported_generation_methods}")
    except Exception as e:
        print(f"Error: {e}")
else:
    print("No API Key found")
