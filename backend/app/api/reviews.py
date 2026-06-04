from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from typing import List
from app.database.session import get_db
from app.models.user import User
from app.schemas.review import (
    ReviewRequest, 
    ReviewResponse, 
    UnitTestRequest, 
    UnitTestResponse, 
    ExplanationResponse,
    ChatRequest,
    ChatResponse
)
from app.services.auth_service import auth_service
from app.services.review_service import review_service

router = APIRouter()

@router.post("/review", response_model=ReviewResponse)
def create_review(
    request: ReviewRequest,
    current_user: User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db)
):
    """Submit a code snippet for analysis. Saves review to user history."""
    return review_service.analyze_code(
        db=db,
        user_id=current_user.id,
        language=request.language,
        code=request.code
    )

@router.post("/generate-tests", response_model=UnitTestResponse)
def generate_tests(
    request: UnitTestRequest,
    current_user: User = Depends(auth_service.get_current_user)
):
    """Generate unit tests for code based on selected language."""
    return review_service.generate_tests(language=request.language, code=request.code)

@router.post("/explain", response_model=ExplanationResponse)
def explain_code(
    request: UnitTestRequest, # Using same payload structure as it takes language and code (or we can just take code).
    # Wait, let's check: explain endpoint needs code. Let's make sure it takes the code.
    # We can accept code via UnitTestRequest (which has language/code) or a new schema, let's keep it simple and accept UnitTestRequest.
    current_user: User = Depends(auth_service.get_current_user)
):
    """Provide a beginner-friendly line-by-line explanation of the code snippet."""
    return review_service.explain_code(code=request.code)

@router.post("/chat", response_model=ChatResponse)
def chat_about_code(
    request: ChatRequest,
    current_user: User = Depends(auth_service.get_current_user)
):
    """Answer technical questions about the submitted code snippet."""
    messages_dict = [{"role": m.role, "content": m.content} for m in request.messages]
    return review_service.chat_about_code(code=request.code, messages=messages_dict)

@router.get("/history", response_model=List[ReviewResponse])
def get_history(
    current_user: User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db)
):
    """Retrieve all historical code reviews for the logged-in user."""
    return review_service.get_history(db=db, user_id=current_user.id)

@router.delete("/history/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_review(
    review_id: int,
    current_user: User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a code review record from the user's history."""
    review_service.delete_review(db=db, review_id=review_id, user_id=current_user.id)
    return None
