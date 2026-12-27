'use client';

import React, { useState } from 'react';
import { DocumentTextIcon, ChevronDownIcon, ChevronUpIcon } from '@heroicons/react/24/outline';
import { EvidenceItem } from '@/lib/api';

interface EvidencePanelProps {
  evidence: EvidenceItem[];
}

export default function EvidencePanel({ evidence }: EvidencePanelProps) {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);

  if (!evidence || evidence.length === 0) {
    return (
      <div className="p-6 rounded-xl bg-[#0d1526] border border-[#1e2d45] text-center text-gray-500 text-sm">
        No clinical evidence retrieved yet. Submit a healthcare query to run FAISS vector retrieval.
      </div>
    );
  }

  return (
    <div className="p-6 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-4">
      <div className="flex items-center justify-between border-b border-[#1e2d45] pb-3">
        <div className="flex items-center gap-2">
          <DocumentTextIcon className="w-5 h-5 text-cyan-400" />
          <h3 className="font-bold text-sm text-white">Retrieved Clinical Evidence</h3>
        </div>
        <span className="text-xs font-mono text-gray-400">
          {evidence.length} {evidence[0]?.url ? 'Passages' : 'Chunks'} Retrieved ({evidence[0]?.url ? 'Trusted Medical Web' : 'FAISS FlatIP'})
        </span>
      </div>

      <div className="space-y-3">
        {evidence.map((item, idx) => {
          const isExpanded = expandedIndex === idx;
          const scorePercent = (item.score * 100).toFixed(1);

          return (
            <div
              key={item.chunk_id || idx}
              className="rounded-lg bg-[#111827] border border-[#1e2d45] hover:border-cyan-500/30 transition-all overflow-hidden"
            >
              <button
                onClick={() => setExpandedIndex(isExpanded ? null : idx)}
                className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 focus:outline-none"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-6 h-6 rounded-full bg-cyan-950 border border-cyan-500/40 text-cyan-300 text-xs font-mono font-bold flex items-center justify-center shrink-0">
                    #{item.rank}
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold text-xs text-gray-200 truncate">
                      {item.url ? (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-cyan-300 hover:text-cyan-200 hover:underline"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {item.title}
                        </a>
                      ) : (
                        item.title
                      )} — <span className="text-cyan-400 font-normal">{item.section}</span>
                    </div>
                    <div className="text-[11px] text-gray-500 truncate font-mono">
                      {item.source} {item.published_date ? `• ${item.published_date}` : ''} • {item.chunk_id}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <div className="text-xs font-mono font-bold text-emerald-400">{scorePercent}%</div>
                    <div className="text-[9px] font-mono text-gray-500">Cosine Score</div>
                  </div>
                  {isExpanded ? (
                    <ChevronUpIcon className="w-4 h-4 text-gray-400" />
                  ) : (
                    <ChevronDownIcon className="w-4 h-4 text-gray-400" />
                  )}
                </div>
              </button>

              {isExpanded && (
                <div className="px-4 pb-4 pt-1 text-xs text-gray-300 leading-relaxed border-t border-[#1e2d45]/60 bg-[#0a0f1e]/40 font-serif">
                  <p className="whitespace-pre-wrap">{item.text}</p>
                  {item.url && (
                    <div className="mt-3 pt-2.5 border-t border-[#1e2d45]/60 flex items-center justify-between text-[11px] font-sans">
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-cyan-400 hover:text-cyan-300 hover:underline truncate max-w-md font-mono"
                      >
                        {item.url} ↗
                      </a>
                      {item.published_date && (
                        <span className="text-gray-400 shrink-0 font-mono ml-2">Verified: {item.published_date}</span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
