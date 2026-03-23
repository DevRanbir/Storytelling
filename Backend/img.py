import google.generativeai as genai
from PIL import Image
import io
import os

genai.configure(api_key="AIzaSyCOGIRtjZgtNaOVelFGcQKAsplhtmTlvHw")

# Use the image-capable model
model = genai.GenerativeModel("gemini-2.5-flash-image")   # or gemini-3-pro-image-preview etc.

# Simple text-to-image
response = model.generate_content(
    "A cyberpunk neon cat wearing sunglasses drinking coffee in the rain, cinematic lighting, highly detailed"
)

# The response contains parts with inline_data for images
for part in response.candidates[0].content.parts:
    if hasattr(part, "inline_data") and part.inline_data:
        img_bytes = part.inline_data.data
        mime_type = part.inline_data.mime_type   # usually image/png or image/jpeg
        print(f"Generated image MIME: {mime_type}")

        image = Image.open(io.BytesIO(img_bytes))
        image.save("generated_cat.png")
        print("Image saved as generated_cat.png")
        break
else:
    print("No image found in response.")