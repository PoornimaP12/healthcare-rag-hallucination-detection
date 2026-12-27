'use client';

import React, { useState } from 'react';
import {
  DocumentTextIcon,
  CircleStackIcon,
  SparklesIcon,
  CpuChipIcon,
  ArrowRightIcon,
  ArrowDownIcon,
  ArrowPathIcon,
  ShieldCheckIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  AdjustmentsHorizontalIcon,
} from '@heroicons/react/24/outline';
import { PipelineStatusItem } from '@/lib/api';

interface TopologicalPipelineGraphProps {
  pipelineStatus?: PipelineStatusItem[];
  currentStep?: number;
}

export default function TopologicalPipelineGraph({
  pipelineStatus,
}: TopologicalPipelineGraphProps) {
  const [selectedPhase, setSelectedPhase] = useState<number | null>(null);

  const phases = [
    {
      id: 1,
      title: 'Phase 1: Knowledge Ingestion & Vector Indexing',
      tag: 'Offline Corpus Processing',
      color: 'border-blue-500/50 bg-blue-950/20 text-blue-300',
      badgeColor: 'bg-blue-900/60 text-blue-300 border-blue-500/40',
      nodes: [
        {
          name: 'Authoritative Clinical Sources',
          type: 'Corpus',
          desc: 'ADA (Diabetes), ACC/AHA (Hypertension, HF), GINA (Asthma), WHO (Anemia) guideline documents.',
          spec: '5 Curated Guidelines',
        },
        {
          name: 'Semantic Clinical Chunker',
          type: 'Processor',
          desc: 'Section-aware paragraph chunking preserving clinical context boundaries and guideline section headers.',
          spec: 'Header-Aligned Chunks',
        },
        {
          name: 'Sentence-Transformers Embedding',
          type: 'Model',
          desc: 'Generates dense unit-normalized semantic embeddings for clinical passages.',
          spec: 'all-MiniLM-L6-v2 (384-dim)',
        },
        {
          name: 'FAISS Dense Vector Store',
          type: 'Index',
          desc: 'IndexFlatIP cosine similarity index for exact nearest-neighbor vector retrieval.',
          spec: 'FAISS FlatIP Cosine',
        },
      ],
    },
    {
      id: 2,
      title: 'Phase 2: Query Processing & Context-Grounded Generation',
      tag: 'Online Inference Feed-Forward',
      color: 'border-cyan-500/50 bg-cyan-950/20 text-cyan-300',
      badgeColor: 'bg-cyan-900/60 text-cyan-300 border-cyan-500/40',
      nodes: [
        {
          name: 'Clinical Query Input',
          type: 'Input',
          desc: 'Patient or clinician inquiry normalized and tokenized for dense search.',
          spec: 'Sanitized Natural Language',
        },
        {
          name: 'Dense Vector Retrieval',
          type: 'Retriever',
          desc: 'Queries FAISS index to find top-K guideline passages above similarity floor.',
          spec: 'Top-K=5 (Floor: 0.35)',
        },
        {
          name: 'Grounded Evidence Context',
          type: 'Context',
          desc: 'Concatenates retrieved passages with source attribution and clinical metadata.',
          spec: 'Ranked Guideline Passages',
        },
        {
          name: 'Clinical LLM Synthesis',
          type: 'Generator',
          desc: 'Constrained clinical response generation strictly grounded on retrieved passages with disclaimer boundaries.',
          spec: 'Gemini / OpenAI / Groq (T=0.2)',
        },
      ],
    },
    {
      id: 3,
      title: 'Phase 3: Hallucination Feature Extraction & DBN Inference',
      tag: 'Probabilistic Graphical Modeling',
      color: 'border-purple-500/50 bg-purple-950/20 text-purple-300',
      badgeColor: 'bg-purple-900/60 text-purple-300 border-purple-500/40',
      nodes: [
        {
          name: 'Atomic Claim Decomposition',
          type: 'Extractor',
          desc: 'Parses generated clinical text into testable independent propositional claims.',
          spec: 'Propositional Claim Parser',
        },
        {
          name: '5 Observable Evidence Features',
          type: 'Telemetry',
          desc: 'Quantifies retrieval quality, context coverage, answer consistency, unsupported ratio, & LLM confidence.',
          spec: '5 Clinical Telemetry Nodes',
        },
        {
          name: '2-Time-Slice DBN (2-TBN)',
          type: 'Probabilistic Engine',
          desc: 'Exact forward filtering combines prior P(H_0), transition P(H_t|H_{t-1}), and emission CPTs.',
          spec: 'Log-Space Tensor Solver',
        },
        {
          name: 'Expected Posterior Risk Calculation',
          type: 'Posterior',
          desc: 'Computes continuous risk score: 0.0*P(LOW) + 0.5*P(MED) + 1.0*P(HIGH) in [0.0, 1.0].',
          spec: 'Posterior P(H_t | e_{0:t})',
        },
      ],
    },
    {
      id: 4,
      title: 'Phase 4: Decision Engine & Policy Evaluation',
      tag: 'Closed-Loop Verification Policy',
      color: 'border-emerald-500/50 bg-emerald-950/20 text-emerald-300',
      badgeColor: 'bg-emerald-900/60 text-emerald-300 border-emerald-500/40',
      nodes: [
        {
          name: 'Low-Risk Acceptance (Risk < 0.40)',
          type: 'Decision',
          desc: 'Verified answer meets evidence-grounding standards and is accepted directly.',
          spec: 'Status: ACCEPT',
        },
        {
          name: 'Medium-Risk Caution (0.40 - 0.69)',
          type: 'Decision',
          desc: 'Answer accepted with advisory caution flag highlighting weakly supported statements.',
          spec: 'Status: ACCEPT_WITH_CAUTION',
        },
        {
          name: 'High-Risk Adaptive Correction (>= 0.70)',
          type: 'Feedback',
          desc: 'Rejects answer and triggers closed-loop query reformulation and re-retrieval.',
          spec: 'Status: TRIGGER_CORRECTION',
        },
        {
          name: 'Verified Output Stage',
          type: 'Delivery',
          desc: 'Delivers audited answer with guideline citations and clinical verification audit.',
          spec: 'Final Verified Delivery',
        },
      ],
    },
  ];

  return (
    <div className="p-6 rounded-2xl bg-[#0d1526] border border-[#1e2d45] space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1e2d45] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-cyan-950/80 border border-cyan-500/30 text-[11px] text-cyan-300 font-mono">
            <CpuChipIcon className="w-3.5 h-3.5 text-cyan-400" />
            Topological Architecture Blueprint
          </div>
          <h3 className="text-xl font-bold text-white tracking-tight mt-1">
            End-to-End System Topological Pipeline Graph
          </h3>
          <p className="text-xs text-gray-400">
            Real execution flow across knowledge indexing, context synthesis, DBN posterior inference, and adaptive closed-loop correction.
          </p>
        </div>

        {/* Phase filter buttons */}
        <div className="flex items-center gap-1.5 bg-[#111827] p-1 rounded-lg border border-[#1e2d45] text-xs font-mono">
          <button
            type="button"
            onClick={() => setSelectedPhase(null)}
            className={`px-2.5 py-1 rounded transition-colors ${
              selectedPhase === null ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/40' : 'text-gray-400 hover:text-white'
            }`}
          >
            All Phases
          </button>
          {[1, 2, 3, 4].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setSelectedPhase(selectedPhase === p ? null : p)}
              className={`px-2 py-1 rounded transition-colors ${
                selectedPhase === p ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/40' : 'text-gray-400 hover:text-white'
              }`}
            >
              P{p}
            </button>
          ))}
        </div>
      </div>

      {/* Main Graph Layout */}
      <div className="space-y-8">
        {phases
          .filter((p) => selectedPhase === null || selectedPhase === p.id)
          .map((phase, pIdx) => (
            <div key={phase.id} className="space-y-4">
              {/* Phase Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className={`px-2.5 py-0.5 rounded text-[11px] font-mono font-bold border ${phase.badgeColor}`}>
                    Phase 0{phase.id}
                  </span>
                  <h4 className="text-sm font-bold text-white tracking-wide">{phase.title}</h4>
                </div>
                <span className="text-[11px] font-mono text-gray-500 hidden sm:inline">{phase.tag}</span>
              </div>

              {/* Node Cards Grid */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {phase.nodes.map((node, nIdx) => (
                  <div
                    key={node.name}
                    className={`p-4 rounded-xl border transition-all relative ${phase.color} hover:border-cyan-400/60 shadow-md`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#111827] text-gray-400 border border-[#1e2d45]">
                        {node.type}
                      </span>
                      <span className="text-[10px] font-mono text-cyan-300 font-semibold">{node.spec}</span>
                    </div>
                    <h5 className="font-semibold text-white text-xs mb-1.5">{node.name}</h5>
                    <p className="text-[11px] text-gray-300 leading-relaxed">{node.desc}</p>

                    {/* Step indicator */}
                    <div className="mt-3 pt-2 border-t border-[#1e2d45]/60 flex items-center justify-between text-[10px] font-mono text-gray-500">
                      <span>Node {phase.id}.{nIdx + 1}</span>
                      {nIdx < 3 ? (
                        <ArrowRightIcon className="w-3 h-3 text-cyan-400" />
                      ) : (
                        <ArrowDownIcon className="w-3 h-3 text-purple-400" />
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Phase-to-Phase Connector Arrow */}
              {pIdx < phases.length - 1 && selectedPhase === null && (
                <div className="flex items-center justify-center py-2">
                  <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#111827] border border-[#1e2d45] text-[10px] font-mono text-cyan-400 shadow-sm">
                    <ArrowDownIcon className="w-3.5 h-3.5 animate-bounce" />
                    <span>Transfers context to Phase 0{phase.id + 1}</span>
                  </div>
                </div>
              )}
            </div>
          ))}
      </div>

      {/* Closed-Loop Adaptive Correction Feedback Flow Visualizer */}
      <div className="p-5 rounded-xl bg-gradient-to-r from-rose-950/30 via-[#111827] to-cyan-950/30 border border-rose-500/40 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-rose-300 font-bold text-xs uppercase tracking-wider font-mono">
            <ArrowPathIcon className="w-4 h-4 text-rose-400" />
            Adaptive Closed-Loop Feedback Path (High Risk &ge; 0.70)
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-950 border border-rose-500/40 text-rose-300">
            Max Iterations = 2
          </span>
        </div>
        <p className="text-xs text-gray-300 leading-relaxed">
          When the posterior risk evaluates &ge; 0.70, the system diverts from direct delivery. It isolates unsupported claims,
          reformulates targeted retrieval queries, fetches supplementary clinical guidelines from FAISS, generates a reconciled response,
          and invokes a second DBN time slice (t=1) to confirm posterior risk reduction before final delivery.
        </p>
        <div className="flex items-center gap-2 pt-1 font-mono text-xs text-cyan-300 flex-wrap">
          <span className="px-2 py-1 rounded bg-[#111827] border border-rose-500/40 text-rose-300">Decision: CORRECT</span>
          <span>&rarr;</span>
          <span className="px-2 py-1 rounded bg-[#111827] border border-cyan-500/40">Query Reformulation</span>
          <span>&rarr;</span>
          <span className="px-2 py-1 rounded bg-[#111827] border border-cyan-500/40">FAISS Re-Retrieval</span>
          <span>&rarr;</span>
          <span className="px-2 py-1 rounded bg-[#111827] border border-purple-500/40">Re-Generation</span>
          <span>&rarr;</span>
          <span className="px-2 py-1 rounded bg-[#111827] border border-emerald-500/40 text-emerald-300">Re-Verification (t=1)</span>
        </div>
      </div>
    </div>
  );
}
