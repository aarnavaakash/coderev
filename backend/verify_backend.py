import os
import sys

# Force DATABASE_URL to use SQLite for isolated verification
os.environ["DATABASE_URL"] = "sqlite:///./test.db"
os.environ["MOCK_OPENAI"] = "True"

# Add current folder to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.database.session import Base
from app.repositories.user_repo import user_repo
from app.repositories.review_repo import review_repo
from app.schemas.user import UserCreate, UserLogin
from app.services.auth_service import auth_service
from app.services.review_service import review_service

def run_tests():
    print("=== STARTING BACKEND PIPELINE VERIFICATION ===")
    
    # 1. Initialize SQLite Database Engine
    print("1. Initializing SQLite tables...")
    engine = create_engine("sqlite:///./test.db")
    Base.metadata.create_all(bind=engine)
    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    db = SessionLocal()
    print("   SQLite tables initialized successfully.")

    # 2. Test User Registration
    print("2. Testing user registration...")
    user_in = UserCreate(
        username="testdeveloper",
        email="testdev@example.com",
        password="secretpassword123"
    )
    
    try:
        user = auth_service.register(db, user_in)
        print(f"   Success: Registered user '{user.username}' with ID {user.id}")
        assert user.username == "testdeveloper"
        assert user.email == "testdev@example.com"
    except Exception as e:
        print(f"   FAIL: Registration error: {e}")
        db.close()
        sys.exit(1)

    # 3. Test Authentication (Login)
    print("3. Testing user login & JWT tokens...")
    credentials = UserLogin(
        username_or_email="testdev@example.com",
        password="secretpassword123"
    )
    
    try:
        tokens = auth_service.login(db, credentials)
        print("   Success: Authentication complete. Issued tokens:")
        print(f"      Access Token: {tokens['access_token'][:35]}...")
        print(f"      Refresh Token: {tokens['refresh_token'][:35]}...")
        assert "access_token" in tokens
        assert "refresh_token" in tokens
    except Exception as e:
        print(f"   FAIL: Login error: {e}")
        db.close()
        sys.exit(1)

    # 4. Test Code Review Generation & DB Persistence
    print("4. Testing Code Review submission (Mock OpenAI mode)...")
    sample_code = """
def bubble_sort(arr):
    n = len(arr)
    for i in range(n):
        for j in range(0, n-i-1):
            if arr[j] > arr[j+1]:
                arr[j], arr[j+1] = arr[j+1], arr[j]
    return arr
"""
    try:
        review = review_service.analyze_code(
            db=db,
            user_id=user.id,
            language="python",
            code=sample_code
        )
        print(f"   Success: Reviewed code. Assigned quality score: {review.ai_review['score']}/10")
        assert review.user_id == user.id
        assert review.language == "python"
        assert review.ai_review["score"] == 5  # Bubble sort mock score
    except Exception as e:
        print(f"   FAIL: Code review error: {e}")
        db.close()
        sys.exit(1)

    # 5. Test History Retrieval
    print("5. Testing retrieval of review history...")
    try:
        history = review_service.get_history(db, user.id)
        print(f"   Success: Fetched history logs. Count: {len(history)}")
        assert len(history) == 1
        assert history[0].code == sample_code
    except Exception as e:
        print(f"   FAIL: History fetch error: {e}")
        db.close()
        sys.exit(1)

    # 6. Test Unit Test Generation & Code Explanation
    print("6. Testing on-demand unit tests & line-by-line explanation...")
    try:
        tests = review_service.generate_tests("python", sample_code)
        explanation = review_service.explain_code(sample_code)
        print(f"   Success: Generated unit tests using framework '{tests['test_framework']}'")
        print(f"   Success: Generated line explanation. Lines explained: {len(explanation['line_by_line'])}")
        assert tests["test_framework"] == "pytest"
        assert "line_by_line" in explanation
    except Exception as e:
        print(f"   FAIL: On-demand generation error: {e}")
        db.close()
        sys.exit(1)

    # 7. Test Review Deletion
    print("7. Testing review deletion...")
    try:
        review_service.delete_review(db, review.id, user.id)
        remaining_history = review_service.get_history(db, user.id)
        print(f"   Success: Deleted review. Remaining history count: {len(remaining_history)}")
        assert len(remaining_history) == 0
    except Exception as e:
        print(f"   FAIL: Review deletion error: {e}")
        db.close()
        sys.exit(1)

    # Cleanup test DB file
    db.close()
    try:
        os.remove("./test.db")
        print("8. Sandboxed SQLite database file cleaned up.")
    except Exception:
        pass

    print("\n=== ALL BACKEND LAYER TESTS PASSED SUCCESSFULLY ===")

if __name__ == "__main__":
    run_tests()
