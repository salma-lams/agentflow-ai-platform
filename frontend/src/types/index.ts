export interface User {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
}

export interface PipelineConfig {
  agents: string[];
  tools: string[];
  max_steps: number;
  model: string;
}

export interface Pipeline {
  id: string;
  name: string;
  description: string;
  config: PipelineConfig;
  is_active: boolean;
  total_runs: number;
  successful_runs: number;
  created_at: string;
  updated_at: string;
}

export interface RunStep {
  agent: string;
  action: string;
  result: string;
  iteration: number;
}

export interface Run {
  id: string;
  pipeline_id: string;
  pipeline_name?: string;
  status: "pending" | "running" | "completed" | "failed";
  input: string;
  output: string;
  steps: RunStep[];
  error: string;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface Agent {
  id: string;
  name: string;
  description: string;
  tools: string[];
  icon: string;
}

export interface Tool {
  id: string;
  name: string;
  description: string;
}
