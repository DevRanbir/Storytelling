from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from routers import chat, story
from services.image_service import normalize_storage_png_files
import uvicorn
import os
from pathlib import Path

app = FastAPI(title="Illusion Backend")

# CORS Configuration
origins = [
    "http://localhost:5173",  # Vite default
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
STORAGE_DIR = BASE_DIR / "storage"

# Mount static files for audio serving
os.makedirs(STATIC_DIR / "audio", exist_ok=True)
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

# Mount storage directory for locally generated story assets
os.makedirs(STORAGE_DIR, exist_ok=True)
app.mount("/storage", StaticFiles(directory=str(STORAGE_DIR)), name="storage")

# Normalize any legacy files named .png but encoded in a different format
normalized_count = normalize_storage_png_files(STORAGE_DIR)
if normalized_count:
    print(f"Normalized {normalized_count} legacy image(s) in storage to PNG format")

# Include Routers
app.include_router(chat.router, prefix="/api/v1", tags=["Chat"])
app.include_router(story.router, prefix="/api/v1/story", tags=["Story"])

@app.get("/")
async def root():
    return {"message": "Welcome to Illusion Backend API"}

if __name__ == "__main__":
    uvicorn.run("main:app", host="localhost", port=8000, reload=True)
