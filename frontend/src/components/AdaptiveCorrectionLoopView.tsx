'use client';

import React from 'react';
import {
  ArrowDownIcon,
  ArrowPathIcon,
  LightBulbIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline';
import { CorrectionTrace } from '@/lib/api';

interface AdaptiveCorrectionLoopViewProps {
  trace?: CorrectionTrace | null;
}

const workflowSteps = [
  { step: '01', name: 'Initial Clinical Question', desc: 'Clinician or patient submits a disease management inquiry.', type: 'INPUT' },
  { step: '02', name: 'Initial Retrieval', desc: 'FAISS searches guideline knowledge base using original question.', type: 'RAG' },
  { step: '03', name: 'Initial Answer Synthesis', desc: 'LLM generates candidate clinical response grounded in top-K passages.', type: 'RAG' },
  { step: '04', name: 'Hallucination Analysis', desc: 'Atomic claim extraction parses text into propositions; consistency is scored.', type: 'DETECT' },
  { step: '05', name: 'High Risk Detection', desc: 'DBN posterior probability meets or exceeds threshold (Risk >= 0.70).', type: 'RISK' },
  { step: '06', name: 'Query Reformulation', desc: 'Unsupported claims are analyzed to extract missing entities and construct targeted search query.', type: 'CORRECT' },
  { step: '07', name: 'Targeted Re-Retrieval', desc: 'Second retrieval pass fetches evidence specifically addressing knowledge gaps.', type: 'CORRECT' },
  { step: '08', name: 'Evidence Comparison', desc: 'Initial and new evidence sets are reconciled to eliminate contradictions.', type: 'CORRECT' },
  { step: '09', name: 'Answer Correction', desc: 'LLM synthesizes revised response strictly constrained to merged evidence.', type: 'CORRECT' },
  { step: '10', name: 'Re-Verification', desc: 'Claims are re-extracted and DBN evaluates second time-slice risk (t=1).', type: 'VERIFY' },
  { step: '11', name: 'Final Verified Answer', desc: 'If re-verification confirms risk reduction, safe answer is accepted.', type: 'OUTPUT' },
];

export default function AdaptiveCorrectionLoopView({ trace }: AdaptiveCorrectionLoopViewProps) {
  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Live trace alert if available */}
      {trace && (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-rose-950/40 via-[#111827] to-emerald-950/40 border border-rose-500/50 space-y-3 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
              <span className="font-bold text-sm text-white">Live Execution Trace for Current Query</span>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="px-2.5 py-1 rounded bg-emerald-950 text-emerald-300 border border-emerald-500/40">
                Correction: {trace.correction_status}
              </span>
              <span className="px-2.5 py-1 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/40">
                Verification: {trace.verification_passed ? 'PASSED' : 'CAUTION'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-1 text-center font-mono">
            <div className="p-3 rounded-lg bg-[#111827]/90 border border-[#1e2d45]">
              <div className="text-[10px] text-gray-400 uppercase">Risk Before (t=0)</div>
              <div className="text-xl font-bold text-rose-400 mt-0.5">
                {(trace.risk_before_correction * 100).toFixed(1)}%
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#111827]/90 border border-[#1e2d45]">
              <div className="text-[10px] text-gray-400 uppercase">Risk After (t=1)</div>
              <div className="text-xl font-bold text-emerald-400 mt-0.5">
                {(trace.risk_after_correction * 100).toFixed(1)}%
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#111827]/90 border border-[#1e2d45]">
              <div className="text-[10px] text-gray-400 uppercase">Risk Reduction (Δ)</div>
              <div className="text-xl font-bold text-cyan-300 mt-0.5">
                -{(trace.risk_delta * 100).toFixed(1)}%
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Innovation Callout */}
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

      {/* Step-by-Step Remediation Sequence (Matches Image 3 & Image 4) */}
      <div className="p-6 sm:p-8 rounded-2xl bg-[#0d1526] border border-[#1e2d45] space-y-6">
        <div className="text-center space-y-1">
          <h3 className="text-xl font-bold text-white">Step-by-Step Remediation Sequence</h3>
          <p className="text-xs text-gray-400 max-w-xl mx-auto">
            Visual progression from high-risk detection through targeted query expansion to verified clinical answer delivery.
          </p>
        </div>

        <div className="space-y-2.5 max-w-4xl mx-auto pt-4">
          {workflowSteps.map((s, idx) => {
            const isRisk = s.type === 'RISK';
            const isCorrect = s.type === 'CORRECT';
            const isOutput = s.type === 'OUTPUT';

            return (
              <React.Fragment key={s.step}>
                <div
                  className={`p-4 rounded-2xl border flex items-center justify-between gap-4 transition-all shadow-md ${
                    isRisk
                      ? 'bg-rose-950/20 border-rose-500/80 text-rose-300'
                      : isCorrect
                      ? 'bg-cyan-950/20 border-cyan-500/70 text-cyan-300'
                      : isOutput
                      ? 'bg-emerald-950/20 border-emerald-500/80 text-emerald-300'
                      : 'bg-[#0d1424] border-[#1e2d45] text-gray-300 hover:border-cyan-500/40'
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="w-9 h-9 rounded-full bg-[#111827] border border-current font-mono text-xs font-bold flex items-center justify-center shrink-0 shadow-inner">
                      {s.step}
                    </span>
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-white">{s.name}</div>
                      <div className="text-xs text-gray-400 mt-0.5 truncate sm:text-wrap">{s.desc}</div>
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-mono font-bold uppercase px-3 py-1 rounded-md border shrink-0 ${
                      isRisk
                        ? 'bg-rose-950 text-rose-300 border-rose-500/60'
                        : isCorrect
                        ? 'bg-cyan-950 text-cyan-300 border-cyan-500/60'
                        : isOutput
                        ? 'bg-emerald-950 text-emerald-300 border-emerald-500/60'
                        : 'bg-[#111827] text-gray-400 border-[#1e2d45]'
                    }`}
                  >
                    {s.type}
                  </span>
                </div>

                {idx < workflowSteps.length - 1 && (
                  <div className="flex justify-end pr-10 py-0.5 text-gray-600">
                    <ArrowDownIcon className="w-3.5 h-3.5 text-gray-500" />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Correction Verification Policy (Matches Image 4) */}
      <div className="p-6 rounded-2xl bg-[#0d1526] border border-[#1e2d45] space-y-4">
        <h3 className="text-base font-bold text-white">Correction Verification Policy</h3>
        <p className="text-xs text-gray-400">
          A generated revision is NOT certified merely because the text has changed. It must pass empirical verification criteria:
        </p>

        <div className="grid sm:grid-cols-3 gap-4 text-xs font-mono">
          <div className="p-4 rounded-xl bg-[#111827] border border-emerald-500/40 space-y-1.5 shadow-md">
            <div className="text-emerald-400 font-bold uppercase tracking-wider text-xs">SUCCESS CRITERIA</div>
            <div className="text-gray-300 text-[11px] pt-1 leading-relaxed">
              Risk(t=1) &lt; 0.40 AND Unsupported Claim Ratio drops to &le; 0.15. Final output marked certified.
            </div>
          </div>
          <div className="p-4 rounded-xl bg-[#111827] border border-amber-500/40 space-y-1.5 shadow-md">
            <div className="text-amber-400 font-bold uppercase tracking-wider text-xs">PARTIAL CRITERIA</div>
            <div className="text-gray-300 text-[11px] pt-1 leading-relaxed">
              Risk(t=1) between 0.40 and 0.69. Answer delivered with clinical caution advisory notes.
            </div>
          </div>
          <div className="p-4 rounded-xl bg-[#111827] border border-rose-500/40 space-y-1.5 shadow-md">
            <div className="text-rose-400 font-bold uppercase tracking-wider text-xs">FAILED CRITERIA</div>
            <div className="text-gray-300 text-[11px] pt-1 leading-relaxed">
              Risk(t=1) &ge; 0.70 after MAX_ITERATIONS. System refuses to give ungrounded medical advice.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
