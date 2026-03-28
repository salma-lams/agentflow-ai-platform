"use client";
import { cn } from "@/lib/utils";
import type { ReactNode, ButtonHTMLAttributes } from "react";

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "ghost" | "danger";
  size?: "sm" | "md";
  loading?: boolean;
}

export function Button({ variant = "primary", size = "md", loading, children, className, disabled, ...props }: BtnProps) {
  const base = "inline-flex items-center gap-2 font-medium rounded-xl transition-all cursor-pointer border-none font-sans";
  const sizes = { sm: "px-3 py-2 text-xs", md: "px-4 py-2.5 text-sm" };
  const variants = {
    primary: "text-white hover:-translate-y-px",
    ghost: "border border-white/[0.07] text-[#9494b0] hover:border-white/20 hover:text-white bg-transparent",
    danger: "bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20",
  };
  return (
    <button
      disabled={disabled || loading}
      style={variant === "primary" ? { background: "linear-gradient(135deg,#7c5cfc,#9d72ff)", boxShadow: "0 4px 20px rgba(124,92,252,0.3)" } : {}}
      className={cn(base, sizes[size], variants[variant], (disabled || loading) && "opacity-50 cursor-not-allowed", className)}
      {...props}
    >
      {loading && <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full spinner inline-block" />}
      {children}
    </button>
  );
}

export function Spinner({ size = 20 }: { size?: number }) {
  return (
    <div className="rounded-full border-2 spinner"
      style={{ width: size, height: size, borderColor: "rgba(255,255,255,0.15)", borderTopColor: "#7c5cfc" }} />
  );
}

export function Card({ children, className, style }: { children: ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={cn("rounded-2xl border", className)}
      style={{ background: "var(--surface)", borderColor: "var(--border)", ...style }}>
      {children}
    </div>
  );
}

export function CardHeader({ children, className, style }: { children: ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={cn("px-6 py-4 border-b flex items-center justify-between", className)}
      style={{ borderColor: "var(--border)", ...style }}>
      {children}
    </div>
  );
}


export function Badge({ status }: { status: string }) {
  const colors: Record<string, { bg: string; text: string }> = {
    completed: { bg: "rgba(74,222,128,0.1)", text: "#4ade80" },
    running:   { bg: "rgba(56,189,248,0.1)", text: "#38bdf8" },
    pending:   { bg: "rgba(251,146,60,0.1)", text: "#fb923c" },
    failed:    { bg: "rgba(248,113,113,0.1)", text: "#f87171" },
    active:    { bg: "rgba(74,222,128,0.1)", text: "#4ade80" },
    inactive:  { bg: "rgba(148,148,176,0.1)", text: "#9494b0" },
  };
  const c = colors[status] || colors.inactive;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full"
      style={{ background: c.bg, color: c.text }}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

export function EmptyState({ icon, title, desc, action }: { icon: string; title: string; desc: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
      <div className="text-4xl mb-2">{icon}</div>
      <p className="font-semibold">{title}</p>
      <p className="text-sm max-w-xs" style={{ color: "var(--muted2)" }}>{desc}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
