-- Reference seed data (idempotent)
-- Templates and environments per docs/DATA_MODEL.md §8 and T-3.5

INSERT INTO templates (key, name, description, language)
VALUES
  ('node-template', 'Node.js REST API', 'Express application', 'JavaScript'),
  ('python-template', 'Python REST API', 'FastAPI application', 'Python')
ON CONFLICT (key) DO NOTHING;

INSERT INTO environments (name)
VALUES
  ('staging'),
  ('production')
ON CONFLICT (name) DO NOTHING;
