import { generateText } from 'ai';
import { createOllama } from 'ollama-ai-provider';
import type { KGPath, QAQuestion, KGTriple } from '../types/index.js';

const ollama = createOllama({
  baseURL: process.env.OLLAMA_BASE_URL || 'http://localhost:11434/api',
});

/**
 * Generates a QA question from a KG path
 * Following the paper's approach of generating MCQ questions from path traversals
 */
export async function generateQuestionFromPath(
  path: KGPath,
  questionId: string,
  modelName: string = 'llama3.2'
): Promise<QAQuestion | null> {
  const pathDescription = formatPathForPrompt(path);
  const numHops = path.triples.length;

  const prompt = `You are a question generator for a knowledge graph reasoning benchmark.

Given the following knowledge graph path:
${pathDescription}

Generate a multiple-choice question that requires understanding ALL the relationships in this path to answer correctly. The question should:
1. Test compositional reasoning (connecting multiple facts)
2. Have exactly 4 options (A, B, C, D)
3. Have only ONE correct answer that can be derived by following the path
4. Have 3 plausible but incorrect distractors

Respond in this exact JSON format:
{
  "question": "The question text here?",
  "options": {
    "A": "First option",
    "B": "Second option",
    "C": "Third option",
    "D": "Fourth option"
  },
  "correctAnswer": "A",
  "difficulty": 3,
  "reasoning": "Step by step explanation of how to arrive at the answer using the path"
}

The difficulty should be between 1 (easy) and 5 (hard) based on the complexity of reasoning required.`;

  try {
    const { text } = await generateText({
      model: ollama(modelName),
      prompt,
      temperature: 0.7,
      maxTokens: 1024,
    });

    // Parse the JSON response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error('Failed to parse JSON from response');
      return null;
    }

    const parsed = JSON.parse(jsonMatch[0]);

    return {
      id: questionId,
      questionText: parsed.question,
      options: parsed.options,
      correctAnswer: parsed.correctAnswer,
      numHops,
      difficulty: parsed.difficulty || Math.min(numHops, 5),
      category: categorizeQuestion(path),
      kgPath: path,
      reasoningTrace: parsed.reasoning,
    };
  } catch (error) {
    console.error('Error generating question:', error);
    return null;
  }
}

/**
 * Generates a batch of questions from paths
 */
export async function generateQuestionsFromPaths(
  paths: KGPath[],
  modelName: string = 'llama3.2',
  batchSize: number = 5
): Promise<QAQuestion[]> {
  const questions: QAQuestion[] = [];

  for (let i = 0; i < paths.length; i += batchSize) {
    const batch = paths.slice(i, i + batchSize);

    const batchPromises = batch.map((path, idx) =>
      generateQuestionFromPath(path, `q_${i + idx}_${Date.now()}`, modelName)
    );

    const results = await Promise.all(batchPromises);

    for (const result of results) {
      if (result) {
        questions.push(result);
      }
    }

    // Progress logging
    console.log(`Generated ${questions.length} questions (${Math.min(i + batchSize, paths.length)}/${paths.length} paths processed)`);
  }

  return questions;
}

/**
 * Formats a KG path for inclusion in a prompt
 */
function formatPathForPrompt(path: KGPath): string {
  return path.triples
    .map((triple, idx) => `${idx + 1}. ${triple.head} --[${triple.relation}]--> ${triple.tail}`)
    .join('\n');
}

/**
 * Categorizes a question based on the path content
 */
function categorizeQuestion(path: KGPath): string {
  // Simple categorization based on entity types in the path
  const entityTypes = new Set<string>();

  for (const triple of path.triples) {
    // Extract type hints from entity names or relations
    const relation = triple.relation.toLowerCase();

    if (relation.includes('built') || relation.includes('extends') || relation.includes('requires')) {
      entityTypes.add('software_development');
    }
    if (relation.includes('deploy') || relation.includes('orchestrat')) {
      entityTypes.add('infrastructure');
    }
    if (relation.includes('ml') || relation.includes('learning') || relation.includes('model')) {
      entityTypes.add('machine_learning');
    }
  }

  return Array.from(entityTypes).join('_') || 'general';
}

/**
 * Creates a simple question without using an LLM (for testing/fallback)
 */
export function createSimpleQuestion(path: KGPath, questionId: string): QAQuestion {
  const numHops = path.triples.length;
  const startEntity = path.triples[0].head;
  const endEntity = path.triples[numHops - 1].tail;

  // Generate distractors from entities not in the path
  const pathEntities = new Set(path.entities.map(e => e.toLowerCase()));
  const possibleDistractors = [
    'Python', 'Ruby', 'Vue.js', 'Angular', 'MySQL', 'MongoDB', 'Redis', 'Nginx',
    'Jenkins', 'CircleCI', 'GitHub Actions', 'Azure', 'GCP', 'Terraform', 'Ansible'
  ].filter(d => !pathEntities.has(d.toLowerCase()));

  // Select 3 random distractors
  const distractors = shuffleArray(possibleDistractors).slice(0, 3);

  // Create options with correct answer at random position
  const options: Record<string, string> = {};
  const allOptions = [endEntity, ...distractors];
  const shuffled = shuffleArray(allOptions);
  const letters = ['A', 'B', 'C', 'D'];

  let correctAnswer = 'A';
  shuffled.forEach((opt, idx) => {
    options[letters[idx]] = opt;
    if (opt === endEntity) {
      correctAnswer = letters[idx];
    }
  });

  // Build relationship chain for the question
  const relationChain = path.triples
    .map(t => t.relation.replace(/_/g, ' ').toLowerCase())
    .join(', then ');

  return {
    id: questionId,
    questionText: `Starting from "${startEntity}", if you follow the relationships: ${relationChain}, what do you end up with?`,
    options,
    correctAnswer,
    numHops,
    difficulty: Math.min(numHops, 5),
    category: categorizeQuestion(path),
    kgPath: path,
    reasoningTrace: `Following the path: ${path.triples.map(t => `${t.head} → ${t.tail}`).join(' → ')}`,
  };
}

/**
 * Shuffles an array (Fisher-Yates algorithm)
 */
function shuffleArray<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
