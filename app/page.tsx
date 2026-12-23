"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Minus, Plus, RefreshCw, Scale, Sparkles, Trash2, Users } from "lucide-react";
import type { State } from "@/lib/model";
import { balances, defaultState, fmt, sampleState, settle, parseState, uid } from "@/lib/model";
import { ThemeToggle } from "@/components/theme-toggle";
import { ShareExport } from "@/components/share";

const STORE_KEY = "patungan-v1";

type Draft = { title: string; amount: string; payerId: string; participantIds: string[]; note: string };

export default function Home() {
  const [st, setSt] = useState<State>(() => defaultState());
  const [ready, setReady] = useState(false);
  const [newName, setNewName] = useState("");
  const [draft, setDraft] = useState<Draft>({ title: "", amount: "", payerId: "", participantIds: [], note: "" });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      const hash = location.hash;
      if (hash.startsWith("#d=")) {
        const raw = decodeURIComponent(escape(atob(hash.slice(3))));
        const parsed = parseState(raw);
        if (parsed) {
          setSt(parsed);
          setReady(true);
          history.replaceState(null, "", location.pathname);
          return;
        }
      }
      const saved = localStorage.getItem(STORE_KEY);
      if (saved) {
        const parsed = parseState(saved);
        if (parsed) setSt(parsed);
      }
    } catch {
      /* ignore */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(st));
    } catch {
      /* quota */
    }
  }, [st, ready]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const personName = useMemo(() => new Map(st.people.map((p) => [p.id, p.name])), [st.people]);

  const bal = useMemo(() => balances(st), [st]);
  const transfers = useMemo(() => settle(bal), [bal]);
  const total = useMemo(() => st.expenses.reduce((s, e) => s + e.amount, 0), [st.expenses]);

  // Jaga default draft (payer + peserta) setiap daftar orang berubah.
  useEffect(() => {
    setDraft((d) => {
      const ids = st.people.map((p) => p.id);
      const payerOk = ids.includes(d.payerId);
      const parts = d.participantIds.filter((id) => ids.includes(id));
      return {
        ...d,
        payerId: payerOk ? d.payerId : (ids[0] ?? ""),
        participantIds: parts.length ? parts : ids,
      };
    });
  }, [st.people]);

  const addPerson = () => {
    const name = newName.trim();
    if (!name) return;
    if (st.people.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      notify("Nama sudah ada");
      return;
    }
    setSt((prev) => ({ ...prev, people: [...prev.people, { id: uid(), name: name.slice(0, 40) }] }));
    setNewName("");
  };

  const removePerson = (id: string) => {
    if (st.people.length <= 2) {
      notify("Minimal 2 orang");
      return;
    }
    setSt((prev) => ({
      ...prev,
      people: prev.people.filter((p) => p.id !== id),
      expenses: prev.expenses
        .filter((e) => e.payerId !== id)
        .map((e) => ({ ...e, participantIds: e.participantIds.filter((x) => x !== id) }))
        .filter((e) => e.participantIds.length > 0),
    }));
  };

  const addExpense = () => {
    const amount = Number(draft.amount.replace(/[^0-9]/g, ""));
    const title = draft.title.trim();
    if (!title) return notify("Isi nama pengeluaran");
    if (!(amount > 0)) return notify("Jumlah harus lebih dari 0");
    if (!draft.payerId) return notify("Pilih yang bayar");
    if (!draft.participantIds.length) return notify("Pilih minimal 1 peserta");
    setSt((prev) => ({
      ...prev,
      expenses: [
        ...prev.expenses,
        { id: uid(), title: title.slice(0, 80), amount, payerId: draft.payerId, participantIds: [...draft.participantIds], note: draft.note.trim().slice(0, 120) },
      ],
    }));
    setDraft((d) => ({ ...d, title: "", amount: "", note: "" }));
    notify("Pengeluaran ditambahkan");
  };

  const removeExpense = (id: string) => setSt((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== id) }));

  const togglePart = (id: string) =>
    setDraft((d) => ({ ...d, participantIds: d.participantIds.includes(id) ? d.participantIds.filter((x) => x !== id) : [...d.participantIds, id] }));

  const reset = () => {
    if (!st.expenses.length && st.people.length <= 2) return;
    if (window.confirm("Reset semua data patungan?")) {
      setSt(defaultState());
      notify("Direset");
    }
  };

  const share = Math.round((draft.amount.replace(/[^0-9]/g, "") ? Number(draft.amount.replace(/[^0-9]/g, "")) : 0) / Math.max(1, draft.participantIds.length));

  return (
    <div className="min-h-dvh">
      <header className="no-print sticky top-0 z-40 border-b backdrop-blur-xl" style={{ borderColor: "var(--border)", background: "color-mix(in srgb, var(--bg) 78%, transparent)" }}>
        <div className="mx-auto flex max-w-[1200px] items-center gap-2 px-3 py-2.5 sm:px-6">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[#1f1602]" style={{ background: "linear-gradient(135deg,#fbbf24,#d97706)" }} aria-hidden="true">
            <Users size={18} />
          </span>
          <div className="min-w-0">
            <div className="text-sm font-extrabold tracking-tight">Patungan</div>
            <div className="truncate text-[10px]" style={{ color: "var(--muted)" }}>
              split bill & hutang teman · tersimpan di browser
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button type="button" className="btn hidden sm:inline-flex" onClick={() => { setSt(sampleState()); notify("Contoh dimuat"); }}>
              <Sparkles size={14} /> Contoh
            </button>
            <button type="button" className="btn hidden sm:inline-flex" onClick={reset}>
              <RefreshCw size={14} /> Reset
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-3 pb-10 pt-4 sm:px-6">
        <div className="mb-4 flex flex-wrap items-end gap-2">
          <label className="min-w-0 flex-1">
            <span className="label">Nama patungan</span>
            <input className="input !text-base !font-bold" value={st.title} onChange={(e) => setSt((p) => ({ ...p, title: e.target.value.slice(0, 60) }))} placeholder="Makan siang kantor" />
          </label>
          <button type="button" className="btn sm:hidden" onClick={() => { setSt(sampleState()); notify("Contoh dimuat"); }}>
            <Sparkles size={14} /> Contoh
          </button>
          <button type="button" className="btn sm:hidden" onClick={reset}>
            <RefreshCw size={14} /> Reset
          </button>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          {/* Kolom kiri: orang + pengeluaran */}
          <div className="min-w-0 space-y-4">
            <section className="card no-print p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold">1. Siapa saja</h2>
                <span className="chip">{st.people.length} orang</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {st.people.map((p) => {
                  const b = bal.get(p.id) ?? 0;
                  return (
                    <span key={p.id} className="inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold" style={{ background: "var(--surface-2)" }}>
                      {p.name}
                      <span className="tabular-nums" style={{ color: b >= 0 ? "var(--accent-2)" : "var(--err)" }}>
                        {b >= 0 ? "+" : "−"}
                        {fmt(Math.abs(b))}
                      </span>
                      <button type="button" onClick={() => removePerson(p.id)} aria-label={`Hapus ${p.name}`} className="tap ml-0.5 opacity-70 hover:opacity-100">
                        ×
                      </button>
                    </span>
                  );
                })}
              </div>
              <div className="mt-3 flex gap-2">
                <input
                  className="input flex-1"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addPerson();
                    }
                  }}
                  placeholder="Nama teman baru"
                  aria-label="Nama teman baru"
                />
                <button type="button" className="btn btn-primary" onClick={addPerson}>
                  <Plus size={14} /> Tambah
                </button>
              </div>
            </section>

            <section className="card no-print p-4">
              <h2 className="mb-3 text-sm font-extrabold">2. Catat pengeluaran</h2>
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-[1fr_170px]">
                  <label className="block">
                    <span className="label">Nama pengeluaran</span>
                    <input className="input" value={draft.title} onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} placeholder="Nasi goreng, bensin…" />
                  </label>
                  <label className="block">
                    <span className="label">Jumlah (Rp)</span>
                    <input className="input tabular-nums" value={draft.amount} onChange={(e) => setDraft((d) => ({ ...d, amount: e.target.value.replace(/[^0-9]/g, "") }))} placeholder="50000" inputMode="numeric" />
                  </label>
                </div>
                <label className="block">
                  <span className="label">Yang bayar</span>
                  <select className="select" value={draft.payerId} onChange={(e) => setDraft((d) => ({ ...d, payerId: e.target.value }))}>
                    {st.people.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="label !mb-0">Dibagi ke ({draft.participantIds.length} orang)</span>
                    <button type="button" className="tap text-[11px] font-semibold underline" style={{ color: "var(--muted)" }} onClick={() => setDraft((d) => ({ ...d, participantIds: d.participantIds.length === st.people.length ? [] : st.people.map((p) => p.id) }))}>
                      {draft.participantIds.length === st.people.length ? "Kosongkan" : "Pilih semua"}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {st.people.map((p) => {
                      const on = draft.participantIds.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => togglePart(p.id)}
                          aria-pressed={on}
                          className="tap rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition"
                          style={on ? { borderColor: "var(--accent)", background: "color-mix(in srgb, var(--accent) 16%, transparent)" } : { background: "var(--surface-2)", color: "var(--muted)" }}
                        >
                          {p.name}
                        </button>
                      );
                    })}
                  </div>
                  {draft.participantIds.length > 0 && share > 0 && (
                    <p className="mt-1.5 text-[11px]" style={{ color: "var(--muted)" }}>
                      {fmt(share)} per orang
                    </p>
                  )}
                </div>
                <label className="block">
                  <span className="label">Catatan (opsional)</span>
                  <input className="input" value={draft.note} onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))} placeholder="mis. tanpa Nia" />
                </label>
                <button type="button" className="btn btn-primary w-full" onClick={addExpense}>
                  <Plus size={15} /> Tambah pengeluaran
                </button>
              </div>
            </section>

            <section className="card p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold">Daftar pengeluaran</h2>
                <span className="chip">
                  <CalendarDays size={11} /> {st.expenses.length} item · {fmt(total)}
                </span>
              </div>
              {st.expenses.length === 0 ? (
                <p className="py-4 text-center text-xs" style={{ color: "var(--faint)" }}>
                  Belum ada pengeluaran. Isi form di atas atau muat contoh.
                </p>
              ) : (
                <ul className="space-y-2">
                  {st.expenses.map((e) => (
                    <li key={e.id} className="flex items-start gap-2 rounded-xl border p-2.5" style={{ background: "var(--surface-2)" }}>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                          <span className="text-xs font-bold">{e.title}</span>
                          <span className="text-xs font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                            {fmt(e.amount)}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px]" style={{ color: "var(--muted)" }}>
                          {personName.get(e.payerId) ?? "?"} bayar · dibagi ke {e.participantIds.map((id) => personName.get(id) ?? "?").join(", ")}
                          {e.note ? ` · ${e.note}` : ""}
                        </div>
                      </div>
                      <button type="button" aria-label={`Hapus ${e.title}`} className="btn btn-danger no-print tap !border-0 !bg-transparent !p-1.5" onClick={() => removeExpense(e.id)}>
                        <Trash2 size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Kolom kanan: hasil + bagikan */}
          <div className="min-w-0 space-y-4">
            <section className="card p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-1.5 text-sm font-extrabold">
                  <Scale size={15} /> 3. Siapa bayar ke siapa
                </h2>
                <span className="chip">{transfers.length} transfer</span>
              </div>

              {st.expenses.length === 0 ? (
                <p className="py-6 text-center text-xs" style={{ color: "var(--faint)" }}>
                  Hasil muncul setelah ada pengeluaran.
                </p>
              ) : transfers.length === 0 ? (
                <p className="py-4 text-center text-sm font-semibold" style={{ color: "var(--accent-2)" }}>
                  Semua sudah impas. Tidak perlu transfer.
                </p>
              ) : (
                <>
                  <ul className="space-y-2">
                    {transfers.map((t, i) => (
                      <li key={i} className="flex items-center gap-2 rounded-xl border p-3" style={{ background: "var(--surface-2)", borderColor: "var(--border-2)" }}>
                        <div className="min-w-0 flex-1 text-sm">
                          <b>{personName.get(t.from) ?? "?"}</b> <span style={{ color: "var(--muted)" }}>transfer ke</span> <b>{personName.get(t.to) ?? "?"}</b>
                        </div>
                        <span className="shrink-0 text-base font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                          {fmt(Number(t.amount))}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[11px]" style={{ color: "var(--faint)" }}>
                    Cara paling hemat transfer: {transfers.length} kali (bukan {Math.max(0, st.people.length - 1)} kali kalau semua bayar ke satu orang).
                  </p>
                </>
              )}

              <div className="mt-4 border-t pt-3" style={{ borderColor: "var(--border)" }}>
                <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider" style={{ color: "var(--faint)" }}>
                  Saldo tiap orang
                </h3>
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {st.people.map((p) => {
                    const b = Math.round(bal.get(p.id) ?? 0);
                    const pos = b >= 0;
                    return (
                      <div key={p.id} className="flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs" style={{ background: "var(--surface-2)" }}>
                        <span className="font-semibold">{p.name}</span>
                        <span className="font-extrabold tabular-nums" style={{ color: pos ? "var(--accent-2)" : "var(--err)" }}>
                          {pos ? "+" : "−"}
                          {fmt(Math.abs(b))}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <p className="mt-2 text-[11px]" style={{ color: "var(--faint)" }}>
                  Plus = orang lain masih utang ke dia. Minus = dia masih harus bayar.
                </p>
              </div>
            </section>

            <section className="card no-print p-4">
              <h2 className="mb-3 text-sm font-extrabold">Bagikan & simpan</h2>
              <ShareExport st={st} notify={notify} />
            </section>

            <section className="card hidden p-4 print:block">
              <h2 className="text-base font-extrabold">{st.title}</h2>
              <p className="mb-3 text-xs">
                Total {fmt(total)} · {st.people.length} orang · {st.expenses.length} pengeluaran
              </p>
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr>
                    <th className="border-b py-1 text-left">Pengeluaran</th>
                    <th className="border-b py-1 text-right">Jumlah</th>
                    <th className="border-b py-1 text-left">Dibayar</th>
                  </tr>
                </thead>
                <tbody>
                  {st.expenses.map((e) => (
                    <tr key={e.id}>
                      <td className="border-b py-1">{e.title}</td>
                      <td className="border-b py-1 text-right tabular-nums">{fmt(e.amount)}</td>
                      <td className="border-b py-1">{personName.get(e.payerId) ?? "?"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <h3 className="mb-1 mt-4 text-xs font-extrabold uppercase">Transfer</h3>
              <ul className="text-xs">
                {transfers.map((t, i) => (
                  <li key={i}>
                    {personName.get(t.from)} → {personName.get(t.to)}: {fmt(Number(t.amount))}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </main>

      <footer className="no-print mx-auto max-w-[1200px] px-3 pb-8 text-center text-xs sm:px-6" style={{ color: "var(--muted)" }}>
        Dibuat oleh{" "}
        <a href="https://audhyno.vercel.app" className="underline underline-offset-2" target="_blank" rel="noopener">
          Dude Audhyno Danarto
        </a>
      </footer>

      {toast && (
        <div role="status" className="no-print fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border px-4 py-2.5 text-xs font-semibold shadow-2xl" style={{ borderColor: "var(--border-2)", background: "var(--bg-2)", color: "var(--text)" }}>
          {toast}
        </div>
      )}
    </div>
  );
}
