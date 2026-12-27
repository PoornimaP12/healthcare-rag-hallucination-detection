'use client';

import React, { useState } from 'react';
import { MagnifyingGlassIcon, SparklesIcon, ArrowPathIcon } from '@heroicons/react/24/outline';

interface QuestionInputProps {
  onAsk: (question: string, forceCorrection: boolean) => void;
  isLoading: boolean;
}

const exampleQuestions = [
  'What are common symptoms of diabetes?',
  'What are common causes of hypertension?',
  'How is asthma generally managed?',
  'How can iron deficiency anemia be prevented?',
  'What are cardinal symptoms and clinical warning signs of heart failure?',
];

export default function QuestionInput({ onAsk, isLoading }: QuestionInputProps) {
  const [query, setQuery] = useState('');
  const [forceCorrection, setForceCorrection] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || isLoading) return;
    onAsk(query.trim(), forceCorrection);
  };

  const handleSelectExample = (example: string) => {
    setQuery(example);
    onAsk(example, forceCorrection);
  };

  return (
    <div className="p-6 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-4">
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="relative">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask a healthcare question (e.g., 'What are common symptoms of diabetes?')..."
            className="w-full bg-[#111827] border border-[#1e2d45] focus:border-cyan-500 rounded-lg px-4 py-3.5 pl-11 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 transition-all font-sans"
            disabled={isLoading}
          />
          <MagnifyingGlassIcon className="w-5 h-5 text-gray-500 absolute left-3.5 top-3.5" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {/* Correction Mode toggle */}
          <label className="flex items-center gap-2 cursor-pointer text-xs text-gray-400 select-none hover:text-gray-300">
            <input
              type="checkbox"
              checked={forceCorrection}
              onChange={(e) => setForceCorrection(e.target.checked)}
              className="rounded bg-[#111827] border-[#1e2d45] text-cyan-500 focus:ring-0 w-3.5 h-3.5"
            />
            <span>Test Adaptive Correction Loop (Simulate high-risk re-verification)</span>
          </label>

          <button
            type="submit"
            disabled={isLoading || !query.trim()}
            className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold shadow-md shadow-cyan-500/20 transition-all flex items-center gap-2"
          >
            {isLoading ? (
              <>
                <ArrowPathIcon className="w-4 h-4 animate-spin" />
                <span>Processing Pipeline...</span>
              </>
            ) : (
              <>
                <SparklesIcon className="w-4 h-4" />
                <span>Submit Clinical Query</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Suggested clinical questions */}
      <div className="space-y-2 pt-2 border-t border-[#1e2d45]/70">
        <div className="text-[11px] font-mono text-gray-500 uppercase tracking-wider">
          Suggested Clinical Inquiries
        </div>
        <div className="flex flex-wrap gap-2">
          {exampleQuestions.map((q) => (
            <button
              key={q}
              onClick={() => handleSelectExample(q)}
              disabled={isLoading}
              className="text-xs px-3 py-1.5 rounded-md bg-[#111827] hover:bg-[#1a2235] border border-[#1e2d45] hover:border-cyan-500/40 text-gray-300 hover:text-cyan-300 transition-all text-left"
            >
              {q}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
