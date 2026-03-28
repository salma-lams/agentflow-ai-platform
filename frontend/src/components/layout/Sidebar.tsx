"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { getInitials } from "@/lib/utils";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", icon: "⬡", label: "Dashboard" },
  { href: "/pipelines", icon: "⚡", label: "Pipelines" },
  { href: "/runs", icon: "▶", label: "Run History" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuthStore();

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-56 flex flex-col py-7 z-10 border-r"
      style={{ background: "var(--surface)", borderColor: "var(--border)" }}>

      <div className="px-6 pb-7 mb-6 border-b" style={{ borderColor: "var(--border)" }}>
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-lg"
            style={{ background: "linear-gradient(135deg,#7c5cfc,#c084fc)" }}>⚡</div>
          <span style={{ fontFamily: "var(--font-syne),sans-serif", fontWeight: 800, fontSize: 18 }}>
            Agent<span style={{ color: "#c084fc" }}>Flow</span>
          </span>
        </div>
      </div>

      <div className="px-3 flex-1">
        <p className="text-xs font-semibold tracking-widest uppercase px-3 mb-2.5" style={{ color: "var(--muted)" }}>
          Platform
        </p>
        {NAV.map(item => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link key={item.href} href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm mb-0.5 transition-all border-l-2",
                active ? "border-[#7c5cfc] text-white bg-[rgba(124,92,252,0.1)]"
                  : "border-transparent text-[#9494b0] hover:text-white hover:bg-white/[0.04]"
              )}>
              <span className="w-5 text-center text-sm">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </div>

      <div className="mx-3 pt-4 border-t" style={{ borderColor: "var(--border)" }}>
        <div className="flex items-center gap-2.5 p-3 rounded-xl group cursor-pointer"
          style={{ background: "var(--surface2)" }}>
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
            style={{ background: "linear-gradient(135deg,#7c5cfc,#38bdf8)" }}>
            {user ? getInitials(user.full_name) : "U"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user?.full_name}</p>
            <p className="text-xs truncate" style={{ color: "var(--muted2)" }}>{user?.email}</p>
          </div>
          <button onClick={() => { logout(); router.push("/auth/login"); }}
            className="text-xs opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ color: "var(--muted)" }}>⇥</button>
        </div>
      </div>
    </aside>
  );
}
