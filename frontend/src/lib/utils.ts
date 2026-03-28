import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); }

export function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatRelative(d: string) {
  const diff = Date.now() - new Date(d).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return formatDate(d);
}

export function getInitials(name: string) {
  return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
}

export function statusColor(status: string) {
  const map: Record<string, string> = {
    completed: "#4ade80", running: "#38bdf8", pending: "#fb923c", failed: "#f87171",
  };
  return map[status] || "#9494b0";
}

export function statusBg(status: string) {
  const map: Record<string, string> = {
    completed: "rgba(74,222,128,0.1)", running: "rgba(56,189,248,0.1)",
    pending: "rgba(251,146,60,0.1)", failed: "rgba(248,113,113,0.1)",
  };
  return map[status] || "rgba(148,148,176,0.1)";
}
