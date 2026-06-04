from sqlalchemy.orm import Session
from sqlalchemy import select
from app.models.review import Review
from typing import List, Optional

class ReviewRepository:
    @staticmethod
    def get_by_id(db: Session, review_id: int) -> Optional[Review]:
        return db.scalar(select(Review).where(Review.id == review_id))

    @staticmethod
    def get_all_by_user_id(db: Session, user_id: int) -> List[Review]:
        # Sort by created_at descending (newest first)
        result = db.scalars(
            select(Review).where(Review.user_id == user_id).order_by(Review.created_at.desc())
        )
        return list(result.all())

    @staticmethod
    def create(db: Session, user_id: int, language: str, code: str, ai_review: dict) -> Review:
        db_review = Review(
            user_id=user_id,
            language=language,
            code=code,
            ai_review=ai_review
        )
        db.add(db_review)
        db.commit()
        db.refresh(db_review)
        return db_review

    @staticmethod
    def delete(db: Session, review_id: int, user_id: int) -> bool:
        db_review = db.scalar(
            select(Review).where(Review.id == review_id, Review.user_id == user_id)
        )
        if db_review:
            db.delete(db_review)
            db.commit()
            return True
        return False

review_repo = ReviewRepository()
