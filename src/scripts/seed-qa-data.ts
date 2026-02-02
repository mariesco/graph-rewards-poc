import 'dotenv/config';
import { getRandomPaths, saveQAQuestion } from '../lib/db.js';
import { createSimpleQuestion, generateQuestionFromPath } from '../lib/qa-generator.js';
import type { QAQuestion } from '../types/index.js';

/**
 * Seeds the database with QA questions generated from KG paths
 */
async function seedQAData(options: {
  useLLM?: boolean;
  modelName?: string;
  questionsPerHop?: number;
  maxHops?: number;
} = {}) {
  const {
    useLLM = false,
    modelName = 'llama3.2',
    questionsPerHop = 10,
    maxHops = 4,
  } = options;

  console.log('=== Seeding QA Data ===');
  console.log(`Mode: ${useLLM ? 'LLM-generated' : 'Simple (rule-based)'}`);
  if (useLLM) {
    console.log(`Model: ${modelName}`);
  }
  console.log(`Questions per hop level: ${questionsPerHop}`);
  console.log(`Max hops: ${maxHops}`);
  console.log('');

  let totalSaved = 0;

  for (let hops = 1; hops <= maxHops; hops++) {
    console.log(`\nGenerating ${hops}-hop questions...`);

    try {
      const paths = await getRandomPaths(hops, questionsPerHop * 2);
      console.log(`  Found ${paths.length} paths`);

      if (paths.length === 0) {
        console.log(`  No ${hops}-hop paths found in the graph`);
        continue;
      }

      let savedForHop = 0;

      for (let i = 0; i < Math.min(paths.length, questionsPerHop); i++) {
        const path = paths[i];
        const questionId = `q_${hops}hop_${i}_${Date.now()}`;

        let question: QAQuestion | null = null;

        if (useLLM) {
          question = await generateQuestionFromPath(path, questionId, modelName);
        }

        // Fallback to simple question if LLM fails or not using LLM
        if (!question) {
          question = createSimpleQuestion(path, questionId);
        }

        try {
          await saveQAQuestion(question);
          savedForHop++;
          totalSaved++;
          console.log(`  [${savedForHop}] Saved: ${question.id}`);
        } catch (error) {
          console.error(`  Failed to save question:`, error);
        }
      }

      console.log(`  Saved ${savedForHop} ${hops}-hop questions`);
    } catch (error) {
      console.error(`  Error generating ${hops}-hop questions:`, error);
    }
  }

  console.log(`\n=== Seeding Complete ===`);
  console.log(`Total questions saved: ${totalSaved}`);
}

// CLI entry point
async function main() {
  const args = process.argv.slice(2);

  const useLLM = args.includes('--llm');
  const modelName = args.find(a => a.startsWith('--model='))?.split('=')[1] || 'llama3.2';
  const questionsPerHop = parseInt(args.find(a => a.startsWith('--questions='))?.split('=')[1] || '10');
  const maxHops = parseInt(args.find(a => a.startsWith('--hops='))?.split('=')[1] || '4');

  try {
    await seedQAData({
      useLLM,
      modelName,
      questionsPerHop,
      maxHops,
    });
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }

  process.exit(0);
}

main();
