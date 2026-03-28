"use client";
import Link from "next/link";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, Badge, Button, Spinner, EmptyState } from "@/components/ui";
import { usePipelines, useDeletePipeline } from "@/hooks";
import { formatRelative } from "@/lib/utils";
import type { Pipeline } from "@/types";

const AGENT_ICONS: Record<string, string> = {
  researcher: "🔍", coder: "💻", reviewer: "✅",
  summarizer: "📝", planner: "🗺️", critic: "🎯",
};

function PipelineCard({ pipeline }: { pipeline: Pipeline }) {
  const { mutate: deletePipeline } = useDeletePipeline();

  return (
    <div className="rounded-2xl border p-5 hover:border-white/10 transition-all group"
      style={{ background: "var(--surface)", borderColor: "var(--border)" }}>

      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <Badge status={pipeline.is_active ? "active" : "inactive"} />
            <span className="text-xs px-2 py-0.5 rounded-full border"
              style={{ color: "var(--muted2)", borderColor: "var(--border)" }}>
              {pipeline.config?.model || "gpt-4o-mini"}
            </span>
          </div>
          <h3 style={{ fontFamily: "var(--font-syne),sans-serif", fontWeight: 700, fontSize: 16 }}>
            {pipeline.name}
          </h3>
          {pipeline.description && (
            <p className="text-xs mt-1 truncate" style={{ color: "var(--muted2)" }}>{pipeline.description}</p>
          )}
        </div>
        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button variant="danger" size="sm" onClick={() => {
            if (confirm("Delete this pipeline?")) deletePipeline(pipeline.id);
          }}>Delete</Button>
        </div>
      </div>

      {/* Agents */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {(pipeline.config?.agents || []).map(a => (
          <span key={a} className="text-xs px-2 py-1 rounded-full flex items-center gap-1"
            style={{ background: "rgba(124,92,252,0.1)", color: "#c084fc" }}>
            <span>{AGENT_ICONS[a] || "🤖"}</span> {a}
          </span>
        ))}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-4 p-3 rounded-xl" style={{ background: "var(--surface2)" }}>
        {[
          { l: "Total Runs", v: pipeline.total_runs || 0 },
          { l: "Successful", v: pipeline.successful_runs || 0 },
          { l: "Max Steps", v: pipeline.config?.max_steps || 10 },
        ].map(s => (
          <div key={s.l} className="text-center">
            <p style={{ fontFamily: "var(--font-syne),sans-serif", fontWeight: 700, fontSize: 20 }}>{s.v}</p>
            <p className="text-xs" style={{ color: "var(--muted2)" }}>{s.l}</p>
          </div>
        ))}
      </div>

      <p className="text-xs mb-4" style={{ color: "var(--muted)" }}>
        Updated {formatRelative(pipeline.updated_at)}
      </p>

      <div className="flex gap-2 pt-3 border-t" style={{ borderColor: "var(--border)" }}>
        <Link href={`/pipelines/${pipeline.id}`} className="flex-1">
          <Button variant="ghost" size="sm" className="w-full">⚙ Configure</Button>
        </Link>
        <Link href={`/pipelines/${pipeline.id}?run=1`}>
          <Button size="sm">▶ Run</Button>
        </Link>
      </div>
    </div>
  );
}

export default function PipelinesPage() {
  const { data: pipelines = [], isLoading } = usePipelines();

  return (
    <DashboardLayout>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 style={{ fontFamily: "var(--font-syne),sans-serif", fontWeight: 700, fontSize: 24 }}>Pipelines</h1>
          <p className="text-sm mt-0.5" style={{ color: "var(--muted2)" }}>{pipelines.length} agent pipelines</p>
        </div>
        <Link href="/pipelines/new"><Button>＋ New Pipeline</Button></Link>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><Spinner size={32} /></div>
      ) : pipelines.length === 0 ? (
        <div className="rounded-2xl border" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <EmptyState icon="⚡" title="No pipelines yet"
            desc="Build your first multi-agent pipeline — define which AI agents work together to solve your tasks"
            action={<Link href="/pipelines/new"><Button>＋ Create Pipeline</Button></Link>} />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {pipelines.map((p, i) => (
            <div key={p.id} style={{ animation: `fadeUp 0.3s ease ${i * 0.05}s both` }}>
              <PipelineCard pipeline={p} />
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
