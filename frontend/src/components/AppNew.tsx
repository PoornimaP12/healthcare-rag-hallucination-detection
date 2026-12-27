'use client';

import React, { useState, useEffect } from 'react';
import AppLayoutNew from '@/components/AppLayoutNew';
import DisclaimerBanner from '@/components/DisclaimerBanner';
import RestoredHealthcareQAView from '@/components/RestoredHealthcareQAView';
import TopologicalPipelineGraph from '@/components/TopologicalPipelineGraph';
import AdaptiveCorrectionLoopView from '@/components/AdaptiveCorrectionLoopView';
import SubsystemTechSpecs from '@/components/SubsystemTechSpecs';
import { NavTabId } from '@/components/TopbarNew';
import { api, SystemStatusResponse } from '@/lib/api';
import {
  SparklesIcon,
  ShieldCheckIcon,
  CpuChipIcon,
  CommandLineIcon,
  DocumentMagnifyingGlassIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  ArrowPathIcon,
  ServerStackIcon,
  BookOpenIcon,
  ChartBarIcon,
  AcademicCapIcon,
} from '@heroicons/react/24/outline';

interface AppNewProps {
  initialTab?: NavTabId;
}

export default function AppNew({ initialTab = 'home' }: AppNewProps) {
  const [activeTab, setActiveTab] = useState<NavTabId>(initialTab);

  // Console State
  const [consoleStatus, setConsoleStatus] = useState<SystemStatusResponse | null>(null);
  const [consoleLoading, setConsoleLoading] = useState<boolean>(false);
  const [consoleError, setConsoleError] = useState<string | null>(null);

  const fetchConsoleTelemetry = async () => {
    try {
      setConsoleLoading(true);
      const res = await api.getSystemStatus();
      setConsoleStatus(res);
      setConsoleError(null);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to connect to backend telemetry service.';
      setConsoleError(msg);
    } finally {
      setConsoleLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'console' && !consoleStatus) {
      fetchConsoleTelemetry();
    }
  }, [activeTab, consoleStatus]);

  return (
    <AppLayoutNew activeTab={activeTab} onSelectTab={(tab) => setActiveTab(tab)}>
      {/* =========================================================================
          VIEW 1: HOME (MATCHES IMAGE 1 & IMAGE 2)
      ========================================================================= */}
      {activeTab === 'home' && (
        <div className="space-y-16 py-4 animate-fadeIn">
          {/* HERO SECTION (MATCHES IMAGE 2) */}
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
              Conventional LLMs risk generating dangerous medical hallucinations. This research prototype couples{' '}
              <strong>Retrieval-Augmented Generation (RAG)</strong> with <strong>atomic claim decomposition</strong>, a
              formal <strong>Dynamic Bayesian Network (DBN)</strong>, and{' '}
              <strong>closed-loop adaptive query reformulation</strong> to rigorously verify medical consistency before
              delivering answers.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
              <button
                type="button"
                onClick={() => setActiveTab('qa')}
                className="px-6 py-3 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-sm font-semibold shadow-lg shadow-cyan-500/25 transition-all flex items-center gap-2"
              >
                <SparklesIcon className="w-4 h-4" />
                Try Healthcare QA Demo
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('architecture')}
                className="px-6 py-3 rounded-lg bg-[#111827] hover:bg-[#1a2235] border border-[#1e2d45] hover:border-cyan-500/50 text-gray-200 text-sm font-semibold transition-all flex items-center gap-2"
              >
                <CpuChipIcon className="w-4 h-4 text-cyan-400" />
                View System Architecture
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('correction')}
                className="px-6 py-3 rounded-lg bg-[#111827] hover:bg-[#1a2235] border border-[#1e2d45] hover:border-cyan-500/50 text-gray-200 text-sm font-semibold transition-all flex items-center gap-2"
              >
                <AcademicCapIcon className="w-4 h-4 text-purple-400" />
                Adaptive Remediation
              </button>
            </div>
          </section>

          {/* PIPELINE WORKFLOW (MATCHES IMAGE 1 & IMAGE 2) */}
          <section className="space-y-4">
            <div className="text-center space-y-1">
              <h2 className="text-xs font-mono uppercase tracking-widest text-cyan-400">Pipeline Workflow</h2>
              <p className="text-xl font-bold text-white">Closed-Loop Evidence & Risk Pipeline</p>
            </div>

            <div className="p-6 rounded-xl bg-[#0d1526] border border-[#1e2d45] overflow-x-auto">
              <div className="flex items-center justify-between min-w-[950px] gap-2">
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
                      <span className="text-gray-600 text-sm">&rarr;</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </section>

          {/* PARADIGM COMPARISON */}
          <section className="space-y-6">
            <div className="text-center space-y-1">
              <h2 className="text-xs font-mono uppercase tracking-widest text-cyan-400">Architectural Paradigm</h2>
              <p className="text-2xl font-bold text-white">Traditional Baseline RAG vs. Proposed Evidence-Grounded System</p>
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
                  <span>&rarr;</span>
                  <span>Generate</span>
                  <span>&rarr;</span>
                  <span className="text-amber-400">Deliver Answer</span>
                </div>
                <ul className="space-y-2 text-xs text-gray-400">
                  <li className="flex items-start gap-2">
                    <span className="text-rose-400">&times;</span>
                    <span>No independent verification of whether the answer contains unsupported assertions.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-rose-400">&times;</span>
                    <span>No quantitative hallucination risk quantification or confidence calibration.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-rose-400">&times;</span>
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
                  <span>&rarr;</span>
                  <span>Generate</span>
                  <span>&rarr;</span>
                  <span>Detect</span>
                  <span>&rarr;</span>
                  <span>DBN Risk</span>
                  <span>&rarr;</span>
                  <span className="text-rose-400 font-bold">Adaptive Correct</span>
                  <span>&rarr;</span>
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

          {/* CORE MODULES (6 CARDS) */}
          <section className="space-y-6">
            <div className="text-center space-y-1">
              <h2 className="text-xs font-mono uppercase tracking-widest text-cyan-400">Core Modules</h2>
              <p className="text-2xl font-bold text-white">System Architecture & Capabilities</p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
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
              ].map((feat) => {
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

          {/* SYSTEM CAPABILITIES SPECIFICATIONS */}
          <section className="p-6 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-4">
            <div className="flex items-center justify-between border-b border-[#1e2d45] pb-3">
              <div>
                <h3 className="text-sm font-bold text-white">System Infrastructure Specifications</h3>
                <p className="text-xs text-gray-400">Empirically configured research pipeline modules</p>
              </div>
              <span className="text-xs font-mono text-cyan-400">v1.0.0-academic</span>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Knowledge Base', value: 'Authoritative Clinical Guidelines', detail: 'CDC, WHO, ADA, AHA standards' },
                { label: 'Vector Index', value: 'FAISS FlatIP Cosine Space', detail: 'Exact similarity search on 384-dim embeddings' },
                { label: 'Probabilistic Engine', value: '2-Time-Slice DBN (2-TBN)', detail: 'Forward filtering & backward smoothing' },
                { label: 'Verification Policy', value: 'Empirical Grounding Validation', detail: 'Risk thresholding (Low < 0.40, High >= 0.70)' },
              ].map((cap) => (
                <div key={cap.label} className="p-4 rounded-lg bg-[#111827] border border-[#1e2d45] space-y-1">
                  <div className="text-[11px] font-mono text-gray-400 uppercase">{cap.label}</div>
                  <div className="text-sm font-semibold text-cyan-300">{cap.value}</div>
                  <div className="text-[11px] text-gray-500">{cap.detail}</div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* =========================================================================
          VIEW 2: HEALTHCARE QA DEMO (WITH VOICE ASSISTANCE)
      ========================================================================= */}
      {activeTab === 'qa' && (
        <RestoredHealthcareQAView />
      )}

      {/* =========================================================================
          VIEW 3: TOPOLOGICAL PIPELINE SECTION & SUBSYSTEM TECHNICAL SPECIFICATIONS
      ========================================================================= */}
      {activeTab === 'architecture' && (
        <div className="space-y-10 py-4 animate-fadeIn">
          {/* Top: Topological Pipeline Section */}
          <TopologicalPipelineGraph />

          {/* Under Topological Pipeline: Subsystem Technical Specifications */}
          <div className="space-y-4 pt-4 border-t border-[#1e2d45]/70">
            <SubsystemTechSpecs />
          </div>
        </div>
      )}

      {/* =========================================================================
          VIEW 4: ADAPTIVE CORRECTION (MATCHES IMAGE 3 & IMAGE 4)
      ========================================================================= */}
      {activeTab === 'correction' && (
        <div className="space-y-10 py-4 animate-fadeIn">
          {/* Header */}
          <div className="space-y-2 border-b border-[#1e2d45] pb-6">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-cyan-950/70 border border-cyan-500/30 text-xs text-cyan-300 font-mono">
              <ArrowPathIcon className="w-3.5 h-3.5 text-cyan-400" />
              Closed-Loop Self-Remediation
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              Adaptive Closed-Loop Correction
            </h1>
            <p className="text-sm text-gray-400 max-w-3xl">
              How autonomous targeted query reformulation, evidence reconciliation, and multi-slice Bayesian re-verification
              systematically remediate clinical hallucinations without blind regeneration.
            </p>
          </div>

          <DisclaimerBanner />

          {/* Adaptive Correction Sequence & Verification Policy */}
          <AdaptiveCorrectionLoopView />
        </div>
      )}

      {/* =========================================================================
          VIEW 5: OPERATIONS CONSOLE
      ========================================================================= */}
      {activeTab === 'console' && (
        <div className="space-y-10 py-4 animate-fadeIn">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1e2d45] pb-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-cyan-950/70 border border-cyan-500/30 text-xs text-cyan-300 font-mono">
                <CommandLineIcon className="w-3.5 h-3.5 text-cyan-400" />
                Operational Telemetry & Component Status
              </div>
              <h1 className="text-3xl font-extrabold text-white tracking-tight">
                Research & Operations Console
              </h1>
              <p className="text-sm text-gray-400 max-w-3xl">
                Real-time operational health, FAISS vector index status, knowledge base metrics, and backend telemetry.
              </p>
            </div>

            <button
              type="button"
              onClick={fetchConsoleTelemetry}
              disabled={consoleLoading}
              className="px-4 py-2 rounded-lg bg-[#111827] hover:bg-[#1a2235] border border-[#1e2d45] hover:border-cyan-500/40 text-xs font-mono text-cyan-300 transition-all flex items-center gap-2"
            >
              <ArrowPathIcon className={`w-3.5 h-3.5 ${consoleLoading ? 'animate-spin' : ''}`} />
              Refresh Telemetry
            </button>
          </div>

          <DisclaimerBanner />

          {/* Console Error */}
          {consoleError && (
            <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-500/40 flex items-start gap-3 text-rose-300 text-sm">
              <ExclamationCircleIcon className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-bold">Telemetry Connection Warning</div>
                <p className="text-xs text-rose-200/90 leading-relaxed">{consoleError}</p>
              </div>
            </div>
          )}

          {/* Telemetry Overview Cards */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-2">
              <div className="flex items-center justify-between text-gray-400">
                <span className="text-xs font-mono uppercase">Backend Server</span>
                <ServerStackIcon className="w-4 h-4 text-cyan-400" />
              </div>
              <div className="text-xl font-bold text-white">
                {consoleStatus?.backend === 'online' ? (
                  <span className="text-emerald-400 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                    Online (:8000)
                  </span>
                ) : (
                  <span className="text-amber-400">Connecting...</span>
                )}
              </div>
              <div className="text-[11px] text-gray-500 font-mono">FastAPI Python Runtime</div>
            </div>

            <div className="p-5 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-2">
              <div className="flex items-center justify-between text-gray-400">
                <span className="text-xs font-mono uppercase">Knowledge Base</span>
                <BookOpenIcon className="w-4 h-4 text-blue-400" />
              </div>
              <div className="text-xl font-bold text-cyan-300">
                {consoleStatus?.knowledge_base?.document_count ?? '5'} Clinical Documents
              </div>
              <div className="text-[11px] text-gray-500 font-mono">
                ADA, ACC/AHA, GINA, WHO Guidelines
              </div>
            </div>

            <div className="p-5 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-2">
              <div className="flex items-center justify-between text-gray-400">
                <span className="text-xs font-mono uppercase">FAISS Vectors</span>
                <CpuChipIcon className="w-4 h-4 text-purple-400" />
              </div>
              <div className="text-xl font-bold text-purple-300">
                {consoleStatus?.faiss?.total_vectors ?? '33'} Vectors Indexed
              </div>
              <div className="text-[11px] text-gray-500 font-mono">
                {consoleStatus?.faiss?.dimension ?? '384'} Dimensions (FlatIP)
              </div>
            </div>

            <div className="p-5 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-2">
              <div className="flex items-center justify-between text-gray-400">
                <span className="text-xs font-mono uppercase">Embedding Engine</span>
                <SparklesIcon className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-xl font-bold text-emerald-300 truncate">
                all-MiniLM-L6-v2
              </div>
              <div className="text-[11px] text-gray-500 font-mono">Sentence-Transformers</div>
            </div>
          </div>
        </div>
      )}
    </AppLayoutNew>
  );
}
