import type { Session } from "@supabase/supabase-js";
import { Boxes, CalendarClock, LogOut, Store } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import type { StoreSettings } from "../lib/types";

export function AdminDashboardPage({ settings }: { settings: StoreSettings }) {
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    if (!supabase) {
      setSession(null);
      return;
    }

    void supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function logout() {
    await supabase?.auth.signOut();
    navigate("/admin/login");
  }

  if (!isSupabaseConfigured) {
    return (
      <main className="auth-screen">
        <div className="auth-card">
          <h1>Supabase não configurado</h1>
          <p>Preencha as variáveis do `.env` para acessar o admin real.</p>
          <Link className="primary-button" to="/">
            Voltar para loja
          </Link>
        </div>
      </main>
    );
  }

  if (session === undefined) {
    return <div className="app-loading">Verificando sessão...</div>;
  }

  if (!session) {
    return <AdminRedirect />;
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/" className="brand admin-brand">
          <span className="brand-mark">
            <Store size={20} />
          </span>
          <strong>{settings.store_name}</strong>
        </Link>
        <nav>
          <NavLink to="/admin/produtos">
            <Boxes size={18} /> Produtos
          </NavLink>
          <NavLink to="/admin/schedulers">
            <CalendarClock size={18} /> Schedulers
          </NavLink>
        </nav>
        <button className="secondary-button" type="button" onClick={logout}>
          <LogOut size={18} /> Sair
        </button>
      </aside>
      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}

function AdminRedirect() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate("/admin/login");
  }, [navigate]);
  return <div className="app-loading">Redirecionando...</div>;
}
