"""
Test script to call the story generation API and monitor progress
"""
import requests
import time
import json

API_URL = "http://localhost:8000"

def test_story_generation():
    print("=" * 60)
    print("Testing Story Generation API")
    print("=" * 60)
    
    # Generate story
    print("\n📝 Sending story generation request...")
    response = requests.post(
        f"{API_URL}/api/v1/story/generate",
        json={
            "topic": "A brave dragon who learns to be kind",
            "uid": "test_user_123"
        }
    )
    
    if response.status_code != 200:
        print(f"❌ Error: {response.status_code}")
        print(response.text)
        return
    
    result = response.json()
    job_id = result.get("job_id")
    print(f"✅ Story generation started!")
    print(f"Job ID: {job_id}")
    print(f"Status: {result.get('status')}")
    print(f"Message: {result.get('message')}")
    
    print("\n⏳ Story generation is running in the background...")
    print("This will take 2-4 minutes depending on your hardware.")
    print("\nCheck the backend terminal for detailed progress logs.")
    print(f"\nOnce complete, check: d:\\Projects\\Storytelling\\Backend\\storage\\")
    
    return job_id

if __name__ == "__main__":
    job_id = test_story_generation()
    
    if job_id:
        print("\n" + "=" * 60)
        print("Next Steps:")
        print("=" * 60)
        print("1. Monitor backend console for progress")
        print("2. Wait 2-4 minutes for completion")
        print("3. Check storage folder:")
        print("   cd d:\\Projects\\Storytelling\\Backend\\storage")
        print("   dir")
        print("4. Verify generated files:")
        print("   - story.txt (JSON)")
        print("   - imgs/chapter_*.png")
        print("   - audio/chapter_*.wav")
