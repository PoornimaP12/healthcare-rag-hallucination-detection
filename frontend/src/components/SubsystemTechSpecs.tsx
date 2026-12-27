'use client';

import React, { useState } from 'react';
import {
  CircleStackIcon,
  SparklesIcon,
  ShieldCheckIcon,
  ChartBarIcon,
  ArrowPathIcon,
  ClockIcon,
  CheckBadgeIcon,
  ChevronDownIcon,
  ChevronUpIcon,
} from '@heroicons/react/24/outline';

interface TechSpec {
  id: string;
  letter: string;
  title: string;
  purpose: string;
  inputOutput: string;
  role: string;
  modelMethod: string;
  implementationDetails: string[];
  icon: React.ComponentType<{ className?: string }>;
  accentColor: string;
  badge: string;
}

const specs: TechSpec[] = [
  {
    id: 'vector-store',
    letter: 'A',
    title: 'Vector Store & Dense Embeddings',
    purpose: 'Generates semantic vector embeddings and executes sub-millisecond nearest-neighbor search over clinical guidelines.',
    inputOutput: 'Input: Guideline text chunks → Output: 384-dimensional unit-normalized float32 vectors → Top-K retrieved passages with cosine scores.',
    role: 'Acts as the authoritative medical knowledge foundation, grounding LLM synthesis in CDC, WHO, ADA, and ACC/AHA guidelines.',
    modelMethod: 'sentence-transformers/all-MiniLM-L6-v2 (dim=384) + FAISS IndexFlatIP (exact cosine similarity).',
    implementationDetails: [
      'Embedding Model: sentence-transformers/all-MiniLM-L6-v2 (384 dimensions, normalized).',
      'Index Topology: FAISS IndexFlatIP (exact inner-product in normalized space = cosine similarity).',
      'Persistence: Serialized to index.faiss with metadata mapping in metadata.pkl.',
      'Retrieval Policy: Default TOP_K=5, similarity floor cutoff at 0.35.',
    ],
    icon: CircleStackIcon,
    accentColor: 'border-blue-500/40 text-blue-400',
    badge: 'FAISS FlatIP • 384-dim',
  },
  {
    id: 'claim-decomposer',
    letter: 'B',
    title: 'Atomic Claim Decomposer',
    purpose: 'Decomposes unstructured clinical text into atomic, independent propositional assertions suitable for factual verification.',
    inputOutput: 'Input: Generated answer text → Output: List of parsed ClinicalClaim objects with unique claim IDs and text.',
    role: 'Transforms long-form medical advice into granular propositions so unsupported statements cannot hide behind correct sentences.',
    modelMethod: 'Syntactic boundary segmentation and clinical proposition extraction.',
    implementationDetails: [
      'Grammar Parsing: Splits compound sentences on clausal boundaries, clinical conjunctions, and semicolons.',
      'Proposition Filter: Removes conversational filler, maintaining testable medical facts (symptoms, drugs, thresholds).',
      'Data Structure: Emits dataclass ClinicalClaim(claim_id, text, status="PENDING", support_score=0.0).',
    ],
    icon: SparklesIcon,
    accentColor: 'border-amber-500/40 text-amber-400',
    badge: 'Proposition Parser',
  },
  {
    id: 'consistency-engine',
    letter: 'C',
    title: 'Semantic Consistency Engine',
    purpose: 'Measures empirical semantic entailment between each atomic proposition and the retrieved clinical guideline passages.',
    inputOutput: 'Input: Extracted claims + Retrieved passages → Output: Per-claim support score [0.0, 1.0], status (SUPPORTED, WEAKLY_SUPPORTED, UNSUPPORTED), and 5 aggregate features.',
    role: 'Objectively detects clinical inconsistencies and provides quantitative observation nodes for Bayesian inference.',
    modelMethod: 'Bi-encoder dense semantic alignment scoring via all-MiniLM-L6-v2 cosine similarity.',
    implementationDetails: [
      'Claim Classification: SUPPORTED (score ≥ 0.65), WEAKLY_SUPPORTED (0.45 ≤ score < 0.65), UNSUPPORTED (< 0.45).',
      '5 Aggregate Features: retrieval_quality, context_quality, answer_evidence_consistency, unsupported_claim_ratio, llm_confidence.',
      'Feature Normalization: Continuous features normalized into [0.0, 1.0] domain before Bayesian discretization.',
    ],
    icon: ShieldCheckIcon,
    accentColor: 'border-teal-500/40 text-teal-400',
    badge: 'Entailment & Feature Extraction',
  },
  {
    id: 'dbn-inference',
    letter: 'D',
    title: 'Dynamic Bayesian Network (2-TBN)',
    purpose: 'Models temporal hallucination risk evolution using a 2-Time-Slice Dynamic Bayesian Network combining priors, transitions, and emissions.',
    inputOutput: 'Input: 5 discretized evidence states {LOW=0, MED=1, HIGH=2} → Output: Posterior distribution P(H_t) and continuous expected risk score.',
    role: 'Formulates probabilistic risk quantification rather than binary heuristic guesses, enabling principled clinical decisions.',
    modelMethod: '2-TBN with exact forward filtering using a numerically stable log-space NumPy tensor solver.',
    implementationDetails: [
      'Prior P(H_0): [0.65 (LOW), 0.25 (MED), 0.10 (HIGH)] reflecting baseline grounded RAG reliability.',
      'Transition Matrix: P(H_t | H_{t-1}) captures state persistence across closed-loop correction iterations.',
      'Emission Strengths: answer_evidence_consistency (0.85), unsupported_claim_ratio (0.80), retrieval_quality (0.70), context_quality (0.65), llm_confidence (0.40).',
      'Expected Risk: Weighted expectation 0.0*P(LOW) + 0.5*P(MED) + 1.0*P(HIGH) in [0.0, 1.0].',
    ],
    icon: ChartBarIcon,
    accentColor: 'border-purple-500/40 text-purple-400',
    badge: '2-TBN Exact Forward Filtering',
  },
  {
    id: 'query-reformulator',
    letter: 'E',
    title: 'Adaptive Query Reformulator',
    purpose: 'Analyzes unsupported propositions to isolate factual knowledge gaps and formulates targeted clinical search queries.',
    inputOutput: 'Input: Original query + Unsupported/weak claims → Output: Ranked list of targeted clinical reformulation queries.',
    role: 'Drives the closed-loop correction mechanism, fetching missing clinical facts rather than hallucinating blind replacements.',
    modelMethod: 'Clinical entity-gap extraction and focused boolean/dense query synthesis.',
    implementationDetails: [
      'Gap Identification: Extracts clinical noun phrases, disease terms, and drug names from unsupported propositions.',
      'Targeted Synthesis: Pairs user inquiry intent with missing propositions to focus FAISS re-retrieval.',
      'Deduplication: Merges newly retrieved chunks with initial evidence while eliminating duplicate chunk IDs.',
    ],
    icon: ArrowPathIcon,
    accentColor: 'border-rose-500/40 text-rose-400',
    badge: 'Closed-Loop Query Synthesis',
  },
  {
    id: 'forward-backward-smoothing',
    letter: 'F',
    title: 'Forward-Backward Smoothing (RTS)',
    purpose: 'Executes trajectory verification across multi-round correction cycles to ensure genuine posterior risk reduction.',
    inputOutput: 'Input: Trajectory of evidence feature slices {e_0, ..., e_T} → Output: Smoothed distributions P(H_t | e_{0:T}) for all time slices.',
    role: 'Provides post-hoc mathematical audit proving that corrected answers reconciled knowledge gaps without introducing new errors.',
    modelMethod: 'Rauch-Tung-Striebel (RTS) style backward smoothing pass operating over forward filtering posteriors.',
    implementationDetails: [
      'Forward Pass: Computes filtered posterior P(H_t | e_{0:t}) for each round t.',
      'Backward Pass: Recursively propagates future evidence backwards: smoothed[t] = filt[t] * (transition * (smoothed[t+1] / pred[t+1])).',
      'Safety Guard: Guarantees correction loop stops if risk delta fails to achieve threshold, honoring MAX_CORRECTION_ITERATIONS=2.',
    ],
    icon: ClockIcon,
    accentColor: 'border-emerald-500/40 text-emerald-400',
    badge: 'RTS Backward Smoothing',
  },
];

export default function SubsystemTechSpecs() {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  return (
    <div className="p-6 rounded-2xl bg-[#0d1526] border border-[#1e2d45] space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1e2d45] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-cyan-950/80 border border-cyan-500/30 text-[11px] text-cyan-300 font-mono">
            <CheckBadgeIcon className="w-3.5 h-3.5 text-cyan-400" />
            Verified Subsystem Specifications
          </div>
          <h3 className="text-xl font-bold text-white tracking-tight mt-1">
            Subsystem Technical Specifications
          </h3>
          <p className="text-xs text-gray-400">
            Ground-truth mathematical specifications, models, algorithms, and hyperparameters from the active codebase.
          </p>
        </div>
        <span className="text-xs font-mono text-cyan-400">v2.0.0-verified</span>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {specs.map((item) => {
          const isExpanded = expandedId === item.id;
          const Icon = item.icon;

          return (
            <div
              key={item.id}
              className={`p-5 rounded-xl bg-[#111827] border ${item.accentColor} transition-all space-y-3 flex flex-col justify-between`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded bg-[#0a0f1e] border border-[#1e2d45] flex items-center justify-center font-mono font-bold text-xs text-cyan-400">
                      {item.letter}
                    </span>
                    <Icon className="w-5 h-5 text-gray-300" />
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#0a0f1e] border border-[#1e2d45] text-gray-400">
                    {item.badge}
                  </span>
                </div>

                <h4 className="font-bold text-sm text-white">{item.title}</h4>
                <p className="text-xs text-gray-300 leading-relaxed">{item.purpose}</p>

                <div className="p-2.5 rounded bg-[#0a0f1e] border border-[#1e2d45] space-y-1 text-[11px] font-mono">
                  <div className="text-gray-500 text-[10px] uppercase font-bold">Model / Method</div>
                  <div className="text-cyan-300">{item.modelMethod}</div>
                </div>

                <div className="p-2.5 rounded bg-[#0a0f1e] border border-[#1e2d45] space-y-1 text-[11px] text-gray-400">
                  <div className="text-gray-500 text-[10px] font-mono uppercase font-bold">Input & Output</div>
                  <div className="text-xs text-gray-300">{item.inputOutput}</div>
                </div>

                {isExpanded && (
                  <div className="pt-2 border-t border-[#1e2d45] space-y-2 animate-fadeIn">
                    <div className="text-[10px] font-mono uppercase text-gray-400 font-bold">
                      Implementation Details
                    </div>
                    <ul className="space-y-1 text-[11px] text-gray-300">
                      {item.implementationDetails.map((detail, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="text-cyan-400 font-bold">•</span>
                          <span>{detail}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => toggleExpand(item.id)}
                className="w-full mt-2 py-1.5 text-center text-[11px] font-mono text-cyan-400 hover:text-cyan-300 bg-[#0a0f1e] rounded border border-[#1e2d45] hover:border-cyan-500/40 flex items-center justify-center gap-1 transition-colors"
              >
                <span>{isExpanded ? 'Hide Implementation Specs' : 'View Implementation Specs'}</span>
                {isExpanded ? (
                  <ChevronUpIcon className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDownIcon className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
