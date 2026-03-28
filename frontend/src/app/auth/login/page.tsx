"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthStore } from "@/store/authStore";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuthStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setError("");
    try { await login(email, password); router.push("/dashboard"); }
    catch { setError("Invalid email or password"); }
    finally { setLoading(false); }
  };

  const inp = { background:"#16161f", border:"1px solid rgba(255,255,255,0.08)", color:"#f0f0f8", borderRadius:12, padding:"12px 16px", fontSize:14, outline:"none", width:"100%", fontFamily:"inherit" } as React.CSSProperties;

  return (
    <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", padding:16, background:"#0a0a0f" }}>
      <div style={{ width:"100%", maxWidth:400 }}>
        <div style={{ textAlign:"center", marginBottom:40 }}>
          <div style={{ display:"inline-flex", alignItems:"center", gap:10, marginBottom:8 }}>
            <div style={{ width:40, height:40, borderRadius:12, background:"linear-gradient(135deg,#7c5cfc,#c084fc)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:18 }}>⚡</div>
            <span style={{ fontFamily:"var(--font-syne),sans-serif", fontWeight:800, fontSize:22 }}>Agent<span style={{ color:"#c084fc" }}>Flow</span></span>
          </div>
          <p style={{ color:"#6b6b8a", fontSize:14 }}>Sign in to your platform</p>
        </div>
        <div style={{ background:"#111118", border:"1px solid rgba(255,255,255,0.07)", borderRadius:20, padding:32 }}>
          <h1 style={{ fontFamily:"var(--font-syne),sans-serif", fontWeight:700, fontSize:20, marginBottom:24 }}>Welcome back</h1>
          {error && <div style={{ marginBottom:16, padding:"10px 14px", borderRadius:10, fontSize:13, background:"rgba(248,113,113,0.1)", color:"#f87171", border:"1px solid rgba(248,113,113,0.2)" }}>{error}</div>}
          <form onSubmit={onSubmit}>
            <div style={{ marginBottom:16 }}>
              <button type="button" onClick={() => { setEmail("demo@example.com"); setPassword("demo123"); }} style={{ width:"100%", padding:"8px", borderRadius:8, border:"1px solid var(--border)", background:"var(--surface2)", color:"#c084fc", fontSize:12, cursor:"pointer", marginBottom: 16 }}>
                ⚡ Use Quick Demo Login
              </button>
              <label style={{ display:"block", fontSize:13, color:"#9494b0", marginBottom:8 }}>Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" required style={inp} autoComplete="off" />
            </div>
            <div style={{ marginBottom:20 }}>
              <label style={{ display:"block", fontSize:13, color:"#9494b0", marginBottom:8 }}>Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required style={inp} autoComplete="new-password" />
            </div>
            <button type="submit" disabled={loading} style={{ width:"100%", padding:"12px 0", borderRadius:12, border:"none", background:"linear-gradient(135deg,#7c5cfc,#9d72ff)", color:"white", fontSize:14, fontWeight:600, cursor:loading?"not-allowed":"pointer", opacity:loading?0.7:1 }}>
              {loading ? "Signing in..." : "Sign in →"}
            </button>
          </form>
          <p style={{ textAlign:"center", fontSize:13, marginTop:24, color:"#6b6b8a" }}>
            No account? <Link href="/auth/register" style={{ color:"#c084fc" }}>Create one →</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
