import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/axios";
import type { Pipeline, Run, Agent, Tool } from "@/types";

// ── Pipelines ─────────────────────────────────────────────────────
export const usePipelines = () =>
  useQuery<Pipeline[]>({
    queryKey: ["pipelines"],
    queryFn: () => api.get("/pipelines").then(r => r.data),
  });

export const usePipeline = (id: string) =>
  useQuery<Pipeline>({
    queryKey: ["pipeline", id],
    queryFn: () => api.get(`/pipelines/${id}`).then(r => r.data),
    enabled: !!id,
  });

export const useCreatePipeline = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Pipeline>) => api.post("/pipelines", data).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["pipelines"] }),
  });
};

export const useUpdatePipeline = (id: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Pipeline>) => api.patch(`/pipelines/${id}`, data).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pipelines"] });
      qc.invalidateQueries({ queryKey: ["pipeline", id] });
    },
  });
};

export const useDeletePipeline = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/pipelines/${id}`).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["pipelines"] }),
  });
};

// ── Runs ──────────────────────────────────────────────────────────
export const useRuns = (pipeline_id?: string) =>
  useQuery<Run[]>({
    queryKey: ["runs", pipeline_id],
    queryFn: () => api.get("/runs", { params: pipeline_id ? { pipeline_id } : {} }).then(r => r.data),
  });

export const useRun = (id: string) =>
  useQuery<Run>({
    queryKey: ["run", id],
    queryFn: () => api.get(`/runs/${id}`).then(r => r.data),
    enabled: !!id,
    refetchInterval: (q) =>
      q.state.data?.status === "running" || q.state.data?.status === "pending" ? 2000 : false,
  });

export const useTriggerRun = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { pipeline_id: string; input: string }) =>
      api.post("/runs", data).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["runs"] }),
  });
};

// ── Agents catalog ────────────────────────────────────────────────
export const useAgents = () =>
  useQuery<Agent[]>({
    queryKey: ["agents"],
    queryFn: () => api.get("/agents").then(r => r.data),
  });

export const useTools = () =>
  useQuery<Tool[]>({
    queryKey: ["tools"],
    queryFn: () => api.get("/agents/tools").then(r => r.data),
  });
