'use client';

import React from 'react';
import { CheckCircleIcon, ArrowPathIcon, MinusCircleIcon } from '@heroicons/react/24/solid';
import { PipelineStatusItem } from '@/lib/api';

interface PipelineStepperProps {
  steps?: PipelineStatusItem[];
  isLoading: boolean;
}

const defaultSteps: PipelineStatusItem[] = [
  { step: 1, name: 'Query Received', status: 'completed', detail: 'Processing clinical query' },
  { step: 2, name: 'Retrieving Evidence', status: 'completed', detail: 'FAISS vector search' },
  { step: 3, name: 'Generating Answer', status: 'completed', detail: 'Clinical context synthesis' },
  { step: 4, name: 'Checking Consistency', status: 'completed', detail: 'Claim semantic matching' },
  { step: 5, name: 'Estimating Risk', status: 'completed', detail: 'DBN posterior inference' },
  { step: 6, name: 'Making Decision', status: 'completed', detail: 'Threshold policy' },
  { step: 7, name: 'Adaptive Correction', status: 'skipped', detail: 'Triggered if high risk' },
  { step: 8, name: 'Re-Verification', status: 'skipped', detail: 'Forward-backward smoothing' },
  { step: 9, name: 'Final Answer', status: 'completed', detail: 'Grounded output' },
];

export default function PipelineStepper({ steps, isLoading }: PipelineStepperProps) {
  const currentSteps = steps && steps.length > 0 ? steps : defaultSteps;

  return (
    <div className="p-5 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400">
          Live Pipeline Execution Stages
        </h3>
        {isLoading && (
          <span className="flex items-center gap-1.5 text-xs text-cyan-300 font-mono">
            <ArrowPathIcon className="w-3.5 h-3.5 animate-spin" />
            Executing pipeline...
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-2 pt-1">
        {currentSteps.map((s) => {
          const isDone = s.status === 'completed';
          const isSkipped = s.status === 'skipped';
          const inProgress = s.status === 'in_progress';

          return (
            <div
              key={s.step}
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
                    {s.step}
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
  );
}
