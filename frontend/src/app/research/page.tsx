'use client';

import React from 'react';
import AppLayout from '@/components/AppLayout';
import DisclaimerBanner from '@/components/DisclaimerBanner';
import {
  AcademicCapIcon,
  LightBulbIcon,
  ShieldCheckIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  CpuChipIcon,
} from '@heroicons/react/24/outline';

export default function ResearchPage() {
  return (
    <AppLayout>
      <div className="space-y-10 py-4 max-w-5xl mx-auto">
        {/* Header */}
        <div className="space-y-2 border-b border-[#1e2d45] pb-6">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-cyan-950/70 border border-cyan-500/30 text-xs text-cyan-300 font-mono">
            <AcademicCapIcon className="w-3.5 h-3.5 text-cyan-400" />
            Academic Research Overview
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Academic Research Methodology & System Formulation
          </h1>
          <p className="text-sm text-gray-400 max-w-3xl">
            Formal documentation of the research questions, problem statement, mathematical grounding,
            and experimental contributions for the project: <em>Hallucination Detection and Adaptive Correction for Retrieval-Augmented Generation in Healthcare</em>.
          </p>
        </div>

        <DisclaimerBanner />

        {/* Problem Statement & Motivation */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="p-6 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-3">
            <h3 className="font-bold text-base text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-400" />
              Problem Statement
            </h3>
            <p className="text-xs text-gray-300 leading-relaxed">
              Large Language Models (LLMs) deployed in clinical question-answering systems frequently hallucinate factually
              inaccurate disease symptoms, inappropriate pharmaceutical interventions, and fabricated clinical citations.
              In healthcare, even a single subtle hallucination can lead to misdiagnosis, medication errors, and patient mortality.
            </p>
          </div>

          <div className="p-6 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-3">
            <h3 className="font-bold text-base text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400" />
              Motivation
            </h3>
            <p className="text-xs text-gray-300 leading-relaxed">
              Standard Retrieval-Augmented Generation (RAG) reduces hallucinations by supplying external context.
              However, when retrieved passages are partial, contradictory, or complex, the LLM still fills gaps with stochastic guesses.
              Existing frameworks lack a formal mechanism to <strong>quantify hallucination risk probabilistically</strong> and
              <strong> dynamically remediate knowledge deficits</strong> via closed-loop feedback.
            </p>
          </div>
        </div>

        {/* Research Gap & Objectives */}
        <div className="p-6 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-4">
          <h3 className="font-bold text-base text-white">Research Gap & Primary Objectives</h3>
          <div className="grid md:grid-cols-2 gap-6 text-xs text-gray-300 leading-relaxed">
            <div className="space-y-2">
              <div className="text-amber-400 font-mono font-bold uppercase">Identified Research Gap</div>
              <p>
                1. Most hallucination detectors produce static binary labels without capturing temporal risk propagation across iterative generation passes.<br />
                2. Self-correction mechanisms often rely on unconstrained &ldquo;re-prompting&rdquo;, which merely repeats stochastic errors without retrieving the missing ground-truth facts.
              </p>
            </div>
            <div className="space-y-2">
              <div className="text-emerald-400 font-mono font-bold uppercase">Primary Research Objectives</div>
              <p>
                1. Formulate a 2-Time-Slice Dynamic Bayesian Network (2-TBN) that models hallucination risk as a latent temporal state.<br />
                2. Decompose candidate responses into atomic clinical claims evaluated against authoritative clinical practice guidelines.<br />
                3. Design an adaptive closed-loop correction algorithm that isolates missing evidence, reformulates queries, re-retrieves, and re-verifies.
              </p>
            </div>
          </div>
        </div>

        {/* Research Questions (RQs) */}
        <div className="p-6 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-4">
          <h3 className="font-bold text-base text-white">Research Questions</h3>
          <div className="grid sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-lg bg-[#111827] border border-[#1e2d45] space-y-2">
              <div className="font-mono text-cyan-400 font-bold">RQ1: Risk Modeling</div>
              <p className="text-gray-300 leading-relaxed">
                Can a Dynamic Bayesian Network combining vector retrieval quality, context coverage, claim entailment, and LLM confidence accurately predict clinical hallucination risk?
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[#111827] border border-[#1e2d45] space-y-2">
              <div className="font-mono text-teal-400 font-bold">RQ2: Atomic Claim Grounding</div>
              <p className="text-gray-300 leading-relaxed">
                Does decomposing generated clinical text into atomic propositions improve semantic consistency tracking compared to coarse sentence-level or passage-level evaluation?
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[#111827] border border-[#1e2d45] space-y-2">
              <div className="font-mono text-purple-400 font-bold">RQ3: Adaptive Remediation</div>
              <p className="text-gray-300 leading-relaxed">
                To what degree does targeted query reformulation and closed-loop re-retrieval reduce posterior hallucination risk compared to standard static RAG pipelines?
              </p>
            </div>
          </div>
        </div>

        {/* Research Contributions & Innovation */}
        <div className="p-6 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-4">
          <h3 className="font-bold text-base text-white">Scientific Contributions & Key Innovations</h3>
          <div className="grid md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-lg bg-[#111827] border border-cyan-500/30 space-y-2">
              <div className="font-bold text-cyan-300">1. Probabilistic Temporal Risk Modeling</div>
              <p className="text-gray-300 leading-relaxed">
                Pioneers the application of 2-TBN graphical models to RAG pipelines, maintaining prior belief states and applying Bayesian forward filtering and backward smoothing across correction cycles.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[#111827] border border-cyan-500/30 space-y-2">
              <div className="font-bold text-cyan-300">2. Empirical Claim-Level Verification</div>
              <p className="text-gray-300 leading-relaxed">
                Replaces black-box LLM scoring with measurable, reproducible claim-evidence similarity, unsupported claim ratio, and query-context overlap.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[#111827] border border-cyan-500/30 space-y-2">
              <div className="font-bold text-cyan-300">3. Closed-Loop Targeted Remediation</div>
              <p className="text-gray-300 leading-relaxed">
                Autonomous agentic query reformulation isolates ungrounded clinical propositions, searches for the missing facts in vector space, and reconciles evidence sets.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[#111827] border border-cyan-500/30 space-y-2">
              <div className="font-bold text-cyan-300">4. Transparent Evaluation Infrastructure</div>
              <p className="text-gray-300 leading-relaxed">
                Full academic honesty: benchmark harness reporting Precision@K, MRR, Faithfulness, and ROC-AUC with zero fabricated metrics when un-evaluated.
              </p>
            </div>
          </div>
        </div>

        {/* Limitations & Future Work */}
        <div className="grid md:grid-cols-2 gap-6 text-xs">
          <div className="p-6 rounded-xl bg-[#0d1526] border border-amber-500/30 space-y-3">
            <h3 className="font-bold text-base text-amber-300 flex items-center gap-2">
              <ExclamationTriangleIcon className="w-5 h-5" />
              Limitations & Assumptions
            </h3>
            <ul className="space-y-1.5 text-gray-300 list-disc list-inside leading-relaxed">
              <li>Current CPT parameters are structured from clinical domain heuristics rather than trained on multi-center annotated clinical corpora.</li>
              <li>Knowledge base currently contains selected authoritative guideline documents for 5 chronic disease conditions.</li>
              <li>Claim decomposition uses rule-based and semantic heuristics, which may occasionally segment complex compound medical conditions imperfectly.</li>
            </ul>
          </div>

          <div className="p-6 rounded-xl bg-[#0d1526] border border-purple-500/30 space-y-3">
            <h3 className="font-bold text-base text-purple-300 flex items-center gap-2">
              <CpuChipIcon className="w-5 h-5" />
              Future Directions
            </h3>
            <ul className="space-y-1.5 text-gray-300 list-disc list-inside leading-relaxed">
              <li>Train DBN parameters using Expectation-Maximization (EM) on clinical hallucination benchmarks (Med-HALT, PubMedQA).</li>
              <li>Integrate multi-agent clinical consensus panels where specialized agents independently audit pharmacological interactions.</li>
              <li>Expand vector database to full PubMed Central Open Access subset and real-time clinical trial registries.</li>
            </ul>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
