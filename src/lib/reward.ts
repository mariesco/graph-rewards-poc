import type { KGPath, RewardBreakdown } from '../types/index.js';

// Reward function hyperparameters (from paper)
const ALPHA = 0.1; // Positive reward for correct answer
const BETA = 1.0;  // Negative reward for incorrect answer (asymmetric)
const GAMMA_1 = 1.2; // Coverage weight
const GAMMA_2 = 0.3; // Minimum hit bonus
const R_MAX = 1.5;   // Maximum path reward
const MIN_HITS = 2;  // Minimum entities to match for bonus

/**
 * Calculates the total reward for a model response based on the paper's formulation:
 * R_total(y) = R_bin(â, a*) + R_path(r, P)
 */
export function calculateReward(
  predictedAnswer: string,
  correctAnswer: string,
  reasoningTrace: string,
  kgPath: KGPath
): RewardBreakdown {
  // Normalize answers for comparison
  const normalizedPredicted = normalizeAnswer(predictedAnswer);
  const normalizedCorrect = normalizeAnswer(correctAnswer);

  // Binary correctness reward with negative sampling reinforcement
  const isCorrect = normalizedPredicted === normalizedCorrect;
  const binaryReward = isCorrect ? ALPHA : -BETA;

  // Path alignment reward
  const { pathReward, coverage, matchedEntities } = calculatePathReward(reasoningTrace, kgPath);

  const totalReward = binaryReward + pathReward;

  return {
    total: totalReward,
    binary: binaryReward,
    pathAlignment: pathReward,
    coverage,
    matchedEntities,
  };
}

/**
 * Normalizes an answer to a single uppercase letter (A, B, C, or D)
 */
function normalizeAnswer(answer: string): string {
  // Extract letter from various formats
  const match = answer.trim().toUpperCase().match(/^([A-D])/);
  return match ? match[1] : '';
}

/**
 * Calculates the path alignment reward based on coverage of KG entities in the reasoning trace
 *
 * R_path(r, P) = min(γ₁ · coverage(r, P) + γ₂ · I(|T(r) ∩ T(P)| ≥ 2), R_max) × φ_rep
 */
function calculatePathReward(
  reasoningTrace: string,
  kgPath: KGPath
): { pathReward: number; coverage: number; matchedEntities: string[] } {
  // Tokenize and normalize the reasoning trace
  const traceTokens = tokenize(reasoningTrace);

  // Get all entities from the KG path
  const pathEntities = kgPath.entities.map(e => e.toLowerCase());

  // Calculate overlap
  const matchedEntities: string[] = [];
  for (const entity of pathEntities) {
    const entityTokens = entity.toLowerCase().split(/\s+/);

    // Check if any token from the entity appears in the trace
    const isMatched = entityTokens.some(token =>
      traceTokens.some(traceToken =>
        traceToken.includes(token) || token.includes(traceToken)
      )
    );

    if (isMatched) {
      matchedEntities.push(entity);
    }
  }

  // Calculate coverage
  const coverage = pathEntities.length > 0
    ? matchedEntities.length / pathEntities.length
    : 0;

  // Calculate minimum hit indicator
  const minHitBonus = matchedEntities.length >= MIN_HITS ? GAMMA_2 : 0;

  // Calculate repetition penalty
  const repetitionPenalty = calculateRepetitionPenalty(reasoningTrace);

  // Calculate final path reward
  const rawPathReward = GAMMA_1 * coverage + minHitBonus;
  const clippedPathReward = Math.min(rawPathReward, R_MAX);
  const pathReward = clippedPathReward * repetitionPenalty;

  return { pathReward, coverage, matchedEntities };
}

/**
 * Tokenizes text for entity matching
 */
function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(token => token.length > 2);
}

/**
 * Calculates repetition penalty to discourage reward hacking
 * Returns a value between 0.5 and 1.0
 */
function calculateRepetitionPenalty(text: string): number {
  const words = text.toLowerCase().split(/\s+/);
  const wordCounts = new Map<string, number>();

  for (const word of words) {
    if (word.length > 3) {
      wordCounts.set(word, (wordCounts.get(word) || 0) + 1);
    }
  }

  // Calculate repetition ratio
  const totalWords = words.length;
  const uniqueWords = wordCounts.size;

  if (totalWords === 0) return 1.0;

  const uniqueRatio = uniqueWords / totalWords;

  // High repetition (low unique ratio) -> lower penalty
  // Low repetition (high unique ratio) -> no penalty
  return 0.5 + 0.5 * Math.min(uniqueRatio * 2, 1.0);
}

/**
 * Extracts the thinking trace from a model response
 * Looks for content between <think> and </think> tags
 */
export function extractThinkingTrace(response: string): string {
  const thinkMatch = response.match(/<think>([\s\S]*?)<\/think>/i);
  if (thinkMatch) {
    return thinkMatch[1].trim();
  }

  // If no think tags, try to extract reasoning before the final answer
  const answerMatch = response.match(/(.+?)(?:Final Answer|Answer|The answer is)[:\s]*([A-D])/is);
  if (answerMatch) {
    return answerMatch[1].trim();
  }

  // Return everything except the last line as reasoning
  const lines = response.trim().split('\n');
  if (lines.length > 1) {
    return lines.slice(0, -1).join('\n').trim();
  }

  return response;
}

/**
 * Extracts the final answer from a model response
 */
export function extractFinalAnswer(response: string): string {
  // Try to find explicit answer format
  const patterns = [
    /Final Answer[:\s]*([A-D])/i,
    /Answer[:\s]*([A-D])/i,
    /The answer is[:\s]*([A-D])/i,
    /\*\*([A-D])\*\*/,
    /^([A-D])[\.:\)]/m,
    /\b([A-D])\s*$/,
  ];

  for (const pattern of patterns) {
    const match = response.match(pattern);
    if (match) {
      return match[1].toUpperCase();
    }
  }

  // Last resort: find any standalone A, B, C, or D
  const letters = response.match(/\b[A-D]\b/g);
  if (letters && letters.length > 0) {
    return letters[letters.length - 1].toUpperCase();
  }

  return '';
}
