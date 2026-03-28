"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button, Card, CardHeader, Spinner } from "@/components/ui";
import { useCreatePipeline, useAgents, useTools } from "@/hooks";

const AGENT_ICONS: Record<string, string> = {
  researcher: "🔍", coder: "💻", reviewer: "✅",
  summarizer: "📝", planner: "🗺️", critic: "🎯",
};

export default function NewPipelinePage() {
  const router = useRouter();
  const { mutateAsync: createPipeline, isPending } = useCreatePipeline();
  const { data: agents = [] } = useAgents();
  const { data: tools = [] } = useTools();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedAgents, setSelectedAgents] = useState<string[]>(["researcher", "summarizer"]);
  const [selectedTools, setSelectedTools] = useState<string[]>(["web_search"]);
  const [maxSteps, setMaxSteps] = useState(8);
  const [model, setModel] = useState("gpt-4o-mini");

  const toggleAgent = (id: string) =>
    setSelectedAgents(prev => prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]);

  const toggleTool = (id: string) =>
    setSelectedTools(prev => prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || selectedAgents.length === 0) return;
    const pipeline = await createPipeline({
      name, description,
      config: { agents: selectedAgents, tools: selectedTools, max_steps: maxSteps, model } as any,
    });
    router.push(`/pipelines/${pipeline.id}`);
  };

  const inp = { background: "var(--surface2)", border: "1px solid var(--border)", color: "var(--text)", borderRadius: 12, padding: "11px 14px", fontSize: 14, outline: "none", width: "100%", fontFamily: "inherit" } as React.CSSProperties;
  const lbl = { display: "block", fontSize: 13, color: "var(--muted2)", marginBottom: 8 } as React.CSSProperties;

  return (
    <DashboardLayout>
      <div style={{ maxWidth: 680 }}>
        <div className="flex items-center gap-4 mb-8">
          <Link href="/pipelines">
            <button className="w-9 h-9 rounded-xl border flex items-center justify-center text-sm hover:bg-white/5 transition-colors"
              style={{ borderColor: "var(--border)", color: "var(--muted2)" }}>←</button>
          </Link>
          <div>
            <h1 style={{ fontFamily: "var(--font-syne),sans-serif", fontWeight: 700, fontSize: 22 }}>New Pipeline</h1>
            <p className="text-sm mt-0.5" style={{ color: "var(--muted2)" }}>Configure your multi-agent workflow</p>
          </div>
        </div>

        <form onSubmit={onSubmit}>
          {/* Basic info */}
          <Card style={{ marginBottom: 16 }}>
            <CardHeader><p style={{ fontFamily: "var(--font-syne),sans-serif", fontWeight: 700 }}>Basic Info</p></CardHeader>
            <div style={{ padding: 24, display: "grid", gap: 16 }}>
              <div>
                <label style={lbl}>Pipeline Name *</label>
                <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Research & Summarize" required style={inp} />
              </div>
              <div>
                <label style={lbl}>Description</label>
                <textarea value={description} onChange={e => setDescription(e.target.value)}
                  placeholder="What does this pipeline do?" rows={2}
                  style={{ ...inp, resize: "vertical" }} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <label style={lbl}>AI Model</label>
                  <select value={model} onChange={e => setModel(e.target.value)} style={inp}>
                    <option value="gpt-4o-mini">GPT-4o mini (fast)</option>
                    <option value="gpt-4o">GPT-4o (powerful)</option>
                    <option value="gpt-3.5-turbo">GPT-3.5 Turbo (cheap)</option>
                  </select>
                </div>
                <div>
                  <label style={lbl}>Max Steps: {maxSteps}</label>
                  <input type="range" min={3} max={20} step={1} value={maxSteps}
                    onChange={e => setMaxSteps(parseInt(e.target.value))}
                    style={{ width: "100%", marginTop: 8 }} />
                </div>
              </div>
            </div>
          </Card>

          {/* Agents */}
          <Card style={{ marginBottom: 16 }}>
            <CardHeader>
              <p style={{ fontFamily: "var(--font-syne),sans-serif", fontWeight: 700 }}>Select Agents</p>
              <span className="text-xs" style={{ color: "var(--muted2)" }}>{selectedAgents.length} selected</span>
            </CardHeader>
            <div style={{ padding: 20, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {agents.map(agent => {
                const selected = selectedAgents.includes(agent.id);
                return (
                  <div key={agent.id} onClick={() => toggleAgent(agent.id)}
                    className="p-3 rounded-xl border cursor-pointer transition-all"
                    style={{
                      borderColor: selected ? "#7c5cfc" : "var(--border)",
                      background: selected ? "rgba(124,92,252,0.1)" : "var(--surface2)",
                    }}>
                    <div className="flex items-center gap-2 mb-1">
                      <span style={{ fontSize: 18 }}>{AGENT_ICONS[agent.id] || "🤖"}</span>
                      <span className="text-sm font-medium">{agent.name}</span>
                      {selected && <span className="ml-auto text-xs" style={{ color: "#7c5cfc" }}>✓</span>}
                    </div>
                    <p className="text-xs" style={{ color: "var(--muted2)" }}>{agent.description}</p>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Tools */}
          <Card style={{ marginBottom: 24 }}>
            <CardHeader>
              <p style={{ fontFamily: "var(--font-syne),sans-serif", fontWeight: 700 }}>Agent Tools</p>
              <span className="text-xs" style={{ color: "var(--muted2)" }}>Available to agents during execution</span>
            </CardHeader>
            <div style={{ padding: 20, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {tools.map(tool => {
                const selected = selectedTools.includes(tool.id);
                return (
                  <div key={tool.id} onClick={() => toggleTool(tool.id)}
                    className="p-3 rounded-xl border cursor-pointer transition-all"
                    style={{
                      borderColor: selected ? "#38bdf8" : "var(--border)",
                      background: selected ? "rgba(56,189,248,0.08)" : "var(--surface2)",
                    }}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium">{tool.name}</span>
                      {selected && <span className="ml-auto text-xs" style={{ color: "#38bdf8" }}>✓</span>}
                    </div>
                    <p className="text-xs" style={{ color: "var(--muted2)" }}>{tool.description}</p>
                  </div>
                );
              })}
            </div>
          </Card>

          <div className="flex gap-3 justify-end">
            <Link href="/pipelines"><Button variant="ghost">Cancel</Button></Link>
            <Button type="submit" loading={isPending} disabled={!name || selectedAgents.length === 0}>
              ✓ Create Pipeline
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
