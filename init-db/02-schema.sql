-- Create tables for storing benchmark results and QA data
CREATE TABLE IF NOT EXISTS benchmark_runs (
    id SERIAL PRIMARY KEY,
    model_name VARCHAR(255) NOT NULL,
    model_provider VARCHAR(100) NOT NULL,
    run_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    config JSONB,
    total_questions INTEGER,
    correct_answers INTEGER,
    accuracy DECIMAL(5,4),
    avg_path_coverage DECIMAL(5,4),
    metadata JSONB
);

CREATE TABLE IF NOT EXISTS benchmark_results (
    id SERIAL PRIMARY KEY,
    run_id INTEGER REFERENCES benchmark_runs(id),
    question_id VARCHAR(255),
    num_hops INTEGER,
    difficulty INTEGER,
    is_correct BOOLEAN,
    path_coverage DECIMAL(5,4),
    model_response TEXT,
    reasoning_trace TEXT,
    ground_truth_answer VARCHAR(10),
    predicted_answer VARCHAR(10),
    reward_total DECIMAL(6,4),
    reward_binary DECIMAL(6,4),
    reward_path DECIMAL(6,4),
    response_time_ms INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS qa_questions (
    id SERIAL PRIMARY KEY,
    question_id VARCHAR(255) UNIQUE NOT NULL,
    question_text TEXT NOT NULL,
    options JSONB NOT NULL,
    correct_answer VARCHAR(10) NOT NULL,
    num_hops INTEGER NOT NULL,
    difficulty INTEGER,
    category VARCHAR(255),
    kg_path JSONB NOT NULL,
    reasoning_trace TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX idx_benchmark_results_run_id ON benchmark_results(run_id);
CREATE INDEX idx_benchmark_results_num_hops ON benchmark_results(num_hops);
CREATE INDEX idx_qa_questions_num_hops ON qa_questions(num_hops);
CREATE INDEX idx_qa_questions_difficulty ON qa_questions(difficulty);
