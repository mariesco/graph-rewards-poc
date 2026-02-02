# Graph Rewards PoC

Proof of Concept implementation of the paper ["Knowledge Graphs are Implicit Reward Models: Path-Derived Signals Enable Compositional Reasoning"](https://arxiv.org/abs/2601.15160) (Kansal & Jha, Princeton University).

## Overview

This PoC demonstrates how Knowledge Graphs can be used as implicit reward models to evaluate LLM compositional reasoning. The key insight from the paper is that by deriving reward signals from KG paths, we can provide verifiable, scalable supervision that encourages models to compose intermediate axioms rather than just optimize for final answers.

## Features

- PostgreSQL + Apache AGE for Knowledge Graph storage
- Path-derived reward function implementation (R_bin + R_path)
- Multi-provider LLM inference (Ollama, Gemini, OpenAI)
- Benchmark system with accuracy by hop count and difficulty
- Web UI with interactive charts for visualization

## Quick Start

### 1. Start PostgreSQL with Apache AGE

```bash
docker compose up -d
```

### 2. Install dependencies

```bash
npm install
cp .env.example .env
# Edit .env with your API keys if using cloud providers
```

### 3. Seed QA data from the Knowledge Graph

```bash
npm run seed-qa
```

### 4. Start the server

```bash
npm run dev
```

### 5. Open the UI

Navigate to `http://localhost:3000` in your browser.

### 6. Run a benchmark

Click "Run Benchmark" in the UI or use the API:

```bash
curl -X POST http://localhost:3000/api/benchmarks/run \
  -H "Content-Type: application/json" \
  -d '{"modelName":"llama3.2:latest","modelProvider":"ollama","numQuestions":20}'
```

## Reward Function

The total reward combines two signals as described in the paper:

```
R_total(y) = R_bin(â, a*) + R_path(r, P)
```

### Binary Correctness Reward (R_bin)
- Correct answer: +0.1 (α)
- Incorrect answer: -1.0 (β) - asymmetric to encourage exploration

### Path Alignment Reward (R_path)
```
R_path = min(γ₁ · coverage + γ₂ · I(hits ≥ 2), R_max) × φ_rep
```
- γ₁ = 1.2 (coverage weight)
- γ₂ = 0.3 (minimum hit bonus)
- R_max = 1.5 (maximum reward)
- φ_rep = repetition penalty

## Project Structure

```
graph-rewards-poc/
├── docker-compose.yml       # PostgreSQL + Apache AGE setup
├── init-db/                 # Database initialization scripts
│   ├── 01-extensions.sql    # Enable AGE extension
│   ├── 02-schema.sql        # Tables for benchmarks and QA
│   └── 03-sample-graph.sql  # Sample knowledge graph data
├── src/
│   ├── lib/
│   │   ├── db.ts           # Database operations
│   │   ├── reward.ts       # Reward function implementation
│   │   ├── inference.ts    # LLM inference with Vercel AI SDK
│   │   └── qa-generator.ts # QA generation from KG paths
│   ├── benchmark/
│   │   └── run-benchmark.ts # Benchmark execution
│   ├── api/
│   │   └── routes.ts       # REST API endpoints
│   ├── scripts/
│   │   └── seed-qa-data.ts # Seed QA questions
│   └── server.ts           # Express server
├── public/
│   └── index.html          # Web UI with charts
└── knowledge/
    └── summary_kg_implicit_reward_models.md  # Paper summary (Spanish)
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/health | Health check |
| GET | /api/benchmarks | List all benchmark runs |
| POST | /api/benchmarks/run | Run a new benchmark |
| GET | /api/questions | List QA questions |
| GET | /api/graph/nodes | List KG nodes |
| GET | /api/graph/relationships | List KG relationships |
| GET | /api/models/ollama | List available Ollama models |

## Configuration

Environment variables (see `.env.example`):

```
POSTGRES_HOST=localhost
POSTGRES_PORT=5434
POSTGRES_USER=graphuser
POSTGRES_PASSWORD=graphpass
POSTGRES_DB=knowledge_graph

OLLAMA_BASE_URL=http://localhost:11434
GOOGLE_API_KEY=your-key
OPENAI_API_KEY=your-key

PORT=3000
```

## Using Different Model Providers

### Ollama (Local)
```json
{
  "modelName": "llama3.2:latest",
  "modelProvider": "ollama"
}
```

### Google Gemini
```json
{
  "modelName": "gemini-1.5-flash",
  "modelProvider": "gemini"
}
```

### OpenAI
```json
{
  "modelName": "gpt-4o-mini",
  "modelProvider": "openai"
}
```

## Key Findings from the Paper

1. **Path-derived rewards enable compositional reasoning**: Models trained on 1-3 hop paths generalize to unseen 4-5 hop queries.

2. **SFT + RL pipeline**: SFT provides domain knowledge, RL acts as the "compositional bridge".

3. **Asymmetric binary reward**: Penalizing errors more than rewarding correct answers encourages exploration.

4. **14B model outperforms frontier models**: On medical multi-hop reasoning, a 14B model with this approach outperforms GPT-5.2 and Gemini 3 Pro.

## References

- Paper: [arXiv:2601.15160](https://arxiv.org/abs/2601.15160)
- Apache AGE: [age.apache.org](https://age.apache.org/)
- Vercel AI SDK: [sdk.vercel.ai](https://sdk.vercel.ai/)
