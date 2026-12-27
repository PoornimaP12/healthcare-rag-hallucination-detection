'use client';

import React, { useState } from 'react';
import DisclaimerBanner from '@/components/DisclaimerBanner';
import { VoiceInput, VoiceOutput } from '@/components/VoiceAssistant';
import EvidencePanel from '@/app/healthcare-qa-demo/components/EvidencePanel';
import HallucinationAnalysisPanel from '@/app/healthcare-qa-demo/components/HallucinationAnalysisPanel';
import DBNPanel from '@/app/healthcare-qa-demo/components/DBNPanel';
import DecisionPanel from '@/app/healthcare-qa-demo/components/DecisionPanel';
import CorrectionPanel from '@/app/healthcare-qa-demo/components/CorrectionPanel';
import RiskBadge from '@/components/RiskBadge';
import { api, AskResponse, PipelineStatusItem } from '@/lib/api';
import {
  ShieldCheckIcon,
  ExclamationCircleIcon,
  ArrowPathIcon,
  SparklesIcon,
  DocumentCheckIcon,
  CheckCircleIcon,
  MinusCircleIcon,
  MagnifyingGlassIcon,
  CheckBadgeIcon,
} from '@heroicons/react/24/outline';

const exampleQuestions = [
  'What are common symptoms of diabetes?',
  'What are common causes of hypertension?',
  'How is asthma generally managed?',
  'How can iron deficiency anemia be prevented?',
  'What are cardinal symptoms and clinical warning signs of heart failure?',
];

export default function RestoredHealthcareQAView() {
  const [query, setQuery] = useState('');
  const [forceCorrection, setForceCorrection] = useState(false);
  const [response, setResponse] = useState<AskResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleAsk = async (questionToAsk: string, forceCorr: boolean = forceCorrection) => {
    if (!questionToAsk.trim() || isLoading) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.ask(questionToAsk.trim(), forceCorr);
      setResponse(res);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred while communicating with the backend.';
      setError(msg);
      setResponse(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVoiceTranscript = (transcript: string) => {
    setQuery(transcript);
  };

  const currentSteps: PipelineStatusItem[] = response?.pipeline_status || [
    { step: 1, name: 'User Question', status: 'completed', detail: 'Clinical question validated' },
    { step: 2, name: 'Retrieve (FAISS)', status: 'completed', detail: 'Dense cosine vector retrieval' },
    { step: 3, name: 'Generate Answer', status: 'completed', detail: 'Clinical LLM context synthesis' },
    { step: 4, name: 'Extract Claims', status: 'completed', detail: 'Atomic proposition decomposition' },
    { step: 5, name: 'DBN Risk Model', status: 'completed', detail: '2-TBN forward filtering' },
    { step: 6, name: 'Decision Engine', status: 'completed', detail: 'Threshold policy evaluation' },
    { step: 7, name: 'Adaptive Correct', status: 'skipped', detail: 'Triggered if posterior risk >= 0.70' },
    { step: 8, name: 'Re-Retrieve', status: 'skipped', detail: 'Targeted missing evidence fetch' },
    { step: 9, name: 'Re-Verify', status: 'skipped', detail: 'Second time-slice DBN validation' },
    { step: 10, name: 'Final Verified Output', status: 'completed', detail: 'Grounded response delivery' },
  ];

  return (
    <div className="space-y-8 py-4 animate-fadeIn">
      {/* Header */}
      <div className="space-y-2 border-b border-[#1e2d45] pb-6">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-cyan-950/70 border border-cyan-500/30 text-xs text-cyan-300 font-mono">
          <ShieldCheckIcon className="w-3.5 h-3.5 text-cyan-400" />
          Live Clinical Inference & Probabilistic Risk Engine
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">
          Healthcare Question Answering Demo
        </h1>
        <p className="text-sm text-gray-400 max-w-3xl">
          Submit clinical questions to experience the complete evidence-grounded RAG pipeline with atomic claim
          decomposition, 2-Time-Slice Dynamic Bayesian Network risk inference, and adaptive closed-loop correction.
        </p>
      </div>

      <DisclaimerBanner />

      {/* Query Input with Voice Assistance */}
      <div className="p-6 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk(query);
          }}
          className="space-y-3"
        >
          <div className="relative flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ask a healthcare question or click Voice Input to speak..."
                className="w-full bg-[#111827] border border-[#1e2d45] focus:border-cyan-500 rounded-lg px-4 py-3.5 pl-11 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 transition-all font-sans"
                disabled={isLoading}
              />
              <MagnifyingGlassIcon className="w-5 h-5 text-gray-500 absolute left-3.5 top-3.5" />
            </div>

            {/* Voice Input Microphone Button */}
            <VoiceInput onTranscriptReady={handleVoiceTranscript} disabled={isLoading} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {/* Adaptive Correction Mode toggle */}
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
                  <span>Executing Pipeline...</span>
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

        {/* Suggested clinical inquiries */}
        <div className="space-y-2 pt-2 border-t border-[#1e2d45]/70">
          <div className="text-[11px] font-mono text-gray-500 uppercase tracking-wider">
            Suggested Clinical Inquiries
          </div>
          <div className="flex flex-wrap gap-2">
            {exampleQuestions.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => {
                  setQuery(q);
                  handleAsk(q);
                }}
                disabled={isLoading}
                className="text-xs px-3 py-1.5 rounded-md bg-[#111827] hover:bg-[#1a2235] border border-[#1e2d45] hover:border-cyan-500/40 text-gray-300 hover:text-cyan-300 transition-all text-left"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 10-STAGE END-TO-END PIPELINE WORKFLOW */}
      <div className="p-5 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400">
            End-to-End Pipeline Execution Stages (10 Stages)
          </h3>
          {isLoading && (
            <span className="flex items-center gap-1.5 text-xs text-cyan-300 font-mono">
              <ArrowPathIcon className="w-3.5 h-3.5 animate-spin" />
              Running multi-stage pipeline...
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-10 gap-2 pt-1">
          {currentSteps.map((s, idx) => {
            const isDone = s.status === 'completed';
            const isSkipped = s.status === 'skipped';
            const inProgress = s.status === 'in_progress';

            return (
              <div
                key={s.step || idx}
                className={`p-2.5 rounded-lg border text-center transition-all ${
                  isDone
                    ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
                    : inProgress
                    ? 'bg-cyan-950/40 border-cyan-500/50 text-cyan-300 animate-pulse'
                    : isSkipped
                    ? 'bg-[#111827]/60 border-[#1e2d45] text-gray-500'
                    : 'bg-[#111827] border-[#1e2d45] text-gray-400'
                }`}
              >
                <div className="flex items-center justify-center mb-1">
                  {isDone ? (
                    <CheckCircleIcon className="w-4 h-4 text-emerald-400" />
                  ) : inProgress ? (
                    <ArrowPathIcon className="w-4 h-4 text-cyan-400 animate-spin" />
                  ) : isSkipped ? (
                    <MinusCircleIcon className="w-4 h-4 text-gray-600" />
                  ) : (
                    <span className="w-4 h-4 rounded-full border border-gray-600 text-[10px] flex items-center justify-center font-mono">
                      {s.step || idx + 1}
                    </span>
                  )}
                </div>
                <div className="text-[11px] font-medium truncate">{s.name}</div>
                <div className="text-[9px] font-mono opacity-75 mt-0.5 capitalize truncate">
                  {s.status.replace('_', ' ')}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Backend Error Alert */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-500/40 flex items-start gap-3 text-rose-300 text-sm">
          <ExclamationCircleIcon className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold">Backend Communication Error</div>
            <p className="text-xs text-rose-200/90 leading-relaxed">{error}</p>
            <p className="text-[11px] text-gray-400 font-mono pt-1">
              Ensure FastAPI backend is running at <code className="text-cyan-300">http://localhost:8000</code>.
            </p>
          </div>
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoading && !response && (
        <div className="p-12 rounded-xl bg-[#0d1526] border border-[#1e2d45] text-center space-y-4">
          <ArrowPathIcon className="w-10 h-10 text-cyan-400 animate-spin mx-auto" />
          <div className="space-y-1">
            <h4 className="text-base font-bold text-white">Running Multi-Stage Clinical RAG Pipeline</h4>
            <p className="text-xs text-gray-400 max-w-md mx-auto">
              Vectorizing query, retrieving evidence chunks from FAISS, synthesizing grounded response,
              evaluating claim consistency, and computing DBN posterior risk...
            </p>
          </div>
        </div>
      )}

      {/* RESULTS DISPLAY */}
      {response && (
        <div className="space-y-8 animate-fadeIn">
          {/* FINAL VERIFIED OUTPUT STAGE */}
          <div className="p-6 rounded-xl bg-gradient-to-b from-[#0d1526] to-[#111c30] border border-cyan-500/40 space-y-6 shadow-xl shadow-cyan-950/20">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1e2d45] pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-cyan-950/80 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
                  <DocumentCheckIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-white">Final Verified Clinical Answer</h3>
                  <p className="text-xs text-gray-400">Grounded against authoritative clinical guidelines</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {/* Voice Output (SpeechSynthesis Listen Control) */}
                <VoiceOutput textToRead={response.answer} />

                <RiskBadge level={response.risk_level} probability={response.risk_probability} size="md" />
                <span className="text-xs font-mono px-2.5 py-1 rounded bg-[#111827] border border-[#1e2d45] text-cyan-300 font-bold">
                  {response.decision}
                </span>
              </div>
            </div>

            {/* Evaluated Query */}
            <div className="p-3.5 rounded-lg bg-[#111827] border border-[#1e2d45]">
              <div className="text-[11px] font-mono text-gray-500 uppercase">Evaluated Clinical Query</div>
              <div className="text-sm font-semibold text-gray-200 mt-0.5">{response.question}</div>
            </div>

            {/* Answer Text Body */}
            <div className="space-y-4">
              <div className="prose prose-invert max-w-none text-sm leading-relaxed text-gray-200 whitespace-pre-wrap font-serif bg-[#0a0f1e]/60 p-5 rounded-lg border border-[#1e2d45]/70">
                {response.answer}
              </div>
            </div>

            {/* Audit Trail Summary Metrics */}
            <div className="grid sm:grid-cols-4 gap-3 pt-2 text-xs font-mono">
              <div className="p-3 rounded-lg bg-[#111827] border border-[#1e2d45]">
                <div className="text-gray-500 text-[10px]">Evidence Grounding</div>
                <div className="text-emerald-400 font-bold mt-0.5">
                  {response.evidence.length} Guideline Chunks
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#111827] border border-[#1e2d45]">
                <div className="text-gray-500 text-[10px]">Semantic Consistency</div>
                <div className="text-cyan-400 font-bold mt-0.5">
                  {(response.features.answer_evidence_consistency * 100).toFixed(1)}%
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#111827] border border-[#1e2d45]">
                <div className="text-gray-500 text-[10px]">Posterior DBN Risk</div>
                <div className="text-purple-300 font-bold mt-0.5">
                  {(response.risk_probability * 100).toFixed(1)}% ({response.risk_level})
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#111827] border border-[#1e2d45]">
                <div className="text-gray-500 text-[10px]">Adaptive Correction</div>
                <div className={`font-bold mt-0.5 ${response.correction_triggered ? 'text-amber-400' : 'text-gray-400'}`}>
                  {response.correction_triggered ? 'Triggered & Verified' : 'Not Required'}
                </div>
              </div>
            </div>
          </div>

          {/* ADAPTIVE CORRECTION PANEL (If triggered) */}
          {response.correction_triggered && response.verification && (
            <CorrectionPanel trace={response.verification} />
          )}

          {/* TWO-COLUMN ANALYTICS GRID */}
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Evidence & Claim Analysis (7 cols) */}
            <div className="lg:col-span-7 space-y-6">
              <EvidencePanel evidence={response.evidence} />
              <HallucinationAnalysisPanel
                claims={response.claims}
                features={response.features}
              />
            </div>

            {/* Right Column: DBN Risk & Decision Engine (5 cols) */}
            <div className="lg:col-span-5 space-y-6">
              <DBNPanel dbn={response.dbn} />
              <DecisionPanel
                decision={response.decision}
                riskProbability={response.risk_probability}
                correctionTriggered={response.correction_triggered}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
