"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Printer } from "lucide-react";
import type { State } from "@/lib/model";
import { fmt, uid } from "@/lib/model";

export function ShareExport({ st, notify }: { st: State; notify: (m: string) => void }) {
  const [url, setUrl] = useState("");
  const [ok, setOk] = useState(false);

  useEffect(() => {
    try {
      const data = btoa(unescape(encodeURIComponent(JSON.stringify(st))));
      setUrl(`${location.origin}${location.pathname}#d=${data}`);
    } catch {
      setUrl("");
    }
  }, [st]);

  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setOk(true);
    setTimeout(() => setOk(false), 1500);
    notify("Link patungan tersalin");
  };

  const share = async () => {
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ title: st.title, text: "Cek patungan kita:", url });
        return;
      } catch {
        /* user cancel */
      }
    }
    copy();
  };

  const downloadJson = () => {
    const blob = new Blob([JSON.stringify(st, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `patungan-${st.title.toLowerCase().replace(/\s+/g, "-") || uid().slice(0, 6)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    notify("JSON diunduh");
  };

  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className="btn btn-primary" onClick={share}>
        {ok ? <Check size={14} /> : <Copy size={14} />} Bagikan link
      </button>
      <button type="button" className="btn" onClick={downloadJson}>
        Unduh JSON
      </button>
      <button type="button" className="btn" onClick={() => window.print()}>
        <Printer size={14} /> Cetak / PDF
      </button>
      <p className="w-full text-[10px]" style={{ color: "var(--faint)" }}>
        Link berisi data patungan (base64 di URL). Panjangnya biasanya masih aman, tapi kalau terlalu panjang, unduh JSON saja.
      </p>
    </div>
  );
}

export function fmtShort(n: number) {
  return fmt(n);
}
