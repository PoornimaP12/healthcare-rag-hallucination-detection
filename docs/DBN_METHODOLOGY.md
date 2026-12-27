# Dynamic Bayesian Network (DBN) Methodology

## 2-Time-Slice Dynamic Bayesian Network (2-TBN) for Clinical Hallucination Risk

### 1. Bayesian Network Formulation
We formalize hallucination detection as probabilistic inference over a **2-Time-Slice Dynamic Bayesian Network (2-TBN)**.
Hallucination risk is modeled as a latent discrete random variable $H_t \in \{\text{LOW}, \text{MEDIUM}, \text{HIGH}\}$ over generation stages $t \in \{0, 1\}$.

---

### 2. Graphical Model Structure

```
Time Slice t=0                               Time Slice t=1 (Adaptive Correction)
┌─────────────────────────────────────┐      ┌─────────────────────────────────────┐
│                                     │      │                                     │
│      [ Hidden Risk State H_0 ] ─────┼──────┼──►   [ Hidden Risk State H_1 ]      │
│            │   │   │   │   │        │      │            │   │   │   │   │        │
│    ┌───────┼───┼───┼───┼───┐        │      │    ┌───────┼───┼───┼───┼───┐        │
│    ▼       ▼   ▼   ▼   ▼   ▼        │      │    ▼       ▼   ▼   ▼   ▼   ▼        │
│  [O_1]   [O_2][O_3][O_4][O_5]       │      │  [O_1]   [O_2][O_3][O_4][O_5]       │
│                                     │      │                                     │
└─────────────────────────────────────┘      └─────────────────────────────────────┘
```

#### Node Definitions:
- **$H_t$**: Latent Hallucination Risk State ($\text{LOW}=0, \text{MEDIUM}=1, \text{HIGH}=2$)
- **$O_1$**: Retrieval Quality ($\text{LOW}, \text{MEDIUM}, \text{HIGH}$)
- **$O_2$**: Context Quality ($\text{LOW}, \text{MEDIUM}, \text{HIGH}$)
- **$O_3$**: Answer-Evidence Consistency ($\text{LOW}, \text{MEDIUM}, \text{HIGH}$)
- **$O_4$**: Unsupported Claim Ratio ($\text{LOW}, \text{MEDIUM}, \text{HIGH}$)
- **$O_5$**: LLM Epistemic Confidence ($\text{LOW}, \text{MEDIUM}, \text{HIGH}$)

---

### 3. Probability Distributions & CPTs

#### Prior Distribution $P(H_0)$
Based on baseline clinical RAG benchmarks:
$$P(H_0 = \text{LOW}) = 0.60, \quad P(H_0 = \text{MEDIUM}) = 0.25, \quad P(H_0 = \text{HIGH}) = 0.15$$

#### Temporal Transition Matrix $P(H_t \mid H_{t-1})$
Models the inertia and remediating effect of adaptive query expansion:

| $H_{t-1}$ | $P(H_t = \text{LOW})$ | $P(H_t = \text{MEDIUM})$ | $P(H_t = \text{HIGH})$ |
| :--- | :--- | :--- | :--- |
| **LOW** | 0.85 | 0.10 | 0.05 |
| **MEDIUM** | 0.45 | 0.45 | 0.10 |
| **HIGH** | 0.50 | 0.35 | 0.15 |

*Note: In an adaptive correction step, targeted re-retrieval significantly shifts high-risk priors toward lower risk states, but does not unconditionally guarantee success.*

#### Observation Emission Models $P(O_i \mid H_t)$
Each observable feature $O_i$ is conditionally independent given $H_t$:
$$P(E_t \mid H_t) = \prod_{i=1}^{5} P(O_i \mid H_t)$$

---

### 4. Inference Algorithms

#### Forward Filtering (Real-Time Risk Monitoring)
Given observations $E_0, \dots, E_t$:
$$\alpha(H_t) = P(H_t \mid E_{0:t}) \propto P(E_t \mid H_t) \sum_{H_{t-1}} P(H_t \mid H_{t-1}) \alpha(H_{t-1})$$

#### Scalar Risk Probability Score
The continuous scalar risk $R \in [0, 1]$ is computed as the expectation:
$$R = 0.10 \times P(H = \text{LOW}) + 0.50 \times P(H = \text{MEDIUM}) + 0.90 \times P(H = \text{HIGH})$$

#### Decision Policy Thresholds
- **ACCEPT** ($R < 0.40$): Deliver verified grounded answer.
- **ACCEPT WITH CAUTION** ($0.40 \le R < 0.70$): Deliver answer with clinical caution advisory notes.
- **ADAPTIVE CORRECTION** ($R \ge 0.70$): Initiate closed-loop query reformulation and re-retrieval.

---

### 5. Academic Disclosure
The conditional probability tables (CPTs) in this prototype are formally specified domain expert priors. When an annotated dataset (such as Med-HALT) is available, parameters can be estimated directly via Maximum Likelihood Estimation or EM.
