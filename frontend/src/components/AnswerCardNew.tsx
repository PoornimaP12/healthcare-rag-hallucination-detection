'use client';

import React from 'react';
import { DocumentCheckIcon, ShieldCheckIcon, CheckBadgeIcon } from '@heroicons/react/24/outline';
import { AskResponse } from '@/lib/api';

interface AnswerCardNewProps {
  data: AskResponse;
}

export default function AnswerCardNew({ data }: AnswerCardNewProps) {
  const consistencyPercent = (data.features.answer_evidence_consistency * 100).toFixed(1);

  return (
    <div className="p-6 rounded-xl bg-gradient-to-b from-[#0d1526] to-[#111c30] border border-cyan-500/40 space-y-6 shadow-xl shadow-cyan-950/20">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1e2d45] pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-cyan-950/80 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
            <DocumentCheckIcon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-white">Verified Clinical Answer</h3>
            <p className="text-xs text-gray-400">Grounded against authoritative clinical practice guidelines</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-xs font-mono font-medium">
            <CheckBadgeIcon className="w-4 h-4 text-emerald-400" />
            Guideline Verified
          </span>
        </div>
      </div>

      {/* Query echo */}
      <div className="p-3.5 rounded-lg bg-[#111827] border border-[#1e2d45]">
        <div className="text-[11px] font-mono text-gray-500 uppercase">Evaluated Clinical Query</div>
        <div className="text-sm font-semibold text-gray-200 mt-0.5">{data.question}</div>
      </div>

      {/* Answer Body */}
      <div className="space-y-4">
        <div className="prose prose-invert max-w-none text-sm leading-relaxed text-gray-200 whitespace-pre-wrap font-serif bg-[#0a0f1e]/60 p-5 rounded-lg border border-[#1e2d45]/70">
          {data.answer}
        </div>
      </div>

      {/* Audit Trail Summary */}
      <div className="grid sm:grid-cols-3 gap-3 pt-2 text-xs font-mono">
        <div className="p-3 rounded-lg bg-[#111827] border border-[#1e2d45]">
          <div className="text-gray-500 text-[10px]">Evidence Grounding</div>
          <div className="text-emerald-400 font-bold mt-0.5">
            {data.evidence.length} Guideline Chunks
          </div>
        </div>
        <div className="p-3 rounded-lg bg-[#111827] border border-[#1e2d45]">
          <div className="text-gray-500 text-[10px]">Semantic Consistency</div>
          <div className="text-cyan-400 font-bold mt-0.5">
            {consistencyPercent}%
          </div>
        </div>
        <div className="p-3 rounded-lg bg-[#111827] border border-[#1e2d45]">
          <div className="text-gray-500 text-[10px]">Verification Status</div>
          <div className="text-emerald-300 font-bold mt-0.5 flex items-center gap-1">
            <ShieldCheckIcon className="w-3.5 h-3.5 text-emerald-400" />
            Evidence-Aligned
          </div>
        </div>
      </div>
    </div>
  );
}
