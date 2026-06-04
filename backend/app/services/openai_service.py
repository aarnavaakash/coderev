import json
import logging
from openai import OpenAI
from typing import Dict, Any, List
from app.core.config import settings

logger = logging.getLogger(__name__)

class OpenAIService:
    def __init__(self):
        self.client = None
        if settings.OPENAI_API_KEY and settings.OPENAI_API_KEY.strip() and settings.OPENAI_API_KEY != "YOUR_OPENAI_API_KEY":
            try:
                kwargs = {"api_key": settings.OPENAI_API_KEY}
                if settings.OPENAI_BASE_URL and settings.OPENAI_BASE_URL.strip():
                    kwargs["base_url"] = settings.OPENAI_BASE_URL.strip()
                self.client = OpenAI(**kwargs)
            except Exception as e:
                logger.error(f"Failed to initialize OpenAI client: {e}")

    def _call_openai_json(self, prompt: str) -> str:
        """Helper to invoke OpenAI API requesting a JSON response."""
        if not self.client:
            raise ValueError("OpenAI client not initialized")
        
        response = self.client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            response_format={"type": "json_object"},
            messages=[
                {"role": "system", "content": "You are a senior software engineer and security auditor. You must respond ONLY with a valid JSON object matching the requested schema. Do not include any markdown or code blocks around the JSON."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.2
        )
        return response.choices[0].message.content

    def _clean_and_parse_json(self, content: str) -> Dict[str, Any]:
        """Cleans possible markdown wrappers and parses JSON."""
        cleaned = content.strip()
        if cleaned.startswith("```json"):
            cleaned = cleaned[7:]
        if cleaned.endswith("```"):
            cleaned = cleaned[:-3]
        cleaned = cleaned.strip()
        return json.loads(cleaned)

    def review_code(self, code: str, language: str) -> Dict[str, Any]:
        """Review the submitted code snippet for bugs, quality, and complexity."""
        if settings.MOCK_OPENAI or not self.client:
            return self._generate_mock_review(code, language)
        
        prompt = f"""
You are a senior software engineer. Analyze the following code written in {language}.
Return a structured JSON review matching this exact JSON schema:
{{
  "score": (integer from 1 to 10),
  "summary": (string, brief summary of findings),
  "bugs": [
    {{
      "title": (string, bug name),
      "line_range": (string, e.g. "5-8"),
      "description": (string, details of the bug),
      "severity": (string, one of 'low', 'medium', 'high')
    }}
  ],
  "suggestions": [
    {{
      "title": (string, suggestion name),
      "description": (string, details of standard practice),
      "improvement": (string, code snippet or refactored approach)
    }}
  ],
  "complexity": {{
    "time_complexity": (string, e.g. "O(n)"),
    "space_complexity": (string, e.g. "O(1)"),
    "explanation": (string, detailed breakdown of complexity)
  }},
  "security": [
    {{
      "issue": (string, security risk),
      "description": (string, detailed vulnerability description),
      "severity": (string, one of 'low', 'medium', 'high'),
      "fix": (string, how to remediate the vulnerability)
    }}
  ]
}}

Code:
{code}
"""
        try:
            raw_response = self._call_openai_json(prompt)
            return self._clean_and_parse_json(raw_response)
        except Exception as e:
            logger.error(f"OpenAI API review failed: {e}. Falling back to mock review.")
            return self._generate_mock_review(code, language, error=str(e))

    def generate_tests(self, code: str, language: str) -> Dict[str, Any]:
        """Generate unit tests for the code based on selected language."""
        if settings.MOCK_OPENAI or not self.client:
            return self._generate_mock_tests(code, language)
            
        test_framework = self._get_framework_for_lang(language)
        prompt = f"""
You are a senior software engineer. Write comprehensive unit tests for the following code written in {language} using the {test_framework} framework.
Return a JSON object matching this schema:
{{
  "language": "{language}",
  "test_framework": "{test_framework}",
  "unit_tests": (string, containing the complete, copyable unit test file content)
}}

Code:
{code}
"""
        try:
            raw_response = self._call_openai_json(prompt)
            return self._clean_and_parse_json(raw_response)
        except Exception as e:
            logger.error(f"OpenAI API tests failed: {e}. Falling back to mock tests.")
            return self._generate_mock_tests(code, language, error=str(e))

    def explain_code(self, code: str) -> Dict[str, Any]:
        """Explain the code line-by-line and provide a beginner-friendly breakdown."""
        if settings.MOCK_OPENAI or not self.client:
            return self._generate_mock_explanation(code)
            
        prompt = f"""
You are a senior software engineer. Explain the following code in simple, beginner-friendly terms.
Return a JSON object matching this exact JSON schema:
{{
  "purpose": (string, the overall high-level purpose of this code),
  "variable_usage": [
    {{
      "name": (string, variable name),
      "purpose": (string, what role it plays in the code)
    }}
  ],
  "logic_flow": [
    (string, step-by-step logic description of how code executes)
  ],
  "return_values": (string, what the function/snippet returns and under what conditions),
  "line_by_line": [
    {{
      "line_number": (integer, line number starting from 1),
      "line_code": (string, the exact code on that line),
      "explanation": (string, simple explanation of what this line does)
    }}
  ]
}}

Code:
{code}
"""
        try:
            raw_response = self._call_openai_json(prompt)
            return self._clean_and_parse_json(raw_response)
        except Exception as e:
            logger.error(f"OpenAI API explanation failed: {e}. Falling back to mock explanation.")
            return self._generate_mock_explanation(code, error=str(e))

    def _get_framework_for_lang(self, language: str) -> str:
        lang = language.lower()
        if "python" in lang:
            return "pytest"
        elif "javascript" in lang or "typescript" in lang or "node" in lang:
            return "jest"
        elif "java" in lang:
            return "junit"
        elif "go" in lang:
            return "testing"
        elif "c++" in lang or "cpp" in lang:
            return "gtest"
        return "pytest"

    # --- MOCK GENERATION FALLBACKS ---

    def _generate_mock_review(self, code: str, language: str, error: str = None) -> Dict[str, Any]:
        """Generates smart and realistic mock review findings for testing."""
        # Simple analysis
        score = 8
        summary = "The code has a good structure and is readable, but we noticed a few areas of improvement."
        bugs = []
        suggestions = []
        time_comp = "O(n)"
        space_comp = "O(1)"
        comp_exp = "Iterates through input parameters linearly."
        security = []

        code_lower = code.lower()
        if "bubble" in code_lower:
            score = 5
            summary = "Classic sorting algorithm but inefficient for production use cases due to quadratic complexity."
            time_comp = "O(n²)"
            space_comp = "O(1)"
            comp_exp = "Double nested loop for bubble sorting compares every element with every other element."
            bugs.append({
                "title": "Inefficient sorting method",
                "line_range": "1-15",
                "description": "Bubble sort has an average time complexity of O(n²), making it perform poorly on larger lists.",
                "severity": "medium"
            })
            suggestions.append({
                "title": "Use built-in sort",
                "description": "Most languages provide optimized sorting functions (like Timsort or Quicksort) out of the box.",
                "improvement": "Use standard library sorting methods which operate in O(n log n) time."
            })
        
        if "eval(" in code_lower or "exec(" in code_lower:
            score = 3
            summary = "Critical vulnerabilities found. The code uses dangerous execution structures that could lead to Remote Code Execution."
            security.append({
                "issue": "Arbitrary Code Execution",
                "description": "Passing unvalidated inputs directly into execution statements (eval/exec) allows shell script injection.",
                "severity": "high",
                "fix": "Avoid dynamic code execution. Parse inputs using abstract syntax trees or validate them strictly using schemas."
            })
        
        if "password" in code_lower or "secret" in code_lower or "api_key" in code_lower:
            security.append({
                "issue": "Hardcoded Secrets",
                "description": "Secrets, credentials, or keys should not be hardcoded in the codebase as they can be leaked in version control.",
                "severity": "high",
                "fix": "Move secrets into an external .env file and fetch them via environment variables."
            })

        if not bugs:
            bugs.append({
                "title": "Missing Input Boundary Validation",
                "line_range": "1-3",
                "description": "The function does not check if the inputs are null, empty, or outside expected bounds before execution.",
                "severity": "low"
            })

        if not suggestions:
            suggestions.append({
                "title": "Add Type Annotations",
                "description": "Adding parameter and return type declarations increases code maintainability and enables better IDE tools.",
                "improvement": "Add type hints (e.g., Python types or TypeScript interfaces) to declare parameter inputs."
            })

        if not security:
            security.append({
                "issue": "None detected",
                "description": "No critical SQL injections, XSS, or hardcoded secrets were immediately found in this scope.",
                "severity": "low",
                "fix": "Always use parametrized queries and sanitize external payloads as a general practice."
            })

        if error:
            summary = f"Note: OpenAI call failed ({error}). Showing offline local audit template. " + summary

        return {
            "score": score,
            "summary": summary,
            "bugs": bugs,
            "suggestions": suggestions,
            "complexity": {
                "time_complexity": time_comp,
                "space_complexity": space_comp,
                "explanation": comp_exp
            },
            "security": security
        }

    def _generate_mock_tests(self, code: str, language: str, error: str = None) -> Dict[str, Any]:
        """Generates copyable mock unit tests."""
        framework = self._get_framework_for_lang(language)
        
        if framework == "pytest":
            tests = """# Pytest unit tests
import pytest

def test_success_case():
    # Setup standard inputs and assert correct return values
    assert True

def test_edge_case_empty():
    # Handle empty lists, zero values, or null boundaries
    with pytest.raises(Exception):
        raise ValueError("Invalid input")
"""
        elif framework == "jest":
            tests = """// Jest unit tests
describe("Code review test suite", () => {
  test("should handle success case correctly", () => {
    expect(true).toBe(true);
  });

  test("should catch boundary inputs gracefully", () => {
    expect(() => {
      throw new Error("Invalid input");
    }).toThrow();
  });
});
"""
        else:
            tests = """// JUnit/General unit tests
// Asserts execution logic matches expected outcomes
"""
        
        if error:
            tests = f"// Fallback offline mock tests (Reason: {error})\n" + tests

        return {
            "language": language,
            "test_framework": framework,
            "unit_tests": tests
        }

    def _generate_mock_explanation(self, code: str, error: str = None) -> Dict[str, Any]:
        """Generates line-by-line mock explanation."""
        lines = code.split("\n")
        line_by_line_exp = []
        for idx, line in enumerate(lines):
            line_by_line_exp.append({
                "line_number": idx + 1,
                "line_code": line,
                "explanation": "Executes logic for this code block."
            })

        purpose = "Performs mathematical calculations, variable assignments, or utility checks based on function signature."
        if error:
            purpose = f"(Offline mode - {error}) " + purpose

        return {
            "purpose": purpose,
            "variable_usage": [
                {"name": "input_param", "purpose": "Holds the incoming argument value to be processed."}
            ],
            "logic_flow": [
                "1. Receives inputs and validates type schemas.",
                "2. Enters main execution loops or conditionals.",
                "3. Computes result and returns to caller."
            ],
            "return_values": "Returns the computed values corresponding to parameters.",
            "line_by_line": line_by_line_exp
        }

    def chat_about_code(self, code: str, messages: List[Dict[str, str]]) -> str:
        """Answer questions specifically about the submitted code snippet."""
        if settings.MOCK_OPENAI or not self.client:
            last_query = messages[-1]["content"] if messages else ""
            return f"Mock AI Assistant Reply:\nI see you are asking about: '{last_query}'. This is a mock response because the backend is running in Mock Mode. Set MOCK_OPENAI=False in .env and restart to activate real chat interactions!"
        
        system_prompt = f"""
You are a helpful senior software engineer and coding mentor. 
Your task is to answer user questions specifically about the following code snippet. 
Be concise, clear, and beginner-friendly. Focus only on the provided code scope.

Code:
{code}
"""
        payload = [{"role": "system", "content": system_prompt}]
        for msg in messages:
            payload.append({"role": msg["role"], "content": msg["content"]})
            
        try:
            response = self.client.chat.completions.create(
                model=settings.OPENAI_MODEL,
                messages=payload,
                temperature=0.7
            )
            return response.choices[0].message.content
        except Exception as e:
            logger.error(f"OpenAI chat completions failed: {e}")
            return f"Error: Failed to fetch AI response ({e})."

openai_service = OpenAIService()

