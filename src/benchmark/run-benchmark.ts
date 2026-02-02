import { generateAnswer } from '../lib/inference.js';
import { calculateReward } from '../lib/reward.js';
import { getQAQuestions, saveBenchmarkRun } from '../lib/db.js';
import type {
  BenchmarkConfig,
  BenchmarkResult,
  BenchmarkRun,
  AggregatedMetrics,
  QAQuestion,
} from '../types/index.js';

/**
 * Runs a benchmark evaluation for a given model configuration
 */
export async function runBenchmark(
  config: BenchmarkConfig,
  options: {
    numQuestions?: number;
    filterByHops?: number;
    filterByDifficulty?: number;
    saveResults?: boolean;
  } = {}
): Promise<BenchmarkRun> {
  console.log(`\n=== Starting Benchmark ===`);
  console.log(`Model: ${config.modelName} (${config.modelProvider})`);
  console.log(`Temperature: ${config.temperature || 0.6}`);

  // Fetch questions
  const questions = await getQAQuestions({
    numHops: options.filterByHops,
    difficulty: options.filterByDifficulty,
    limit: options.numQuestions,
  });

  if (questions.length === 0) {
    throw new Error('No questions found. Please seed the database first.');
  }

  console.log(`\nEvaluating ${questions.length} questions...\n`);

  const results: BenchmarkResult[] = [];
  let processed = 0;

  for (const question of questions) {
    processed++;
    console.log(`[${processed}/${questions.length}] Processing: ${question.id} (${question.numHops} hops)`);

    // Generate answer
    const modelResponse = await generateAnswer(question, config);

    // Calculate reward
    const reward = calculateReward(
      modelResponse.finalAnswer,
      question.correctAnswer,
      modelResponse.thinkingTrace,
      question.kgPath
    );

    const isCorrect = modelResponse.finalAnswer.toUpperCase() === question.correctAnswer.toUpperCase();

    const result: BenchmarkResult = {
      questionId: question.id,
      numHops: question.numHops,
      difficulty: question.difficulty,
      isCorrect,
      pathCoverage: reward.coverage,
      modelResponse,
      groundTruthAnswer: question.correctAnswer,
      predictedAnswer: modelResponse.finalAnswer,
      reward,
    };

    results.push(result);

    // Log result
    const status = isCorrect ? '✓' : '✗';
    console.log(`   ${status} Predicted: ${modelResponse.finalAnswer} | Correct: ${question.correctAnswer} | Coverage: ${(reward.coverage * 100).toFixed(1)}% | Reward: ${reward.total.toFixed(3)}`);
  }

  // Calculate aggregated metrics
  const aggregatedMetrics = calculateAggregatedMetrics(results);

  // Create benchmark run
  const run: BenchmarkRun = {
    config,
    results,
    aggregatedMetrics,
    timestamp: new Date(),
  };

  // Print summary
  printBenchmarkSummary(run);

  // Save results if requested
  if (options.saveResults !== false) {
    try {
      const runId = await saveBenchmarkRun(run);
      console.log(`\nResults saved to database with run ID: ${runId}`);
    } catch (error) {
      console.error('Failed to save results:', error);
    }
  }

  return run;
}

/**
 * Calculates aggregated metrics from benchmark results
 */
function calculateAggregatedMetrics(results: BenchmarkResult[]): AggregatedMetrics {
  const totalQuestions = results.length;
  const correctAnswers = results.filter(r => r.isCorrect).length;
  const accuracy = totalQuestions > 0 ? correctAnswers / totalQuestions : 0;

  const avgPathCoverage = totalQuestions > 0
    ? results.reduce((sum, r) => sum + r.pathCoverage, 0) / totalQuestions
    : 0;

  const avgRewardTotal = totalQuestions > 0
    ? results.reduce((sum, r) => sum + r.reward.total, 0) / totalQuestions
    : 0;

  // Accuracy by hops
  const accuracyByHops: Record<number, { correct: number; total: number; accuracy: number }> = {};
  for (const result of results) {
    if (!accuracyByHops[result.numHops]) {
      accuracyByHops[result.numHops] = { correct: 0, total: 0, accuracy: 0 };
    }
    accuracyByHops[result.numHops].total++;
    if (result.isCorrect) {
      accuracyByHops[result.numHops].correct++;
    }
  }
  for (const hops of Object.keys(accuracyByHops)) {
    const data = accuracyByHops[parseInt(hops)];
    data.accuracy = data.total > 0 ? data.correct / data.total : 0;
  }

  // Accuracy by difficulty
  const accuracyByDifficulty: Record<number, { correct: number; total: number; accuracy: number }> = {};
  for (const result of results) {
    if (!accuracyByDifficulty[result.difficulty]) {
      accuracyByDifficulty[result.difficulty] = { correct: 0, total: 0, accuracy: 0 };
    }
    accuracyByDifficulty[result.difficulty].total++;
    if (result.isCorrect) {
      accuracyByDifficulty[result.difficulty].correct++;
    }
  }
  for (const diff of Object.keys(accuracyByDifficulty)) {
    const data = accuracyByDifficulty[parseInt(diff)];
    data.accuracy = data.total > 0 ? data.correct / data.total : 0;
  }

  return {
    totalQuestions,
    correctAnswers,
    accuracy,
    avgPathCoverage,
    avgRewardTotal,
    accuracyByHops,
    accuracyByDifficulty,
  };
}

/**
 * Prints a summary of the benchmark results
 */
function printBenchmarkSummary(run: BenchmarkRun): void {
  const m = run.aggregatedMetrics;

  console.log('\n' + '='.repeat(60));
  console.log('BENCHMARK SUMMARY');
  console.log('='.repeat(60));

  console.log(`\nModel: ${run.config.modelName} (${run.config.modelProvider})`);
  console.log(`Total Questions: ${m.totalQuestions}`);
  console.log(`Correct Answers: ${m.correctAnswers}`);
  console.log(`Overall Accuracy: ${(m.accuracy * 100).toFixed(2)}%`);
  console.log(`Avg Path Coverage: ${(m.avgPathCoverage * 100).toFixed(2)}%`);
  console.log(`Avg Total Reward: ${m.avgRewardTotal.toFixed(4)}`);

  console.log('\nAccuracy by Hop Count:');
  console.log('-'.repeat(40));
  for (const [hops, data] of Object.entries(m.accuracyByHops).sort((a, b) => parseInt(a[0]) - parseInt(b[0]))) {
    console.log(`  ${hops}-hop: ${(data.accuracy * 100).toFixed(1)}% (${data.correct}/${data.total})`);
  }

  console.log('\nAccuracy by Difficulty:');
  console.log('-'.repeat(40));
  for (const [diff, data] of Object.entries(m.accuracyByDifficulty).sort((a, b) => parseInt(a[0]) - parseInt(b[0]))) {
    console.log(`  Level ${diff}: ${(data.accuracy * 100).toFixed(1)}% (${data.correct}/${data.total})`);
  }

  console.log('\n' + '='.repeat(60));
}

// CLI entry point
async function main() {
  const args = process.argv.slice(2);

  // Parse CLI arguments
  const modelName = args[0] || 'llama3.2';
  const provider = (args[1] || 'ollama') as 'ollama' | 'gemini' | 'openai';
  const numQuestions = parseInt(args[2] || '10');

  const config: BenchmarkConfig = {
    modelName,
    modelProvider: provider,
    temperature: 0.6,
    maxTokens: 2048,
  };

  try {
    await runBenchmark(config, {
      numQuestions,
      saveResults: true,
    });
  } catch (error) {
    console.error('Benchmark failed:', error);
    process.exit(1);
  }

  process.exit(0);
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
