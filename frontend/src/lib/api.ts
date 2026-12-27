/**
 * Healthcare RAG API Client
 * Provides typed HTTP communication with the FastAPI backend.
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export interface EvidenceItem {
  rank: number;
  chunk_id: string;
  document_id: string;
  document_name: string;
  title: string;
  source: string;
  section: string;
  text: string;
  score: number;
  url?: string;
  domain?: string;
  published_date?: string;
  retrieved_at?: string;
}

export interface ClinicalClaim {
  claim_id: string;
  text: string;
  status: 'SUPPORTED' | 'WEAKLY_SUPPORTED' | 'UNSUPPORTED' | 'PENDING';
  support_score: number;
  matched_chunk_id: string;
  matched_source: string;
}

export interface HallucinationFeatures {
  retrieval_quality: number;
  context_quality: number;
  answer_evidence_consistency: number;
  unsupported_claim_ratio: number;
  llm_confidence: number | null;
  num_claims: number;
  num_supported_claims: number;
  num_weak_claims: number;
  num_unsupported_claims: number;
}

export interface DBNInferenceResult {
  time_step: number;
  posterior_distribution: {
    LOW: number;
    MEDIUM: number;
    HIGH: number;
  };
  risk_probability: number;
  risk_percentage: number;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH';
  decision: string;
  evidence_states?: Record<string, string>;
  smoothed_distribution?: {
    LOW: number;
    MEDIUM: number;
    HIGH: number;
  };
}

export interface CorrectionTrace {
  original_answer: string;
  corrected_answer: string;
  unsupported_claims_targeted: ClinicalClaim[];
  reformulated_queries: string[];
  new_evidence_retrieved: EvidenceItem[];
  combined_evidence_count: number;
  risk_before_correction: number;
  risk_after_correction: number;
  risk_delta: number;
  initial_dbn: DBNInferenceResult;
  verified_dbn: DBNInferenceResult;
  new_features: HallucinationFeatures;
  verification_passed: boolean;
  correction_status: 'SUCCESS' | 'PARTIAL' | 'FAILED';
}

export interface PipelineStatusItem {
  step: number;
  name: string;
  status: 'completed' | 'in_progress' | 'skipped' | 'failed';
  detail: string;
}

export interface AskResponse {
  question: string;
  answer: string;
  evidence: EvidenceItem[];
  claims: ClinicalClaim[];
  features: HallucinationFeatures;
  risk_probability: number;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH';
  decision: string;
  correction_triggered: boolean;
  original_answer: string | null;
  corrected_answer: string | null;
  risk_before_correction: number | null;
  risk_after_correction: number | null;
  verification: CorrectionTrace | null;
  dbn: DBNInferenceResult;
  pipeline_status: PipelineStatusItem[];
}

export interface SystemStatusResponse {
  backend: string;
  knowledge_base: {
    status: string;
    document_count: number;
    path: string;
  };
  faiss: {
    status: string;
    total_vectors: number;
    dimension: number;
    index_path: string;
  };
  embedding_model: {
    status: string;
    model_name: string;
  };
  llm: {
    provider: string;
    is_fallback: boolean;
    mode: string;
  };
  dbn: {
    status: string;
    states: string[];
    low_threshold: number;
    high_threshold: number;
  };
  version: string;
}

export interface EvaluationResponse {
  status: 'evaluated' | 'not_evaluated' | 'error';
  message?: string;
  sample_size?: number;
  retrieval?: {
    precision_at_3: number;
    recall_at_3: number;
    mrr: number;
  };
  answer_quality?: {
    faithfulness_baseline: number;
    faithfulness_adaptive: number;
  };
  adaptive_correction?: {
    corrections_triggered: number;
    verification_success_rate: number;
    mean_risk_before: number;
    mean_risk_after: number;
  };
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    try {
      const res = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(options?.headers || {}),
        },
      });

      if (!res.ok) {
        let errorMsg = `Server error ${res.status}`;
        try {
          const errData = await res.json();
          errorMsg = errData.detail || errorMsg;
        } catch (_) {}
        throw new Error(errorMsg);
      }

      return await res.json();
    } catch (err: any) {
      if (err.name === 'TypeError' && err.message.includes('fetch')) {
        throw new Error(`Cannot connect to Healthcare RAG backend at ${this.baseUrl}. Is the FastAPI server running?`);
      }
      throw err;
    }
  }

  async askQuestion(question: string, forceCorrection: boolean = false, pipelineMode?: string): Promise<AskResponse> {
    return this.request<AskResponse>('/ask', {
      method: 'POST',
      body: JSON.stringify({ question, force_correction: forceCorrection, pipeline_mode: pipelineMode }),
    });
  }

  async ask(question: string, forceCorrection: boolean = false, pipelineMode?: string): Promise<AskResponse> {
    return this.askQuestion(question, forceCorrection, pipelineMode);
  }

  async retrieveEvidence(question: string, topK: number = 5): Promise<{ question: string; evidence: EvidenceItem[]; total_retrieved: number }> {
    return this.request('/retrieve', {
      method: 'POST',
      body: JSON.stringify({ question, top_k: topK }),
    });
  }

  async getSystemStatus(): Promise<SystemStatusResponse> {
    return this.request<SystemStatusResponse>('/system-status');
  }

  async getEvaluation(): Promise<EvaluationResponse> {
    return this.request<EvaluationResponse>('/evaluation');
  }

  async runEvaluation(): Promise<EvaluationResponse> {
    return this.request<EvaluationResponse>('/evaluation/run', {
      method: 'POST',
    });
  }

  async healthCheck(): Promise<{ status: string }> {
    return this.request<{ status: string }>('/health');
  }
}

export const api = new ApiClient();
