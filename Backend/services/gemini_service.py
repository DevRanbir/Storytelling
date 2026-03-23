import google.generativeai as genai
from config import Config
import os

# Configure Gemini
if Config.GEMINI_API_KEY:
    genai.configure(api_key=Config.GEMINI_API_KEY)

# Initialize models
text_model = genai.GenerativeModel('gemini-2.5-flash')
vision_model = genai.GenerativeModel('gemini-2.5-flash') # Or Pro if needed for complex vision tasks

async def generate_story_content(topic: str) -> str:
    """Generates a story based on the provided topic/prompt."""
    prompt = f"""
    Write a structured story about: {topic}.
    The story should be divided into exactly 5 chapters.
    The first chapter (Index 0) should be an Introduction/Prologue suitable for a Story Poster.
        Include at least 2 genre tags and at most 4 genre tags for the full story.
        Genre tags should be concise (for example: Sci-Fi, Fantasy, Mystery, Adventure, Thriller, Romance, Horror, Drama).
    Return the response in JSON format with the following structure:
    {{
      "title": "Story Title",
            "tags": ["Genre 1", "Genre 2"],
      "chapters": [
        {{
          "chapter_title": "Chapter Title",
          "content": "Full text content...",
          "image_prompt": "A detailed visual description..."
        }},
        ...
      ]
    }}
    Clean JSON only, no markdown formatting.
    """
    try:
        response = await text_model.generate_content_async(prompt, generation_config={"response_mime_type": "application/json"})
        return response.text
    except Exception as e:
        print(f"Error generating story: {e}")
        return None

async def generate_chat_response(history: list, message: str) -> str:
    """Generates a chat response preserving context."""
    sanitized_history = []
    for entry in history:
        new_entry = {
            "role": entry.get("role"),
            "parts": []
        }
        for part in entry.get("parts", []):
            if isinstance(part, dict) and "text" in part:
                 new_entry["parts"].append(part["text"])
            elif isinstance(part, str):
                 new_entry["parts"].append(part)
        sanitized_history.append(new_entry)

    try:
        chat = text_model.start_chat(history=sanitized_history)
        response = await chat.send_message_async(message)
        return response.text
    except Exception as e:
        print(f"Error in generate_chat_response: {e}")
        # Check if it's a 'parts' structure issue
        if "parts" in str(e):
            print(f"History received: {history}")
        raise e
