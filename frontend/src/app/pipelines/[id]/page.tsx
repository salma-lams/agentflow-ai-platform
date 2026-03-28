"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardHeader, Badge, Button, Spinner, EmptyState } from "@/components/ui";
import { usePipeline, useRuns, useTriggerRun } from "@/hooks";
import { formatRelative, statusColor } from "@/lib/utils";

const AGENT_ICONS: Record<string, string> = {
  researcher: "🔍", coder: "💻", reviewer: "✅",
  summarizer: "📝", planner: "🗺️", critic: "🎯",
};

export default function PipelineDetailPage({ params }: { params: { id: string } }) {
  const { id } = params;

  const router = useRouter();
  const { data: pipeline, isLoading } = usePipeline(id);
  const { data: runs = [] } = useRuns(id);
  const { mutateAsync: triggerRun, isPending } = useTriggerRun();

  const [input, setInput] = useState("");
  const [showRun, setShowRun] = useState(false);

  const handleRun = async () => {
    if (!input.trim()) return;
    const run = await triggerRun({ pipeline_id: id, input });
    router.push(`/runs/${run.id}`);
  };

  if (isLoading) return (
    <DashboardLayout><div className="flex justify-center items-center min-h-[60vh]"><Spinner size={36} /></div></DashboardLayout>
  );
  if (!pipeline) return (
    <DashboardLayout>
      <div className="text-center py-20" style={{ color: "var(--muted2)" }}>
        <p>Pipeline not found</p>
        <Link href="/pipelines"><Button variant="ghost" className="mt-4">← Back</Button></Link>
      </div>
    </DashboardLayout>
  );

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex items-center gap-4 mb-7">
        <Link href="/pipelines">
          <button className="w-9 h-9 rounded-xl border flex items-center justify-center text-sm hover:bg-white/5"
            style={{ borderColor: "var(--border)", color: "var(--muted2)" }}>←</button>
        </Link>
        <div className="flex-1">
          <h1 style={{ fontFamily: "var(--font-syne),sans-serif", fontWeight: 700, fontSize: 22 }}>{pipeline.name}</h1>
          {pipeline.description && (
            <p className="text-sm mt-0.5" style={{ color: "var(--muted2)" }}>{pipeline.description}</p>
          )}
        </div>
        <Button onClick={() => setShowRun(!showRun)}>▶ Run Pipeline</Button>
      </div>

      {/* Run input panel */}
      {showRun && (
        <Card style={{ marginBottom: 20 }}>
          <CardHeader>
            <p style={{ fontFamily: "var(--font-syne),sans-serif", fontWeight: 700 }}>Trigger New Run</p>
            <button onClick={() => setShowRun(false)} style={{ color: "var(--muted2)", fontSize: 18, background: "none", border: "none", cursor: "pointer" }}>✕</button>
          </CardHeader>
          <div style={{ padding: 24 }}>
            <label style={{ display: "block", fontSize: 13, color: "var(--muted2)", marginBottom: 8 }}>
              Task Input — what should the agents work on?
            </label>
            <textarea value={input} onChange={e => setInput(e.target.value)} rows={4}
              placeholder="e.g. Research the latest trends in AI agents in 2025 and summarize the key findings"
              style={{ background: "var(--surface2)", border: "1px solid var(--border)", color: "var(--text)", borderRadius: 12, padding: "12px 14px", fontSize: 14, outline: "none", width: "100%", resize: "vertical", fontFamily: "inherit" }} />
            <div className="flex justify-end mt-3 gap-2">
              <Button variant="ghost" onClick={() => setShowRun(false)}>Cancel</Button>
              <Button onClick={handleRun} loading={isPending} disabled={!input.trim()}>
                ⚡ Start Run
              </Button>
            </div>
          </div>
        </Card>
      )}

      <div className="grid gap-5" style={{ gridTemplateColumns: "1fr 300px" }}>
        {/* Runs history */}
        <Card>
          <CardHeader>
            <p style={{ fontFamily: "var(--font-syne),sans-serif", fontWeight: 700 }}>Run History</p>
            <span className="text-xs" style={{ color: "var(--muted2)" }}>{runs.length} total runs</span>
          </CardHeader>
          {runs.length === 0 ? (
            <EmptyState icon="▶" title="No runs yet"
              desc="Trigger your first run to see results"
              action={<Button onClick={() => setShowRun(true)}>▶ Run Now</Button>} />
          ) : (
            <div>
              {runs.map((run, i) => (
                <Link key={run.id} href={`/runs/${run.id}`}>
                  <div className="px-6 py-4 border-t hover:bg-white/[0.02] transition-colors cursor-pointer"
                    style={{ borderColor: "var(--border)", animation: `fadeUp 0.3s ease ${i * 0.04}s both` }}>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium truncate flex-1 pr-4">
                        {run.input.slice(0, 70)}{run.input.length > 70 ? "..." : ""}
                      </p>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <span className="w-2 h-2 rounded-full"
                          style={{ background: statusColor(run.status),
                            animation: run.status === "running" ? "pulse 1.5s ease-in-out infinite" : "none" }} />
                        <span className="text-xs font-medium" style={{ color: statusColor(run.status) }}>{run.status}</span>
                      </div>
                    </div>
                    <div className="flex gap-3 text-xs" style={{ color: "var(--muted2)" }}>
                      <span>📋 {run.steps?.length || 0} steps</span>
                      <span>🕐 {formatRelative(run.created_at)}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        {/* Config */}
        <div className="space-y-4">
          <Card>
            <CardHeader><p style={{ fontFamily: "var(--font-syne),sans-serif", fontWeight: 700, fontSize: 14 }}>Agents</p></CardHeader>
            <div style={{ padding: 16, display: "grid", gap: 8 }}>
              {(pipeline.config?.agents || []).map((a, i) => (
                <div key={a} className="flex items-center gap-2.5 p-2.5 rounded-xl"
                  style={{ background: "var(--surface2)", animation: `fadeUp 0.3s ease ${i * 0.06}s both` }}>
                  <span style={{ fontSize: 18 }}>{AGENT_ICONS[a] || "🤖"}</span>
                  <div>
                    <p className="text-sm font-medium capitalize">{a}</p>
                    <p className="text-xs" style={{ color: "var(--muted2)" }}>Agent #{i + 1}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader><p style={{ fontFamily: "var(--font-syne),sans-serif", fontWeight: 700, fontSize: 14 }}>Config</p></CardHeader>
            <div style={{ padding: 16, display: "grid", gap: 8 }}>
              {[
                { l: "Model", v: pipeline.config?.model || "gpt-4o-mini" },
                { l: "Max Steps", v: pipeline.config?.max_steps || 10 },
                { l: "Tools", v: (pipeline.config?.tools || []).join(", ") || "none" },
              ].map(({ l, v }) => (
                <div key={l} className="flex justify-between items-center py-2 border-b"
                  style={{ borderColor: "var(--border)", fontSize: 13 }}>
                  <span style={{ color: "var(--muted2)" }}>{l}</span>
                  <span className="font-medium">{v}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
