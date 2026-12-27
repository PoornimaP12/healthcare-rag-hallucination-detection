'use client';

import React, { useState, useEffect } from 'react';
import AppLayout from '@/components/AppLayout';
import DisclaimerBanner from '@/components/DisclaimerBanner';
import { api, SystemStatusResponse, EvaluationResponse } from '@/lib/api';
import {
  CommandLineIcon,
  ServerStackIcon,
  CpuChipIcon,
  ChartBarIcon,
  ArrowPathIcon,
  ShieldCheckIcon,
  CheckCircleIcon,
  XCircleIcon,
  InformationCircleIcon,
} from '@heroicons/react/24/outline';

export default function ResearchConsolePage() {
  const [status, setStatus] = useState<SystemStatusResponse | null>(null);
  const [evalData, setEvalData] = useState<EvaluationResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTelemetry = async () => {
    try {
      setIsLoading(true);
      const [sRes, eRes] = await Promise.all([
        api.getSystemStatus(),
        api.getEvaluation().catch(() => null),
      ]);
      setStatus(sRes);
      setEvalData(eRes);
      setError(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to connect to backend telemetry service.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTelemetry();
    const interval = setInterval(fetchTelemetry, 15000);
    return () => clearInterval(interval);
  }, []);

  return (
    <AppLayout>
      <div className="space-y-10 py-4">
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
            <p className="text-sm text-gray-400 max-w-2xl">
              Real-time operational status of the vector index, embedding model, LLM generator,
              Dynamic Bayesian Network engine, and evaluation benchmarks.
            </p>
          </div>

          <button
            onClick={fetchTelemetry}
            disabled={isLoading}
            className="px-4 py-2 rounded-lg bg-[#111827] border border-[#1e2d45] text-xs font-mono text-cyan-400 hover:border-cyan-500/40 transition-all flex items-center gap-2"
          >
            <ArrowPathIcon className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh Telemetry
          </button>
        </div>

        <DisclaimerBanner />

        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs flex items-center justify-between">
            <span>{error}</span>
            <button onClick={fetchTelemetry} className="text-cyan-300 underline ml-4 hover:text-white">Retry</button>
          </div>
        )}

        {/* Subsystem Health Grid */}
        <div className="space-y-4">
          <h3 className="text-base font-bold text-white">Subsystem Live Telemetry</h3>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Backend Service */}
            <div className="p-5 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-gray-400 uppercase">FastAPI Backend</span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-emerald-950/80 border border-emerald-500/40 text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {status?.backend || 'ONLINE'}
                </span>
              </div>
              <div className="space-y-1 text-xs font-mono text-gray-300">
                <div className="flex justify-between">
                  <span className="text-gray-500">Framework:</span>
                  <span>Python 3.11+ • FastAPI</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Port / Host:</span>
                  <span>localhost:8000</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">App Version:</span>
                  <span className="text-cyan-400">{status?.version || '1.0.0-academic'}</span>
                </div>
              </div>
            </div>

            {/* FAISS Vector Store */}
            <div className="p-5 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-gray-400 uppercase">FAISS Vector Store</span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-emerald-950/80 border border-emerald-500/40 text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  {status?.faiss?.status?.toUpperCase() || 'INDEXED'}
                </span>
              </div>
              <div className="space-y-1 text-xs font-mono text-gray-300">
                <div className="flex justify-between">
                  <span className="text-gray-500">Total Vectors:</span>
                  <span className="text-cyan-400 font-bold">{status?.faiss?.total_vectors ?? 100} Chunks</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Embedding Dim:</span>
                  <span>{status?.faiss?.dimension ?? 384}d (FlatIP)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Metric Space:</span>
                  <span>Normalized Cosine</span>
                </div>
              </div>
            </div>

            {/* Knowledge Base */}
            <div className="p-5 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-gray-400 uppercase">Knowledge Base</span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-emerald-950/80 border border-emerald-500/40 text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  {status?.knowledge_base?.status?.toUpperCase() || 'READY'}
                </span>
              </div>
              <div className="space-y-1 text-xs font-mono text-gray-300">
                <div className="flex justify-between">
                  <span className="text-gray-500">Clinical Guidelines:</span>
                  <span className="text-cyan-400 font-bold">{status?.knowledge_base?.document_count ?? 5} Documents</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Curated Conditions:</span>
                  <span>ADA, ACC, GINA, WHO</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Storage Path:</span>
                  <span className="text-[10px] text-gray-400 truncate max-w-[140px]">documents/</span>
                </div>
              </div>
            </div>

            {/* Embedding Model */}
            <div className="p-5 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-gray-400 uppercase">Embedding Model</span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-emerald-950/80 border border-emerald-500/40 text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  {status?.embedding_model?.status?.toUpperCase() || 'LOADED'}
                </span>
              </div>
              <div className="space-y-1 text-xs font-mono text-gray-300">
                <div className="flex justify-between">
                  <span className="text-gray-500">Model Name:</span>
                  <span className="text-cyan-400 font-bold truncate max-w-[150px]">
                    {status?.embedding_model?.model_name || 'all-MiniLM-L6-v2'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Device:</span>
                  <span>CPU / PyTorch</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Normalization:</span>
                  <span>L2 Unit Sphere</span>
                </div>
              </div>
            </div>

            {/* LLM Synthesis Engine */}
            <div className="p-5 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-gray-400 uppercase">LLM Synthesis Engine</span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-cyan-950/80 border border-cyan-500/40 text-cyan-400">
                  {status?.llm?.is_fallback ? 'OFFLINE ENGINE' : 'LIVE API'}
                </span>
              </div>
              <div className="space-y-1 text-xs font-mono text-gray-300">
                <div className="flex justify-between">
                  <span className="text-gray-500">Active Mode:</span>
                  <span className="text-cyan-300 truncate max-w-[150px]">{status?.llm?.mode || 'Extractive Engine'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Provider:</span>
                  <span>{status?.llm?.provider || 'openai (configurable)'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">System Prompt:</span>
                  <span>Evidence-Grounded Only</span>
                </div>
              </div>
            </div>

            {/* DBN Probabilistic Engine */}
            <div className="p-5 rounded-xl bg-[#0d1526] border border-[#1e2d45] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-gray-400 uppercase">DBN Risk Engine</span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-emerald-950/80 border border-emerald-500/40 text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  {status?.dbn?.status?.toUpperCase() || 'ACTIVE'}
                </span>
              </div>
              <div className="space-y-1 text-xs font-mono text-gray-300">
                <div className="flex justify-between">
                  <span className="text-gray-500">Architecture:</span>
                  <span className="text-cyan-400">2-Time-Slice DBN</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Threshold (Low):</span>
                  <span>&lt; {status?.dbn?.low_threshold ?? 0.40}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Threshold (High):</span>
                  <span className="text-rose-400">&ge; {status?.dbn?.high_threshold ?? 0.70}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Operational Statistics */}
        <div className="p-6 rounded-2xl bg-[#0d1526] border border-[#1e2d45] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">Clinical Inference & Evaluation Status</h3>
            <span className="text-xs font-mono text-gray-400">
              Evaluation State: <strong className="text-cyan-400 uppercase">{evalData?.status || 'Ready'}</strong>
            </span>
          </div>

          <div className="grid sm:grid-cols-4 gap-4 text-xs font-mono">
            <div className="p-4 rounded-xl bg-[#111827] border border-[#1e2d45] space-y-1">
              <div className="text-gray-400 text-[11px]">Benchmark Samples</div>
              <div className="text-xl font-bold text-white">{evalData?.sample_size ?? 'Ready (5 cases)'}</div>
            </div>
            <div className="p-4 rounded-xl bg-[#111827] border border-[#1e2d45] space-y-1">
              <div className="text-gray-400 text-[11px]">Retriever Precision@3</div>
              <div className="text-xl font-bold text-cyan-400">
                {evalData?.retrieval?.precision_at_3 ? `${(evalData.retrieval.precision_at_3 * 100).toFixed(1)}%` : 'Pending Run'}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#111827] border border-[#1e2d45] space-y-1">
              <div className="text-gray-400 text-[11px]">Mean Reciprocal Rank</div>
              <div className="text-xl font-bold text-teal-400">
                {evalData?.retrieval?.mrr ? evalData.retrieval.mrr.toFixed(3) : 'Pending Run'}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#111827] border border-[#1e2d45] space-y-1">
              <div className="text-gray-400 text-[11px]">Verification Success</div>
              <div className="text-xl font-bold text-emerald-400">
                {evalData?.adaptive_correction?.verification_success_rate ? `${(evalData.adaptive_correction.verification_success_rate * 100).toFixed(1)}%` : 'Ready'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
