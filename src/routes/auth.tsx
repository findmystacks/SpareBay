import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { homeFor, meta } from "@/lib/sparebay";
import { Page, ErrorText } from "@/components/shared";
export const Route = createFileRoute("/auth")({
  head: () => meta("Welcome to your next neighbourhood"),
  component: Auth,
});
function Auth() {
  const nav = useNavigate();
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [notice, setNotice] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"business" | "owner">("business");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice("");
    const f = new FormData(e.currentTarget);
    try {
      if (register) {
        const full_name = String(f.get("name") ?? "").trim();
        const company_name = String(f.get("company") ?? "").trim();
        if (!full_name || (role === "business" && !company_name))
          throw Error("Please enter your name and company name.");
        const r = await supabase.auth.signUp({
          email,
          password,
          options: { data: { role, full_name, company_name } },
        });
        if (r.error) throw r.error;
        if (!r.data.session) {
          setNotice("Check your email to confirm your account, then sign in.");
          return;
        }
      } else {
        const r = await supabase.auth.signInWithPassword({ email, password });
        if (r.error) throw r.error;
      }
      const user = await supabase.auth.getUser();
      if (!user.data.user) throw Error("Please confirm your account before signing in.");
      const r = await supabase.from("user_roles").select("role").eq("user_id", user.data.user.id);
      if (r.error) throw r.error;
      const accountRole = r.data?.[0]?.role;
      if (!accountRole) throw Error("Your account role could not be found.");
      await nav({ to: homeFor(accountRole) });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Page
      eyebrow="WELCOME TO SPAREBAY"
      title={register ? "A little space. A new beginning." : "Good to have you back."}
      description="Your neighbourhood storage network starts here."
    >
      <div className="auth-grid">
        <section className="panel">
          <div className="tabs">
            <button className={!register ? "selected" : ""} onClick={() => setRegister(false)}>
              Sign in
            </button>
            <button className={register ? "selected" : ""} onClick={() => setRegister(true)}>
              Create account
            </button>
          </div>
          <form onSubmit={submit}>
            {register && (
              <>
                <label>
                  Your name
                  <input name="name" required maxLength={120} />
                </label>
                <label>
                  Account type
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as "owner" | "business")}
                  >
                    <option value="business">Business — find storage</option>
                    <option value="owner">Shop owner — list space</option>
                  </select>
                </label>
                {role === "business" && (
                  <label>
                    Company name
                    <input name="company" required maxLength={120} />
                  </label>
                )}
              </>
            )}
            <label>
              Email address
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                autoComplete={register ? "new-password" : "current-password"}
              />
            </label>
            <ErrorText error={error} />
            {notice && (
              <p role="status" className="success">
                {notice}
              </p>
            )}
            <button className="btn coral" disabled={busy}>
              {busy ? "Please wait…" : register ? "Create account" : "Sign in to SpareBay"}
            </button>
          </form>
        </section>
        <aside className="panel demo-logins">
          <p className="eyebrow">TAKE SPAREBAY FOR A SPIN</p>
          <h2>Three roles. One neighbourhood.</h2>
          <p className="muted">Try a demo account. No real payments, no commitments.</p>
          {(["business", "owner", "admin"] as const).map((r) => (
            <button
              className="demo-account"
              key={r}
              onClick={() => {
                setRegister(false);
                setEmail(`${r}@sparebay.test`);
                setPassword("SpareBay2026!");
              }}
            >
              <b>
                {r === "business"
                  ? "Business user"
                  : r === "owner"
                    ? "Shop owner"
                    : "Administrator"}
              </b>
              <span>{r}@sparebay.test</span>
              <small>
                {r === "business"
                  ? "Find spaces and request bookings"
                  : r === "owner"
                    ? "Manage listings and requests"
                    : "Verify spaces and view insights"}
              </small>
            </button>
          ))}
          <p>
            Demo password: <code>SpareBay2026!</code>
          </p>
        </aside>
      </div>
    </Page>
  );
}
