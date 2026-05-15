import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import type { StoreSettings } from "../lib/types";

export function AdminLoginPage({ settings }: { settings: StoreSettings }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    setMessage("Entrando...");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setMessage(error.message);
      return;
    }
    navigate("/admin/produtos");
  }

  return (
    <main className="auth-screen">
      <form className="auth-card" onSubmit={handleSubmit}>
        <Link to="/" className="brand compact-brand">
          <strong>{settings.store_name}</strong>
        </Link>
        <h1>Admin da loja</h1>
        {!isSupabaseConfigured ? (
          <p className="setup-warning">Configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` para usar o painel.</p>
        ) : null}
        <label>
          E-mail
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </label>
        <label>
          Senha
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        </label>
        <button className="primary-button" disabled={!isSupabaseConfigured} type="submit">
          Entrar
        </button>
        {message ? <p className="form-message">{message}</p> : null}
      </form>
    </main>
  );
}
