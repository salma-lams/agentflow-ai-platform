"use client";
import Link from "next/link";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, Spinner, EmptyState } from "@/components/ui";
import { useRuns } from "@/hooks";
import { formatRelative, statusColor } from "@/lib/utils";

export default function RunsPage() {
  const { data: runs = [], isLoading } = useRuns();

  return (
    <DashboardLayout>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 style={{ fontFamily: "var(--font-syne),sans-serif", fontWeight: 700, fontSize: 24 }}>Run History</h1>
          <p className="text-sm mt-0.5" style={{ color: "var(--muted2)" }}>{runs.length} total executions</p>
        </div>
      </div>

      <Card>
        <div className="grid px-6 py-3 text-xs font-semibold tracking-widest uppercase border-b"
          style={{ color: "var(--muted)", borderColor: "var(--border)", gridTemplateColumns: "2fr 1fr 80px 80px 100px" }}>
          <span>Input</span><span>Pipeline</span><span>Steps</span><span>Time</span><span>Status</span>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16"><Spinner size={32} /></div>
        ) : runs.length === 0 ? (
          <EmptyState icon="▶" title="No runs yet" desc="Trigger a pipeline to see execution history" />
        ) : (
          runs.map((run, i) => (
            <Link key={run.id} href={`/runs/${run.id}`}>
              <div className="grid px-6 py-4 items-center border-t hover:bg-white/[0.02] transition-colors cursor-pointer"
                style={{ borderColor: "var(--border)", gridTemplateColumns: "2fr 1fr 80px 80px 100px",
                  animation: `fadeUp 0.3s ease ${i * 0.03}s both` }}>
                <p className="text-sm truncate pr-4">{run.input.slice(0, 80)}{run.input.length > 80 ? "..." : ""}</p>
                <p className="text-sm truncate" style={{ color: "var(--muted2)" }}>{run.pipeline_name}</p>
                <p className="text-sm" style={{ color: "var(--muted2)" }}>{run.steps?.length || 0}</p>
                <p className="text-xs" style={{ color: "var(--muted2)" }}>{formatRelative(run.created_at)}</p>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ background: statusColor(run.status),
                      animation: run.status === "running" ? "pulse 1.5s ease-in-out infinite" : "none" }} />
                  <span className="text-xs font-medium" style={{ color: statusColor(run.status) }}>{run.status}</span>
                </div>
              </div>
            </Link>
          ))
        )}
      </Card>
    </DashboardLayout>
  );
}
