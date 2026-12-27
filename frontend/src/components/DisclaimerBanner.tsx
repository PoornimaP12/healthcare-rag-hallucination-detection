import React from 'react';
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';

export default function DisclaimerBanner() {
  return (
    <div className="bg-amber-950/40 border-b border-amber-500/30 px-4 py-2.5 text-xs text-amber-200/90 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ExclamationTriangleIcon className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            <strong className="font-semibold text-amber-300">Academic Research Prototype:</strong> This evidence-grounded AI system is designed strictly for research in retrieval validation and hallucination estimation. It does not provide medical advice, clinical diagnoses, or treatment recommendations.
          </span>
        </div>
        <span className="hidden md:inline-block text-[11px] text-amber-400/80 font-mono">
          WHO / CDC / ADA Guideline Grounding
        </span>
      </div>
    </div>
  );
}
