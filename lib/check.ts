import { balances, defaultState, settle, sampleState, parseState } from "./model";

function assert(name: string, cond: boolean) {
  if (!cond) {
    console.error(`FAIL: ${name}`);
    process.exitCode = 1;
  } else {
    console.log(`ok: ${name}`);
  }
}

// 1. A bayar 120 ribu untuk 3 orang -> A +80, B -40, C -40 (dalam ribuan)
const st = defaultState();
const bal = balances(st);
assert("A +80", Math.round((bal.get("p1") ?? 0)) === 80000);
assert("B -40", Math.round((bal.get("p2") ?? 0)) === -40000);
assert("C -40", Math.round((bal.get("p3") ?? 0)) === -40000);
const tr = settle(bal);
assert("2 transfers", tr.length === 2);
assert("total transfer 80", Math.round(tr.reduce((s, t) => s + Number(t.amount), 0)) === 80000);

// 2. contoh trip: saldo total 0 dan settle tuntas
const st2 = sampleState();
const bal2 = balances(st2);
const sum = [...bal2.values()].reduce((s, v) => s + v, 0);
assert("saldo menjumlah 0", Math.abs(sum) < 1);
const tr2 = settle(bal2);
const bal3 = new Map(bal2);
for (const t of tr2) {
  // yang bayar (from) saldonya naik ke 0, yang nerima (to) saldonya turun ke 0
  bal3.set(t.from, (bal3.get(t.from) ?? 0) + Number(t.amount));
  bal3.set(t.to, (bal3.get(t.to) ?? 0) - Number(t.amount));
}
assert("settle tuntas", [...bal3.values()].every((v) => Math.abs(v) <= 1));

// 3. import JSON valid & invalid
const roundTrip = parseState(JSON.stringify(st2));
assert("parseState ok", roundTrip !== null && roundTrip.people.length === 4 && roundTrip.expenses.length === 5);
assert("parseState null utk sampah", parseState("{oops") === null && parseState("{}") === null);
const badPeople = parseState(JSON.stringify({ title: "x", people: [{ id: "a", name: "A" }], expenses: [{ title: "t", amount: 5, payerId: "zz", participantIds: ["a"] }] }));
assert("expense payer asing dibuang", badPeople !== null && badPeople.expenses.length === 0);
