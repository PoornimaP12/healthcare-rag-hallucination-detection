'use client';

import React from 'react';
import Link from 'next/link';
import AppLayout from '@/components/AppLayout';
import {
  SparklesIcon,
  ShieldCheckIcon,
  CpuChipIcon,
  ArrowPathIcon,
  ChartBarIcon,
  DocumentMagnifyingGlassIcon,
  AcademicCapIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';

const features = [
  {
    title: 'Clinical Knowledge Retrieval',
    desc: 'Dense vector retrieval powered by FAISS and Sentence-Transformers over authoritative clinical guidelines (ADA, ACC, GINA, WHO).',
    icon: DocumentMagnifyingGlassIcon,
    tag: 'RAG Pipeline',
  },
  {
    title: 'Evidence-Grounded Synthesis',
    desc: 'Constrained generation adhering strictly to retrieved evidence with strict clinical disclaimer bounds and citation attribution.',
    icon: ShieldCheckIcon,
    tag: 'Evidence Grounding',
  },
  {
    title: 'Atomic Claim Decomposition',
    desc: 'Parses generated responses into testable clinical propositions and evaluates semantic alignment against retrieved passages.',
    icon: SparklesIcon,
    tag: 'Hallucination Detection',
  },
  {
    title: 'Dynamic Bayesian Network',
    desc: '2-Time-Slice probabilistic graphical model (2-TBN) performing forward filtering and backward smoothing to estimate posterior hallucination risk.',
    icon: ChartBarIcon,
    tag: 'DBN Risk Estimation',
  },
  {
    title: 'Adaptive Closed-Loop Correction',
    desc: 'When high risk is detected, the system autonomously identifies missing evidence, reformulates queries, re-retrieves, and regenerates answers.',
    icon: ArrowPathIcon,
    tag: 'Adaptive Correction',
  },
  {
    title: 'Authoritative Medical Scope',
    desc: 'Curated knowledge base covering chronic disease guidelines: Diabetes, Hypertension, Asthma, Anemia, and Cardiovascular Prevention.',
    icon: CpuChipIcon,
    tag: 'Healthcare Focus',
  },
];

const capabilities = [
  { label: 'Knowledge Base', value: 'Authoritative Clinical Guidelines', detail: 'CDC, WHO, ADA, AHA standards' },
  { label: 'Vector Index', value: 'FAISS FlatIP Cosine Space', detail: 'Exact similarity search on 384-dim embeddings' },
  { label: 'Probabilistic Engine', value: '2-Time-Slice DBN (2-TBN)', detail: 'Forward filtering & backward smoothing' },
  { label: 'Verification Policy', value: 'Empirical Grounding Validation', detail: 'Risk thresholding (Low < 0.40, High >= 0.70)' },
];

export default function HomePage() {
  return (
    <AppLayout>
      <div className="space-y-16 py-4">
        {/* HERO SECTION */}
        <section className="text-center space-y-6 max-w-4xl mx-auto pt-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-950/70 border border-cyan-500/40 text-xs text-cyan-300 font-mono">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            Academic Research Prototype • Clinical RAG Reliability
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight">
            Hallucination Detection &{' '}
            <span className="bg-gradient-to-r from-cyan-400 via-teal-300 to-blue-500 bg-clip-text text-transparent">
              Adaptive Correction
            </span>{' '}
            for RAG in Healthcare
          </h1>

          <p className="text-lg sm:text-xl text-gray-300 font-medium">
            An Evidence-Grounded AI System for Reliable Healthcare Question Answering
          </p>

          <p className="text-sm sm:text-base text-gray-400 max-w-2xl mx-auto leading-relaxed">
            Conventional LLMs risk generating dangerous medical hallucinations. This research prototype couples
            <strong> Retrieval-Augmented Generation (RAG)</strong> with <strong>atomic claim decomposition</strong>,
            a formal <strong>Dynamic Bayesian Network (DBN)</strong>, and <strong>closed-loop adaptive query reformulation</strong>
            to rigorously verify medical consistency before delivering answers.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <Link
              href="/healthcare-qa-demo"
              className="px-6 py-3 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-sm font-semibold shadow-lg shadow-cyan-500/25 transition-all flex items-center gap-2"
            >
              <SparklesIcon className="w-4 h-4" />
              Try Healthcare QA Demo
            </Link>
            <Link
              href="/system-architecture"
              className="px-6 py-3 rounded-lg bg-[#111827] hover:bg-[#1a2235] border border-[#1e2d45] hover:border-cyan-500/50 text-gray-200 text-sm font-semibold transition-all flex items-center gap-2"
            >
              <CpuChipIcon className="w-4 h-4 text-cyan-400" />
              View System Architecture
            </Link>
            <Link
              href="/research"
              className="px-6 py-3 rounded-lg bg-[#111827] hover:bg-[#1a2235] border border-[#1e2d45] hover:border-cyan-500/50 text-gray-200 text-sm font-semibold transition-all flex items-center gap-2"
            >
              <AcademicCapIcon className="w-4 h-4 text-purple-400" />
              Research Overview
            </Link>
          </div>
        </section>

        {/* PIPELINE VISUALIZATION */}
        <section className="space-y-4">
          <div className="text-center space-y-1">
            <h2 className="text-xs font-mono uppercase tracking-widest text-cyan-400">Pipeline Workflow</h2>
            <p className="text-xl font-bold text-white">Closed-Loop Evidence & Risk Pipeline</p>
          </div>

          <div className="p-6 rounded-xl bg-[#0d1526] border border-[#1e2d45] overflow-x-auto">
            <div className="flex items-center justify-between min-w-[900px] gap-2">
              {[
                { step: '1', name: 'User Question', color: 'border-blue-500/40 text-blue-300' },
                { step: '2', name: 'Retrieve (FAISS)', color: 'border-cyan-500/40 text-cyan-300' },
                { step: '3', name: 'Generate Answer', color: 'border-purple-500/40 text-purple-300' },
                { step: '4', name: 'Extract Claims', color: 'border-amber-500/40 text-amber-300' },
                { step: '5', name: 'DBN Risk Model', color: 'border-rose-500/40 text-rose-300' },
                { step: '6', name: 'Decision Engine', color: 'border-emerald-500/40 text-emerald-300' },
                { step: '7', name: 'Adaptive Correct', color: 'border-rose-500/40 text-rose-300' },
                { step: '8', name: 'Re-Retrieve', color: 'border-cyan-500/40 text-cyan-300' },
                { step: '9', name: 'Re-Verify', color: 'border-teal-500/40 text-teal-300' },
                { step: '10', name: 'Verified Answer', color: 'border-emerald-500 text-emerald-300 font-bold' },
              ].map((item, idx, arr) => (
                <React.Fragment key={item.step}>
                  <div className={`px-3 py-2 rounded-lg bg-[#111827] border text-xs text-center flex-1 ${item.color}`}>
                    <div className="text-[10px] font-mono text-gray-500">Stage {item.step}</div>
                    <div className="font-medium whitespace-nowrap mt-0.5">{item.name}</div>
                  </div>
                  {idx < arr.length - 1 && (
                    <span className="text-gray-600 text-sm">→</span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </section>

        {/* INNOVATION COMPARISON */}
        <section className="space-y-6">
          <div className="text-center space-y-1">
            <h2 className="text-xs font-mono uppercase tracking-widest text-cyan-400">Architectural Paradigm</h2>
            <p className="text-2xl font-bold text-white">Traditional RAG vs. Proposed Evidence-Grounded System</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Traditional RAG */}
            <div className="p-6 rounded-xl bg-[#0d1526]/80 border border-[#1e2d45] space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-300 text-sm">Traditional Baseline RAG</h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-gray-800 text-gray-400">Open-Loop</span>
              </div>
              <div className="p-3 rounded-lg bg-[#111827] font-mono text-xs text-gray-400 flex items-center gap-2">
                <span>Retrieve</span>
                <span>→</span>
                <span>Generate</span>
                <span>→</span>
                <span className="text-amber-400">Deliver Answer</span>
              </div>
              <ul className="space-y-2 text-xs text-gray-400">
                <li className="flex items-start gap-2">
                  <span className="text-rose-400">✕</span>
                  <span>No independent verification of whether the answer contains unsupported assertions.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-rose-400">✕</span>
                  <span>No quantitative hallucination risk quantification or confidence calibration.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-rose-400">✕</span>
                  <span>If retrieved context is incomplete, the LLM hallucinates facts without recourse.</span>
                </li>
              </ul>
            </div>

            {/* Proposed System */}
            <div className="p-6 rounded-xl bg-gradient-to-b from-[#0d1526] to-[#132238] border border-cyan-500/40 space-y-4 shadow-lg shadow-cyan-950/30">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-cyan-300 text-sm">Proposed Adaptive DBN-RAG</h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-500/30">Closed-Loop</span>
              </div>
              <div className="p-3 rounded-lg bg-[#111827] font-mono text-xs text-cyan-300 flex items-center flex-wrap gap-1.5">
                <span>Retrieve</span>
                <span>→</span>
                <span>Generate</span>
                <span>→</span>
                <span>Detect</span>
                <span>→</span>
                <span>DBN Risk</span>
                <span>→</span>
                <span className="text-rose-400 font-bold">Adaptive Correct</span>
                <span>→</span>
                <span className="text-emerald-400 font-bold">Re-Verify</span>
              </div>
              <ul className="space-y-2 text-xs text-gray-300">
                <li className="flex items-start gap-2">
                  <CheckCircleIcon className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Decomposes answers into atomic propositions checked against clinical guidelines.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircleIcon className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Dynamic Bayesian Network propagates posterior risk with temporal smoothing.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircleIcon className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Targeted query reformulation retrieves missing facts to correct high-risk assertions.</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* FEATURE CARDS */}
        <section className="space-y-6">
          <div className="text-center space-y-1">
            <h2 className="text-xs font-mono uppercase tracking-widest text-cyan-400">Core Modules</h2>
            <p className="text-2xl font-bold text-white">System Architecture & Capabilities</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="p-5 rounded-xl bg-[#0d1526] border border-[#1e2d45] hover:border-cyan-500/40 transition-all space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-lg bg-cyan-950/70 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#111827] text-gray-400 border border-[#1e2d45]">
                      {feat.tag}
                    </span>
                  </div>
                  <h3 className="font-semibold text-white text-sm">{feat.title}</h3>
                  <p className="text-xs text-gray-400 leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* SYSTEM CAPABILITIES AUDIT */}
        <section className="p-6 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-4">
          <div className="flex items-center justify-between border-b border-[#1e2d45] pb-3">
            <div>
              <h3 className="text-sm font-bold text-white">System Infrastructure Specifications</h3>
              <p className="text-xs text-gray-400">Empirically configured research pipeline modules</p>
            </div>
            <span className="text-xs font-mono text-cyan-400">v1.0.0-academic</span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {capabilities.map((cap) => (
              <div key={cap.label} className="p-4 rounded-lg bg-[#111827] border border-[#1e2d45] space-y-1">
                <div className="text-[11px] font-mono text-gray-400 uppercase">{cap.label}</div>
                <div className="text-sm font-semibold text-cyan-300">{cap.value}</div>
                <div className="text-[11px] text-gray-500">{cap.detail}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppLayout>
  );
}
