import { Router, Request, Response } from 'express';
import { runBenchmark } from '../benchmark/run-benchmark.js';
import {
  getBenchmarkRuns,
  getQAQuestions,
  getAllNodes,
  getAllRelationships,
} from '../lib/db.js';
import { listOllamaModels } from '../lib/inference.js';
import type { BenchmarkConfig } from '../types/index.js';

const router = Router();

// Get all benchmark runs
router.get('/benchmarks', async (req: Request, res: Response) => {
  try {
    const runs = await getBenchmarkRuns();
    res.json(runs);
  } catch (error) {
    console.error('Error fetching benchmarks:', error);
    res.status(500).json({ error: 'Failed to fetch benchmark runs' });
  }
});

// Run a new benchmark
router.post('/benchmarks/run', async (req: Request, res: Response) => {
  try {
    const {
      modelName,
      modelProvider,
      temperature,
      maxTokens,
      numQuestions,
      filterByHops,
      filterByDifficulty,
    } = req.body;

    const config: BenchmarkConfig = {
      modelName: modelName || 'llama3.2',
      modelProvider: modelProvider || 'ollama',
      temperature: temperature || 0.6,
      maxTokens: maxTokens || 2048,
    };

    const result = await runBenchmark(config, {
      numQuestions: numQuestions || 10,
      filterByHops,
      filterByDifficulty,
      saveResults: true,
    });

    res.json(result);
  } catch (error) {
    console.error('Error running benchmark:', error);
    res.status(500).json({ error: 'Failed to run benchmark' });
  }
});

// Get QA questions
router.get('/questions', async (req: Request, res: Response) => {
  try {
    const numHops = req.query.numHops ? parseInt(req.query.numHops as string) : undefined;
    const difficulty = req.query.difficulty ? parseInt(req.query.difficulty as string) : undefined;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;

    const questions = await getQAQuestions({ numHops, difficulty, limit });
    res.json(questions);
  } catch (error) {
    console.error('Error fetching questions:', error);
    res.status(500).json({ error: 'Failed to fetch questions' });
  }
});

// Get knowledge graph nodes
router.get('/graph/nodes', async (req: Request, res: Response) => {
  try {
    const nodes = await getAllNodes();
    res.json(nodes);
  } catch (error) {
    console.error('Error fetching nodes:', error);
    res.status(500).json({ error: 'Failed to fetch graph nodes' });
  }
});

// Get knowledge graph relationships
router.get('/graph/relationships', async (req: Request, res: Response) => {
  try {
    const relationships = await getAllRelationships();
    res.json(relationships);
  } catch (error) {
    console.error('Error fetching relationships:', error);
    res.status(500).json({ error: 'Failed to fetch graph relationships' });
  }
});

// List available Ollama models
router.get('/models/ollama', async (req: Request, res: Response) => {
  try {
    const models = await listOllamaModels();
    res.json(models);
  } catch (error) {
    console.error('Error listing Ollama models:', error);
    res.status(500).json({ error: 'Failed to list Ollama models' });
  }
});

// Health check
router.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

export default router;
