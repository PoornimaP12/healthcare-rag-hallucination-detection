'use client';

import React, { useState } from 'react';
import AppLayout from '@/components/AppLayout';
import DisclaimerBanner from '@/components/DisclaimerBanner';
import QuestionInput from './components/QuestionInput';
import PipelineStepper from './components/PipelineStepper';
import EvidencePanel from './components/EvidencePanel';
import HallucinationAnalysisPanel from './components/HallucinationAnalysisPanel';
import DBNPanel from './components/DBNPanel';
import DecisionPanel from './components/DecisionPanel';
import CorrectionPanel from './components/CorrectionPanel';
import AnswerCard from './components/AnswerCard';
import { api, AskResponse } from '@/lib/api';
import { ShieldCheckIcon, ExclamationCircleIcon, ArrowPathIcon } from '@heroicons/react/24/outline';

export default function HealthcareQADemoPage() {
  const [response, setResponse] = useState<AskResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleAsk = async (question: string, forceCorrection: boolean) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.ask(question, forceCorrection);
      setResponse(res);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'An unexpected error occurred while communicating with the backend.';
      setError(msg);
      setResponse(null);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-8 py-4">
        {/* Header section */}
        <div className="space-y-2 border-b border-[#1e2d45] pb-6">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-cyan-950/70 border border-cyan-500/30 text-xs text-cyan-300 font-mono">
            <ShieldCheckIcon className="w-3.5 h-3.5 text-cyan-400" />
            Live Clinical Inference Engine
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Healthcare Question Answering Demo
          </h1>
          <p className="text-sm text-gray-400 max-w-3xl">
            Ask complex clinical questions to experience the complete evidence-grounded RAG pipeline.
            Every generated response undergoes atomic claim decomposition, semantic consistency verification,
            Dynamic Bayesian Network risk inference, and adaptive closed-loop re-retrieval when risks are detected.
          </p>
        </div>

        {/* Prominent Medical Disclaimer */}
        <DisclaimerBanner />

        {/* User Query Input */}
        <QuestionInput onAsk={handleAsk} isLoading={isLoading} />

        {/* Live Execution Stepper */}
        <PipelineStepper steps={response?.pipeline_status} isLoading={isLoading} />

        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-500/40 flex items-start gap-3 text-rose-300 text-sm">
            <ExclamationCircleIcon className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-bold">Backend Communication Error</div>
              <p className="text-xs text-rose-200/90 leading-relaxed">{error}</p>
              <p className="text-[11px] text-gray-400 font-mono pt-1">
                Ensure the FastAPI backend is running at <code className="text-cyan-300">http://localhost:8000</code>.
                Execute <code className="text-cyan-300">start_backend.bat</code> or run <code className="text-cyan-300">uvicorn app:app --reload --port 8000</code> from <code className="text-cyan-300">backend/</code>.
              </p>
            </div>
          </div>
        )}

        {/* Loading State Skeleton */}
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

        {/* Results Sections */}
        {response && (
          <div className="space-y-8 animate-fadeIn">
            {/* Final Answer Presentation */}
            <AnswerCard data={response} />

            {/* If Adaptive Correction was triggered, show full audit trace */}
            {response.correction_triggered && (
              <CorrectionPanel trace={response.verification} />
            )}

            {/* Core Panels Grid: Left (Evidence & Hallucination Features), Right (DBN & Decision Engine) */}
            <div className="grid lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Evidence & Features (7 cols) */}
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
    </AppLayout>
  );
}
