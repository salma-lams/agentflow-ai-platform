"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthStore } from "@/store/authStore";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuthStore();
  const [form, setForm] = useState({ full_name:"", email:"", password:"" });
  const [error, setError] = useState(""); const [loading, setLoading] = useState(false);
  const upd = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setError("");
    try { await register(form.email, form.full_name, form.password); router.push("/dashboard"); }
    catch (err: any) { setError(err?.response?.data?.error || "Registration failed"); }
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
        </div>
        <div style={{ background:"#111118", border:"1px solid rgba(255,255,255,0.07)", borderRadius:20, padding:32 }}>
          <h1 style={{ fontFamily:"var(--font-syne),sans-serif", fontWeight:700, fontSize:20, marginBottom:24 }}>Create account</h1>
          {error && <div style={{ marginBottom:16, padding:"10px 14px", borderRadius:10, fontSize:13, background:"rgba(248,113,113,0.1)", color:"#f87171" }}>{error}</div>}
          <form onSubmit={onSubmit}>
            {[{k:"full_name",l:"Full Name",p:"Your name",t:"text"},{k:"email",l:"Email",p:"you@company.com",t:"email"},{k:"password",l:"Password",p:"Min 8 chars",t:"password"}].map(({k,l,p,t}) => (
              <div key={k} style={{ marginBottom:16 }}>
                <label style={{ display:"block", fontSize:13, color:"#9494b0", marginBottom:8 }}>{l}</label>
                <input type={t} value={form[k as keyof typeof form]} onChange={e => upd(k, e.target.value)} placeholder={p} required style={inp} />
              </div>
            ))}
            <button type="submit" disabled={loading} style={{ width:"100%", padding:"12px 0", borderRadius:12, border:"none", background:"linear-gradient(135deg,#7c5cfc,#9d72ff)", color:"white", fontSize:14, fontWeight:600, cursor:loading?"not-allowed":"pointer", opacity:loading?0.7:1, marginTop:4 }}>
              {loading ? "Creating..." : "Create Account →"}
            </button>
          </form>
          <p style={{ textAlign:"center", fontSize:13, marginTop:24, color:"#6b6b8a" }}>
            Already have an account? <Link href="/auth/login" style={{ color:"#c084fc" }}>Sign in →</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
