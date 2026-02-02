import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import apiRoutes from './api/routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// API routes
app.use('/api', apiRoutes);

// Serve static files (UI)
app.use(express.static(join(__dirname, '../public')));

// Fallback to index.html for SPA routing
app.get('*', (req, res) => {
  if (!req.path.startsWith('/api')) {
    res.sendFile(join(__dirname, '../public/index.html'));
  }
});

app.listen(PORT, () => {
  console.log(`\n=== Graph Rewards PoC Server ===`);
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`API available at http://localhost:${PORT}/api`);
  console.log(`\nEndpoints:`);
  console.log(`  GET  /api/health          - Health check`);
  console.log(`  GET  /api/benchmarks      - List benchmark runs`);
  console.log(`  POST /api/benchmarks/run  - Run new benchmark`);
  console.log(`  GET  /api/questions       - List QA questions`);
  console.log(`  GET  /api/graph/nodes     - List KG nodes`);
  console.log(`  GET  /api/graph/relationships - List KG relationships`);
  console.log(`  GET  /api/models/ollama   - List Ollama models`);
  console.log('');
});
