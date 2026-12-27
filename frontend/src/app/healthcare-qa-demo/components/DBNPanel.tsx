'use client';

import React from 'react';
import { ChartBarIcon, InformationCircleIcon } from '@heroicons/react/24/outline';
import { DBNInferenceResult } from '@/lib/api';
import DBNChart from './DBNChart';
import RiskBadge from '@/components/RiskBadge';

interface DBNPanelProps {
  dbn?: DBNInferenceResult;
}

export default function DBNPanel({ dbn }: DBNPanelProps) {
  if (!dbn) return null;

  const dist = dbn.posterior_distribution || { LOW: 0.8, MEDIUM: 0.15, HIGH: 0.05 };

  return (
    <div className="p-6 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-6">
      <div className="flex items-center justify-between border-b border-[#1e2d45] pb-3">
        <div className="flex items-center gap-2">
          <ChartBarIcon className="w-5 h-5 text-cyan-400" />
          <h3 className="font-bold text-sm text-white">Dynamic Bayesian Network Risk Estimation</h3>
        </div>
        <RiskBadge level={dbn.risk_level} probability={dbn.risk_probability} size="md" />
      </div>

      <div className="grid md:grid-cols-2 gap-6 items-center">
        {/* Radial Risk Gauge */}
        <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-[#111827] border border-[#1e2d45]">
          <div className="text-xs font-mono text-gray-400 uppercase tracking-wider mb-2">
            Posterior Hallucination Risk
          </div>
          <DBNChart probability={dbn.risk_probability} level={dbn.risk_level} />
          <div className="text-[11px] text-gray-400 font-mono mt-1 text-center">
            P(Hallucination | Evidence) = {(dbn.risk_probability).toFixed(4)}
          </div>
        </div>

        {/* Posterior State Distribution & Discrete Evidence States */}
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="text-xs font-mono text-gray-400 uppercase tracking-wider">
              Posterior State Probabilities P(H_t)
            </div>
            <div className="space-y-2">
              {[
                { label: 'P(Low Risk)', prob: dist.LOW, color: 'bg-emerald-500', text: 'text-emerald-400' },
                { label: 'P(Medium Risk)', prob: dist.MEDIUM, color: 'bg-amber-500', text: 'text-amber-400' },
                { label: 'P(High Risk)', prob: dist.HIGH, color: 'bg-rose-500', text: 'text-rose-400' },
              ].map((item) => {
                const percent = Math.round(item.prob * 100);
                return (
                  <div key={item.label} className="p-2 rounded-lg bg-[#111827] border border-[#1e2d45] space-y-1">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-gray-300">{item.label}</span>
                      <span className={`font-bold ${item.text}`}>{percent}% ({item.prob.toFixed(3)})</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-gray-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${item.color} transition-all duration-500`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Observable Evidence Node States */}
          {dbn.evidence_states && (
            <div className="pt-2 border-t border-[#1e2d45]/70 space-y-2">
              <div className="text-xs font-mono text-gray-400 uppercase tracking-wider">
                Observable Evidence Nodes Discretization
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                {Object.entries(dbn.evidence_states).map(([k, v]) => (
                  <div key={k} className="p-2 rounded bg-[#111827] border border-[#1e2d45] flex items-center justify-between">
                    <span className="text-gray-400 text-[10px] truncate">{k.replace(/_/g, ' ')}</span>
                    <span className={`text-[10px] font-bold ${v === 'HIGH' ? 'text-emerald-400' : v === 'MEDIUM' ? 'text-amber-400' : 'text-rose-400'}`}>
                      {v}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-start gap-2 p-3 rounded-lg bg-[#111827] border border-[#1e2d45] text-xs text-gray-400">
        <InformationCircleIcon className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
        <span>
          <strong>DBN Transition Note:</strong> Risk estimation uses a 2-Time-Slice Dynamic Bayesian Network.
          Decision policy: <strong className="text-emerald-400">Accept (&lt; 0.40)</strong>, <strong className="text-amber-400">Caution (0.40-0.69)</strong>, or <strong className="text-rose-400">Adaptive Correction (&ge; 0.70)</strong>.
        </span>
      </div>
    </div>
  );
}
