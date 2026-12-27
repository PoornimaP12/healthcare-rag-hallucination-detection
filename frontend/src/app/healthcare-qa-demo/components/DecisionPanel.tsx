'use client';

import React from 'react';
import { ShieldCheckIcon, ExclamationTriangleIcon, ArrowPathIcon } from '@heroicons/react/24/solid';

interface DecisionPanelProps {
  decision: string;
  riskProbability: number;
  correctionTriggered: boolean;
}

export default function DecisionPanel({ decision, riskProbability, correctionTriggered }: DecisionPanelProps) {
  const isAccept = decision === 'ACCEPT' || decision === 'ACCEPTED_AFTER_CORRECTION';
  const isCaution = decision === 'ACCEPT_WITH_CAUTION' || decision === 'CAUTION_REMAINING_RISK';
  const isInsufficient = decision === 'EVIDENCE_INSUFFICIENT' || decision === 'RETRIEVAL_FAILURE_ESCALATE';
  const isCorrection = decision === 'CORRECT' || correctionTriggered;

  return (
    <div className="p-6 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-4">
      <div className="flex items-center justify-between border-b border-[#1e2d45] pb-3">
        <h3 className="font-bold text-sm text-white">Clinical Decision Engine</h3>
        <span className="text-xs font-mono text-gray-400">Policy Evaluation</span>
      </div>

      <div
        className={`p-4 rounded-xl border flex items-center justify-between gap-4 ${
          isAccept
            ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
            : isCaution
            ? 'bg-amber-950/30 border-amber-500/40 text-amber-300'
            : isInsufficient
            ? 'bg-cyan-950/30 border-cyan-500/40 text-cyan-300'
            : 'bg-rose-950/30 border-rose-500/40 text-rose-300'
        }`}
      >
        <div className="flex items-center gap-3">
          {isAccept ? (
            <ShieldCheckIcon className="w-8 h-8 text-emerald-400 shrink-0" />
          ) : isCaution ? (
            <ExclamationTriangleIcon className="w-8 h-8 text-amber-400 shrink-0" />
          ) : isInsufficient ? (
            <ShieldCheckIcon className="w-8 h-8 text-cyan-400 shrink-0" />
          ) : (
            <ArrowPathIcon className="w-8 h-8 text-rose-400 shrink-0 animate-spin" />
          )}

          <div>
            <div className="font-mono text-xs uppercase tracking-wider font-bold">
              Outcome: {decision.replace(/_/g, ' ')}
            </div>
            <p className="text-xs text-gray-300 mt-0.5">
              {isAccept
                ? 'Clinical claims are strongly grounded in guideline evidence. Risk satisfies strict safety thresholds.'
                : isCaution
                ? 'Moderate hallucination risk detected. Response delivered with guideline advisory notes.'
                : isInsufficient
                ? 'Approved medical sources do not contain qualifying clinical evidence. Speculative generation withheld to protect patient safety.'
                : 'High hallucination risk detected. Closed-loop adaptive correction automatically triggered.'}
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className="text-sm font-mono font-bold">{(riskProbability * 100).toFixed(1)}%</div>
          <div className="text-[10px] font-mono opacity-80">Risk Score</div>
        </div>
      </div>
    </div>
  );
}
