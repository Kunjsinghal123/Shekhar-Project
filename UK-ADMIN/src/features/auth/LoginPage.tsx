import { useState, FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../lib/api-client";
import { useAuthStore } from "../../store/auth.store";

type LoginResponse = {
  success: boolean;
  message: string;
  access_token: string;
  user: { id: number; name: string; email: string; role: string };
};

// ── Icon components (no external dep) ──────────────────────────────────────
const IconMail = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
    <polyline points="22,6 12,13 2,6"/>
  </svg>
);

const IconLock = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
  </svg>
);

const IconEye = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
);

const IconEyeOff = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
    <line x1="1" y1="1" x2="23" y2="23"/>
  </svg>
);

const IconAlert = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    style={{ flexShrink: 0 }}>
    <circle cx="12" cy="12" r="10"/>
    <line x1="12" y1="8" x2="12" y2="12"/>
    <line x1="12" y1="16" x2="12.01" y2="16"/>
  </svg>
);

// ── Admin Logo Mark ─────────────────────────────────────────────────────────
const AdminLogo = () => (
  <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
    {/* Shield shape */}
    <path
      d="M13 2L4 6v6c0 5.25 3.8 10.15 9 11.35C18.2 22.15 22 17.25 22 12V6L13 2z"
      fill="rgba(255,255,255,0.18)"
      stroke="rgba(255,255,255,0.6)"
      strokeWidth="1.2"
    />
    {/* Checkmark / A letterform */}
    <path
      d="M9.5 13.5l2.5 2.5 5-5"
      stroke="#fff"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export default function LoginPage() {
  const navigate       = useNavigate();
  const { setAuth }    = useAuthStore();
  const [email, setEmail]         = useState("");
  const [password, setPassword]   = useState("");
  const [showPw, setShowPw]       = useState(false);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post<LoginResponse>("/auth/login", { email, password });
      const { access_token, user } = res.data;
      setAuth(access_token, user);
      navigate("/", { replace: true });
    } catch (err: any) {
      setError(err.response?.data?.message ?? "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={S.page}>
      <div style={S.card}>

        {/* ── Brand ── */}
        <div style={S.brand}>
          <div style={S.logoWrap}>
            <AdminLogo />
          </div>
          <div>
            <h1 style={S.brandName}>Admin Panel</h1>
            <p style={S.brandSub}>Manage your workspace</p>
          </div>
        </div>

        <div style={S.divider} />

        {/* ── Heading ── */}
        <div style={{ marginBottom: "1.5rem" }}>
          <h2 style={S.cardTitle}>Welcome back</h2>
          <p style={S.cardSub}>Sign in to continue</p>
        </div>

        {/* ── Error ── */}
        {error && (
          <div style={S.errorBox}>
            <IconAlert />
            <span>{error}</span>
          </div>
        )}

        {/* ── Form ── */}
        <form onSubmit={handleSubmit} noValidate>

          {/* Email */}
          <div style={{ marginBottom: "1rem" }}>
            <label style={S.label}>Email</label>
            <div style={S.inputWrap}>
              <span style={S.inputIcon}><IconMail /></span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                autoComplete="email"
                className="admin-form-input"
                style={S.input}
              />
            </div>
          </div>

          {/* Password */}
          <div style={{ marginBottom: "1.5rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
              <label style={{ ...S.label, marginBottom: 0 }}>Password</label>
              <a href="#" style={S.forgot}>Forgot password?</a>
            </div>
            <div style={S.inputWrap}>
              <span style={S.inputIcon}><IconLock /></span>
              <input
                type={showPw ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                className="admin-form-input"
                style={{ ...S.input, paddingRight: "42px" }}
              />
              <button
                type="button"
                onClick={() => setShowPw((p) => !p)}
                style={S.eyeBtn}
                aria-label="Toggle password visibility"
              >
                {showPw ? <IconEyeOff /> : <IconEye />}
              </button>
            </div>
          </div>

          {/* Submit */}
          <button type="submit" disabled={loading} style={{ ...S.submitBtn, opacity: loading ? 0.72 : 1, cursor: loading ? "not-allowed" : "pointer" }}>
            {loading ? (
              <span style={S.spinnerWrap}>
                <span style={S.spinner} />
                Signing in…
              </span>
            ) : "Sign in"}
          </button>
        </form>

        {/* ── Trust footer ── */}
        <div style={S.trust}>
          <span style={S.trustDot} />
          Secured · Authorised personnel only
        </div>

      </div>
    </div>
  );
}

// ── Styles ──────────────────────────────────────────────────────────────────
const S: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    background: "var(--login-page-bg, #f8fafc)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "1.5rem",
    fontFamily: "var(--font-sans)",
  },
  card: {
    background: "var(--color-surface)",
    borderRadius: "var(--login-card-radius, 20px)",
    padding: "2rem 2rem 1.5rem",
    width: "100%",
    maxWidth: "400px",
    border: "1px solid var(--color-border)",
    boxShadow: "var(--shadow-md)",
  },

  // Brand row
  brand: {
    display: "flex",
    alignItems: "center",
    gap: "0.85rem",
    marginBottom: "1.25rem",
  },
  logoWrap: {
    width: "46px",
    height: "46px",
    borderRadius: "12px",
    background: "var(--color-primary)",            // blue
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    boxShadow: "0 4px 14px var(--color-primary-shadow)",
  },
  brandName: {
    fontSize: "1rem",
    fontWeight: 700,
    color: "var(--color-text-primary)",
    margin: 0,
    letterSpacing: "-0.02em",
  },
  brandSub: {
    fontSize: "0.72rem",
    color: "var(--color-text-subtle)",
    margin: "2px 0 0",
    fontWeight: 400,
  },

  divider: {
    height: "1px",
    background: "var(--color-border)",
    marginBottom: "1.25rem",
  },

  cardTitle: {
    fontSize: "1.25rem",
    fontWeight: 700,
    color: "var(--color-text-primary)",
    margin: "0 0 0.25rem",
    letterSpacing: "-0.02em",
  },
  cardSub: {
    fontSize: "0.8rem",
    color: "var(--color-text-subtle)",
    margin: 0,
  },

  // Error
  errorBox: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    background: "var(--login-error-bg, #fff5f5)",
    border: "1px solid var(--login-error-border)",
    color: "var(--login-error-text)",
    borderRadius: "var(--radius-md)",
    padding: "10px 13px",
    fontSize: "0.8rem",
    fontWeight: 500,
    marginBottom: "1.1rem",
  },

  // Fields
  label: {
    display: "block",
    fontSize: "0.78rem",
    fontWeight: 600,
    color: "var(--color-text-primary)",
    marginBottom: "6px",
  },
  inputWrap: {
    position: "relative",
  },
  inputIcon: {
    position: "absolute",
    left: "13px",
    top: "50%",
    transform: "translateY(-50%)",
    color: "var(--color-text-subtle)",
    pointerEvents: "none",
    display: "flex",
    alignItems: "center",
    zIndex: 1,
  },
  input: {
    // admin-form-input handles border/bg/focus
    // we add left padding so icon doesn't overlap text
    paddingLeft: "40px",
    borderRadius: "var(--login-input-radius, 12px)",
  },
  eyeBtn: {
    position: "absolute",
    right: "12px",
    top: "50%",
    transform: "translateY(-50%)",
    background: "none",
    border: "none",
    cursor: "pointer",
    color: "var(--color-text-subtle)",
    display: "flex",
    alignItems: "center",
    padding: "2px",
    lineHeight: 0,
  },

  forgot: {
    fontSize: "0.75rem",
    fontWeight: 500,
    color: "var(--color-primary-text)",
    textDecoration: "none",
  },

  // Submit button
  submitBtn: {
    width: "100%",
    background: "var(--color-primary)",
    color: "#fff",
    border: "none",
    borderRadius: "var(--login-btn-radius, 12px)",
    padding: "0.72rem",
    fontWeight: 700,
    fontSize: "0.9rem",
    fontFamily: "var(--font-sans)",
    boxShadow: "0 2px 10px var(--color-primary-shadow)",
    transition: "background 150ms, transform 150ms, box-shadow 150ms",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  spinnerWrap: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  spinner: {
    display: "inline-block",
    width: "14px",
    height: "14px",
    border: "2px solid rgba(255,255,255,0.35)",
    borderTopColor: "#fff",
    borderRadius: "50%",
    animation: "spin 0.7s linear infinite",
  },

  // Trust
  trust: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "6px",
    marginTop: "1.25rem",
    fontSize: "0.72rem",
    color: "var(--color-text-subtle)",
  },
  trustDot: {
    width: "6px",
    height: "6px",
    borderRadius: "50%",
    background: "#10b981",
    boxShadow: "0 0 0 3px rgba(16,185,129,0.18)",
    flexShrink: 0,
  },
};