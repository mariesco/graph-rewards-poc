import { generateText } from 'ai';
import { createOllama } from 'ollama-ai-provider';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import type { QAQuestion, ModelResponse, BenchmarkConfig } from '../types/index.js';

// Provider configurations
const ollama = createOllama({
  baseURL: process.env.OLLAMA_BASE_URL || 'http://localhost:11434/api',
});

const google = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_API_KEY || '',
});

const openai = createOpenAI({
  apiKey: process.env.OPENAI_API_KEY || '',
});

// System prompt following the paper's format
const SYSTEM_PROMPT = `A conversation between user and assistant. The user asks a single-choice Multiple Choice Question, and the assistant solves it using step-by-step reasoning. Please answer the multiple-choice question by selecting only one from option A, option B, option C, or option D. The assistant first thinks through the problem systematically, then provides the explanation and final answer. Use <think>...</think> tags for internal reasoning, then provide the answer in the format --- Final Answer: [Letter].

Please provide complete and accurate answers with clear reasoning. The answer must only be a single letter from A, B, C, D.

Format:
<think> [Reasoning Path] </think>

Final Answer: [Letter]`;

/**
 * Gets the appropriate model based on configuration
 */
function getModel(config: BenchmarkConfig) {
  switch (config.modelProvider) {
    case 'ollama':
      return ollama(config.modelName);
    case 'gemini':
      return google(config.modelName);
    case 'openai':
      return openai(config.modelName);
    default:
      throw new Error(`Unknown provider: ${config.modelProvider}`);
  }
}

/**
 * Formats a QA question into a prompt
 */
function formatQuestion(question: QAQuestion): string {
  const optionsText = Object.entries(question.options)
    .map(([key, value]) => `${key}. ${value}`)
    .join('\n');

  return `Question: ${question.questionText}

Options:
${optionsText}

Please analyze this question step by step and provide your answer.`;
}

/**
 * Generates a response from the model for a given question
 */
export async function generateAnswer(
  question: QAQuestion,
  config: BenchmarkConfig
): Promise<ModelResponse> {
  const model = getModel(config);
  const prompt = formatQuestion(question);

  const startTime = Date.now();

  try {
    const { text } = await generateText({
      model,
      system: SYSTEM_PROMPT,
      prompt,
      temperature: config.temperature ?? 0.6,
      maxTokens: config.maxTokens ?? 2048,
    });

    const responseTimeMs = Date.now() - startTime;

    // Extract thinking trace and final answer
    const thinkingTrace = extractThinkingTrace(text);
    const finalAnswer = extractFinalAnswer(text);

    return {
      thinkingTrace,
      finalAnswer,
      rawResponse: text,
      responseTimeMs,
    };
  } catch (error) {
    const responseTimeMs = Date.now() - startTime;
    console.error('Error generating answer:', error);

    return {
      thinkingTrace: '',
      finalAnswer: '',
      rawResponse: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      responseTimeMs,
    };
  }
}

/**
 * Extracts the thinking trace from a model response
 */
function extractThinkingTrace(response: string): string {
  const thinkMatch = response.match(/<think>([\s\S]*?)<\/think>/i);
  if (thinkMatch) {
    return thinkMatch[1].trim();
  }

  // If no think tags, extract reasoning before the final answer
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
function extractFinalAnswer(response: string): string {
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

/**
 * Lists available Ollama models
 */
export async function listOllamaModels(): Promise<string[]> {
  try {
    const response = await fetch(`${process.env.OLLAMA_BASE_URL || 'http://localhost:11434'}/api/tags`);
    const data = await response.json();
    return data.models?.map((m: { name: string }) => m.name) || [];
  } catch (error) {
    console.error('Error listing Ollama models:', error);
    return [];
  }
}
