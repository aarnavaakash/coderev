"use client";

import Link from "next/link";
import { ArrowRight, Code, ShieldAlert, Sparkles, Zap, Bug, FileText } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function Home() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-950 text-slate-100 flex flex-col justify-between">
      {/* Background Ambient Glows */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] rounded-full bg-violet-600/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-blue-600/10 blur-[150px] pointer-events-none" />

      {/* Header / Navbar */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="p-2 rounded-lg bg-gradient-to-tr from-violet-600 to-indigo-600">
              <Code className="h-5 w-5 text-white" />
            </div>
            <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-violet-400 via-indigo-200 to-white bg-clip-text text-transparent">
              CodeRev AI
            </span>
          </div>

          <nav className="flex items-center space-x-4">
            {isAuthenticated ? (
              <Link
                href="/dashboard"
                className="px-4 py-2 text-sm font-medium bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-lg hover:from-violet-500 hover:to-indigo-500 transition-all duration-200 shadow-lg shadow-indigo-500/20 flex items-center"
              >
                Go to Dashboard
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link href="/login" className="text-sm font-medium text-slate-300 hover:text-white transition-colors">
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="px-4 py-2 text-sm font-medium bg-violet-600 text-white rounded-lg hover:bg-violet-500 transition-all duration-200 shadow-md shadow-violet-600/10"
                >
                  Sign up
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-grow flex flex-col items-center justify-center text-center px-4 sm:px-6 lg:px-8 pt-12 pb-16 max-w-5xl mx-auto relative z-10">
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full border border-violet-500/30 bg-violet-500/5 text-violet-300 text-xs font-semibold uppercase tracking-wider mb-6 animate-pulse">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Powered by Advanced Large Language Models</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white mb-6 leading-tight">
          Supercharge Your Code Quality with{" "}
          <span className="bg-gradient-to-r from-violet-400 via-indigo-300 to-cyan-300 bg-clip-text text-transparent">
            AI-Powered Reviews
          </span>
        </h1>

        <p className="text-lg sm:text-xl text-slate-400 max-w-3xl mb-8 leading-relaxed">
          Paste code snippets or upload files to detect critical bugs, review security leaks, analyze complexity, and generate unit tests instantly. Designed like a true SaaS but simple to use.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-4 mb-16">
          <Link
            href="/dashboard"
            className="w-full sm:w-auto px-8 py-4 text-base font-semibold bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-xl hover:from-violet-500 hover:to-indigo-500 transition-all duration-200 shadow-xl shadow-indigo-600/30 flex items-center justify-center group"
          >
            Start Analyzing Code
            <ArrowRight className="ml-2 h-5 w-5 transform group-hover:translate-x-1 transition-transform" />
          </Link>
          <a
            href="#features"
            className="w-full sm:w-auto px-8 py-4 text-base font-semibold bg-slate-900 border border-slate-800 text-slate-300 rounded-xl hover:bg-slate-800 hover:text-white transition-colors duration-200"
          >
            Learn More
          </a>
        </div>

        {/* Feature Grid */}
        <section id="features" className="w-full grid grid-cols-1 md:grid-cols-3 gap-6 pt-8">
          <div className="p-6 rounded-2xl border border-slate-800/80 bg-slate-900/40 backdrop-blur-sm text-left hover:border-violet-500/30 transition-all duration-300">
            <div className="w-12 h-12 rounded-xl bg-red-500/10 flex items-center justify-center text-red-400 mb-4 border border-red-500/20">
              <Bug className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Bug & Logic Audit</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Detect logic traps, syntax exceptions, null pointers, and corner cases before committing.
            </p>
          </div>

          <div className="p-6 rounded-2xl border border-slate-800/80 bg-slate-900/40 backdrop-blur-sm text-left hover:border-indigo-500/30 transition-all duration-300">
            <div className="w-12 h-12 rounded-xl bg-yellow-500/10 flex items-center justify-center text-yellow-400 mb-4 border border-yellow-500/20">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Vulnerability Scanner</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Scan for SQL injection, cross-site scripting (XSS), leaks, and hardcoded API secrets.
            </p>
          </div>

          <div className="p-6 rounded-2xl border border-slate-800/80 bg-slate-900/40 backdrop-blur-sm text-left hover:border-cyan-500/30 transition-all duration-300">
            <div className="w-12 h-12 rounded-xl bg-cyan-500/10 flex items-center justify-center text-cyan-400 mb-4 border border-cyan-500/20">
              <Zap className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Complexity & Performance</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Get direct Time and Space complexity evaluation (O(n), O(log n)) with refactoring suggestions.
            </p>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 py-8 bg-slate-950 text-center text-slate-500 text-xs sm:text-sm">
        <p>© {new Date().getFullYear()} CodeRev AI. Created for smart developers and students alike.</p>
      </footer>
    </div>
  );
}
