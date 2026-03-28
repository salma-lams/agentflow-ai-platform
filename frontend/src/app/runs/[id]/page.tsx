"use client";
import { use } from "react";
import Link from "next/link";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardHeader, Badge, Button, Spinner } from "@/components/ui";
import { useRun } from "@/hooks";
import { formatDate, statusColor } from "@/lib/utils";
import type { RunStep } from "@/types";

const AGENT_ICONS: Record<string, string> = {
  researcher: "🔍", coder: "💻", reviewer: "✅",
  summarizer: "📝", planner: "🗺️", critic: "🎯",
};

function StepCard({ step, index }: { step: RunStep; index: number }) {
  return (
    <div className="flex gap-4 slide-in" style={{ animationDelay: `${index * 0.08}s` }}>
      {/* Timeline dot */}
      <div className="flex flex-col items-center">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center text-lg flex-shrink-0"
          style={{ background: "rgba(124,92,252,0.15)", border: "1px solid rgba(124,92,252,0.3)" }}>
          {AGENT_ICONS[step.agent] || "🤖"}
        </div>
        <div className="w-px flex-1 mt-2" style={{ background: "var(--border)", minHeight: 16 }} />
      </div>

      {/* Content */}
      <div className="flex-1 pb-5">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-sm font-semibold capitalize">{step.agent}</span>
          <span className="text-xs px-2 py-0.5 rounded-full"
            style={{ background: "rgba(124,92,252,0.1)", color: "#c084fc" }}>
            Step {step.iteration + 1}
          </span>
        </div>
        <div className="rounded-xl p-3 border text-sm leading-relaxed"
          style={{ background: "var(--surface2)", borderColor: "var(--border)", color: "var(--muted2)", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
          {step.result}
        </div>
      </div>
    </div>
  );
}

export default function RunDetailPage({ params }: { params: { id: string } }) {
  const { id } = params;

  const { data: run, isLoading } = useRun(id);

  if (isLoading) return (
    <DashboardLayout><div className="flex justify-center items-center min-h-[60vh]"><Spinner size={36} /></div></DashboardLayout>
  );
  if (!run) return (
    <DashboardLayout>
      <div className="text-center py-20" style={{ color: "var(--muted2)" }}>
        <p>Run not found</p>
        <Link href="/runs"><Button variant="ghost" className="mt-4">← Back</Button></Link>
      </div>
    </DashboardLayout>
  );

  const isLive = run.status === "running" || run.status === "pending";

  return (
    <DashboardLayout>
      <div className="flex items-center gap-4 mb-7">
        <Link href="/runs">
          <button className="w-9 h-9 rounded-xl border flex items-center justify-center text-sm hover:bg-white/5"
            style={{ borderColor: "var(--border)", color: "var(--muted2)" }}>←</button>
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 style={{ fontFamily: "var(--font-syne),sans-serif", fontWeight: 700, fontSize: 20 }}>
              Run Details
            </h1>
            <Badge status={run.status} />
            {isLive && (
              <span className="text-xs flex items-center gap-1.5" style={{ color: "#38bdf8" }}>
                <span className="w-2 h-2 rounded-full bg-[#38bdf8] pulse" />
                Live — auto-refreshing every 2s
              </span>
            )}
          </div>
          <p className="text-sm mt-1 truncate" style={{ color: "var(--muted2)" }}>
            {run.pipeline_name} · {formatDate(run.created_at)}
          </p>
        </div>
      </div>

      <div className="grid gap-5" style={{ gridTemplateColumns: "1fr 320px" }}>
        {/* Steps timeline */}
        <div>
          {/* Input */}
          <Card style={{ marginBottom: 16 }}>
            <CardHeader><p style={{ fontFamily: "var(--font-syne),sans-serif", fontWeight: 700, fontSize: 14 }}>Task Input</p></CardHeader>
            <div style={{ padding: 20, fontSize: 14, lineHeight: 1.7, color: "var(--muted2)", whiteSpace: "pre-wrap" }}>
              {run.input}
            </div>
          </Card>

          {/* Agent Steps */}
          <Card style={{ marginBottom: run.output ? 16 : 0 }}>
            <CardHeader>
              <p style={{ fontFamily: "var(--font-syne),sans-serif", fontWeight: 700, fontSize: 14 }}>
                Agent Execution
              </p>
              <span className="text-xs" style={{ color: "var(--muted2)" }}>
                {run.steps?.length || 0} steps completed
              </span>
            </CardHeader>
            <div style={{ padding: 20 }}>
              {isLive && (!run.steps || run.steps.length === 0) ? (
                <div className="flex flex-col items-center py-8 gap-3">
                  <Spinner size={28} />
                  <p className="text-sm" style={{ color: "var(--muted2)" }}>
                    Agents are working on your task...
                  </p>
                </div>
              ) : run.steps?.length > 0 ? (
                <div>
                  {run.steps.map((step, i) => (
                    <StepCard key={i} step={step} index={i} />
                  ))}
                  {isLive && (
                    <div className="flex items-center gap-3 mt-2 pl-12">
                      <Spinner size={16} />
                      <span className="text-sm" style={{ color: "#38bdf8" }}>Next agent thinking...</span>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-center py-4" style={{ color: "var(--muted2)" }}>No steps recorded</p>
              )}
            </div>
          </Card>

          {/* Final Output */}
          {run.output && (
            <Card>
              <CardHeader>
                <p style={{ fontFamily: "var(--font-syne),sans-serif", fontWeight: 700, fontSize: 14 }}>
                  Final Output
                </p>
                <span className="text-xs px-2 py-1 rounded-full"
                  style={{ background: "rgba(74,222,128,0.1)", color: "#4ade80" }}>
                  ✓ Completed
                </span>
              </CardHeader>
              <div style={{ padding: 20, fontSize: 14, lineHeight: 1.75, color: "var(--muted2)", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                {run.output}
              </div>
            </Card>
          )}

          {/* Error */}
          {run.error && (
            <Card>
              <CardHeader>
                <p style={{ fontFamily: "var(--font-syne),sans-serif", fontWeight: 700, fontSize: 14, color: "#f87171" }}>
                  Error
                </p>
              </CardHeader>
              <div style={{ padding: 20, fontSize: 13, color: "#f87171", fontFamily: "monospace", whiteSpace: "pre-wrap" }}>
                {run.error}
              </div>
            </Card>
          )}
        </div>

        {/* Stats sidebar */}
        <div className="space-y-4">
          <Card>
            <CardHeader><p style={{ fontFamily: "var(--font-syne),sans-serif", fontWeight: 700, fontSize: 14 }}>Run Stats</p></CardHeader>
            <div style={{ padding: 16 }}>
              {[
                { l: "Status", v: run.status, color: statusColor(run.status) },
                { l: "Total Steps", v: String(run.steps?.length || 0) },
                { l: "Pipeline", v: run.pipeline_name || "—" },
                { l: "Started", v: run.started_at ? formatDate(run.started_at) : "—" },
                { l: "Completed", v: run.completed_at ? formatDate(run.completed_at) : isLive ? "Running..." : "—" },
              ].map(({ l, v, color }) => (
                <div key={l} className="flex justify-between items-center py-2.5 border-b"
                  style={{ borderColor: "var(--border)", fontSize: 13 }}>
                  <span style={{ color: "var(--muted2)" }}>{l}</span>
                  <span className="font-medium capitalize" style={color ? { color } : {}}>{v}</span>
                </div>
              ))}
            </div>
          </Card>

          {/* Agents used */}
          {run.steps && run.steps.length > 0 && (
            <Card>
              <CardHeader><p style={{ fontFamily: "var(--font-syne),sans-serif", fontWeight: 700, fontSize: 14 }}>Agents Used</p></CardHeader>
              <div style={{ padding: 16, display: "grid", gap: 8 }}>
                {Array.from(new Set(run.steps.map(s => s.agent))).map(agent => {
                  const count = run.steps.filter(s => s.agent === agent).length;
                  return (
                    <div key={agent} className="flex items-center justify-between p-2.5 rounded-xl"
                      style={{ background: "var(--surface2)" }}>
                      <div className="flex items-center gap-2">
                        <span style={{ fontSize: 16 }}>{AGENT_ICONS[agent] || "🤖"}</span>
                        <span className="text-sm capitalize">{agent}</span>
                      </div>
                      <span className="text-xs px-2 py-0.5 rounded-full"
                        style={{ background: "rgba(124,92,252,0.1)", color: "#c084fc" }}>
                        {count}x
                      </span>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
