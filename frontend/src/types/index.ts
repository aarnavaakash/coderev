export interface User {
  id: number;
  username: string;
  email: string;
  created_at: string;
}

export interface BugItem {
  title: string;
  line_range: string;
  description: string;
  severity: 'low' | 'medium' | 'high';
}

export interface SuggestionItem {
  title: string;
  description: string;
  improvement: string;
}

export interface ComplexityInfo {
  time_complexity: string;
  space_complexity: string;
  explanation: string;
}

export interface SecurityItem {
  issue: string;
  description: string;
  severity: 'low' | 'medium' | 'high';
  fix: string;
}

export interface AIReviewDetails {
  score: number;
  summary: string;
  bugs: BugItem[];
  suggestions: SuggestionItem[];
  complexity: ComplexityInfo;
  security: SecurityItem[];
}

export interface Review {
  id: number;
  user_id: number;
  language: string;
  code: string;
  ai_review: AIReviewDetails;
  created_at: string;
}

export interface VariableUsage {
  name: string;
  purpose: string;
}

export interface LineExplanation {
  line_number: number;
  line_code: string;
  explanation: string;
}

export interface ExplanationResponse {
  purpose: string;
  variable_usage: VariableUsage[];
  logic_flow: string[];
  return_values: string;
  line_by_line: LineExplanation[];
}

export interface UnitTestResponse {
  language: string;
  test_framework: string;
  unit_tests: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  code: string;
  messages: ChatMessage[];
}

export interface ChatResponse {
  response: string;
}
