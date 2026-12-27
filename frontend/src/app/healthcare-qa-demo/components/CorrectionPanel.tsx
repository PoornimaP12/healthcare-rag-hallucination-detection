'use client';

import React from 'react';
import { ArrowPathIcon, CheckCircleIcon, XCircleIcon, SparklesIcon } from '@heroicons/react/24/outline';
import { CorrectionTrace } from '@/lib/api';

interface CorrectionPanelProps {
  trace?: CorrectionTrace | null;
}

export default function CorrectionPanel({ trace }: CorrectionPanelProps) {
  if (!trace) return null;

  const isSuccess = trace.correction_status === 'SUCCESS';
  const isPartial = trace.correction_status === 'PARTIAL';

  return (
    <div className="p-6 rounded-xl bg-[#0d1526] border border-rose-500/40 space-y-6 shadow-xl shadow-rose-950/20">
      <div className="flex items-center justify-between border-b border-[#1e2d45] pb-3">
        <div className="flex items-center gap-2 text-rose-400">
          <ArrowPathIcon className="w-5 h-5 animate-spin" />
          <h3 className="font-bold text-sm text-white">Adaptive Correction & Re-Verification Trace</h3>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`px-2.5 py-1 rounded text-xs font-bold font-mono border ${
              isSuccess
                ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
                : isPartial
                ? 'bg-amber-950/80 border-amber-500/50 text-amber-300'
                : 'bg-rose-950/80 border-rose-500/50 text-rose-300'
            }`}
          >
            Correction: {trace.correction_status}
          </span>
          <span
            className={`px-2.5 py-1 rounded text-xs font-bold font-mono border ${
              trace.verification_passed
                ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
                : 'bg-rose-950/80 border-rose-500/50 text-rose-300'
            }`}
          >
            Verification: {trace.verification_passed ? 'PASSED' : 'FAILED'}
          </span>
        </div>
      </div>

      {/* Risk Reduction Metrics */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="p-3.5 rounded-lg bg-[#111827] border border-[#1e2d45] text-center">
          <div className="text-[11px] font-mono text-gray-500 uppercase">Risk Before Correction</div>
          <div className="text-xl font-mono font-bold text-rose-400 mt-1">
            {(trace.risk_before_correction * 100).toFixed(1)}%
          </div>
        </div>
        <div className="p-3.5 rounded-lg bg-[#111827] border border-[#1e2d45] text-center">
          <div className="text-[11px] font-mono text-gray-500 uppercase">Risk After Correction</div>
          <div className="text-xl font-mono font-bold text-emerald-400 mt-1">
            {(trace.risk_after_correction * 100).toFixed(1)}%
          </div>
        </div>
        <div className="p-3.5 rounded-lg bg-[#111827] border border-[#1e2d45] text-center">
          <div className="text-[11px] font-mono text-gray-500 uppercase">Risk Reduction (Delta)</div>
          <div className="text-xl font-mono font-bold text-cyan-300 mt-1">
            -{(trace.risk_delta * 100).toFixed(1)}%
          </div>
        </div>
      </div>

      {/* Why Correction Was Triggered */}
      <div className="space-y-2">
        <h4 className="text-xs font-mono uppercase tracking-wider text-rose-300 font-semibold">
          1. Identified Weak / Unsupported Propositions
        </h4>
        <div className="space-y-1.5">
          {trace.unsupported_claims_targeted.map((c, i) => (
            <div key={i} className="p-2.5 rounded bg-[#111827] border border-rose-500/30 text-xs text-rose-200 flex items-start gap-2">
              <span className="text-rose-400">✕</span>
              <span>{c.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Reformulated Queries */}
      <div className="space-y-2">
        <h4 className="text-xs font-mono uppercase tracking-wider text-cyan-300 font-semibold">
          2. Targeted Query Reformulation for Missing Facts
        </h4>
        <div className="space-y-1.5">
          {trace.reformulated_queries.map((q, i) => (
            <div key={i} className="p-2.5 rounded bg-[#111827] border border-cyan-500/30 text-xs font-mono text-cyan-200 flex items-center gap-2">
              <span className="text-cyan-400 font-bold">Query #{i + 1}:</span>
              <span>{q}</span>
            </div>
          ))}
        </div>
      </div>

      {/* New Evidence Retrieved */}
      {trace.new_evidence_retrieved && trace.new_evidence_retrieved.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-mono uppercase tracking-wider text-gray-400">
            3. Newly Retrieved Grounding Evidence ({trace.new_evidence_retrieved.length} chunks)
          </h4>
          <div className="space-y-2">
            {trace.new_evidence_retrieved.map((ev, i) => (
              <div key={i} className="p-3 rounded bg-[#111827] border border-[#1e2d45] text-xs space-y-1">
                <div className="flex items-center justify-between text-gray-300 font-semibold">
                  <span>
                    {ev.url ? (
                      <a href={ev.url} target="_blank" rel="noopener noreferrer" className="text-cyan-300 hover:underline">
                        {ev.title}
                      </a>
                    ) : (
                      ev.title
                    )} ({ev.section})
                  </span>
                  <span className="font-mono text-cyan-300">{(ev.score * 100).toFixed(1)}% similarity</span>
                </div>
                <p className="text-gray-400 text-[11px] leading-relaxed line-clamp-2">{ev.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Comparative Answers */}
      <div className="grid md:grid-cols-2 gap-4 pt-2">
        <div className="p-4 rounded-lg bg-[#111827] border border-rose-500/30 space-y-2">
          <div className="text-xs font-mono uppercase text-rose-400 font-semibold">
            Initial Unverified Answer (High Risk)
          </div>
          <p className="text-xs text-gray-400 leading-relaxed whitespace-pre-wrap font-serif">
            {trace.original_answer}
          </p>
        </div>

        <div className="p-4 rounded-lg bg-[#111827] border border-emerald-500/30 space-y-2">
          <div className="text-xs font-mono uppercase text-emerald-400 font-semibold">
            Corrected Evidence-Grounded Answer
          </div>
          <p className="text-xs text-gray-200 leading-relaxed whitespace-pre-wrap font-serif">
            {trace.corrected_answer}
          </p>
        </div>
      </div>
    </div>
  );
}
