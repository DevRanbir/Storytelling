from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services.gemini_service import generate_chat_response
from services.firebase_service import get_firestore_db
import time

router = APIRouter()

class ChatRequest(BaseModel):
    message: str
    history: list = [] # List of {"role": "user"|"model", "parts": ["text"]}

class ChatResponse(BaseModel):
    response: str
    history: list

@router.post("/chat", response_model=ChatResponse)
async def chat_endpoint(request: ChatRequest):
    try:
        response_text = await generate_chat_response(request.history, request.message)
        
        # Prepare updated history
        new_history = request.history + [
            {"role": "user", "parts": [request.message]},
            {"role": "model", "parts": [response_text]}
        ]
        
        # Optional: Save chat to Firestore
        db = get_firestore_db()
        if db:
            # save logic here if user wants persistence
            pass
            
        return ChatResponse(response=response_text, history=new_history)
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {str(e)}")
