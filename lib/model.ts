export type Person = { id: string; name: string };
export type Expense = {
  id: string;
  title: string;
  amount: number;
  payerId: string;
  participantIds: string[];
  note: string;
};

export type State = {
  title: string;
  people: Person[];
  expenses: Expense[];
};

export const uid = () =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export const fmt = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Math.round(n));

export const parseAmount = (s: string): number => {
  const clean = s.replace(/[^0-9]/g, "");
  return clean ? Number(clean) : 0;
};

export type Transfer = { from: string; to: string; amount: string };

/** Balance tiap orang: positif = nerima, negatif = harus bayar. */
export function balances(st: State): Map<string, number> {
  const bal = new Map<string, number>(st.people.map((p) => [p.id, 0]));
  for (const e of st.expenses) {
    const parts = e.participantIds.filter((id) => bal.has(id));
    if (!parts.length || e.amount <= 0) continue;
    const share = e.amount / parts.length;
    if (bal.has(e.payerId)) bal.set(e.payerId, (bal.get(e.payerId) ?? 0) + e.amount);
    for (const id of parts) bal.set(id, (bal.get(id) ?? 0) - share);
  }
  return bal;
}

/** Minimize transfers: greedy max-debtor to max-creditor. */
export function settle(bal: Map<string, number>): Transfer[] {
  const debt = [...bal.entries()].map(([id, v]) => ({ id, v })).filter((x) => Math.abs(x.v) > 1);
  const out: Transfer[] = [];
  let guard = 0;
  while (guard++ < 500) {
    debt.sort((a, b) => a.v - b.v);
    // buang yang sudah lunas dari ujung
    while (debt.length && Math.abs(debt[0].v) <= 1) debt.shift();
    while (debt.length && Math.abs(debt[debt.length - 1].v) <= 1) debt.pop();
    if (debt.length < 2) break;
    const from = debt[0];
    const to = debt[debt.length - 1];
    const amt = Math.min(-from.v, to.v);
    if (amt <= 1) break;
    out.push({ from: from.id, to: to.id, amount: String(Math.round(amt)) });
    from.v += amt;
    to.v -= amt;
  }
  return out;
}

export function defaultState(): State {
  const people = [
    { id: "p1", name: "Kamu" },
    { id: "p2", name: "Teman 1" },
    { id: "p3", name: "Teman 2" },
  ];
  return {
    title: "Makan Bareng",
    people,
    expenses: [
      {
        id: uid(),
        title: "Nasi goreng & es teh",
        amount: 120000,
        payerId: "p1",
        participantIds: ["p1", "p2", "p3"],
        note: "",
      },
    ],
  };
}

export function sampleState(): State {
  const people = [
    { id: "p1", name: "Dudung" },
    { id: "p2", name: "Sari" },
    { id: "p3", name: "Raka" },
    { id: "p4", name: "Nia" },
  ];
  return {
    title: "Trip Pantai",
    people,
    expenses: [
      { id: uid(), title: "Sewa mobil", amount: 800000, payerId: "p1", participantIds: ["p1", "p2", "p3", "p4"], note: "1 hari" },
      { id: uid(), title: "Makan siang", amount: 260000, payerId: "p2", participantIds: ["p1", "p2", "p3", "p4"], note: "" },
      { id: uid(), title: "Tiket masuk", amount: 120000, payerId: "p3", participantIds: ["p1", "p2", "p3"], note: "Nia nginep" },
      { id: uid(), title: "Bensin", amount: 150000, payerId: "p1", participantIds: ["p1", "p2", "p3", "p4"], note: "" },
      { id: uid(), title: "Diner", amount: 300000, payerId: "p4", participantIds: ["p1", "p2", "p3", "p4"], note: "" },
    ],
  };
}

export function parseState(json: string): State | null {
  try {
    const raw = JSON.parse(json) as Record<string, unknown>;
    const people = Array.isArray(raw.people)
      ? (raw.people as Record<string, unknown>[])
          .slice(0, 30)
          .filter((p) => typeof p.id === "string" && typeof p.name === "string")
          .map((p) => ({ id: p.id as string, name: (p.name as string).slice(0, 40) }))
      : [];
    if (!people.length) return null;
    const ids = new Set(people.map((p) => p.id));
    const expenses = Array.isArray(raw.expenses)
      ? (raw.expenses as Record<string, unknown>[])
          .slice(0, 300)
          .filter((e) => typeof e.title === "string" && typeof e.amount === "number" && typeof e.payerId === "string" && ids.has(e.payerId))
          .map((e) => ({
            id: typeof e.id === "string" ? e.id : uid(),
            title: (e.title as string).slice(0, 80),
            amount: Math.max(0, Math.min(1e12, e.amount as number)),
            payerId: e.payerId as string,
            participantIds: Array.isArray(e.participantIds) ? (e.participantIds as unknown[]).filter((x): x is string => typeof x === "string" && ids.has(x)) : [],
            note: typeof e.note === "string" ? (e.note as string).slice(0, 120) : "",
          }))
      : [];
    return {
      title: typeof raw.title === "string" ? (raw.title as string).slice(0, 60) : "Patungan",
      people,
      expenses,
    };
  } catch {
    return null;
  }
}
