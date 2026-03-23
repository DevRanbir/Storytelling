# Backend Extension - Local Storage & Generation

## Overview
This implementation extends the Illusion Backend to support local data ownership and offline capabilities:

- ✅ Organizes generated story assets in `storage/<story_title>/` directory
- ✅ Saves full story text as `story.txt`
- ✅ Generates and saves images locally in `imgs/` folder using Pollinations AI
- ✅ Generates audio using local Qwen3-TTS model and saves in `audio/` folder

## Directory Structure

After generating a story, the following structure will be created:

```
Backend/
├── storage/
│   └── my_story_title/
│       ├── story.txt          # Full story JSON
│       ├── imgs/
│       │   ├── chapter_0.png
│       │   ├── chapter_1.png
│       │   └── ...
│       └── audio/
│           ├── chapter_0.wav
│           ├── chapter_1.wav
│           └── ...
```

## Changes Made

### 1. TTS Script Refactoring
**File**: `tts/Qwen3-TTS/generate.py`

- ✅ Refactored to use `argparse` for CLI arguments
- ✅ Accepts: `--text`, `--output_file`, `--speaker`, `--instruct`
- ✅ Removed hardcoded Ben 10 dialogue
- ✅ Added error handling and CPU fallback

**Usage Example**:
```bash
d:\Projects\Storytelling\tts\Qwen3-TTS\venv310\Scripts\python d:\Projects\Storytelling\tts\Qwen3-TTS\generate.py --text "Hello world" --output_file "test.wav" --speaker "Uncle_Fu"
```

### 2. Image Generation Service
**File**: `Backend/services/image_service.py` (NEW)

- ✅ Created service for image generation
- ✅ Uses Pollinations AI (free API) as primary method
- ✅ Fallback structure for Google Imagen if needed
- ✅ Saves images locally to specified path

### 3. Audio Service Enhancement
**File**: `Backend/services/audio_service.py`

- ✅ Refactored `generate_audio()` to accept `chapter_index` and `story_folder`
- ✅ Calls Qwen3-TTS via subprocess
- ✅ Uses virtual environment: `tts/Qwen3-TTS/venv310/Scripts/python.exe`
- ✅ Kept legacy edge-tts function for reference
- ✅ Added detailed error messages

### 4. Story Router Updates
**File**: `Backend/routers/story.py`

- ✅ Added `sanitize_folder_name()` helper function
- ✅ Creates local directory structure for each story
- ✅ Saves `story.txt` with full JSON content
- ✅ Generates images using new image service
- ✅ Generates audio using Qwen3-TTS
- ✅ Tracks local file paths in Firestore
- ✅ Provides detailed console logging

### 5. Static File Serving
**File**: `Backend/main.py`

- ✅ Added `/storage` mount point for serving generated assets
- ✅ Stories accessible via: `/storage/{story_title}/imgs/chapter_0.png`

### 6. Dependencies
**File**: `Backend/requirements.txt`

- ✅ Added `requests` for HTTP image generation
- ✅ Added `Pillow` for potential image processing

## Testing

### Test 1: TTS Script Standalone

```bash
cd d:\Projects\Storytelling\tts\Qwen3-TTS
.\venv310\Scripts\python generate.py --text "Hello, this is a test of the text-to-speech system." --output_file "test_output.wav" --speaker "Uncle_Fu" --instruct "Speak clearly and naturally"
```

**Expected**: `test_output.wav` created successfully

### Test 2: Backend Integration

1. **Install new dependencies**:
```bash
cd d:\Projects\Storytelling\Backend
pip install -r requirements.txt
```

2. **Start the backend**:
```bash
python main.py
```

3. **Start the frontend** (in another terminal):
```bash
cd d:\Projects\Storytelling\illusion-animator
npm run dev
```

4. **Generate a story** through the UI:
   - Navigate to the story generation page
   - Enter a topic (e.g., "A dragon's adventure")
   - Submit the request

5. **Verify the output**:
```bash
cd d:\Projects\Storytelling\Backend\storage
dir
# Should see a folder named after your story
```

6. **Check the contents**:
```
storage/
└── a_dragons_adventure/
    ├── story.txt          # JSON file with story data
    ├── imgs/
    │   ├── chapter_0.png
    │   ├── chapter_1.png
    │   └── ...
    └── audio/
        ├── chapter_0.wav
        ├── chapter_1.wav
        └── ...
```

## Important Notes

### ⚠️ Qwen3-TTS Integration
- **Virtual Environment**: TTS runs in `venv310` with specific dependencies
- **GPU**: TTS attempts CUDA first, falls back to CPU (slower)
- **Execution Time**: Audio generation is time-consuming (~30-60s per chapter)
- **Path Requirements**: Backend must have access to the TTS venv path

### 🖼️ Image Generation
- **Primary**: Uses Pollinations AI (free, no API key needed)
- **Fallback**: Google Imagen structure in place (requires implementation)
- **Format**: PNG images, approximately 1024x1024

### 📁 Storage
- **Location**: `Backend/storage/`
- **Access**: Via HTTP at `/storage/{story_title}/`
- **Persistence**: Files remain until manually deleted

### 🔊 Audio Format
- **Format**: WAV (higher quality, larger files)
- **Speaker**: Default is "Uncle_Fu" (mature male voice)
- **Customization**: Can specify different speakers and instructions

## Troubleshooting

### Issue: TTS generation fails
**Solutions**:
1. Verify venv310 exists and has dependencies:
   ```bash
   cd d:\Projects\Storytelling\tts\Qwen3-TTS\venv310\Scripts
   .\python.exe -c "import qwen_tts"
   ```
2. Check CUDA availability (GPU):
   ```bash
   .\python.exe -c "import torch; print(torch.cuda.is_available())"
   ```
3. Review backend console for detailed error messages

### Issue: Images not generating
**Solution**: Pollinations AI is free and should work. Check:
- Internet connectivity
- Backend console for HTTP errors
- Image paths in Firestore document

### Issue: Story folder not created
**Solution**: Check:
- Backend has write permissions
- `storage/` directory exists in Backend folder
- Console output for sanitized folder name

## Performance Expectations

For a 3-chapter story:
- **Text Generation**: ~5-10 seconds
- **Image Generation**: ~15-30 seconds (3 images)
- **Audio Generation**: ~90-180 seconds (3 chapters)
- **Total**: ~2-4 minutes per story

## Future Enhancements

1. **TTS Server**: Run Qwen3-TTS as a persistent service (faster)
2. **Batch Processing**: Generate all audio files in parallel
3. **Google Imagen**: Implement direct integration when API available
4. **Progress Updates**: Real-time WebSocket updates to frontend
5. **Quality Options**: Allow user to choose TTS quality/speed tradeoffs
6. **Voice Selection**: UI for selecting different TTS speakers

## API Response Format

The story document in Firestore now includes:

```json
{
  "id": "uuid",
  "title": "Story Title",
  "status": "completed",
  "localPath": "d:\\Projects\\Storytelling\\Backend\\storage\\story_title",
  "chapters": [
    {
      "chapter_index": 0,
      "title": "Chapter 1",
      "content": "...",
      "audio_url": "/storage/story_title/audio/chapter_0.wav",
      "audio_path": "d:\\...\\chapter_0.wav",
      "image_url": "/storage/story_title/imgs/chapter_0.png",
      "image_path": "d:\\...\\chapter_0.png",
      "image_prompt": "..."
    }
  ]
}
```

## Contact & Support

For issues or questions:
1. Check console logs (both backend and TTS script)
2. Verify all paths are correct
3. Ensure venv310 has all TTS dependencies installed
4. Check GPU/CUDA availability for optimal performance
