import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { homeFor, type Role } from "@/lib/sparebay";
import { Logo } from "./shared";
export function Navigation({ role }: { role: Role | null }) {
  const [open, setOpen] = useState(false);
  const nav = useNavigate();
  const qc = useQueryClient();
  async function signout() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    await nav({ to: "/auth", replace: true });
  }
  return (
    <header className="nav">
      <div className="nav-inner">
        <Link to="/" aria-label="SpareBay home">
          <Logo />
        </Link>
        <button
          className="mobile-menu"
          aria-label={open ? "Close navigation" : "Open navigation"}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav className={open ? "nav-links open" : "nav-links"} aria-label="Main navigation">
          <Link to="/search" onClick={() => setOpen(false)}>
            Find storage
          </Link>
          <Link to="/auth" onClick={() => setOpen(false)}>
            For shop owners
          </Link>
          <span className="nav-divider" />
          {role ? (
            <>
              <Link className="nav-cta" to={homeFor(role)}>
                {role === "admin"
                  ? "Admin panel"
                  : role === "owner"
                    ? "My dashboard"
                    : "My storage"}{" "}
                <ArrowUpRight size={16} />
              </Link>
              {role === "business" && <Link to="/bookings">My bookings</Link>}
              <button onClick={() => void signout()}>Sign out</button>
            </>
          ) : (
            <Link className="nav-cta" to="/auth">
              Sign in <ArrowUpRight size={16} />
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
