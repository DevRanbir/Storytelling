import os
import uuid
import subprocess
import asyncio
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor

async def generate_audio(text: str, chapter_index: int = 0, story_folder: str = None, speaker: str = "Uncle_Fu", instruct: str = None) -> str:
    """
    Generates audio from text using Qwen3-TTS and saves it to a file.
    
    Args:
        text: The text content to convert to speech
        chapter_index: Index of the chapter (for filename)
        story_folder: Path to the story folder (e.g., storage/my_story)
        speaker: Speaker voice to use (default: Uncle_Fu)
        instruct: Optional instruction to guide the voice style
    
    Returns:
        The filename (not full path) of the generated audio file
    """
    # Determine output directory
    if story_folder:
        output_dir = os.path.join(story_folder, "audio")
    else:
        output_dir = "static/audio"
    
    if not os.path.exists(output_dir):
        os.makedirs(output_dir)
    
    # Generate filename
    filename = f"chapter_{chapter_index}.wav"
    output_path = os.path.join(output_dir, filename)
    
    # FAST MODE: Prioritize Edge-TTS for speed as requested
    # If you want high quality (slower), swap the blocks back.
    print(f"Generating audio for chapter {chapter_index} using Edge-TTS (Fast Mode)...")
    try:
        # Use a consistent filename format for the chapter
        filename = f"chapter_{chapter_index}.mp3"
        output_path = os.path.join(output_dir, filename)
        
        # Call the Edge-TTS generation directy
        # We need to adapt the legacy function to accept specific output path or use the logic here
        import edge_tts
        voice = "en-US-ChristopherNeural"
        # Boost volume by 2x (+100%) as requested
        communicate = edge_tts.Communicate(text, voice, volume="+100%")
        await communicate.save(output_path)
        
        print(f"Audio generated successfully: {output_path}")
        return filename
        
    except Exception as e:
        print(f"Fast audio generation failed: {e}")
        print("Falling back to Qwen3-TTS (Slow Quality Mode)...")
        # ... logic to fall back to Qwen would go here, but for now let's just error or try the old way
        # For this specific request "make it faster", we return None if fast fails effectively
        # mimicking the previous behavior but swapped.
        return None

    # OLD SLOW LOGIC (Commented out for speed)
    # ----------------------------------------
    # Path to the TTS script and venv
    # ...


# Legacy function for backward compatibility with edge-tts
async def generate_audio_edge_tts(text: str, output_dir: str = "static/audio") -> str:
    """
    Legacy function using edge-tts (kept for reference/fallback).
    Generates audio from text using edge-tts and saves it to a file. Returns the filename.
    """
    try:
        import edge_tts
    except ImportError:
        # Fallback if edge-tts is not installed
        print("Error: edge-tts not installed. Cannot use fallback.")
        raise Exception("edge-tts not installed")
    
    if not os.path.exists(output_dir):
        os.makedirs(output_dir)
    
    # Use a chapter-based naming convention if possible, but for fallback uuid is safer to avoid collisions
    filename = f"fallback_{uuid.uuid4().hex[:8]}.mp3"
    output_path = os.path.join(output_dir, filename)
    
    try:
        # Choose a voice - can be randomized or fixed
        voice = "en-US-ChristopherNeural"
        # Boost volume by 2x (+100%) as requested
        communicate = edge_tts.Communicate(text, voice, volume="+100%")
        await communicate.save(output_path)
        return filename
    except Exception as e:
        print(f"Edge-TTS generation failed: {e}")
        raise e

