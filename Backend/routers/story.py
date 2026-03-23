from fastapi import APIRouter, HTTPException, BackgroundTasks
from pydantic import BaseModel
from services.gemini_service import generate_story_content
from services.audio_service import generate_audio
from services.image_service import generate_and_save_image
from services.firebase_service import get_firestore_db, get_rtdb_ref
from firebase_admin import db
import json
import uuid
import os
import re
from pathlib import Path
from firebase_admin import firestore
from typing import List, Optional
from datetime import datetime


router = APIRouter()

class StoryRequest(BaseModel):
    topic: str
    uid: str # User ID to associate story with


DEFAULT_GENRE_TAGS = ["Adventure", "Drama"]
STORY_JOB_TRACKER = {}


def _utc_now_iso() -> str:
    return datetime.utcnow().isoformat() + "Z"


def init_story_job(job_id: str, topic: str, uid: str) -> None:
    STORY_JOB_TRACKER[job_id] = {
        "job_id": job_id,
        "topic": topic,
        "uid": uid,
        "status": "processing",
        "started_at": _utc_now_iso(),
        "updated_at": _utc_now_iso(),
        "finished_at": None,
        "duration_sec": None,
        "logs": [
            {
                "time": _utc_now_iso(),
                "message": f"Story generation requested for topic: {topic}",
            }
        ],
        "progress": {
            "chapters_total": 0,
            "chapters_processed": 0,
            "audio_created": 0,
            "images_created": 0,
            "story_saved": False,
        },
        "output": {
            "story_id": None,
            "story_title": None,
            "storage_dir": None,
            "story_file": None,
            "audio_files": [],
            "image_files": [],
            "chapters": [],
        },
        "error": None,
    }


def update_story_job(job_id: str, **kwargs) -> None:
    job = STORY_JOB_TRACKER.get(job_id)
    if not job:
        return
    for key, value in kwargs.items():
        job[key] = value
    job["updated_at"] = _utc_now_iso()


def append_story_job_log(job_id: str, message: str) -> None:
    job = STORY_JOB_TRACKER.get(job_id)
    if not job:
        return
    job["logs"].append({"time": _utc_now_iso(), "message": message})
    job["updated_at"] = _utc_now_iso()


def finish_story_job(job_id: str, status: str, error: Optional[str] = None) -> None:
    job = STORY_JOB_TRACKER.get(job_id)
    if not job:
        return
    finished_at = _utc_now_iso()
    job["status"] = status
    job["finished_at"] = finished_at
    job["error"] = error
    try:
        started = datetime.fromisoformat(job["started_at"].replace("Z", ""))
        ended = datetime.fromisoformat(finished_at.replace("Z", ""))
        job["duration_sec"] = round((ended - started).total_seconds(), 2)
    except Exception:
        job["duration_sec"] = None
    job["updated_at"] = finished_at


def normalize_genre_tags(raw_tags) -> List[str]:
    """
    Normalize incoming tags and guarantee at least 2 usable genre tags.
    """
    if not isinstance(raw_tags, list):
        raw_tags = []

    cleaned = []
    seen = set()

    for tag in raw_tags:
        if not isinstance(tag, str):
            continue
        normalized = tag.strip()
        if not normalized:
            continue
        key = normalized.lower()
        if key in seen:
            continue
        seen.add(key)
        cleaned.append(normalized)

    for fallback in DEFAULT_GENRE_TAGS:
        if len(cleaned) >= 2:
            break
        key = fallback.lower()
        if key not in seen:
            cleaned.append(fallback)
            seen.add(key)

    return cleaned[:4]

def sanitize_folder_name(title: str) -> str:
    """
    Convert a story title into a safe folder name.
    Removes special characters and spaces, converts to lowercase.
    """
    # Remove special characters, keep alphanumeric and spaces
    sanitized = re.sub(r'[^\w\s-]', '', title)
    # Replace spaces with underscores
    sanitized = re.sub(r'\s+', '_', sanitized)
    # Convert to lowercase
    sanitized = sanitized.lower()
    # Limit length
    sanitized = sanitized[:50]
    return sanitized

@router.post("/generate")
async def generate_story_endpoint(request: StoryRequest, background_tasks: BackgroundTasks):
    """
    Initiates story generation. 
    Since it can take time (text + audio + images), we process it in the background 
    and return a job ID or the initial status.
    """
    job_id = str(uuid.uuid4())
    init_story_job(job_id, request.topic, request.uid)
    
    # Run the heavy processing in the background
    background_tasks.add_task(process_story_generation, request.topic, request.uid, job_id)
    
    return {"status": "processing", "job_id": job_id, "message": "Story generation started."}


@router.get("/jobs/{job_id}")
async def get_story_job_status(job_id: str):
    job = STORY_JOB_TRACKER.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Story job not found")
    return job

async def process_story_generation(topic: str, uid: str, job_id: str):
    db = get_firestore_db()
    if not db:
        print("Firestore not initialized, cannot save story.")
        append_story_job_log(job_id, "Firestore not initialized")
        finish_story_job(job_id, "error", "Firestore not initialized")
        return

    try:
        # Create initial document
        story_ref = db.collection("stories").document(job_id)
        story_ref.set({
            "status": "generating_text",
            "topic": topic,
            "userId": uid,
            "createdAt": firestore.SERVER_TIMESTAMP,
            "chapters": []
        })
        append_story_job_log(job_id, "Initialized story document")
    except Exception as e:
        print(f"Error initializing story in Firestore: {e}")
        print("IMPORTANT: Please ensure the Cloud Firestore API is enabled in your Google Cloud Console for project 'illusion-777'.")
        append_story_job_log(job_id, f"Error initializing story in Firestore: {e}")
        finish_story_job(job_id, "error", str(e))
        return

    try:
        # 1. Generate Text (using Gemini)
        story_json_str = await generate_story_content(topic)
        if not story_json_str:
            story_ref.update({"status": "error", "error": "Failed to generate story content"})
            append_story_job_log(job_id, "Failed to generate story content")
            finish_story_job(job_id, "error", "Failed to generate story content")
            return
            
        # Clean up JSON string if it contains markdown code blocks
        if "```json" in story_json_str:
            story_json_str = story_json_str.split("```json")[1].split("```")[0].strip()
        elif "```" in story_json_str:
            story_json_str = story_json_str.split("```")[1].strip()
            
        story_data = json.loads(story_json_str)
        story_title = story_data.get("title", "Untitled Story")
        story_tags = normalize_genre_tags(story_data.get("tags", []))
        story_data["tags"] = story_tags
        append_story_job_log(job_id, f"Story text generated: {story_title}")
        update_story_job(
            job_id,
            output={
                **STORY_JOB_TRACKER[job_id]["output"],
                "story_title": story_title,
            },
        )
        
        # Create local storage structure
        sanitized_title = sanitize_folder_name(story_title)
        backend_dir = Path(__file__).parent.parent  # Backend directory
        storage_dir = backend_dir / "storage" / sanitized_title
        imgs_dir = storage_dir / "imgs"
        audio_dir = storage_dir / "audio"
        
        # Create directories
        storage_dir.mkdir(parents=True, exist_ok=True)
        imgs_dir.mkdir(exist_ok=True)
        audio_dir.mkdir(exist_ok=True)
        
        # Save story.txt with full JSON content
        story_file = storage_dir / "story.txt"
        with open(story_file, 'w', encoding='utf-8') as f:
            json.dump(story_data, f, indent=2, ensure_ascii=False)
        
        print(f"Story text saved to: {story_file}")
        append_story_job_log(job_id, f"Story text saved to: {story_file}")
        update_story_job(
            job_id,
            output={
                **STORY_JOB_TRACKER[job_id]["output"],
                "story_id": sanitized_title,
                "storage_dir": str(storage_dir),
                "story_file": str(story_file),
            },
            progress={
                **STORY_JOB_TRACKER[job_id]["progress"],
                "story_saved": True,
            },
        )
        
        story_ref.update({
            "title": story_title,
            "status": "generating_assets",
            "localPath": str(storage_dir)
        })
        
        chapters = story_data.get("chapters", [])
        processed_chapters = []
        update_story_job(
            job_id,
            progress={
                **STORY_JOB_TRACKER[job_id]["progress"],
                "chapters_total": len(chapters),
            },
        )
        
        # 2. Generate Audio & Images for each chapter
        for index, chapter in enumerate(chapters):
            chapter_title = chapter.get("chapter_title")
            content = chapter.get("content")
            image_prompt = chapter.get("image_prompt")
            
            print(f"\nProcessing chapter {index + 1}/{len(chapters)}: {chapter_title}")
            append_story_job_log(job_id, f"Processing chapter {index + 1}/{len(chapters)}: {chapter_title}")
            
            # Generate Audio (including chapter 0)
            audio_filename = None
            story_ref.update({"status": f"generating_audio_{index+1}/{len(chapters)}"})
            append_story_job_log(job_id, f"Generating audio for chapter {index + 1}")
            try:
                # generate_audio now handles fallback internally
                audio_filename = await generate_audio(
                    text=content,
                    chapter_index=index,
                    story_folder=str(storage_dir),
                    speaker="Uncle_Fu",
                    instruct="Speak in a clear, engaging storytelling voice."
                )

                if audio_filename:
                    # Check where the file actually landed (Qwen uses chapter_X.wav, fallback uses fallback_UUID.mp3)
                    # We need to find the file in the audio_dir to be sure
                    actual_audio_path = audio_dir / audio_filename
                    if actual_audio_path.exists():
                        print(f"Audio confirmed at: {actual_audio_path}")
                        story_ref.update({"status": f"audio_ready_{index+1}"})
                        append_story_job_log(job_id, f"Audio created: {audio_filename}")
                        update_story_job(
                            job_id,
                            progress={
                                **STORY_JOB_TRACKER[job_id]["progress"],
                                "audio_created": STORY_JOB_TRACKER[job_id]["progress"]["audio_created"] + 1,
                            },
                            output={
                                **STORY_JOB_TRACKER[job_id]["output"],
                                "audio_files": STORY_JOB_TRACKER[job_id]["output"]["audio_files"] + [audio_filename],
                            },
                        )
                    else:
                        print(f"Warning: Audio file reported as {audio_filename} but not found at {actual_audio_path}")
                        audio_filename = None

            except Exception as audio_error:
                print(f"Error in audio generation step for chapter {index}: {audio_error}")
                append_story_job_log(job_id, f"Audio generation failed for chapter {index + 1}: {audio_error}")
                audio_filename = None
            
            # Generate Image
            story_ref.update({"status": f"generating_image_{index+1}/{len(chapters)}"})
            append_story_job_log(job_id, f"Generating image for chapter {index + 1}")
            
            # Set dimensions based on index
            img_width = 1024
            img_height = 1024
            
            if index > 0:
                img_width = 960
                img_height = 540
                
            try:
                image_filename = f"chapter_{index}.png"
                image_path = imgs_dir / image_filename
                
                # Generate image using Gemini Imagen 3 (with Pollinations fallback)
                # Now passing dimensions
                generated_image_path = await generate_and_save_image(
                    image_prompt, 
                    str(image_path), 
                    width=img_width, 
                    height=img_height
                )
                
                if generated_image_path:
                    print(f"Image generated: {image_path} ({img_width}x{img_height})")
                    append_story_job_log(job_id, f"Image created: chapter_{index}.png ({img_width}x{img_height})")
                    update_story_job(
                        job_id,
                        progress={
                            **STORY_JOB_TRACKER[job_id]["progress"],
                            "images_created": STORY_JOB_TRACKER[job_id]["progress"]["images_created"] + 1,
                        },
                        output={
                            **STORY_JOB_TRACKER[job_id]["output"],
                            "image_files": STORY_JOB_TRACKER[job_id]["output"]["image_files"] + [f"chapter_{index}.png"],
                        },
                    )
                else:
                    print(f"Image generation failed for chapter {index}, using placeholder")
                    image_path = None
                    
            except Exception as image_error:
                print(f"Error generating image for chapter {index}: {image_error}")
                append_story_job_log(job_id, f"Image generation failed for chapter {index + 1}: {image_error}")
                image_path = None
            
            # Construct URLs for serving
            # Audio URL
            if audio_filename:
                # Determine extension based on filename since fallback uses .mp3 and Qwen uses .wav
                audio_url = f"/storage/{sanitized_title}/audio/{audio_filename}"
                audio_path = audio_dir / audio_filename
            else:
                audio_url = None
                audio_path = None

            # Image URL
            if image_path:
                image_url = f"/storage/{sanitized_title}/imgs/chapter_{index}.png"
            else:
                image_url = "https://via.placeholder.com/1024x1024?text=Story+Image"

            processed_chapters.append({
                "chapter_index": index,
                "title": chapter_title,
                "content": content,
                "audio_url": audio_url,
                "audio_path": str(audio_path) if audio_path else None,
                "image_url": image_url,
                "image_path": str(image_path) if image_path else None,
                "image_prompt": image_prompt
            })

            update_story_job(
                job_id,
                progress={
                    **STORY_JOB_TRACKER[job_id]["progress"],
                    "chapters_processed": index + 1,
                },
                output={
                    **STORY_JOB_TRACKER[job_id]["output"],
                    "chapters": [
                        {
                            "chapter_index": ch["chapter_index"],
                            "title": ch["title"],
                            "audio_url": ch["audio_url"],
                            "image_url": ch["image_url"],
                        }
                        for ch in processed_chapters
                    ],
                },
            )
            
            # Update progress
            story_ref.update({
                "chapters": processed_chapters
            })
            
        # Final update to Firestore with all display metadata
        cover_image = processed_chapters[0].get("image_url") if processed_chapters else "https://picsum.photos/seed/ai/400/600"
        
        story_ref.update({
            "status": "completed",
            "chapters": processed_chapters,
            "id": job_id,
            "title": story_title,
            "author": "illusionAi", 
            "description": f"A story about {topic}",
            "tags": story_tags,
            "coverImage": cover_image,
            "aspectRatio": "2/3",
            "localPath": str(storage_dir)
        })
        
        # Sync to RTDB for Legacy/Other uses (optional)
        # Only attempt if RTDB is configured and available
        try:
            rtdb = get_rtdb_ref()
            if rtdb:
                rtdb.child("stories").child(job_id).set({
                    "id": job_id,
                    "title": story_title,
                    "author": "AI Weaver",
                    "description": f"A story about {topic}",
                    "tags": story_tags,
                    "coverImage": cover_image,
                    "aspectRatio": "2/3",
                    "timestamp": {".sv": "timestamp"}
                })
                print("Story synced to Firebase Realtime Database")
                append_story_job_log(job_id, "Story synced to Firebase Realtime Database")
            else:
                print("Firebase RTDB not configured - skipping RTDB sync")
                append_story_job_log(job_id, "Firebase RTDB not configured - skipping RTDB sync")
        except Exception as rtdb_error:
            # Don't fail the entire story generation if RTDB sync fails
            print(f"Warning: Failed to sync to Firebase RTDB: {rtdb_error}")
            print("Continuing without RTDB sync - story is still saved to Firestore and local storage")
            append_story_job_log(job_id, f"RTDB sync failed (non-blocking): {rtdb_error}")
            
        print(f"\n✅ Story {job_id} completed successfully!")
        print(f"📁 Local storage: {storage_dir}")
        print(f"📄 Story file: {story_file}")
        print(f"🖼️  Images: {imgs_dir}")
        print(f"🔊 Audio: {audio_dir}")
        append_story_job_log(job_id, "Story generation completed successfully")
        finish_story_job(job_id, "completed")

    except Exception as e:
        print(f"Error in story generation: {e}")
        import traceback
        traceback.print_exc()
        append_story_job_log(job_id, f"Story generation failed: {e}")
        finish_story_job(job_id, "error", str(e))
        try:
            story_ref.update({"status": "error", "error": str(e)})
        except:
            print("Could not update Firestore with error status")


@router.get("/list")
async def list_stories():
    """
    List all stories from local storage.
    Reads the storage directory and returns metadata for all stories.
    """
    backend_dir = Path(__file__).parent.parent
    storage_dir = backend_dir / "storage"
    
    if not storage_dir.exists():
        return {"stories": []}
    
    stories = []
    
    # Iterate through each story folder
    for story_folder in storage_dir.iterdir():
        if not story_folder.is_dir():
            continue
            
        story_file = story_folder / "story.txt"
        if not story_file.exists():
            continue
            
        try:
            # Read story metadata
            with open(story_file, 'r', encoding='utf-8') as f:
                story_data = json.load(f)
            
            # Get folder stats for timestamp
            folder_stat = story_folder.stat()
            created_at = datetime.fromtimestamp(folder_stat.st_ctime).isoformat()
            
            # Build story metadata
            story_id = story_folder.name
            title = story_data.get("title", "Untitled Story")
            chapters = story_data.get("chapters", [])
            story_tags = normalize_genre_tags(story_data.get("tags", []))
            
            # Get cover image (first chapter's image)
            cover_image = f"/storage/{story_id}/imgs/chapter_0.png" if chapters else "https://via.placeholder.com/400x600"
            
            # Check if the first chapter image actually exists
            first_image_path = story_folder / "imgs" / "chapter_0.png"
            if not first_image_path.exists():
                cover_image = "https://via.placeholder.com/400x600?text=Story"
            
            story_metadata = {
                "id": story_id,
                "title": title,
                "author": "illusionAi",
                "description": f"An AI-generated story",
                "tags": story_tags,
                "coverImage": cover_image,
                "aspectRatio": "2/3",
                "status": "completed",
                "createdAt": created_at,
                "chapterCount": len(chapters)
            }
            
            stories.append(story_metadata)
            
        except Exception as e:
            print(f"Error reading story {story_folder.name}: {e}")
            continue
    
    # Sort by creation time (newest first)
    stories.sort(key=lambda x: x.get("createdAt", ""), reverse=True)
    
    return {"stories": stories}


@router.get("/{story_id}")
async def get_story(story_id: str):
    """
    Get a specific story by ID from local storage.
    Returns the complete story data including all chapters.
    """
    backend_dir = Path(__file__).parent.parent
    story_folder = backend_dir / "storage" / story_id
    
    if not story_folder.exists():
        raise HTTPException(status_code=404, detail="Story not found")
    
    story_file = story_folder / "story.txt"
    if not story_file.exists():
        raise HTTPException(status_code=404, detail="Story data not found")
    
    try:
        # Read story data
        with open(story_file, 'r', encoding='utf-8') as f:
            story_data = json.load(f)
        
        # Get folder stats for timestamp
        folder_stat = story_folder.stat()
        created_at = datetime.fromtimestamp(folder_stat.st_ctime).isoformat()
        
        title = story_data.get("title", "Untitled Story")
        chapters = story_data.get("chapters", [])
        story_tags = normalize_genre_tags(story_data.get("tags", []))
        
        # Build complete chapter data with URLs
        processed_chapters = []
        for index, chapter in enumerate(chapters):
            # Check for both wav and mp3
            audio_filename_wav = f"chapter_{index}.wav"
            audio_path_wav = story_folder / "audio" / audio_filename_wav
            
            audio_filename_mp3 = f"chapter_{index}.mp3"
            audio_path_mp3 = story_folder / "audio" / audio_filename_mp3
            
            audio_url = None
            if audio_path_wav.exists():
                 audio_url = f"/storage/{story_id}/audio/{audio_filename_wav}"
            elif audio_path_mp3.exists():
                 audio_url = f"/storage/{story_id}/audio/{audio_filename_mp3}"

            image_path = story_folder / "imgs" / f"chapter_{index}.png"
            
            chapter_data = {
                "chapter_index": index,
                "title": chapter.get("chapter_title", f"Chapter {index + 1}"),
                "content": chapter.get("content", ""),
                "image_prompt": chapter.get("image_prompt", ""),
                "audio_url": audio_url,
                "image_url": f"/storage/{story_id}/imgs/chapter_{index}.png" if image_path.exists() else "https://via.placeholder.com/1024x1024?text=Chapter+Image"
            }
            processed_chapters.append(chapter_data)
        
        # Get cover image
        cover_image = f"/storage/{story_id}/imgs/chapter_0.png" if processed_chapters else "https://via.placeholder.com/400x600"
        first_image_path = story_folder / "imgs" / "chapter_0.png"
        if not first_image_path.exists():
            cover_image = "https://via.placeholder.com/400x600?text=Story"
        
        # Build complete story response
        story_response = {
            "id": story_id,
            "title": title,
            "author": "illusionAi",
            "description": f"An AI-generated story",
            "tags": story_tags,
            "coverImage": cover_image,
            "aspectRatio": "2/3",
            "status": "completed",
            "createdAt": created_at,
            "chapters": processed_chapters,
            "localPath": str(story_folder)
        }
        
        return story_response
        
    except json.JSONDecodeError as e:
        raise HTTPException(status_code=500, detail=f"Invalid story data: {e}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error reading story: {e}")
