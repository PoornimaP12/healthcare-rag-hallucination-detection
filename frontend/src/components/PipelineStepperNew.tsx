'use client';

import React from 'react';
import { CheckCircleIcon, ArrowPathIcon } from '@heroicons/react/24/solid';

interface PipelineStepperNewProps {
  isLoading: boolean;
  hasResult: boolean;
}

const pipelineStages = [
  { step: 1, name: 'Query Received', detail: 'Clinical question validated' },
  { step: 2, name: 'Evidence Retrieval', detail: 'FAISS FlatIP vector search' },
  { step: 3, name: 'Context Synthesis', detail: 'Evidence-grounded generation' },
  { step: 4, name: 'Claim Consistency', detail: 'Atomic proposition audit' },
  { step: 5, name: 'Verified Answer', detail: 'Guideline-grounded output' },
];

export default function PipelineStepperNew({ isLoading, hasResult }: PipelineStepperNewProps) {
  return (
    <div className="p-5 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400">
          Clinical Pipeline Execution Stages
        </h3>
        {isLoading && (
          <span className="flex items-center gap-1.5 text-xs text-cyan-300 font-mono">
            <ArrowPathIcon className="w-3.5 h-3.5 animate-spin" />
            Executing pipeline...
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 pt-1">
        {pipelineStages.map((stage) => {
          const isDone = hasResult && !isLoading;
          const inProgress = isLoading;

          return (
            <div
              key={stage.step}
              className={`p-3 rounded-lg border text-center transition-all ${
                isDone
                  ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
                  : inProgress
                  ? 'bg-cyan-950/40 border-cyan-500/50 text-cyan-300 animate-pulse'
                  : 'bg-[#111827] border-[#1e2d45] text-gray-400'
              }`}
            >
              <div className="flex items-center justify-center mb-1">
                {isDone ? (
                  <CheckCircleIcon className="w-4 h-4 text-emerald-400" />
                ) : inProgress ? (
                  <ArrowPathIcon className="w-4 h-4 text-cyan-400 animate-spin" />
                ) : (
                  <span className="w-4 h-4 rounded-full border border-gray-600 text-[10px] flex items-center justify-center font-mono">
                    {stage.step}
                  </span>
                )}
              </div>
              <div className="text-xs font-semibold truncate">{stage.name}</div>
              <div className="text-[10px] text-gray-400 mt-0.5 truncate">{stage.detail}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
