"""
Test script to verify Qwen3-TTS integration
Run this from the Backend directory to test TTS functionality
"""

import asyncio
import sys
from pathlib import Path

# Add the parent directory to the path so we can import services
sys.path.insert(0, str(Path(__file__).parent))

from services.audio_service import generate_audio

async def test_tts():
    """Test the TTS generation with a sample text"""
    print("=" * 60)
    print("Testing Qwen3-TTS Integration")
    print("=" * 60)
    
    test_text = "Once upon a time, in a land far away, there lived a brave knight who sought adventure."
    
    print("\nTest Parameters:")
    print(f"Text: {test_text}")
    print(f"Speaker: Uncle_Fu")
    print(f"Output: test_tts_output/")
    
    try:
        # Create a test directory
        test_dir = Path(__file__).parent / "test_tts_output"
        test_dir.mkdir(exist_ok=True)
        
        print("\n" + "=" * 60)
        print("Generating audio...")
        print("=" * 60)
        
        filename = await generate_audio(
            text=test_text,
            chapter_index=0,
            story_folder=str(test_dir),
            speaker="Uncle_Fu",
            instruct="Speak in a clear, engaging storytelling voice."
        )
        
        output_path = test_dir / "audio" / filename
        
        print("\n" + "=" * 60)
        print("✅ SUCCESS!")
        print("=" * 60)
        print(f"Audio file created: {output_path}")
        print(f"File exists: {output_path.exists()}")
        
        if output_path.exists():
            file_size = output_path.stat().st_size
            print(f"File size: {file_size:,} bytes ({file_size / 1024:.2f} KB)")
        
        print("\nYou can play the audio file to verify quality.")
        
    except Exception as e:
        print("\n" + "=" * 60)
        print("❌ ERROR!")
        print("=" * 60)
        print(f"Error: {e}")
        import traceback
        traceback.print_exc()
        
        print("\n" + "=" * 60)
        print("Troubleshooting Steps:")
        print("=" * 60)
        print("1. Verify venv310 exists:")
        print("   - Path: d:\\Projects\\Storytelling\\tts\\Qwen3-TTS\\venv310")
        print("\n2. Check if qwen_tts is installed in venv310:")
        print("   cd d:\\Projects\\Storytelling\\tts\\Qwen3-TTS")
        print("   .\\venv310\\Scripts\\python.exe -c \"import qwen_tts\"")
        print("\n3. Verify CUDA availability (optional for GPU):")
        print("   .\\venv310\\Scripts\\python.exe -c \"import torch; print(torch.cuda.is_available())\"")
        print("\n4. Test generate.py directly:")
        print("   .\\venv310\\Scripts\\python.exe generate.py --text \"Hello\" --output_file test.wav")

if __name__ == "__main__":
    print("\n🧪 TTS Integration Test Script")
    print("This will test the Qwen3-TTS integration by generating a sample audio file.\n")
    
    asyncio.run(test_tts())
