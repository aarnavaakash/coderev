"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { 
  Code, Play, History, Trash2, LogOut, Upload, FileCode, Check, Copy, 
  Terminal, ShieldAlert, Sparkles, Zap, Bug, FileText, RefreshCw, AlertCircle, Plus,
  MessageSquare, Send
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/services/api";
import { Review, UnitTestResponse, ExplanationResponse } from "@/types";

export default function Dashboard() {
  const { user, logout, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  
  // App state
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("python");
  const [history, setHistory] = useState<Review[]>([]);
  const [activeReview, setActiveReview] = useState<Review | null>(null);
  
  // Tabs and on-demand generation states
  const [activeTab, setActiveTab] = useState<"bugs" | "security" | "suggestions" | "complexity" | "tests" | "explain">("bugs");
  const [unitTests, setUnitTests] = useState<UnitTestResponse | null>(null);
  const [explanation, setExplanation] = useState<ExplanationResponse | null>(null);
  
  // Chat state
  const [chatMessages, setChatMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [sendingChat, setSendingChat] = useState(false);
  
  // Loading states
  const [historyLoading, setHistoryLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [generatingTests, setGeneratingTests] = useState(false);
  const [generatingExplain, setGeneratingExplain] = useState(false);
  
  // UI states
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Guard routing
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, authLoading, router]);

  // Fetch review history
  const fetchHistory = async () => {
    setHistoryLoading(true);
    try {
      const data = await apiFetch("/history");
      setHistory(data);
    } catch (err) {
      console.error("Failed to fetch history:", err);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchHistory();
    }
  }, [isAuthenticated]);

  // Clear current editor state for a new review
  const handleNewReviewClick = () => {
    setCode("");
    setActiveReview(null);
    setUnitTests(null);
    setExplanation(null);
    setChatMessages([]);
    setError("");
    setActiveTab("bugs");
  };

  // Submit code for review
  const handleAnalyze = async () => {
    if (!code.trim()) {
      setError("Please paste or upload some code first");
      return;
    }
    
    setAnalyzing(true);
    setError("");
    setActiveReview(null);
    setUnitTests(null);
    setExplanation(null);
    setChatMessages([]);
    
    try {
      const review: Review = await apiFetch("/review", {
        method: "POST",
        body: JSON.stringify({ language, code }),
      });
      setActiveReview(review);
      fetchHistory(); // Refresh history sidebar
      setActiveTab("bugs"); // Reset to bugs view
    } catch (err: any) {
      setError(err.message || "Failed to analyze code");
    } finally {
      setAnalyzing(false);
    }
  };

  // Load a review from sidebar history
  const handleLoadReview = (review: Review) => {
    setActiveReview(review);
    setCode(review.code);
    setLanguage(review.language);
    setUnitTests(null);
    setExplanation(null);
    setChatMessages([]);
    setError("");
    setActiveTab("bugs");
  };

  // Delete a review from database
  const handleDeleteReview = async (e: React.MouseEvent, reviewId: number) => {
    e.stopPropagation(); // Avoid loading the review
    if (!confirm("Are you sure you want to delete this review from history?")) return;
    
    try {
      await apiFetch(`/history/${reviewId}`, { method: "DELETE" });
      setHistory((prev) => prev.filter((r) => r.id !== reviewId));
      if (activeReview?.id === reviewId) {
        handleNewReviewClick();
      }
    } catch (err) {
      console.error("Failed to delete review:", err);
    }
  };

  // Send AI Chat Message
  const handleSendChatMessage = async (textToSend?: string) => {
    const messageText = textToSend || chatInput;
    if (!messageText.trim() || !activeReview) return;

    const userMsg = { role: "user" as const, content: messageText };
    const newMessages = [...chatMessages, userMsg];

    setChatMessages(newMessages);
    if (!textToSend) setChatInput("");
    setSendingChat(true);

    try {
      const res = await apiFetch("/chat", {
        method: "POST",
        body: JSON.stringify({
          code: activeReview.code,
          messages: newMessages,
        }),
      });
      setChatMessages([...newMessages, { role: "assistant", content: res.response }]);
    } catch (err) {
      console.error("Failed to send chat message:", err);
    } finally {
      setSendingChat(false);
    }
  };

  // Auto scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  // On-demand: Generate Unit Tests
  const handleGenerateTests = async () => {
    if (!activeReview) {
      console.log("handleGenerateTests aborted: no active review");
      return;
    }
    console.log("handleGenerateTests starting for:", activeReview.language);
    setGeneratingTests(true);
    try {
      const res: UnitTestResponse = await apiFetch("/generate-tests", {
        method: "POST",
        body: JSON.stringify({ language: activeReview.language, code: activeReview.code }),
      });
      console.log("handleGenerateTests success:", res);
      setUnitTests(res);
    } catch (err) {
      console.error("Failed to generate tests:", err);
    } finally {
      setGeneratingTests(false);
    }
  };

  // On-demand: Generate Code Explanation
  const handleExplainCode = async () => {
    if (!activeReview) {
      console.log("handleExplainCode aborted: no active review");
      return;
    }
    console.log("handleExplainCode starting");
    setGeneratingExplain(true);
    try {
      const res: ExplanationResponse = await apiFetch("/explain", {
        method: "POST",
        body: JSON.stringify({ language: activeReview.language, code: activeReview.code }),
      });
      console.log("handleExplainCode success:", res);
      setExplanation(res);
    } catch (err) {
      console.error("Failed to explain code:", err);
    } finally {
      setGeneratingExplain(false);
    }
  };

  // File Uploader logic
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Detect language from extension
    const ext = file.name.split(".").pop()?.toLowerCase();
    const extensionToLang: Record<string, string> = {
      py: "python",
      js: "javascript",
      jsx: "javascript",
      ts: "typescript",
      tsx: "typescript",
      java: "java",
      go: "go",
      cpp: "cpp",
      cc: "cpp",
      c: "c",
    };
    
    if (ext && extensionToLang[ext]) {
      setLanguage(extensionToLang[ext]);
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const fileCode = event.target?.result as string;
      setCode(fileCode || "");
    };
    reader.readAsText(file);
  };

  // Clipboard copy helper
  const handleCopyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Listen to tab switches to trigger on-demand generation
  useEffect(() => {
    console.log("Tab changed to:", activeTab, "activeReview:", !!activeReview);
    if (activeTab === "tests" && !unitTests && !generatingTests && activeReview) {
      console.log("Triggering handleGenerateTests");
      handleGenerateTests();
    }
    if (activeTab === "explain" && !explanation && !generatingExplain && activeReview) {
      console.log("Triggering handleExplainCode");
      handleExplainCode();
    }
  }, [activeTab, activeReview, unitTests, generatingTests, explanation, generatingExplain]);

  if (authLoading) {
    return (
      <div className="flex h-screen bg-slate-950 items-center justify-center">
        <div className="flex flex-col items-center space-y-3">
          <RefreshCw className="h-8 w-8 text-violet-500 animate-spin" />
          <span className="text-slate-400 text-sm">Validating session...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-950 text-slate-100">
      {/* Sidebar - History */}
      <aside className="w-80 border-r border-slate-900 bg-slate-900/30 flex flex-col justify-between shrink-0">
        <div>
          {/* Logo / Title */}
          <div className="p-4 border-b border-slate-900 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="p-1.5 rounded-lg bg-gradient-to-tr from-violet-600 to-indigo-600">
                <Code className="h-4.5 w-4.5 text-white" />
              </div>
              <span className="font-extrabold tracking-tight bg-gradient-to-r from-violet-400 to-white bg-clip-text text-transparent">
                CodeRev AI
              </span>
            </div>
            
            <button 
              onClick={handleNewReviewClick}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
              title="New Review"
            >
              <Plus className="h-4.5 w-4.5" />
            </button>
          </div>

          {/* New Review button */}
          <div className="p-3">
            <button
              onClick={handleNewReviewClick}
              className="w-full py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-xs font-semibold text-slate-300 flex items-center justify-center space-x-1.5 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create New Audit</span>
            </button>
          </div>

          {/* History List */}
          <div className="px-3 py-2">
            <div className="flex items-center space-x-1 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 px-1">
              <History className="h-3.5 w-3.5" />
              <span>Audit History</span>
            </div>
            
            <div className="overflow-y-auto max-h-[calc(100vh-220px)] space-y-1 pr-1">
              {historyLoading ? (
                <div className="text-center py-8 text-slate-500 text-xs flex items-center justify-center space-x-2">
                  <RefreshCw className="h-4 w-4 animate-spin text-violet-500" />
                  <span>Loading logs...</span>
                </div>
              ) : history.length === 0 ? (
                <div className="text-center py-8 text-slate-600 text-xs">
                  No historical reviews found.
                </div>
              ) : (
                history.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => handleLoadReview(item)}
                    className={`group w-full p-2.5 rounded-lg hover:bg-slate-800/60 border text-left cursor-pointer flex items-center justify-between transition-all ${
                      activeReview?.id === item.id
                        ? "bg-violet-950/20 border-violet-800/50 text-white"
                        : "bg-transparent border-transparent text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <div className="flex items-center space-x-2 truncate">
                      <FileCode className="h-4 w-4 shrink-0 text-slate-500" />
                      <div className="truncate">
                        <div className="text-xs font-bold truncate">
                          {item.code.trim().split("\n")[0].substring(0, 30) || "Code Snippet"}
                        </div>
                        <div className="text-[10px] text-slate-500 capitalize">
                          {item.language} • {new Date(item.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    
                    <button
                      onClick={(e) => handleDeleteReview(e, item.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-slate-700 text-slate-500 hover:text-red-400 transition-all shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* User profile / Logout */}
        <div className="p-4 border-t border-slate-900 flex items-center justify-between">
          <div className="truncate pr-2">
            <div className="text-xs font-bold text-slate-300 truncate">
              {user?.username || "Developer"}
            </div>
            <div className="text-[10px] text-slate-500 truncate">
              {user?.email || "api@coderev.com"}
            </div>
          </div>
          <button
            onClick={logout}
            className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
            title="Log Out"
          >
            <LogOut className="h-4.5 w-4.5" />
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-grow flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 border-b border-slate-900 px-6 flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
            {activeReview ? "Audit Results" : "New Code Review Code Editor"}
          </h2>
          <div className="flex items-center space-x-2">
            <span className="text-xs text-slate-500 bg-slate-900 border border-slate-800 px-2 py-1 rounded">
              Status: Ready
            </span>
          </div>
        </header>

        {/* Content columns */}
        <div className="flex-grow flex overflow-hidden">
          {/* Editor Column */}
          <div className="w-1/2 p-6 flex flex-col justify-between border-r border-slate-900 overflow-y-auto">
            <div className="flex-grow flex flex-col space-y-4">
              {/* Form controls */}
              <div className="flex items-center justify-between space-x-4">
                <div className="flex items-center space-x-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Language
                  </label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
                  >
                    <option value="python">Python</option>
                    <option value="javascript">JavaScript</option>
                    <option value="typescript">TypeScript</option>
                    <option value="java">Java</option>
                    <option value="go">Go</option>
                    <option value="cpp">C++</option>
                  </select>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs font-semibold text-slate-400 hover:text-white flex items-center space-x-1.5 transition-colors"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload File</span>
                  </button>
                </div>
              </div>

              {/* Textarea container */}
              <div className="flex-grow flex flex-col bg-slate-950 border border-slate-900 rounded-xl overflow-hidden focus-within:border-violet-800/80 relative min-h-[300px]">
                <textarea
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder={`// Paste your source code snippet here...\n\nfunction findMax(arr) {\n  let max = arr[0];\n  for (let i = 1; i < arr.length; i++) {\n    if (arr[i] > max) {\n      max = arr[i];\n    }\n  }\n  return max;\n}`}
                  className="w-full h-full p-4 bg-transparent resize-none text-xs font-mono text-slate-300 focus:outline-none focus:ring-0 leading-relaxed placeholder-slate-700"
                />
              </div>
            </div>

            {/* Error alerts and Actions */}
            <div className="mt-4 pt-4 border-t border-slate-900">
              {error && (
                <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-300 text-xs flex items-start space-x-2">
                  <AlertCircle className="h-4.5 w-4.5 text-red-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                onClick={handleAnalyze}
                disabled={analyzing || !code.trim()}
                className="w-full py-3 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-indigo-600/10 flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {analyzing ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>Running AI Audit...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-white" />
                    <span>Run AI Code Audit</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Results Column */}
          <div className="w-1/2 p-6 overflow-y-auto bg-slate-900/10 flex flex-col">
            {!activeReview ? (
              <div className="flex-grow flex flex-col items-center justify-center text-center p-8">
                <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center mb-4 text-slate-500">
                  <Sparkles className="h-8 w-8" />
                </div>
                <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-2">
                  Awaiting Code Submission
                </h3>
                <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
                  Enter your source code or upload a file, select the programming language, and run the audit to obtain comprehensive bug reports and complexity analysis.
                </p>
              </div>
            ) : (
              <div className="flex-grow flex flex-col">
                {/* Result header (Overall score & Summary) */}
                <div className="mb-6 p-4 rounded-xl bg-slate-900/50 border border-slate-850 flex items-center space-x-4">
                  <div className="relative shrink-0 flex items-center justify-center">
                    {/* Glowing Circular Radial score indicator */}
                    <div className="w-14 h-14 rounded-full border-2 border-violet-500/30 flex items-center justify-center bg-violet-600/10 shadow-lg shadow-violet-600/15">
                      <span className="text-xl font-black text-white">{activeReview.ai_review.score}</span>
                    </div>
                  </div>
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-violet-400">
                      Overall Quality Score
                    </h4>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      {activeReview.ai_review.summary}
                    </p>
                  </div>
                </div>

                {/* Tab Switcher */}
                <div className="flex border-b border-slate-900 mb-6 overflow-x-auto text-xs whitespace-nowrap scrollbar-none">
                  <button
                    onClick={() => setActiveTab("bugs")}
                    className={`pb-3 px-4 font-semibold border-b-2 transition-all ${
                      activeTab === "bugs"
                        ? "border-violet-500 text-white"
                        : "border-transparent text-slate-500 hover:text-slate-300"
                    }`}
                  >
                    <span className="flex items-center space-x-1.5">
                      <Bug className="h-3.5 w-3.5" />
                      <span>Bugs ({activeReview.ai_review.bugs.length})</span>
                    </span>
                  </button>

                  <button
                    onClick={() => setActiveTab("security")}
                    className={`pb-3 px-4 font-semibold border-b-2 transition-all ${
                      activeTab === "security"
                        ? "border-violet-500 text-white"
                        : "border-transparent text-slate-500 hover:text-slate-300"
                    }`}
                  >
                    <span className="flex items-center space-x-1.5">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      <span>Security ({activeReview.ai_review.security.length})</span>
                    </span>
                  </button>

                  <button
                    onClick={() => setActiveTab("suggestions")}
                    className={`pb-3 px-4 font-semibold border-b-2 transition-all ${
                      activeTab === "suggestions"
                        ? "border-violet-500 text-white"
                        : "border-transparent text-slate-500 hover:text-slate-300"
                    }`}
                  >
                    <span className="flex items-center space-x-1.5">
                      <Zap className="h-3.5 w-3.5" />
                      <span>Refactoring ({activeReview.ai_review.suggestions.length})</span>
                    </span>
                  </button>

                  <button
                    onClick={() => setActiveTab("complexity")}
                    className={`pb-3 px-4 font-semibold border-b-2 transition-all ${
                      activeTab === "complexity"
                        ? "border-violet-500 text-white"
                        : "border-transparent text-slate-500 hover:text-slate-300"
                    }`}
                  >
                    <span className="flex items-center space-x-1.5">
                      <Terminal className="h-3.5 w-3.5" />
                      <span>Complexity</span>
                    </span>
                  </button>

                  <button
                    onClick={() => setActiveTab("tests")}
                    className={`pb-3 px-4 font-semibold border-b-2 transition-all ${
                      activeTab === "tests"
                        ? "border-violet-500 text-white"
                        : "border-transparent text-slate-500 hover:text-slate-300"
                    }`}
                  >
                    <span className="flex items-center space-x-1.5">
                      <FileCode className="h-3.5 w-3.5" />
                      <span>Unit Tests</span>
                    </span>
                  </button>

                  <button
                    onClick={() => setActiveTab("explain")}
                    className={`pb-3 px-4 font-semibold border-b-2 transition-all ${
                      activeTab === "explain"
                        ? "border-violet-500 text-white"
                        : "border-transparent text-slate-500 hover:text-slate-300"
                    }`}
                  >
                    <span className="flex items-center space-x-1.5">
                      <FileText className="h-3.5 w-3.5" />
                      <span>Explanation</span>
                    </span>
                  </button>
                </div>

                {/* Tab content panels */}
                <div className="flex-grow">
                  {/* Bugs Panel */}
                  {activeTab === "bugs" && (
                    <div className="space-y-4">
                      {activeReview.ai_review.bugs.length === 0 ? (
                        <div className="text-center py-8 text-slate-500 text-xs">
                          No logical bugs or exceptions detected in this block.
                        </div>
                      ) : (
                        activeReview.ai_review.bugs.map((bug, i) => (
                          <div key={i} className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                            <div className="flex items-center justify-between mb-2">
                              <span className="font-bold text-xs text-white">{bug.title}</span>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                bug.severity === "high" ? "bg-red-500/10 text-red-400 border border-red-500/20" :
                                bug.severity === "medium" ? "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20" :
                                "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                              }`}>
                                {bug.severity}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono mb-2">
                              Line range: {bug.line_range}
                            </div>
                            <p className="text-xs text-slate-400 leading-relaxed">
                              {bug.description}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {/* Security Panel */}
                  {activeTab === "security" && (
                    <div className="space-y-4">
                      {activeReview.ai_review.security.length === 0 ? (
                        <div className="text-center py-8 text-slate-500 text-xs">
                          No direct security vulnerabilities found.
                        </div>
                      ) : (
                        activeReview.ai_review.security.map((sec, i) => (
                          <div key={i} className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                            <div className="flex items-center justify-between mb-2">
                              <span className="font-bold text-xs text-white">{sec.issue}</span>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                sec.severity === "high" ? "bg-red-500/10 text-red-400 border border-red-500/20" :
                                sec.severity === "medium" ? "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20" :
                                "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                              }`}>
                                {sec.severity}
                              </span>
                            </div>
                            <p className="text-xs text-slate-400 mb-3 leading-relaxed">
                              {sec.description}
                            </p>
                            <div className="p-3 bg-slate-950 border border-slate-850 rounded-lg">
                              <h5 className="text-[10px] font-extrabold uppercase tracking-widest text-violet-400 mb-1">
                                Recommended Fix
                              </h5>
                              <p className="text-[11px] text-slate-300 font-mono leading-relaxed">
                                {sec.fix}
                              </p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {/* Suggestions Panel */}
                  {activeTab === "suggestions" && (
                    <div className="space-y-4">
                      {activeReview.ai_review.suggestions.length === 0 ? (
                        <div className="text-center py-8 text-slate-500 text-xs">
                          No optimizations or cleaner alternatives needed.
                        </div>
                      ) : (
                        activeReview.ai_review.suggestions.map((sug, i) => (
                          <div key={i} className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                            <h4 className="font-bold text-xs text-white mb-1.5">{sug.title}</h4>
                            <p className="text-xs text-slate-400 mb-3 leading-relaxed">
                              {sug.description}
                            </p>
                            <div className="relative p-3 bg-slate-950 border border-slate-850 rounded-lg">
                              <h5 className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-400 mb-1">
                                Code Adjustment
                              </h5>
                              <pre className="text-[11px] text-slate-300 font-mono overflow-x-auto py-1 leading-relaxed">
                                {sug.improvement}
                              </pre>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {/* Complexity Panel */}
                  {activeTab === "complexity" && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-center">
                          <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                            Time Complexity
                          </h4>
                          <span className="text-2xl font-black text-cyan-400 font-mono">
                            {activeReview.ai_review.complexity.time_complexity}
                          </span>
                        </div>

                        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-center">
                          <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                            Space Complexity
                          </h4>
                          <span className="text-2xl font-black text-violet-400 font-mono">
                            {activeReview.ai_review.complexity.space_complexity}
                          </span>
                        </div>
                      </div>

                      <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                        <h4 className="text-xs font-bold text-white mb-2">Complexity Overview</h4>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          {activeReview.ai_review.complexity.explanation}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Unit Tests Panel */}
                  {activeTab === "tests" && (
                    <div className="space-y-4">
                      {generatingTests ? (
                        <div className="text-center py-12 text-slate-500 text-xs flex flex-col items-center justify-center space-y-2">
                          <RefreshCw className="h-6 w-6 animate-spin text-violet-500" />
                          <span>Generating Unit Tests...</span>
                        </div>
                      ) : !unitTests ? (
                        <div className="text-center py-12 text-slate-500 text-xs">
                          Initiating generation...
                        </div>
                      ) : (
                        <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden flex flex-col">
                          {/* Code header bar */}
                          <div className="px-4 py-2 border-b border-slate-900 bg-slate-900/40 flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase">
                            <span>{unitTests.test_framework} Framework</span>
                            <button
                              onClick={() => handleCopyToClipboard(unitTests.unit_tests)}
                              className="hover:text-white flex items-center space-x-1.5"
                            >
                              {copied ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                                  <span className="text-emerald-400">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  <span>Copy Code</span>
                                </>
                              )}
                            </button>
                          </div>
                          {/* Code pre */}
                          <pre className="p-4 overflow-x-auto text-[11px] font-mono text-slate-300 leading-relaxed max-h-[400px]">
                            {unitTests.unit_tests}
                          </pre>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Explanation Panel */}
                  {activeTab === "explain" && (
                    <div className="space-y-6">
                      {generatingExplain ? (
                        <div className="text-center py-12 text-slate-500 text-xs flex flex-col items-center justify-center space-y-2">
                          <RefreshCw className="h-6 w-6 animate-spin text-violet-500" />
                          <span>Assembling logic flowchart...</span>
                        </div>
                      ) : !explanation ? (
                        <div className="text-center py-12 text-slate-500 text-xs">
                          Initiating translation...
                        </div>
                      ) : (
                        <>
                          {/* Purpose */}
                          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                            <h4 className="text-xs font-bold text-white mb-2">High-level Purpose</h4>
                            <p className="text-xs text-slate-400 leading-relaxed">
                              {explanation.purpose}
                            </p>
                          </div>

                          {/* Variable scope */}
                          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                            <h4 className="text-xs font-bold text-white mb-3">Variable Roles</h4>
                            <div className="space-y-2">
                              {explanation.variable_usage.map((v, idx) => (
                                <div key={idx} className="flex items-start text-xs border-b border-slate-850 pb-2 last:border-0 last:pb-0">
                                  <span className="font-mono text-violet-400 font-bold shrink-0 w-24">
                                    {v.name}
                                  </span>
                                  <span className="text-slate-400">
                                    {v.purpose}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Execution flow */}
                          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                            <h4 className="text-xs font-bold text-white mb-3">Logical Flow</h4>
                            <ol className="list-decimal list-inside space-y-2 text-xs text-slate-400 leading-relaxed">
                              {explanation.logic_flow.map((flow, idx) => (
                                <li key={idx}>{flow}</li>
                              ))}
                            </ol>
                          </div>

                          {/* Line by line */}
                          <div>
                            <h4 className="text-xs font-bold text-white mb-3 px-1">Line-by-line Translation</h4>
                            <div className="space-y-3">
                              {explanation.line_by_line.map((line, idx) => (
                                <div key={idx} className="p-3 bg-slate-900/60 border border-slate-850 rounded-lg flex flex-col space-y-1.5">
                                  <div className="flex items-center space-x-2 text-[10px] font-bold text-slate-500">
                                    <span className="bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">
                                      Line {line.line_number}
                                    </span>
                                    <pre className="font-mono text-slate-400 overflow-x-auto text-[11px] py-0.5 truncate max-w-full">
                                      {line.line_code}
                                    </pre>
                                  </div>
                                  <p className="text-xs text-slate-300 leading-relaxed pl-1">
                                    {line.explanation}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Chat Section */}
                          <div className="mt-8 border-t border-slate-800 pt-6">
                            <h4 className="text-xs font-bold text-white mb-3 px-1 flex items-center space-x-1.5">
                              <MessageSquare className="h-4 w-4 text-violet-400" />
                              <span>AI Coding Assistant Chat</span>
                            </h4>
                            
                            {/* Messages container */}
                            <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 space-y-4 max-h-[300px] overflow-y-auto mb-4">
                              {chatMessages.length === 0 ? (
                                <div className="text-center py-6 text-slate-600 text-xs">
                                  No questions asked yet. Ask about recursion, complexity, or edge cases.
                                </div>
                              ) : (
                                chatMessages.map((msg, idx) => (
                                  <div
                                    key={idx}
                                    className={`flex flex-col max-w-[85%] ${
                                      msg.role === "user" ? "ml-auto items-end" : "mr-auto items-start"
                                    }`}
                                  >
                                    <span className="text-[9px] font-bold text-slate-500 mb-1 uppercase tracking-wider">
                                      {msg.role === "user" ? "You" : "AI Mentor"}
                                    </span>
                                    <div
                                      className={`p-3 rounded-2xl text-xs leading-relaxed ${
                                        msg.role === "user"
                                          ? "bg-violet-600 text-white rounded-tr-none"
                                          : "bg-slate-900 border border-slate-800 text-slate-200 rounded-tl-none"
                                      }`}
                                    >
                                      {msg.content}
                                    </div>
                                  </div>
                                ))
                              )}
                              {sendingChat && (
                                <div className="flex items-center space-x-2 text-xs text-slate-500 mr-auto">
                                  <RefreshCw className="h-3.5 w-3.5 animate-spin text-violet-500" />
                                  <span>AI Mentor is thinking...</span>
                                </div>
                              )}
                              <div ref={chatEndRef} />
                            </div>

                            {/* Suggested Prompts */}
                            {chatMessages.length === 0 && (
                              <div className="flex flex-wrap gap-2 mb-3 px-1">
                                <button
                                  onClick={() => handleSendChatMessage("How can I optimize this code's time complexity?")}
                                  className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-full text-[10px] text-slate-400 hover:text-white transition-colors"
                                >
                                  How can I optimize this?
                                </button>
                                <button
                                  onClick={() => handleSendChatMessage("What edge cases should I test for in this code?")}
                                  className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-full text-[10px] text-slate-400 hover:text-white transition-colors"
                                >
                                  What are the edge cases?
                                </button>
                                <button
                                  onClick={() => handleSendChatMessage("Can you explain the main logic loops or base cases?")}
                                  className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-full text-[10px] text-slate-400 hover:text-white transition-colors"
                                >
                                  Explain the code logic
                                </button>
                              </div>
                            )}

                            {/* Input Form */}
                            <div className="flex items-center space-x-2">
                              <input
                                type="text"
                                value={chatInput}
                                onChange={(e) => setChatInput(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") handleSendChatMessage();
                                }}
                                placeholder="Ask a question about this code..."
                                className="flex-grow bg-slate-950 border border-slate-900 rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-violet-500 placeholder-slate-700"
                                disabled={sendingChat}
                              />
                              <button
                                onClick={() => handleSendChatMessage()}
                                disabled={sendingChat || !chatInput.trim()}
                                className="p-2.5 bg-violet-600 hover:bg-violet-500 text-white rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                              >
                                <Send className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
