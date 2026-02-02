import pg from 'pg';
import type { QAQuestion, BenchmarkRun, BenchmarkResult, KGPath, KGTriple } from '../types/index.js';

const { Pool } = pg;

const pool = new Pool({
  user: process.env.POSTGRES_USER || 'graphuser',
  password: process.env.POSTGRES_PASSWORD || 'graphpass',
  host: process.env.POSTGRES_HOST || 'localhost',
  port: parseInt(process.env.POSTGRES_PORT || '5432'),
  database: process.env.POSTGRES_DB || 'knowledge_graph',
});

export async function getPool() {
  return pool;
}

// Knowledge Graph Operations
export async function getAllNodes(): Promise<Array<{ name: string; type: string; description: string }>> {
  const client = await pool.connect();
  try {
    await client.query("LOAD 'age'");
    await client.query("SET search_path = ag_catalog, \"$user\", public");

    const result = await client.query(`
      SELECT * FROM cypher('knowledge_graph', $$
        MATCH (n:Concept)
        RETURN n.name as name, n.type as type, n.description as description
      $$) as (name agtype, type agtype, description agtype)
    `);

    return result.rows.map(row => ({
      name: JSON.parse(row.name),
      type: JSON.parse(row.type),
      description: JSON.parse(row.description),
    }));
  } finally {
    client.release();
  }
}

export async function getAllRelationships(): Promise<Array<{ head: string; relation: string; tail: string }>> {
  const client = await pool.connect();
  try {
    await client.query("LOAD 'age'");
    await client.query("SET search_path = ag_catalog, \"$user\", public");

    const result = await client.query(`
      SELECT * FROM cypher('knowledge_graph', $$
        MATCH (a:Concept)-[r]->(b:Concept)
        RETURN a.name as head, type(r) as relation, b.name as tail
      $$) as (head agtype, relation agtype, tail agtype)
    `);

    return result.rows.map(row => ({
      head: JSON.parse(row.head),
      relation: JSON.parse(row.relation),
      tail: JSON.parse(row.tail),
    }));
  } finally {
    client.release();
  }
}

export async function findPaths(startNode: string, maxHops: number): Promise<KGPath[]> {
  const client = await pool.connect();
  try {
    await client.query("LOAD 'age'");
    await client.query("SET search_path = ag_catalog, \"$user\", public");

    const paths: KGPath[] = [];

    // Query paths of different lengths
    for (let hops = 1; hops <= maxHops; hops++) {
      const pathPattern = Array(hops).fill(0).map((_, i) =>
        `(n${i}:Concept)-[r${i}]->(n${i + 1}:Concept)`
      ).join(', ');

      const returnPattern = Array(hops).fill(0).map((_, i) =>
        `n${i}.name, type(r${i}), n${i + 1}.name`
      ).join(', ');

      try {
        const query = `
          SELECT * FROM cypher('knowledge_graph', $$
            MATCH ${pathPattern}
            WHERE n0.name = '${startNode}'
            RETURN ${returnPattern}
            LIMIT 10
          $$) as (${Array(hops).fill(0).map((_, i) => `n${i} agtype, r${i} agtype, n${i + 1}_name agtype`).join(', ')})
        `;

        const result = await client.query(query);

        for (const row of result.rows) {
          const triples: KGTriple[] = [];
          const entities: string[] = [];

          for (let i = 0; i < hops; i++) {
            const head = JSON.parse(row[`n${i}`]);
            const relation = JSON.parse(row[`r${i}`]);
            const tail = JSON.parse(row[`n${i + 1}_name`] || row[`n${i}_name`]);

            triples.push({ head, relation, tail });
            if (!entities.includes(head)) entities.push(head);
            if (!entities.includes(tail)) entities.push(tail);
          }

          paths.push({ triples, entities });
        }
      } catch (e) {
        // Skip if query fails for this hop count
      }
    }

    return paths;
  } finally {
    client.release();
  }
}

export async function getRandomPaths(numHops: number, limit: number = 10): Promise<KGPath[]> {
  const client = await pool.connect();
  try {
    await client.query("LOAD 'age'");
    await client.query("SET search_path = ag_catalog, \"$user\", public");

    const paths: KGPath[] = [];

    // Build dynamic query based on number of hops
    let matchClause = '(n0:Concept)';
    let returnVars = ['n0.name as n0_name'];

    for (let i = 0; i < numHops; i++) {
      matchClause += `-[r${i}]->(n${i + 1}:Concept)`;
      returnVars.push(`type(r${i}) as r${i}_type`);
      returnVars.push(`n${i + 1}.name as n${i + 1}_name`);
    }

    const query = `
      SELECT * FROM cypher('knowledge_graph', $$
        MATCH ${matchClause}
        RETURN ${returnVars.join(', ')}
        LIMIT ${limit}
      $$) as (${returnVars.map(v => `${v.split(' as ')[1]} agtype`).join(', ')})
    `;

    try {
      const result = await client.query(query);

      for (const row of result.rows) {
        const triples: KGTriple[] = [];
        const entities: string[] = [];

        for (let i = 0; i < numHops; i++) {
          const head = JSON.parse(row[`n${i}_name`]);
          const relation = JSON.parse(row[`r${i}_type`]);
          const tail = JSON.parse(row[`n${i + 1}_name`]);

          triples.push({ head, relation, tail });
          if (!entities.includes(head)) entities.push(head);
          if (!entities.includes(tail)) entities.push(tail);
        }

        paths.push({ triples, entities });
      }
    } catch (e) {
      console.error('Error fetching paths:', e);
    }

    return paths;
  } finally {
    client.release();
  }
}

// QA Data Operations
export async function saveQAQuestion(question: QAQuestion): Promise<void> {
  await pool.query(`
    INSERT INTO qa_questions (question_id, question_text, options, correct_answer, num_hops, difficulty, category, kg_path, reasoning_trace)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    ON CONFLICT (question_id) DO UPDATE SET
      question_text = EXCLUDED.question_text,
      options = EXCLUDED.options,
      correct_answer = EXCLUDED.correct_answer,
      num_hops = EXCLUDED.num_hops,
      difficulty = EXCLUDED.difficulty,
      category = EXCLUDED.category,
      kg_path = EXCLUDED.kg_path,
      reasoning_trace = EXCLUDED.reasoning_trace
  `, [
    question.id,
    question.questionText,
    JSON.stringify(question.options),
    question.correctAnswer,
    question.numHops,
    question.difficulty,
    question.category,
    JSON.stringify(question.kgPath),
    question.reasoningTrace,
  ]);
}

export async function getQAQuestions(filters?: { numHops?: number; difficulty?: number; limit?: number }): Promise<QAQuestion[]> {
  let query = 'SELECT * FROM qa_questions WHERE 1=1';
  const params: unknown[] = [];
  let paramIndex = 1;

  if (filters?.numHops !== undefined) {
    query += ` AND num_hops = $${paramIndex++}`;
    params.push(filters.numHops);
  }

  if (filters?.difficulty !== undefined) {
    query += ` AND difficulty = $${paramIndex++}`;
    params.push(filters.difficulty);
  }

  query += ' ORDER BY RANDOM()';

  if (filters?.limit !== undefined) {
    query += ` LIMIT $${paramIndex++}`;
    params.push(filters.limit);
  }

  const result = await pool.query(query, params);

  return result.rows.map(row => ({
    id: row.question_id,
    questionText: row.question_text,
    options: row.options,
    correctAnswer: row.correct_answer,
    numHops: row.num_hops,
    difficulty: row.difficulty,
    category: row.category,
    kgPath: row.kg_path,
    reasoningTrace: row.reasoning_trace,
  }));
}

// Benchmark Operations
export async function saveBenchmarkRun(run: BenchmarkRun): Promise<number> {
  const metrics = run.aggregatedMetrics;

  const runResult = await pool.query(`
    INSERT INTO benchmark_runs (model_name, model_provider, config, total_questions, correct_answers, accuracy, avg_path_coverage, metadata)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING id
  `, [
    run.config.modelName,
    run.config.modelProvider,
    JSON.stringify(run.config),
    metrics.totalQuestions,
    metrics.correctAnswers,
    metrics.accuracy,
    metrics.avgPathCoverage,
    JSON.stringify({
      accuracyByHops: metrics.accuracyByHops,
      accuracyByDifficulty: metrics.accuracyByDifficulty,
      avgRewardTotal: metrics.avgRewardTotal,
    }),
  ]);

  const runId = runResult.rows[0].id;

  // Save individual results
  for (const result of run.results) {
    await pool.query(`
      INSERT INTO benchmark_results
      (run_id, question_id, num_hops, difficulty, is_correct, path_coverage, model_response, reasoning_trace, ground_truth_answer, predicted_answer, reward_total, reward_binary, reward_path, response_time_ms)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
    `, [
      runId,
      result.questionId,
      result.numHops,
      result.difficulty,
      result.isCorrect,
      result.pathCoverage,
      result.modelResponse.rawResponse,
      result.modelResponse.thinkingTrace,
      result.groundTruthAnswer,
      result.predictedAnswer,
      result.reward.total,
      result.reward.binary,
      result.reward.pathAlignment,
      result.modelResponse.responseTimeMs,
    ]);
  }

  return runId;
}

export async function getBenchmarkRuns(): Promise<BenchmarkRun[]> {
  const runsResult = await pool.query(`
    SELECT * FROM benchmark_runs ORDER BY run_timestamp DESC
  `);

  const runs: BenchmarkRun[] = [];

  for (const runRow of runsResult.rows) {
    const resultsResult = await pool.query(`
      SELECT * FROM benchmark_results WHERE run_id = $1
    `, [runRow.id]);

    const results: BenchmarkResult[] = resultsResult.rows.map(row => ({
      questionId: row.question_id,
      numHops: row.num_hops,
      difficulty: row.difficulty,
      isCorrect: row.is_correct,
      pathCoverage: parseFloat(row.path_coverage),
      modelResponse: {
        thinkingTrace: row.reasoning_trace,
        finalAnswer: row.predicted_answer,
        rawResponse: row.model_response,
        responseTimeMs: row.response_time_ms,
      },
      groundTruthAnswer: row.ground_truth_answer,
      predictedAnswer: row.predicted_answer,
      reward: {
        total: parseFloat(row.reward_total),
        binary: parseFloat(row.reward_binary),
        pathAlignment: parseFloat(row.reward_path),
        coverage: parseFloat(row.path_coverage),
        matchedEntities: [],
      },
    }));

    runs.push({
      id: runRow.id,
      config: runRow.config,
      results,
      aggregatedMetrics: {
        totalQuestions: runRow.total_questions,
        correctAnswers: runRow.correct_answers,
        accuracy: parseFloat(runRow.accuracy),
        avgPathCoverage: parseFloat(runRow.avg_path_coverage),
        avgRewardTotal: runRow.metadata?.avgRewardTotal || 0,
        accuracyByHops: runRow.metadata?.accuracyByHops || {},
        accuracyByDifficulty: runRow.metadata?.accuracyByDifficulty || {},
      },
      timestamp: runRow.run_timestamp,
    });
  }

  return runs;
}

export async function closePool(): Promise<void> {
  await pool.end();
}
