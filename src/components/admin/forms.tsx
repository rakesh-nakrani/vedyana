"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import type { ActionResult } from "./ui";

type Action = (prev: ActionResult, fd: FormData) => Promise<ActionResult>;

/** A form wired to a server action that shows "Saved" / error messages. */
export function ActionForm({
  action,
  children,
  className = "",
  resetOnSuccess = false,
  id,
}: {
  action: Action;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  id?: string;
}) {
  const [state, formAction] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!state) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- show the message for a few seconds
    setVisible(true);
    if (state.ok && resetOnSuccess) ref.current?.reset();
    const t = setTimeout(() => setVisible(false), 4000);
    return () => clearTimeout(t);
  }, [state, resetOnSuccess]);
  return (
    <form ref={ref} action={formAction} className={className} id={id}>
      {children}
      {visible && state && (state.error || state.message) && (
        <p
          role="status"
          className={`mt-3 rounded-lg px-3 py-2 text-sm ${state.error ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}
        >
          {state.error ?? state.message}
        </p>
      )}
    </form>
  );
}

export function SubmitButton({ children, className = "a-btn-primary", confirm, name, value }: { children: React.ReactNode; className?: string; confirm?: string; name?: string; value?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      className={className}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {pending ? "Working…" : children}
    </button>
  );
}

/** Upload an image (or PDF) and keep its URL in a hidden input. */
export function ImageField({ name, defaultValue = "", label, document = false }: { name: string; defaultValue?: string; label?: string; document?: boolean }) {
  const [url, setUrl] = useState(defaultValue);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const upload = async (file: File) => {
    setBusy(true);
    setErr(null);
    const fd = new FormData();
    fd.set("file", file);
    fd.set("kind", document ? "document" : "image");
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
    setBusy(false);
    if (!res.ok || !data.url) return setErr(data.error ?? "Upload failed");
    setUrl(data.url);
  };
  const isPdf = url.toLowerCase().endsWith(".pdf");
  return (
    <div>
      {label && <span className="a-label">{label}</span>}
      <div className="flex items-center gap-3">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 text-[10px] text-slate-400">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {url && !isPdf ? <img src={url} alt="" className="h-full w-full object-cover" /> : url ? "PDF" : "None"}
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <input type="text" name={name} value={url} onChange={(e) => setUrl(e.target.value)} className="a-input text-xs" placeholder="/media/… or /images/…" />
          <label className="a-btn-ghost cursor-pointer py-1 text-xs">
            {busy ? "Uploading…" : document ? "Upload image / PDF" : "Upload image"}
            <input type="file" accept={document ? "image/*,application/pdf" : "image/*"} className="sr-only" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          </label>
          {err && <p className="text-xs text-red-600">{err}</p>}
        </div>
      </div>
    </div>
  );
}

type FieldDef = { key: string; label: string; type?: "text" | "textarea" | "select" | "image" | "document"; options?: string[]; placeholder?: string };

/**
 * Edits a list of items (FAQs, badges, steps …). The list is submitted as JSON
 * in a hidden input called `name`.
 */
export function ListEditor<T extends Record<string, string>>({
  name,
  initial,
  fields,
  addLabel = "Add item",
  titleKey,
}: {
  name: string;
  initial: T[];
  fields: FieldDef[];
  addLabel?: string;
  /** field shown as the item heading */
  titleKey?: string;
}) {
  const [items, setItems] = useState<T[]>(initial);
  const blank = () => Object.fromEntries(fields.map((f) => [f.key, f.options?.[0] ?? ""])) as T;
  const update = (i: number, key: string, v: string) => setItems(items.map((it, j) => (j === i ? { ...it, [key]: v } : it)));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    setItems(next);
  };
  return (
    <div className="space-y-2">
      <input type="hidden" name={name} value={JSON.stringify(items)} />
      {items.map((it, i) => (
        <div key={i} className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="truncate text-xs font-semibold text-slate-500">{(titleKey && it[titleKey]) || `#${i + 1}`}</span>
            <span className="flex gap-1">
              <button type="button" className="rounded px-1.5 text-slate-500 hover:bg-white" onClick={() => move(i, -1)} aria-label="Move up">↑</button>
              <button type="button" className="rounded px-1.5 text-slate-500 hover:bg-white" onClick={() => move(i, 1)} aria-label="Move down">↓</button>
              <button type="button" className="rounded px-1.5 text-red-600 hover:bg-white" onClick={() => setItems(items.filter((_, j) => j !== i))}>Remove</button>
            </span>
          </div>
          <div className={`grid gap-2 ${fields.length > 1 && fields.every((f) => f.type !== "textarea") ? "sm:grid-cols-2" : ""}`}>
            {fields.map((f) => (
              <div key={f.key}>
                <span className="a-label">{f.label}</span>
                {f.type === "textarea" ? (
                  <textarea rows={3} value={it[f.key] ?? ""} onChange={(e) => update(i, f.key, e.target.value)} className="a-input" placeholder={f.placeholder} />
                ) : f.type === "select" ? (
                  <select value={it[f.key] ?? ""} onChange={(e) => update(i, f.key, e.target.value)} className="a-input">
                    {f.options?.map((o) => <option key={o}>{o}</option>)}
                  </select>
                ) : f.type === "image" || f.type === "document" ? (
                  <ListImage value={it[f.key] ?? ""} onChange={(v) => update(i, f.key, v)} document={f.type === "document"} />
                ) : (
                  <input value={it[f.key] ?? ""} onChange={(e) => update(i, f.key, e.target.value)} className="a-input" placeholder={f.placeholder} />
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
      <button type="button" onClick={() => setItems([...items, blank()])} className="a-btn-ghost text-xs">+ {addLabel}</button>
    </div>
  );
}

function ListImage({ value, onChange, document }: { value: string; onChange: (v: string) => void; document: boolean }) {
  const [busy, setBusy] = useState(false);
  const upload = async (file: File) => {
    setBusy(true);
    const fd = new FormData();
    fd.set("file", file);
    fd.set("kind", document ? "document" : "image");
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
    setBusy(false);
    if (data.url) onChange(data.url);
    else alert(data.error ?? "Upload failed");
  };
  return (
    <span className="flex items-center gap-2">
      <input value={value} onChange={(e) => onChange(e.target.value)} className="a-input text-xs" placeholder="URL" />
      <label className="a-btn-ghost shrink-0 cursor-pointer py-1.5 text-xs">
        {busy ? "…" : "Upload"}
        <input type="file" accept={document ? "image/*,application/pdf" : "image/*"} className="sr-only" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      </label>
    </span>
  );
}

/** Simple list of strings, one per line. */
export function LinesField({ name, initial, rows = 4, label, hint }: { name: string; initial: string[]; rows?: number; label: string; hint?: string }) {
  return (
    <label className="block">
      <span className="a-label">{label}</span>
      <textarea name={name} rows={rows} defaultValue={initial.join("\n")} className="a-input" />
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}
