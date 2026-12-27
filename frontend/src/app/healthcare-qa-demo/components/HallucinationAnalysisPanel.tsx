'use client';

import React from 'react';
import { SparklesIcon, CheckCircleIcon, ExclamationTriangleIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { ClinicalClaim, HallucinationFeatures } from '@/lib/api';

interface HallucinationAnalysisPanelProps {
  claims: ClinicalClaim[];
  features?: HallucinationFeatures;
}

export default function HallucinationAnalysisPanel({ claims, features }: HallucinationAnalysisPanelProps) {
  if (!features) {
    return null;
  }

  const metrics = [
    {
      label: 'Retrieval Quality',
      value: features.retrieval_quality,
      desc: 'Mean cosine similarity of retrieved guidelines in vector space',
      color: 'bg-cyan-500',
    },
    {
      label: 'Context Quality',
      value: features.context_quality,
      desc: 'Query keyword coverage and information density across evidence',
      color: 'bg-teal-500',
    },
    {
      label: 'Evidence Consistency',
      value: features.answer_evidence_consistency,
      desc: 'Semantic agreement between atomic claims and retrieved text',
      color: 'bg-emerald-500',
    },
    {
      label: 'Unsupported Claim Ratio',
      value: features.unsupported_claim_ratio,
      desc: 'Fraction of generated propositions lacking guideline grounding',
      color: 'bg-rose-500',
      inverted: true,
    },
    {
      label: 'LLM Confidence',
      value: features.llm_confidence ?? 0.85,
      desc: 'Model certainty score derived from lexical and self-reported signals',
      color: 'bg-purple-500',
    },
  ];

  return (
    <div className="p-6 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-6">
      <div className="flex items-center justify-between border-b border-[#1e2d45] pb-3">
        <div className="flex items-center gap-2">
          <SparklesIcon className="w-5 h-5 text-purple-400" />
          <h3 className="font-bold text-sm text-white">Hallucination Feature Extraction</h3>
        </div>
        <span className="text-xs font-mono text-gray-400">
          {features.num_claims} Claims • {features.num_supported_claims} Supported
        </span>
      </div>

      {/* Feature Progress Bars */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {metrics.map((m) => {
          const percent = Math.round(m.value * 100);
          return (
            <div key={m.label} className="p-3.5 rounded-lg bg-[#111827] border border-[#1e2d45] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-gray-300">{m.label}</span>
                <span className="font-mono font-bold text-cyan-300">{percent}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-gray-800 overflow-hidden">
                <div
                  className={`h-full rounded-full ${m.color} transition-all duration-500`}
                  style={{ width: `${percent}%` }}
                />
              </div>
              <p className="text-[10px] text-gray-500 leading-tight">{m.desc}</p>
            </div>
          );
        })}
      </div>

      {/* Atomic Claims Decomposition */}
      {claims && claims.length > 0 && (
        <div className="space-y-3 pt-2">
          <h4 className="text-xs font-mono uppercase tracking-wider text-gray-400">
            Atomic Clinical Claim Verification Audit
          </h4>
          <div className="space-y-2">
            {claims.map((claim) => {
              const isSupported = claim.status === 'SUPPORTED';
              const isWeak = claim.status === 'WEAKLY_SUPPORTED';
              const isUnsupported = claim.status === 'UNSUPPORTED';

              return (
                <div
                  key={claim.claim_id}
                  className="p-3 rounded-lg bg-[#111827] border border-[#1e2d45] flex items-start justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-gray-500">{claim.claim_id}</span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                          isSupported
                            ? 'bg-emerald-950/70 border border-emerald-500/40 text-emerald-300'
                            : isWeak
                            ? 'bg-amber-950/70 border border-amber-500/40 text-amber-300'
                            : 'bg-rose-950/70 border border-rose-500/40 text-rose-300'
                        }`}
                      >
                        {isSupported && <CheckCircleIcon className="w-3 h-3 text-emerald-400" />}
                        {isWeak && <ExclamationTriangleIcon className="w-3 h-3 text-amber-400" />}
                        {isUnsupported && <XCircleIcon className="w-3 h-3 text-rose-400" />}
                        {claim.status}
                      </span>
                    </div>
                    <p className="text-gray-200 font-medium leading-relaxed">{claim.text}</p>
                    {claim.matched_source && (
                      <p className="text-[10px] text-gray-500 font-mono truncate">
                        Matched: {claim.matched_source}
                      </p>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-mono font-bold text-cyan-300">
                      {(claim.support_score * 100).toFixed(1)}%
                    </div>
                    <div className="text-[9px] text-gray-500 font-mono">Similarity</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
