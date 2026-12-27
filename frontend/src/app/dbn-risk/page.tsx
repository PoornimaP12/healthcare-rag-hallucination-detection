'use client';

import React from 'react';
import AppLayout from '@/components/AppLayout';
import DisclaimerBanner from '@/components/DisclaimerBanner';
import {
  ChartBarIcon,
  InformationCircleIcon,
  AcademicCapIcon,
  CpuChipIcon,
  ArrowPathIcon,
  ArrowsRightLeftIcon,
} from '@heroicons/react/24/outline';

export default function DBNRiskPage() {
  return (
    <AppLayout>
      <div className="space-y-10 py-4">
        {/* Header */}
        <div className="space-y-2 border-b border-[#1e2d45] pb-6">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-cyan-950/70 border border-cyan-500/30 text-xs text-cyan-300 font-mono">
            <ChartBarIcon className="w-3.5 h-3.5 text-cyan-400" />
            Probabilistic Graphical Modeling
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Dynamic Bayesian Network (DBN) Risk Estimation
          </h1>
          <p className="text-sm text-gray-400 max-w-3xl">
            A 2-Time-Slice Dynamic Bayesian Network (2-TBN) models temporal hallucination risk progression
            by fusing observable retrieval quality, context coverage, atomic claim consistency, and LLM confidence.
          </p>
        </div>

        <DisclaimerBanner />

        {/* Prototype Parameter Disclosure Alert */}
        <div className="p-4 rounded-xl bg-cyan-950/40 border border-cyan-500/40 flex items-start gap-3 text-cyan-300 text-xs">
          <InformationCircleIcon className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold uppercase tracking-wider font-mono">Scientific Disclosure: Configurable Prototype Parameters</div>
            <p className="text-gray-300 leading-relaxed">
              The conditional probability tables (CPTs) in this prototype are formally specified based on clinical domain heuristics
              and Bayesian expert priors rather than machine-learned from an annotated clinical hallucination corpus.
              In future work, these parameters can be learned using Expectation-Maximization (EM) or Maximum Likelihood Estimation (MLE)
              on labeled benchmark datasets such as Med-HALT or PubMedQA.
            </p>
          </div>
        </div>

        {/* DBN Graphical Topology Section */}
        <div className="p-6 sm:p-8 rounded-2xl bg-[#0d1526] border border-[#1e2d45] space-y-6">
          <div className="text-center space-y-1">
            <h3 className="text-lg font-bold text-white">2-Time-Slice DBN (2-TBN) Graphical Representation</h3>
            <p className="text-xs text-gray-400">
              Illustrating the hidden state transition H_(t-1) → H_t and emission of 5 observable clinical features
            </p>
          </div>

          {/* Graphical Node-Edge Layout */}
          <div className="grid md:grid-cols-2 gap-8 items-center max-w-5xl mx-auto pt-4">
            {/* Time Slice t-1 */}
            <div className="p-5 rounded-xl bg-[#111827] border border-[#1e2d45] space-y-4">
              <div className="text-xs font-mono font-bold text-cyan-400 uppercase tracking-wider text-center border-b border-[#1e2d45] pb-2">
                Time Slice t-1 (Initial Synthesis / Prior State)
              </div>

              {/* Hidden State Node */}
              <div className="p-4 rounded-lg bg-purple-950/40 border border-purple-500/50 text-center space-y-1 shadow-lg shadow-purple-950/20">
                <span className="text-[10px] font-mono text-purple-300 uppercase">Hidden Variable</span>
                <div className="font-bold text-sm text-white">Prior Hallucination Risk H_(t-1)</div>
                <div className="text-[11px] font-mono text-gray-400">States: [LOW, MEDIUM, HIGH]</div>
              </div>

              {/* Observable Features list */}
              <div className="space-y-2 pt-2">
                <div className="text-[11px] font-mono text-gray-400 uppercase text-center">Observable Child Nodes at \(t-1\)</div>
                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <div className="p-2 rounded bg-[#0a0f1e] border border-cyan-500/30 text-cyan-300 text-center">Retrieval Quality</div>
                  <div className="p-2 rounded bg-[#0a0f1e] border border-teal-500/30 text-teal-300 text-center">Context Quality</div>
                  <div className="p-2 rounded bg-[#0a0f1e] border border-emerald-500/30 text-emerald-300 text-center">Evidence Consistency</div>
                  <div className="p-2 rounded bg-[#0a0f1e] border border-rose-500/30 text-rose-300 text-center">Unsupported Claims</div>
                  <div className="col-span-2 p-2 rounded bg-[#0a0f1e] border border-purple-500/30 text-purple-300 text-center">LLM Confidence</div>
                </div>
              </div>
            </div>

            {/* Time Slice t */}
            <div className="p-5 rounded-xl bg-[#111827] border border-cyan-500/40 space-y-4">
              <div className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider text-center border-b border-[#1e2d45] pb-2">
                Time Slice \(t\) (Post-Correction / Updated State)
              </div>

              {/* Hidden State Node */}
              <div className="p-4 rounded-lg bg-gradient-to-r from-purple-950/60 to-cyan-950/60 border border-cyan-500/50 text-center space-y-1 shadow-lg shadow-cyan-950/20">
                <span className="text-[10px] font-mono text-cyan-300 uppercase">Posterior Variable</span>
                <div className="font-bold text-sm text-white">Current Hallucination Risk \(H_t\)</div>
                <div className="text-[11px] font-mono text-cyan-400">P(H_t | H_t-1, E_t)</div>
              </div>

              {/* Observable Features list */}
              <div className="space-y-2 pt-2">
                <div className="text-[11px] font-mono text-gray-400 uppercase text-center">Observable Child Nodes at \(t\)</div>
                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <div className="p-2 rounded bg-[#0a0f1e] border border-cyan-500/40 text-cyan-300 text-center">Re-Retrieval Quality</div>
                  <div className="p-2 rounded bg-[#0a0f1e] border border-teal-500/40 text-teal-300 text-center">New Context Quality</div>
                  <div className="p-2 rounded bg-[#0a0f1e] border border-emerald-500/40 text-emerald-300 text-center">Verified Consistency</div>
                  <div className="p-2 rounded bg-[#0a0f1e] border border-rose-500/40 text-rose-300 text-center">Reduced Unsupported</div>
                  <div className="col-span-2 p-2 rounded bg-[#0a0f1e] border border-purple-500/40 text-purple-300 text-center">Updated LLM Confidence</div>
                </div>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#111827] border border-[#1e2d45] text-center text-xs font-mono text-gray-400">
            Temporal Transition Model: P(H_t | H_t-1) • Observation Model: P(E_t | H_t) = Π P(O_i | H_t)
          </div>
        </div>

        {/* Theoretical Concepts Explained */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="p-6 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-3">
            <div className="flex items-center gap-2 text-cyan-400">
              <AcademicCapIcon className="w-5 h-5" />
              <h3 className="font-bold text-base text-white">1. Bayesian Network Foundations</h3>
            </div>
            <p className="text-xs text-gray-300 leading-relaxed">
              A Bayesian Network is a directed acyclic graph (DAG) where nodes represent random variables and directed edges represent conditional dependencies.
              In clinical question answering, whether an answer is a hallucination cannot be observed directly without clinical review;
              it is treated as a <strong>latent random variable H</strong> conditioned on observable surface metrics.
            </p>
          </div>

          <div className="p-6 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-3">
            <div className="flex items-center gap-2 text-purple-400">
              <CpuChipIcon className="w-5 h-5" />
              <h3 className="font-bold text-base text-white">2. Prior Probabilities P(H_0)</h3>
            </div>
            <p className="text-xs text-gray-300 leading-relaxed">
              The prior distribution P(H_0) = [P(LOW)=0.60, P(MED)=0.25, P(HIGH)=0.15] captures
              baseline clinical hallucination rates observed in retrieval-augmented medical LLMs before evidence conditioning.
              This prevents over-confident deterministic classifications on borderline evidence.
            </p>
          </div>

          <div className="p-6 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-3">
            <div className="flex items-center gap-2 text-emerald-400">
              <ArrowPathIcon className="w-5 h-5" />
              <h3 className="font-bold text-base text-white">3. Forward Filtering Across Time</h3>
            </div>
            <p className="text-xs text-gray-300 leading-relaxed">
              When adaptive correction is executed, the previous belief α(H_t-1) is propagated through
              a transition matrix P(H_t | H_t-1). Forward filtering computes the updated belief:
            </p>
            <div className="p-2.5 rounded bg-[#111827] font-mono text-[11px] text-cyan-300 text-center border border-[#1e2d45]">
              α(H_t) = P(E_t | H_t) × ∑ P(H_t | H_t-1) α(H_t-1)
            </div>
            <p className="text-xs text-gray-300 leading-relaxed">
              This guarantees that prior hallucination history influences the post-correction safety certification.
            </p>
          </div>

          <div className="p-6 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-3">
            <div className="flex items-center gap-2 text-amber-400">
              <ArrowsRightLeftIcon className="w-5 h-5" />
              <h3 className="font-bold text-base text-white">4. Backward Smoothing</h3>
            </div>
            <p className="text-xs text-gray-300 leading-relaxed">
              Once the final corrected answer is generated and re-verified at t=1, backward smoothing propagates evidence backward:
            </p>
            <div className="p-2.5 rounded bg-[#111827] font-mono text-[11px] text-amber-300 text-center border border-[#1e2d45]">
              γ(H_0) ∝ α(H_0) × P(E_1 | H_1)
            </div>
            <p className="text-xs text-gray-300 leading-relaxed">
              This gives researchers a retrospectively smoothed trajectory of how risk evolved during the clinical remediation cycle.
            </p>
          </div>
        </div>

        {/* CPT Table Details */}
        <div className="p-6 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-4">
          <h3 className="text-base font-bold text-white">Observable Evidence Nodes & Discretization Thresholds</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#111827] text-gray-400 font-mono uppercase border-b border-[#1e2d45]">
                <tr>
                  <th className="p-3">Variable Node</th>
                  <th className="p-3">Calculation Basis</th>
                  <th className="p-3">LOW State Range</th>
                  <th className="p-3">MEDIUM State Range</th>
                  <th className="p-3">HIGH State Range</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e2d45] text-gray-300 font-mono">
                <tr>
                  <td className="p-3 text-white font-bold">Retrieval Quality</td>
                  <td className="p-3 font-sans text-gray-400">Mean FAISS cosine similarity of top-K chunks</td>
                  <td className="p-3 text-rose-400">&lt; 0.50</td>
                  <td className="p-3 text-amber-400">0.50 – 0.70</td>
                  <td className="p-3 text-emerald-400">&ge; 0.70</td>
                </tr>
                <tr>
                  <td className="p-3 text-white font-bold">Context Quality</td>
                  <td className="p-3 font-sans text-gray-400">Entity & keyword coverage over medical terms</td>
                  <td className="p-3 text-rose-400">&lt; 0.40</td>
                  <td className="p-3 text-amber-400">0.40 – 0.65</td>
                  <td className="p-3 text-emerald-400">&ge; 0.65</td>
                </tr>
                <tr>
                  <td className="p-3 text-white font-bold">Evidence Consistency</td>
                  <td className="p-3 font-sans text-gray-400">Mean semantic claim-evidence entailment score</td>
                  <td className="p-3 text-rose-400">&lt; 0.50</td>
                  <td className="p-3 text-amber-400">0.50 – 0.75</td>
                  <td className="p-3 text-emerald-400">&ge; 0.75</td>
                </tr>
                <tr>
                  <td className="p-3 text-white font-bold">Unsupported Claim Ratio</td>
                  <td className="p-3 font-sans text-gray-400">Fraction of claims lacking guideline citation</td>
                  <td className="p-3 text-emerald-400">&le; 0.15</td>
                  <td className="p-3 text-amber-400">0.15 – 0.40</td>
                  <td className="p-3 text-rose-400">&gt; 0.40</td>
                </tr>
                <tr>
                  <td className="p-3 text-white font-bold">LLM Confidence</td>
                  <td className="p-3 font-sans text-gray-400">Epistemic certainty score or token log-probabilities</td>
                  <td className="p-3 text-rose-400">&lt; 0.60</td>
                  <td className="p-3 text-amber-400">0.60 – 0.80</td>
                  <td className="p-3 text-emerald-400">&ge; 0.80</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
