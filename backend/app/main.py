import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.database.session import Base, engine
from app.api import auth, reviews

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Create database tables automatically
try:
    logger.info("Initializing database tables...")
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables initialized successfully.")
except Exception as e:
    logger.error(f"Error initializing database tables: {e}")
    # We will log but let the app start in case DB is not yet running (e.g. during Docker build or before docker-compose is fully ready)

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Backend service for AI Code Review Assistant",
    version="1.0.0"
)

# CORS configuration
# Allowing all origins or localhost for Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For local development and Docker orchestration
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers directly to match exact paths in spec
app.include_router(auth.router, tags=["Authentication"])
app.include_router(reviews.router, tags=["Code Review"])

@app.get("/")
def read_root():
    return {"message": "Welcome to the AI Code Review Assistant API"}
