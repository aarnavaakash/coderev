from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
from datetime import datetime

# Structured items inside review
class BugItem(BaseModel):
    title: str
    line_range: str
    description: str
    severity: str  # 'low', 'medium', 'high'

class SuggestionItem(BaseModel):
    title: str
    description: str
    improvement: str

class ComplexityInfo(BaseModel):
    time_complexity: str
    space_complexity: str
    explanation: str

class SecurityItem(BaseModel):
    issue: str
    description: str
    severity: str  # 'low', 'medium', 'high'
    fix: str

class AIReviewDetails(BaseModel):
    score: int
    summary: str
    bugs: List[BugItem] = []
    suggestions: List[SuggestionItem] = []
    complexity: ComplexityInfo
    security: List[SecurityItem] = []

# Requests
class ReviewRequest(BaseModel):
    language: str
    code: str

# Code explanation schemas
class VariableUsage(BaseModel):
    name: str
    purpose: str

class LineExplanation(BaseModel):
    line_number: int
    line_code: str
    explanation: str

class ExplanationResponse(BaseModel):
    purpose: str
    variable_usage: List[VariableUsage]
    logic_flow: List[str]
    return_values: str
    line_by_line: List[LineExplanation]

# Unit test schemas
class UnitTestRequest(BaseModel):
    language: str
    code: str

class UnitTestResponse(BaseModel):
    language: str
    test_framework: str
    unit_tests: str

# Final review response from database
class ReviewResponse(BaseModel):
    id: int
    user_id: int
    language: str
    code: str
    ai_review: AIReviewDetails
    created_at: datetime

    class Config:
        from_attributes = True

# Chat schemas
class ChatMessage(BaseModel):
    role: str  # 'user' or 'assistant'
    content: str

class ChatRequest(BaseModel):
    code: str
    messages: List[ChatMessage]

class ChatResponse(BaseModel):
    response: str
