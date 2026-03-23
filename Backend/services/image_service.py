import google.generativeai as genai
from config import Config
from pathlib import Path
import os
import requests
import uuid
import base64
import io
from PIL import Image

# Configure Gemini
if Config.GEMINI_API_KEY:
    genai.configure(api_key=Config.GEMINI_API_KEY)


def _save_response_as_png(image_bytes: bytes, output_path: str) -> None:
    """
    Decode response bytes and write them as a true PNG file.
    This prevents extension/content mismatches (e.g. JPEG bytes saved as .png).
    """
    output_file = Path(output_path)
    with Image.open(io.BytesIO(image_bytes)) as img:
        if img.mode in ("RGBA", "LA"):
            normalized = img.convert("RGBA")
        else:
            normalized = img.convert("RGB")
        normalized.save(output_file, format="PNG")


def normalize_storage_png_files(storage_root: str | Path) -> int:
    """
    Convert files ending with .png that are not actually PNG-encoded into PNG.
    Returns the number of files normalized.
    """
    root = Path(storage_root)
    if not root.exists():
        return 0

    fixed_count = 0
    png_signature = b"\x89PNG\r\n\x1a\n"

    for file_path in root.rglob("*.png"):
        try:
            with open(file_path, "rb") as f:
                head = f.read(8)

            if head.startswith(png_signature):
                continue

            with Image.open(file_path) as img:
                if img.mode in ("RGBA", "LA"):
                    normalized = img.convert("RGBA")
                else:
                    normalized = img.convert("RGB")
                normalized.save(file_path, format="PNG")

            fixed_count += 1
            print(f"Normalized non-PNG file to PNG: {file_path}")
        except Exception as e:
            print(f"Failed to normalize image {file_path}: {e}")

    return fixed_count

async def generate_image_gemini(prompt: str, output_path: str, width: int = 1024, height: int = 1024) -> str:
    """
    Generate an image using Google's Gemini (Imagen 3/4) API and save it locally.
    
    Args:
        prompt: The text prompt describing the image to generate
        output_path: Full path where the image will be saved
        width: Image width (used to determine aspect ratio)
        height: Image height (used to determine aspect ratio)
    
    Returns:
        The path to the saved image file, or None if generation failed
    """
    try:
        api_key = Config.GEMINI_API_KEY
        if not api_key:
            print("Gemini API key not found. Skipping Gemini image generation.")
            return None

        # Clean prompt
        clean_prompt = prompt[:480].replace("\n", " ") 
        
        # Use valid model from list_models() (e.g., imagen-4.0-generate-001)
        model_name = "imagen-3.0-generate-001" 
        
        print(f"Attempting to generate image with Gemini ({model_name}) for: {clean_prompt[:40]}...")

        # Determine aspect ratio from width/height
        aspect_ratio = "1:1"
        if width > height:
            if width / height >= 1.7:
                aspect_ratio = "16:9"
            else:
                aspect_ratio = "4:3"
        elif height > width:
            if height / width >= 1.7:
                aspect_ratio = "9:16"
            else:
                aspect_ratio = "3:4"

        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:predict?key={api_key}"
        headers = {
            "Content-Type": "application/json"
        }
        
        payload = {
            "instances": [
                {
                    "prompt": clean_prompt
                }
            ],
            "parameters": {
                "sampleCount": 1,
                "aspectRatio": aspect_ratio,
                "personGeneration": "allow_adult", 
            }
        }


        response = requests.post(url, headers=headers, json=payload, timeout=60)
        
        if response.status_code == 200:
            result = response.json()
            if "predictions" in result and len(result["predictions"]) > 0:
                prediction = result["predictions"][0]
                image_data = None
                
                if isinstance(prediction, str):
                    image_data = base64.b64decode(prediction)
                elif isinstance(prediction, dict) and "bytesBase64Encoded" in prediction:
                    image_data = base64.b64decode(prediction["bytesBase64Encoded"])
                elif isinstance(prediction, dict) and "mimeType" in prediction and "bytesBase64Encoded" in prediction:
                     image_data = base64.b64decode(prediction["bytesBase64Encoded"])

                if image_data:
                    _save_response_as_png(image_data, output_path)
                    print(f"Gemini image generated and saved to: {output_path}")
                    return output_path
            
            print(f"Gemini response did not contain valid image data: {result.keys()}")
            return None
        else:
            print(f"Gemini API returned status: {response.status_code} - {response.text[:200]}")
            return None

    except Exception as e:
        print(f"Error generating image with Gemini: {e}")
        return None

async def generate_image_pollinations(prompt: str, output_path: str, width: int = 1024, height: int = 1024) -> str:
    """
    Generate an image using Pollinations AI and save it locally.
    Pollinations is a free, reliable image generation service.
    """
    import time
    import random
    
    max_retries = 3
    base_delay = 2
    
    for attempt in range(max_retries):
        try:
            output_file = Path(output_path)
            output_file.parent.mkdir(parents=True, exist_ok=True)
            
            # Use simplified, safe prompt for URL
            clean_prompt = prompt[:100].replace("\n", " ").replace("'", "").replace('"', "")
            seed = random.randint(0, 50000)
            
            print(f"Generating image with Pollinations (Attempt {attempt+1}/{max_retries}) for prompt: {clean_prompt[:40]}...")
            
            # Simple URL structure is often more robust
            encoded_prompt = requests.utils.quote(f"{clean_prompt} {seed}")
            
            # Try flux first, then default
            model = "flux" if attempt == 0 else "turbo"
            
            pollinations_url = f"https://image.pollinations.ai/prompt/{encoded_prompt}"
            params = {
                "nologo": "true",
                "width": str(width),
                "height": str(height),
                "model": model,
                "seed": seed
            }
            
            response = requests.get(pollinations_url, params=params, timeout=60)
            
            if response.status_code == 200 and len(response.content) > 1000:
                _save_response_as_png(response.content, output_path)
                print(f"Pollinations Image generated and saved to: {output_path}")
                return output_path
            else:
                print(f"Pollinations API returned status: {response.status_code}")
                if response.status_code == 429 or response.status_code >= 500:
                    delay = base_delay * (2 ** attempt)
                    time.sleep(delay)
                    continue
                else:
                    break
                    
        except requests.exceptions.Timeout:
            print(f"Validation timeout on attempt {attempt+1}")
            time.sleep(base_delay)
        except Exception as e:
            print(f"Error generating image on attempt {attempt+1}: {e}")
            time.sleep(base_delay)
            
    print("All Pollinations generation attempts failed.")
    return None

async def generate_image_local_sd(prompt: str, output_path: str, width: int = 960, height: int = 540) -> str:
    """
    Generate an image using a local Stable Diffusion WebUI instance (e.g., Forge/A1111).
    Requires the WebUI to be running with --api flag.
    
    Args:
        prompt: The text prompt describing the image to generate
        output_path: Full path where the image will be saved
        width: Image width
        height: Image height
    
    Returns:
        The path to the saved image file, or None if generation failed
    """
    try:
        api_url = "http://127.0.0.1:7860/sdapi/v1/txt2img"
        
        clean_prompt = prompt.replace("\n", " ")
        print(f"Attempting to generate image with Local SD for: {clean_prompt[:40]}...")

        # If resolution is already high, we might not need HR fix or small scale
        # For 960x540, let's keep HR fix to ensure quality but maybe result is 1920x1080?
        # User asked for "img 1-4 of 960x540". If we strictly returned 960x540, we should turn off HR or set it to 1.
        # However, usually better quality > exact pixel count for "backgrounds".
        # Let's keep HR fix but maybe adjust if dimensions are very small.
        # Actually, let's trust the user's size as the BASE size for SD, and let HR fix do its job (typically makes it better).
        # Valid SD sizes should be multiples of 8. 960 and 540 are divisible by 8? 
        # 960/8 = 120. 540/8 = 67.5 -> Not divisible by 8! 536 or 544.
        # SD requires multiples of 8 usually.
        
        # SD requires multiples of 8 usually.
        width = (width // 8) * 8
        height = (height // 8) * 8

        # Disable High Res fix for large images (like 1024x1024) to avoid OOM or slow generation
        # Enable it for smaller images (like 512x512 or 960x540 base) to improve quality
        use_hr = True
        if width * height > 1024 * 768: # If larger than ~0.8MP, disable HR or use small scale
             use_hr = False

        payload = {
            "prompt": clean_prompt,
            "steps": 30,
            "width": width,
            "height": height,
            "sampler_name": "Euler a",
            "cfg_scale": 7,
            "enable_hr": use_hr,
            "hr_scale": 2,
            "hr_upscaler": "Latent",
            "hr_second_pass_steps": 20,
            "denoising_strength": 0.55,
            "hr_additional_modules": []  # Fix for Forge 'NoneType' error
        }

        response = requests.post(api_url, json=payload, timeout=120)

        if response.status_code == 200:
            r = response.json()
            if "images" in r and len(r["images"]) > 0:
                image_data = base64.b64decode(r["images"][0])
                _save_response_as_png(image_data, output_path)
                print(f"Local SD image generated and saved to: {output_path}")
                return output_path
        
        print(f"Local SD API returned status: {response.status_code}")
        return None

    except requests.exceptions.ConnectionError:
        print("Local SD API not reachable. Is it running with --api flag?")
        return None
    except Exception as e:
        print(f"Error generating image with Local SD: {e}")
        return None


async def generate_and_save_image(prompt: str, output_path: str, width: int = 1024, height: int = 1024) -> str:
    """
    Orchestrator for image generation.
    Tries Local SD first, then Gemini, then Pollinations.
    """
    # 1. Try Local Stable Diffusion
    result = await generate_image_local_sd(prompt, output_path, width=width, height=height)
    if result:
        return result

    print("Falling back to Gemini (Imagen)...")
    
    # 2. Try Gemini
    result = await generate_image_gemini(prompt, output_path, width=width, height=height)
    if result:
        return result
        
    print("Falling back to Pollinations AI...")
    
    # 3. Fallback to Pollinations
    return await generate_image_pollinations(prompt, output_path, width=width, height=height)

