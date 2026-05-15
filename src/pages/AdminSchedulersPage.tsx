import { Play, Save } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { getSchedulers, runSchedulerNow, upsertScheduler } from "../data/catalog";
import type { SchedulerConfig } from "../lib/types";
import { formatDate } from "../utils/format";

export function AdminSchedulersPage() {
  const [schedulers, setSchedulers] = useState<SchedulerConfig[]>([]);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    name: "",
    query: "",
    min_price: "",
    max_price: "",
    interval_minutes: "360",
    max_items: "24",
    auto_activate: false,
  });

  async function load() {
    setSchedulers(await getSchedulers());
  }

  useEffect(() => {
    void load().catch((error) => setMessage(error.message));
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setMessage("Salvando scheduler...");
    try {
      await upsertScheduler({
        name: form.name,
        query: form.query,
        min_price: form.min_price ? Number(form.min_price) : null,
        max_price: form.max_price ? Number(form.max_price) : null,
        interval_minutes: Number(form.interval_minutes),
        max_items: Number(form.max_items),
        auto_activate: form.auto_activate,
      });
      setMessage("Scheduler salvo.");
      setForm({
        name: "",
        query: "",
        min_price: "",
        max_price: "",
        interval_minutes: "360",
        max_items: "24",
        auto_activate: false,
      });
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    }
  }

  async function runNow(id: string) {
    setMessage("Executando scheduler...");
    await runSchedulerNow(id);
    setMessage("Execução enviada. Veja produtos e logs no Supabase.");
    await load();
  }

  return (
    <section className="admin-section">
      <div className="admin-heading">
        <div>
          <p className="eyebrow">Scraping agendado</p>
          <h1>Schedulers</h1>
          <p>Configure buscas recorrentes no Mercado Livre e cadastre produtos automaticamente.</p>
        </div>
      </div>

      <form className="admin-card scheduler-form" onSubmit={handleSubmit}>
        <label>
          Nome
          <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
        </label>
        <label>
          Busca no Mercado Livre
          <input
            value={form.query}
            onChange={(event) => setForm({ ...form, query: event.target.value })}
            placeholder="Ex.: fone bluetooth cancelamento ruído"
            required
          />
        </label>
        <div className="filter-pair">
          <label>
            Preço mín.
            <input
              type="number"
              value={form.min_price}
              onChange={(event) => setForm({ ...form, min_price: event.target.value })}
            />
          </label>
          <label>
            Preço máx.
            <input
              type="number"
              value={form.max_price}
              onChange={(event) => setForm({ ...form, max_price: event.target.value })}
            />
          </label>
        </div>
        <div className="filter-pair">
          <label>
            Intervalo
            <select
              value={form.interval_minutes}
              onChange={(event) => setForm({ ...form, interval_minutes: event.target.value })}
            >
              <option value="60">A cada hora</option>
              <option value="360">A cada 6 horas</option>
              <option value="720">A cada 12 horas</option>
              <option value="1440">Diário</option>
            </select>
          </label>
          <label>
            Limite por execução
            <input
              type="number"
              min="1"
              max="200"
              value={form.max_items}
              onChange={(event) => setForm({ ...form, max_items: event.target.value })}
            />
          </label>
        </div>
        <label className="check-row">
          <input
            type="checkbox"
            checked={form.auto_activate}
            onChange={(event) => setForm({ ...form, auto_activate: event.target.checked })}
          />
          Ativar automaticamente produtos aprovados
        </label>
        <button className="primary-button" type="submit">
          <Save size={18} /> Salvar scheduler
        </button>
      </form>

      {message ? <p className="form-message">{message}</p> : null}

      <div className="scheduler-list">
        {schedulers.map((scheduler) => (
          <article className="admin-card scheduler-card" key={scheduler.id}>
            <div>
              <strong>{scheduler.name}</strong>
              <span>{scheduler.query}</span>
            </div>
            <dl>
              <div>
                <dt>Intervalo</dt>
                <dd>{scheduler.interval_minutes} min</dd>
              </div>
              <div>
                <dt>Última execução</dt>
                <dd>{formatDate(scheduler.last_run_at)}</dd>
              </div>
              <div>
                <dt>Próxima execução</dt>
                <dd>{formatDate(scheduler.next_run_at)}</dd>
              </div>
            </dl>
            <button className="secondary-button" type="button" onClick={() => runNow(scheduler.id)}>
              <Play size={18} /> Executar agora
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
