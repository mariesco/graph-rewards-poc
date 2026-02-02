-- Load AGE and set search path
LOAD 'age';
SET search_path = ag_catalog, "$user", public;

-- Create sample entities (nodes) in the knowledge graph
-- Domain: Technology concepts for demonstration

-- Software concepts
SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'JavaScript', type: 'programming_language', description: 'Dynamic programming language'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'TypeScript', type: 'programming_language', description: 'Typed superset of JavaScript'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'Node.js', type: 'runtime', description: 'JavaScript runtime environment'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'React', type: 'framework', description: 'UI library for building interfaces'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'Next.js', type: 'framework', description: 'React framework for production'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'PostgreSQL', type: 'database', description: 'Relational database system'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'GraphQL', type: 'query_language', description: 'API query language'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'REST API', type: 'architecture', description: 'Representational state transfer'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'Docker', type: 'tool', description: 'Container platform'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'Kubernetes', type: 'orchestration', description: 'Container orchestration'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'Microservices', type: 'architecture', description: 'Distributed system architecture'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'Serverless', type: 'architecture', description: 'Cloud execution model'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'AWS Lambda', type: 'service', description: 'Serverless compute service'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'Vercel', type: 'platform', description: 'Frontend cloud platform'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'CI/CD', type: 'practice', description: 'Continuous integration and delivery'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'Git', type: 'tool', description: 'Version control system'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'Machine Learning', type: 'field', description: 'AI subset for learning from data'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'LLM', type: 'technology', description: 'Large Language Model'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'RAG', type: 'technique', description: 'Retrieval Augmented Generation'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'Vector Database', type: 'database', description: 'Database for embeddings'})
    RETURN n
$$) as (n agtype);

-- Create relationships between concepts
SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'TypeScript'}), (b:Concept {name: 'JavaScript'})
    CREATE (a)-[r:EXTENDS]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'Node.js'}), (b:Concept {name: 'JavaScript'})
    CREATE (a)-[r:RUNS]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'React'}), (b:Concept {name: 'JavaScript'})
    CREATE (a)-[r:BUILT_WITH]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'Next.js'}), (b:Concept {name: 'React'})
    CREATE (a)-[r:BUILT_ON]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'Next.js'}), (b:Concept {name: 'Node.js'})
    CREATE (a)-[r:REQUIRES]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'Vercel'}), (b:Concept {name: 'Next.js'})
    CREATE (a)-[r:DEPLOYS]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'GraphQL'}), (b:Concept {name: 'REST API'})
    CREATE (a)-[r:ALTERNATIVE_TO]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'Kubernetes'}), (b:Concept {name: 'Docker'})
    CREATE (a)-[r:ORCHESTRATES]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'Microservices'}), (b:Concept {name: 'Docker'})
    CREATE (a)-[r:OFTEN_USES]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'Microservices'}), (b:Concept {name: 'Kubernetes'})
    CREATE (a)-[r:DEPLOYED_ON]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'Serverless'}), (b:Concept {name: 'AWS Lambda'})
    CREATE (a)-[r:IMPLEMENTED_BY]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'CI/CD'}), (b:Concept {name: 'Git'})
    CREATE (a)-[r:INTEGRATES_WITH]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'LLM'}), (b:Concept {name: 'Machine Learning'})
    CREATE (a)-[r:SUBSET_OF]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'RAG'}), (b:Concept {name: 'LLM'})
    CREATE (a)-[r:ENHANCES]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'RAG'}), (b:Concept {name: 'Vector Database'})
    CREATE (a)-[r:USES]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'Vector Database'}), (b:Concept {name: 'PostgreSQL'})
    CREATE (a)-[r:CAN_BE_BUILT_ON]->(b)
    RETURN r
$$) as (r agtype);

-- Additional relationships for longer paths
SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'Vercel'}), (b:Concept {name: 'Serverless'})
    CREATE (a)-[r:USES_ARCHITECTURE]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'Next.js'}), (b:Concept {name: 'TypeScript'})
    CREATE (a)-[r:SUPPORTS]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'GraphQL'}), (b:Concept {name: 'TypeScript'})
    CREATE (a)-[r:WORKS_WELL_WITH]->(b)
    RETURN r
$$) as (r agtype);

-- Additional concepts for deeper paths
SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'V8 Engine', type: 'runtime', description: 'JavaScript engine by Google'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'Chrome', type: 'browser', description: 'Web browser by Google'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'Google', type: 'company', description: 'Technology company'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'npm', type: 'package_manager', description: 'Node package manager'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'Webpack', type: 'bundler', description: 'Module bundler'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'Babel', type: 'transpiler', description: 'JavaScript transpiler'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'ESLint', type: 'linter', description: 'JavaScript linter'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'Jest', type: 'testing', description: 'JavaScript testing framework'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'Meta', type: 'company', description: 'Technology company (Facebook)'})
    RETURN n
$$) as (n agtype);

SELECT * FROM cypher('knowledge_graph', $$
    CREATE (n:Concept {name: 'Open Source', type: 'concept', description: 'Open source software model'})
    RETURN n
$$) as (n agtype);

-- Relationships for deeper paths (4-5 hops)
SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'Node.js'}), (b:Concept {name: 'V8 Engine'})
    CREATE (a)-[r:POWERED_BY]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'V8 Engine'}), (b:Concept {name: 'Chrome'})
    CREATE (a)-[r:USED_IN]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'Chrome'}), (b:Concept {name: 'Google'})
    CREATE (a)-[r:DEVELOPED_BY]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'React'}), (b:Concept {name: 'Meta'})
    CREATE (a)-[r:CREATED_BY]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'React'}), (b:Concept {name: 'Open Source'})
    CREATE (a)-[r:IS]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'Jest'}), (b:Concept {name: 'Meta'})
    CREATE (a)-[r:CREATED_BY]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'Next.js'}), (b:Concept {name: 'Webpack'})
    CREATE (a)-[r:BUNDLES_WITH]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'Webpack'}), (b:Concept {name: 'Babel'})
    CREATE (a)-[r:INTEGRATES]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'Babel'}), (b:Concept {name: 'JavaScript'})
    CREATE (a)-[r:TRANSPILES_TO]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'npm'}), (b:Concept {name: 'Node.js'})
    CREATE (a)-[r:BUNDLED_WITH]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'ESLint'}), (b:Concept {name: 'JavaScript'})
    CREATE (a)-[r:ANALYZES]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'Jest'}), (b:Concept {name: 'React'})
    CREATE (a)-[r:TESTS]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'Vercel'}), (b:Concept {name: 'CI/CD'})
    CREATE (a)-[r:PROVIDES]->(b)
    RETURN r
$$) as (r agtype);

SELECT * FROM cypher('knowledge_graph', $$
    MATCH (a:Concept {name: 'Docker'}), (b:Concept {name: 'Open Source'})
    CREATE (a)-[r:IS]->(b)
    RETURN r
$$) as (r agtype);
