'use client';

import React from 'react';
import AppLayout from '@/components/AppLayout';
import DisclaimerBanner from '@/components/DisclaimerBanner';
import {
  ArrowPathIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ShieldCheckIcon,
  LightBulbIcon,
  DocumentMagnifyingGlassIcon,
  ArrowRightIcon,
} from '@heroicons/react/24/outline';

const workflowSteps = [
  { step: '01', name: 'Initial Clinical Question', desc: 'Clinician or patient submits a disease management inquiry.', type: 'input' },
  { step: '02', name: 'Initial Retrieval', desc: 'FAISS searches guideline knowledge base using original question.', type: 'rag' },
  { step: '03', name: 'Initial Answer Synthesis', desc: 'LLM generates candidate clinical response grounded in top-K passages.', type: 'rag' },
  { step: '04', name: 'Hallucination Analysis', desc: 'Atomic claim extraction parses text into propositions; consistency is scored.', type: 'detect' },
  { step: '05', name: 'High Risk Detection', desc: 'DBN posterior probability meets or exceeds threshold (Risk >= 0.70).', type: 'risk' },
  { step: '06', name: 'Query Reformulation', desc: 'Unsupported claims are analyzed to extract missing entities and construct targeted search query.', type: 'correct' },
  { step: '07', name: 'Targeted Re-Retrieval', desc: 'Second retrieval pass fetches evidence specifically addressing knowledge gaps.', type: 'correct' },
  { step: '08', name: 'Evidence Comparison', desc: 'Initial and new evidence sets are reconciled to eliminate contradictions.', type: 'correct' },
  { step: '09', name: 'Answer Correction', desc: 'LLM synthesizes revised response strictly constrained to merged evidence.', type: 'correct' },
  { step: '10', name: 'Re-Verification', desc: 'Claims are re-extracted and DBN evaluates second time-slice risk (t=1).', type: 'verify' },
  { step: '11', name: 'Final Verified Answer', desc: 'If re-verification confirms risk reduction, safe answer is accepted.', type: 'output' },
];

export default function AdaptiveCorrectionPage() {
  return (
    <AppLayout>
      <div className="space-y-10 py-4">
        {/* Header */}
        <div className="space-y-2 border-b border-[#1e2d45] pb-6">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-cyan-950/70 border border-cyan-500/30 text-xs text-cyan-300 font-mono">
            <ArrowPathIcon className="w-3.5 h-3.5 text-cyan-400" />
            Closed-Loop Self-Remediation
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Adaptive Closed-Loop Correction
          </h1>
          <p className="text-sm text-gray-400 max-w-3xl">
            How autonomous targeted query reformulation, evidence reconciliation, and multi-slice Bayesian re-verification
            systematically remediate clinical hallucinations without blind regeneration.
          </p>
        </div>

        <DisclaimerBanner />

        {/* Core Innovation: Why Adaptive Correction != Simple Retry */}
        <div className="p-6 rounded-2xl bg-gradient-to-r from-cyan-950/40 via-[#0d1526] to-purple-950/40 border border-cyan-500/40 space-y-4 shadow-xl">
          <div className="flex items-center gap-2 text-cyan-400">
            <LightBulbIcon className="w-6 h-6 shrink-0" />
            <h3 className="font-bold text-lg text-white">
              Why Adaptive Correction is NOT Merely &ldquo;Generating Another Answer&rdquo;
            </h3>
          </div>
          <div className="grid md:grid-cols-2 gap-6 pt-2 text-xs text-gray-300 leading-relaxed">
            <div className="p-4 rounded-xl bg-[#111827] border border-rose-500/30 space-y-2">
              <div className="text-rose-400 font-mono font-bold uppercase tracking-wider">
                Conventional Blind Re-Sampling (Retry)
              </div>
              <p>
                Standard LLM applications simply increase temperature or re-prompt the model with &ldquo;Please try again and be more accurate.&rdquo;
                Because the underlying information deficit in the retrieved context remains identical, the model hallucinates similar or alternative
                unsupported medical assertions. The error is stochastic, ungrounded, and dangerous.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#111827] border border-emerald-500/30 space-y-2">
              <div className="text-emerald-400 font-mono font-bold uppercase tracking-wider">
                Our Evidence-Grounded Adaptive Correction
              </div>
              <p>
                Our pipeline isolates the <em>exact atomic propositions</em> that lacked guideline grounding.
                It analyzes what specific clinical facts were missing, reformulates targeted search queries into FAISS,
                reconciles old and new evidence, forces constrained re-generation, and subjects the revised text
                to a rigorous <strong>second DBN verification step</strong>. Correction is only declared successful if posterior risk drops.
              </p>
            </div>
          </div>
        </div>

        {/* Step-by-Step Visual Workflow */}
        <div className="p-6 sm:p-8 rounded-2xl bg-[#0d1526] border border-[#1e2d45] space-y-6">
          <h3 className="text-lg font-bold text-white text-center">Step-by-Step Remediation Sequence</h3>
          <p className="text-xs text-gray-400 text-center max-w-xl mx-auto">
            Visual progression from high-risk detection through targeted query expansion to verified clinical answer delivery.
          </p>

          <div className="space-y-3 max-w-3xl mx-auto pt-4">
            {workflowSteps.map((s, idx) => {
              const isRisk = s.type === 'risk';
              const isCorrect = s.type === 'correct';
              const isOutput = s.type === 'output';

              return (
                <div key={s.step} className="flex items-center gap-3">
                  <div
                    className={`flex-1 p-3.5 rounded-xl border flex items-center justify-between gap-4 transition-all ${
                      isRisk
                        ? 'bg-rose-950/30 border-rose-500/50 text-rose-300'
                        : isCorrect
                        ? 'bg-cyan-950/30 border-cyan-500/40 text-cyan-300'
                        : isOutput
                        ? 'bg-emerald-950/30 border-emerald-500/50 text-emerald-300'
                        : 'bg-[#111827] border-[#1e2d45] text-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-lg bg-[#0a0f1e] border border-current font-mono text-xs font-bold flex items-center justify-center shrink-0">
                        {s.step}
                      </span>
                      <div>
                        <div className="font-bold text-xs">{s.name}</div>
                        <div className="text-[11px] text-gray-400 mt-0.5">{s.desc}</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#0a0f1e] border border-current/30 shrink-0">
                      {s.type}
                    </span>
                  </div>

                  {idx < workflowSteps.length - 1 && (
                    <div className="hidden sm:flex justify-center items-center text-gray-600">
                      <ArrowRightIcon className="w-4 h-4 rotate-90" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Verification Rules Table */}
        <div className="p-6 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-4">
          <h3 className="text-base font-bold text-white">Correction Verification Policy</h3>
          <p className="text-xs text-gray-400">
            A generated revision is NOT certified merely because the text has changed. It must pass empirical verification criteria:
          </p>

          <div className="grid sm:grid-cols-3 gap-4 text-xs font-mono">
            <div className="p-4 rounded-lg bg-[#111827] border border-emerald-500/30 space-y-1">
              <div className="text-emerald-400 font-bold uppercase">SUCCESS Criteria</div>
              <div className="text-gray-300 text-[11px] pt-1 leading-relaxed">
                Risk(t=1) &lt; 0.40 AND Unsupported Claim Ratio drops to &le; 0.15. Final output marked certified.
              </div>
            </div>
            <div className="p-4 rounded-lg bg-[#111827] border border-amber-500/30 space-y-1">
              <div className="text-amber-400 font-bold uppercase">PARTIAL Criteria</div>
              <div className="text-gray-300 text-[11px] pt-1 leading-relaxed">
                Risk(t=1) between 0.40 and 0.69. Answer delivered with clinical caution advisory notes.
              </div>
            </div>
            <div className="p-4 rounded-lg bg-[#111827] border border-rose-500/30 space-y-1">
              <div className="text-rose-400 font-bold uppercase">FAILED Criteria</div>
              <div className="text-gray-300 text-[11px] pt-1 leading-relaxed">
                Risk(t=1) &ge; 0.70 after MAX_ITERATIONS. System refuses to give ungrounded medical advice.
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
