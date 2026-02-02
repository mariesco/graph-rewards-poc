-- Enable Apache AGE extension
CREATE EXTENSION IF NOT EXISTS age;

-- Load AGE
LOAD 'age';

-- Set search path to include ag_catalog
SET search_path = ag_catalog, "$user", public;

-- Create the knowledge graph
SELECT create_graph('knowledge_graph');
