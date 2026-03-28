"use client";
import Link from "next/link";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardHeader, Badge, Spinner, EmptyState, Button } from "@/components/ui";
import { usePipelines, useRuns } from "@/hooks";
import { useAuthStore } from "@/store/authStore";
import { formatRelative, statusColor } from "@/lib/utils";

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { data: pipelines = [], isLoading: pLoading } = usePipelines();
  const { data: runs = [], isLoading: rLoading } = useRuns();

  const completed = runs.filter(r => r.status === "completed").length;
  const running = runs.filter(r => r.status === "running" || r.status === "pending").length;
  const failed = runs.filter(r => r.status === "failed").length;

  const stats = [
    { label: "Total Pipelines", value: pipelines.length, color: "linear-gradient(90deg,#7c5cfc,#c084fc)" },
    { label: "Runs Completed", value: completed, color: "linear-gradient(90deg,#4ade80,#86efac)" },
    { label: "Active Runs", value: running, color: "linear-gradient(90deg,#38bdf8,#7dd3fc)" },
    { label: "Failed Runs", value: failed, color: "linear-gradient(90deg,#f87171,#fca5a5)" },
  ];

  return (
    <DashboardLayout>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 style={{ fontFamily: "var(--font-syne),sans-serif", fontWeight: 700, fontSize: 24 }}>
            Dashboard
            <span style={{ fontSize: 15, fontWeight: 400, marginLeft: 12, color: "var(--muted2)" }}>
              Welcome back, {user?.full_name?.split(" ")[0]} 👋
            </span>
          </h1>
        </div>
        <Link href="/pipelines/new"><Button>＋ New Pipeline</Button></Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-7">
        {stats.map((s, i) => (
          <div key={s.label} className="rounded-2xl p-5 border relative overflow-hidden hover:border-white/10 transition-colors"
            style={{ background: "var(--surface)", borderColor: "var(--border)", animation: `fadeUp 0.3s ease ${i * 0.06}s both` }}>
            <div className="absolute top-0 left-0 right-0 h-0.5" style={{ background: s.color }} />
            <p className="text-xs mb-2" style={{ color: "var(--muted2)" }}>{s.label}</p>
            <p style={{ fontFamily: "var(--font-syne),sans-serif", fontSize: 30, fontWeight: 700 }}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5" style={{ gridTemplateColumns: "1fr 340px" }}>
        {/* Recent runs */}
        <Card>
          <CardHeader>
            <div>
              <p style={{ fontFamily: "var(--font-syne),sans-serif", fontWeight: 700, fontSize: 15 }}>Recent Runs</p>
              <p className="text-xs mt-0.5" style={{ color: "var(--muted2)" }}>Latest agent executions</p>
            </div>
            <Link href="/runs"><Button variant="ghost" size="sm">View all →</Button></Link>
          </CardHeader>

          {rLoading ? (
            <div className="flex justify-center py-12"><Spinner /></div>
          ) : runs.length === 0 ? (
            <EmptyState icon="▶" title="No runs yet" desc="Create a pipeline and trigger your first run" />
          ) : (
            <div>
              <div className="grid px-6 py-3 text-xs font-semibold tracking-widest uppercase border-b"
                style={{ color: "var(--muted)", borderColor: "var(--border)", gridTemplateColumns: "1fr 140px 80px 100px" }}>
                <span>Input</span><span>Pipeline</span><span>Steps</span><span>Status</span>
              </div>
              {runs.slice(0, 8).map((run, i) => (
                <Link key={run.id} href={`/runs/${run.id}`}>
                  <div className="grid px-6 py-3.5 items-center border-t hover:bg-white/[0.02] transition-colors cursor-pointer"
                    style={{ borderColor: "var(--border)", gridTemplateColumns: "1fr 140px 80px 100px",
                      animation: `fadeUp 0.3s ease ${i * 0.04}s both` }}>
                    <p className="text-sm truncate pr-4" style={{ color: "var(--text)" }}>
                      {run.input.slice(0, 60)}{run.input.length > 60 ? "..." : ""}
                    </p>
                    <p className="text-xs truncate" style={{ color: "var(--muted2)" }}>{run.pipeline_name}</p>
                    <p className="text-sm" style={{ color: "var(--muted2)" }}>
                      {run.steps?.length || 0} steps
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{ background: statusColor(run.status),
                          animation: run.status === "running" ? "pulse 1.5s ease-in-out infinite" : "none" }} />
                      <span className="text-xs" style={{ color: statusColor(run.status) }}>{run.status}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        {/* Pipelines */}
        <Card>
          <CardHeader>
            <p style={{ fontFamily: "var(--font-syne),sans-serif", fontWeight: 700, fontSize: 15 }}>Pipelines</p>
            <Link href="/pipelines"><span className="text-xs cursor-pointer" style={{ color: "var(--muted2)" }}>View all →</span></Link>
          </CardHeader>
          <div className="p-4">
            {pLoading ? (
              <div className="flex justify-center py-8"><Spinner /></div>
            ) : pipelines.length === 0 ? (
              <EmptyState icon="⚡" title="No pipelines" desc="Create your first agent pipeline"
                action={<Link href="/pipelines/new"><Button size="sm">＋ Create</Button></Link>} />
            ) : (
              pipelines.slice(0, 6).map((p, i) => (
                <Link key={p.id} href={`/pipelines/${p.id}`}>
                  <div className="p-3 rounded-xl mb-2 border hover:border-white/10 transition-all cursor-pointer"
                    style={{ borderColor: "var(--border)", animation: `fadeUp 0.3s ease ${i * 0.05}s both` }}>
                    <div className="flex items-center justify-between mb-1.5">
                      <p className="text-sm font-medium truncate">{p.name}</p>
                      <Badge status={p.is_active ? "active" : "inactive"} />
                    </div>
                    <div className="flex gap-3 text-xs" style={{ color: "var(--muted2)" }}>
                      <span>⚡ {p.config?.agents?.length || 0} agents</span>
                      <span>▶ {p.total_runs || 0} runs</span>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
