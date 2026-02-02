// Knowledge Graph Types
export interface KGTriple {
  head: string;
  relation: string;
  tail: string;
}

export interface KGPath {
  triples: KGTriple[];
  entities: string[];
}

// QA Types
export interface QAQuestion {
  id: string;
  questionText: string;
  options: Record<string, string>; // A, B, C, D -> option text
  correctAnswer: string; // A, B, C, or D
  numHops: number;
  difficulty: number;
  category?: string;
  kgPath: KGPath;
  reasoningTrace?: string;
}

// Model Response Types
export interface ModelResponse {
  thinkingTrace: string;
  finalAnswer: string;
  rawResponse: string;
  responseTimeMs: number;
}

// Reward Types
export interface RewardBreakdown {
  total: number;
  binary: number;
  pathAlignment: number;
  coverage: number;
  matchedEntities: string[];
}

// Benchmark Types
export interface BenchmarkConfig {
  modelName: string;
  modelProvider: 'ollama' | 'gemini' | 'openai';
  temperature?: number;
  maxTokens?: number;
}

export interface BenchmarkResult {
  questionId: string;
  numHops: number;
  difficulty: number;
  isCorrect: boolean;
  pathCoverage: number;
  modelResponse: ModelResponse;
  groundTruthAnswer: string;
  predictedAnswer: string;
  reward: RewardBreakdown;
}

export interface BenchmarkRun {
  id?: number;
  config: BenchmarkConfig;
  results: BenchmarkResult[];
  aggregatedMetrics: AggregatedMetrics;
  timestamp: Date;
}

export interface AggregatedMetrics {
  totalQuestions: number;
  correctAnswers: number;
  accuracy: number;
  avgPathCoverage: number;
  avgRewardTotal: number;
  accuracyByHops: Record<number, { correct: number; total: number; accuracy: number }>;
  accuracyByDifficulty: Record<number, { correct: number; total: number; accuracy: number }>;
}
