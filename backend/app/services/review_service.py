from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from typing import List, Dict, Any
from app.repositories.review_repo import review_repo
from app.services.openai_service import openai_service
from app.models.review import Review

class ReviewService:
    @staticmethod
    def analyze_code(db: Session, user_id: int, language: str, code: str) -> Review:
        # 1. Ask OpenAI for the structured review
        ai_review_data = openai_service.review_code(code, language)
        
        # 2. Save review record in database
        db_review = review_repo.create(
            db=db,
            user_id=user_id,
            language=language,
            code=code,
            ai_review=ai_review_data
        )
        return db_review

    @staticmethod
    def generate_tests(language: str, code: str) -> Dict[str, Any]:
        return openai_service.generate_tests(code, language)

    @staticmethod
    def explain_code(code: str) -> Dict[str, Any]:
        return openai_service.explain_code(code)

    @staticmethod
    def get_history(db: Session, user_id: int) -> List[Review]:
        return review_repo.get_all_by_user_id(db, user_id)

    @staticmethod
    def delete_review(db: Session, review_id: int, user_id: int) -> None:
        success = review_repo.delete(db, review_id, user_id)
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Review not found or not authorized to delete"
            )

    @staticmethod
    def chat_about_code(code: str, messages: List[dict]) -> Dict[str, Any]:
        reply = openai_service.chat_about_code(code, messages)
        return {"response": reply}

review_service = ReviewService()

