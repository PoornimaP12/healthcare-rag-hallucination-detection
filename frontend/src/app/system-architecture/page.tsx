'use client';

import React from 'react';
import AppLayout from '@/components/AppLayout';
import DisclaimerBanner from '@/components/DisclaimerBanner';
import {
  CpuChipIcon,
  ServerStackIcon,
  ShieldCheckIcon,
  ArrowPathIcon,
  SparklesIcon,
  CheckCircleIcon,
  ArrowsRightLeftIcon,
  InformationCircleIcon,
} from '@heroicons/react/24/outline';

export default function SystemArchitecturePage() {
  return (
    <AppLayout>
      <div className="space-y-10 py-4">
        {/* Header */}
        <div className="space-y-2 border-b border-[#1e2d45] pb-6">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-cyan-950/70 border border-cyan-500/30 text-xs text-cyan-300 font-mono">
            <CpuChipIcon className="w-3.5 h-3.5 text-cyan-400" />
            System Architecture & Pipeline Topology
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            End-to-End System Architecture
          </h1>
          <p className="text-sm text-gray-400 max-w-3xl">
            Detailed schematic flow of the proposed Healthcare RAG framework, integrating dense vector retrieval,
            atomic claim consistency verification, Dynamic Bayesian Network risk estimation, and adaptive closed-loop correction.
          </p>
        </div>

        <DisclaimerBanner />

        {/* Legend */}
        <div className="p-4 rounded-xl bg-[#0d1526] border border-[#1e2d45] flex flex-wrap items-center justify-between gap-4 text-xs font-mono">
          <span className="text-gray-400 font-bold uppercase tracking-wider">Architecture Subsystem Color Legend:</span>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-blue-500/80 border border-blue-400 shadow-sm" />
              <span className="text-blue-300">Blue: Input & Data Store</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-cyan-500/80 border border-cyan-400 shadow-sm" />
              <span className="text-cyan-300">Teal: Core Processing</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-purple-500/80 border border-purple-400 shadow-sm" />
              <span className="text-purple-300">Purple: AI & Probabilistic Models</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-emerald-500/80 border border-emerald-400 shadow-sm" />
              <span className="text-emerald-300">Green: Accepted Verified Output</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-rose-500/80 border border-rose-400 shadow-sm" />
              <span className="text-rose-300">Red: Adaptive Correction Loop</span>
            </div>
          </div>
        </div>

        {/* Visual Architecture Flow Diagram */}
        <div className="p-6 sm:p-8 rounded-2xl bg-[#0d1526] border border-[#1e2d45] space-y-8">
          <div className="text-center space-y-1">
            <h3 className="text-lg font-bold text-white">Full Topological Pipeline Graph</h3>
            <p className="text-xs text-gray-400">
              Interactive multi-stage pipeline showing primary feed-forward synthesis and closed-loop feedback correction
            </p>
          </div>

          {/* Flow Container */}
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Phase 1: Input & Indexing */}
            <div className="p-4 rounded-xl bg-[#111827] border border-blue-500/30 space-y-3">
              <div className="text-xs font-mono font-bold text-blue-400 uppercase tracking-wider flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-400" />
                Phase 1: Knowledge Ingestion & Vector Indexing
              </div>
              <div className="grid sm:grid-cols-4 gap-3 text-center text-xs font-mono">
                <div className="p-3 rounded-lg bg-[#0a0f1e] border border-blue-500/40 text-blue-300">
                  <div className="font-bold">Clinical Guidelines</div>
                  <div className="text-[10px] text-gray-400 mt-1">ADA, ACC, GINA, WHO</div>
                </div>
                <div className="p-3 rounded-lg bg-[#0a0f1e] border border-cyan-500/40 text-cyan-300">
                  <div className="font-bold">Text Chunker</div>
                  <div className="text-[10px] text-gray-400 mt-1">500 tokens, 100 overlap</div>
                </div>
                <div className="p-3 rounded-lg bg-[#0a0f1e] border border-purple-500/40 text-purple-300">
                  <div className="font-bold">Embedding Model</div>
                  <div className="text-[10px] text-gray-400 mt-1">all-MiniLM-L6-v2 (384d)</div>
                </div>
                <div className="p-3 rounded-lg bg-[#0a0f1e] border border-blue-500/40 text-blue-300">
                  <div className="font-bold">FAISS Index</div>
                  <div className="text-[10px] text-gray-400 mt-1">IndexFlatIP Normalized Cosine</div>
                </div>
              </div>
            </div>

            {/* Vertical Flow Connector */}
            <div className="flex justify-center">
              <div className="w-0.5 h-6 bg-gradient-to-b from-blue-500 to-cyan-500" />
            </div>

            {/* Phase 2: User Query & RAG Retrieval */}
            <div className="p-4 rounded-xl bg-[#111827] border border-cyan-500/30 space-y-3">
              <div className="text-xs font-mono font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-cyan-400" />
                Phase 2: Query Processing & Context-Grounded Generation
              </div>
              <div className="grid sm:grid-cols-4 gap-3 text-center text-xs font-mono">
                <div className="p-3 rounded-lg bg-[#0a0f1e] border border-blue-500/40 text-blue-300">
                  <div className="font-bold">User Clinical Query</div>
                  <div className="text-[10px] text-gray-400 mt-1">Sanitized & Normalized</div>
                </div>
                <div className="p-3 rounded-lg bg-[#0a0f1e] border border-cyan-500/40 text-cyan-300">
                  <div className="font-bold">Dense Retriever</div>
                  <div className="text-[10px] text-gray-400 mt-1">Top-K Similarity Search</div>
                </div>
                <div className="p-3 rounded-lg bg-[#0a0f1e] border border-blue-500/40 text-blue-300">
                  <div className="font-bold">Relevant Context</div>
                  <div className="text-[10px] text-gray-400 mt-1">Top-5 Passages + Metadata</div>
                </div>
                <div className="p-3 rounded-lg bg-[#0a0f1e] border border-purple-500/40 text-purple-300">
                  <div className="font-bold">Clinical LLM</div>
                  <div className="text-[10px] text-gray-400 mt-1">Grounded Synthesis Prompt</div>
                </div>
              </div>
            </div>

            {/* Vertical Flow Connector */}
            <div className="flex justify-center">
              <div className="w-0.5 h-6 bg-gradient-to-b from-cyan-500 to-purple-500" />
            </div>

            {/* Phase 3: Hallucination Detection & DBN Risk Estimation */}
            <div className="p-4 rounded-xl bg-[#111827] border border-purple-500/30 space-y-3">
              <div className="text-xs font-mono font-bold text-purple-400 uppercase tracking-wider flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-purple-400" />
                Phase 3: Hallucination Feature Extraction & Dynamic Bayesian Network
              </div>
              <div className="grid sm:grid-cols-3 gap-3 text-center text-xs font-mono">
                <div className="p-3 rounded-lg bg-[#0a0f1e] border border-cyan-500/40 text-cyan-300">
                  <div className="font-bold">Claim Decomposition</div>
                  <div className="text-[10px] text-gray-400 mt-1">Atomic Proposition Parser</div>
                </div>
                <div className="p-3 rounded-lg bg-[#0a0f1e] border border-cyan-500/40 text-cyan-300">
                  <div className="font-bold">Consistency Analyzer</div>
                  <div className="text-[10px] text-gray-400 mt-1">Semantic Claim-Passage Match</div>
                </div>
                <div className="p-3 rounded-lg bg-[#0a0f1e] border border-purple-500/40 text-purple-300">
                  <div className="font-bold">Dynamic Bayesian Network</div>
                  <div className="text-[10px] text-gray-400 mt-1">2-Time-Slice (2-TBN) Inference</div>
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#0a0f1e] border border-[#1e2d45] text-center text-xs font-mono text-gray-300">
                Extracted Features: Retrieval Quality • Context Quality • Evidence Consistency • Unsupported Claim Ratio • LLM Confidence
              </div>
            </div>

            {/* Vertical Flow Connector */}
            <div className="flex justify-center">
              <div className="w-0.5 h-6 bg-gradient-to-b from-purple-500 to-amber-500" />
            </div>

            {/* Phase 4: Decision Engine Branching */}
            <div className="p-4 rounded-xl bg-[#111827] border border-amber-500/30 space-y-4">
              <div className="text-center space-y-1">
                <div className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider">
                  Phase 4: Decision Engine Policy Evaluation
                </div>
                <div className="text-xs text-gray-400">
                  P(Hallucination Risk) evaluated against configurable thresholds
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-6 pt-2">
                {/* Branch A: Low/Medium Risk */}
                <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/40 space-y-3 text-center">
                  <div className="inline-flex items-center gap-1 text-emerald-400 font-mono text-xs font-bold uppercase">
                    <CheckCircleIcon className="w-4 h-4" />
                    Low Risk (&lt; 0.40) / Medium (&lt; 0.70)
                  </div>
                  <div className="p-3 rounded-lg bg-[#0a0f1e] border border-emerald-500/30 text-emerald-300 text-xs font-mono font-bold">
                    ACCEPT / ACCEPT WITH CAUTION
                  </div>
                  <div className="text-[11px] text-gray-400 leading-relaxed">
                    Response is certified with guideline citation badges and presented directly to the user.
                  </div>
                </div>

                {/* Branch B: High Risk Adaptive Correction */}
                <div className="p-4 rounded-xl bg-rose-950/20 border border-rose-500/40 space-y-3 text-center">
                  <div className="inline-flex items-center gap-1 text-rose-400 font-mono text-xs font-bold uppercase">
                    <ArrowPathIcon className="w-4 h-4" />
                    High Risk (&ge; 0.70) Trigger
                  </div>
                  <div className="p-3 rounded-lg bg-[#0a0f1e] border border-rose-500/30 text-rose-300 text-xs font-mono font-bold">
                    ADAPTIVE CORRECTION TRIGGERED
                  </div>
                  <div className="text-[11px] text-gray-400 leading-relaxed">
                    Autonomous closed-loop recovery initiated with missing evidence extraction and re-verification.
                  </div>
                </div>
              </div>
            </div>

            {/* Closed Loop Adaptive Correction Details */}
            <div className="p-5 rounded-xl bg-[#111827] border border-rose-500/40 space-y-4">
              <div className="text-xs font-mono font-bold text-rose-400 uppercase tracking-wider flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-400" />
                Adaptive Correction Subsystem (Closed Feedback Loop)
              </div>
              <div className="grid sm:grid-cols-5 gap-2 text-center text-xs font-mono">
                <div className="p-2.5 rounded bg-[#0a0f1e] border border-rose-500/30 text-rose-300">
                  <div className="font-bold">1. Claim Analysis</div>
                  <div className="text-[10px] text-gray-500 mt-0.5">Isolate weak claims</div>
                </div>
                <div className="p-2.5 rounded bg-[#0a0f1e] border border-rose-500/30 text-rose-300">
                  <div className="font-bold">2. Reformulation</div>
                  <div className="text-[10px] text-gray-500 mt-0.5">Target missing facts</div>
                </div>
                <div className="p-2.5 rounded bg-[#0a0f1e] border border-cyan-500/30 text-cyan-300">
                  <div className="font-bold">3. Re-Retrieval</div>
                  <div className="text-[10px] text-gray-500 mt-0.5">Fetch new evidence</div>
                </div>
                <div className="p-2.5 rounded bg-[#0a0f1e] border border-purple-500/30 text-purple-300">
                  <div className="font-bold">4. Corrected Answer</div>
                  <div className="text-[10px] text-gray-500 mt-0.5">Evidence-constrained</div>
                </div>
                <div className="p-2.5 rounded bg-[#0a0f1e] border border-emerald-500/30 text-emerald-300">
                  <div className="font-bold">5. Re-Verification</div>
                  <div className="text-[10px] text-gray-500 mt-0.5">2nd DBN time-slice</div>
                </div>
              </div>
            </div>

            {/* Final Outcome */}
            <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-950/40 to-teal-950/40 border border-emerald-500/50 text-center space-y-2">
              <div className="text-xs font-mono uppercase tracking-wider text-emerald-400 font-bold">
                Final Verified Output Stage
              </div>
              <div className="text-sm font-semibold text-white">
                Final Grounded Healthcare Response Delivered with Verification Metadata
              </div>
              <p className="text-xs text-gray-400 max-w-xl mx-auto">
                Includes full audit trail: retrieved guidelines, claim verification tags, posterior risk trajectory, and correction log.
              </p>
            </div>
          </div>
        </div>

        {/* Detailed Component Descriptions */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-white">Subsystem Technical Specifications</h3>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                title: 'Vector Store & Embeddings',
                desc: 'Uses sentence-transformers/all-MiniLM-L6-v2 mapping passages into a 384-dimensional Euclidean space. FAISS IndexFlatIP executes inner-product search over L2-normalized vectors.',
                tech: 'FAISS • PyTorch • NumPy',
              },
              {
                title: 'Atomic Claim Decomposer',
                desc: 'Splits generated medical answers into distinct verifiable clinical assertions using syntactic boundary detection, removing hedging and auxiliary modifiers.',
                tech: 'Regex • NLP Rule Engine',
              },
              {
                title: 'Semantic Consistency Engine',
                desc: 'Computes bidirectional semantic token overlap, cosine similarity, and keyword coverage between claims and retrieved evidence chunks to categorize support status.',
                tech: 'Cosine Similarity • N-gram Alignment',
              },
              {
                title: 'Dynamic Bayesian Network',
                desc: 'Models risk as a hidden Markovian variable across generation steps. Incorporates 5 observable evidence indicators with discrete conditional probability tables.',
                tech: 'pgmpy • 2-TBN Forward Filtering',
              },
              {
                title: 'Adaptive Query Reformulator',
                desc: 'Extracts unsupported clinical entities and synthesizes targeted retrieval queries to fill contextual knowledge gaps without re-querying redundant concepts.',
                tech: 'Heuristic Query Expander • LLM Prompt',
              },
              {
                title: 'Forward-Backward Smoothing',
                desc: 'Upon post-correction verification, backward smoothing updates the initial risk estimate, ensuring mathematically coherent temporal tracking across stages.',
                tech: 'HMM Smoothing • Posterior Update',
              },
            ].map((c) => (
              <div key={c.title} className="p-5 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-2">
                <h4 className="font-bold text-sm text-white">{c.title}</h4>
                <p className="text-xs text-gray-400 leading-relaxed">{c.desc}</p>
                <div className="pt-2">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#111827] border border-[#1e2d45] text-cyan-400">
                    {c.tech}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
