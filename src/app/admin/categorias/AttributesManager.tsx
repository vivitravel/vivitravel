"use client";

import { useState, useTransition } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { moveAttribute, removeAttribute, saveAttribute, type AttributeResult } from "@/app/actions/catalog";
import { field, label, Message } from "../CatalogShared";

export type AdminAttribute = {
  id: string;
  label: string;
  type: string;
  options: string[];
  filterable: boolean;
  /** Cuántas publicaciones lo tienen cargado. */
  uses: number;
};

const TYPES: Record<string, string> = {
  select: "Una opción de una lista",
  multiselect: "Varias opciones de una lista",
  number: "Un número",
};

const OFFLINE: AttributeResult = { ok: false, message: "No pudimos conectarnos. Revisá tu internet y probá de nuevo." };

const secondaryButton = "rounded-lg border border-border-soft px-3 py-1.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60";

function Confirm({ question, yes, pending, onYes, onNo }: { question: string; yes: string; pending: boolean; onYes: () => void; onNo: () => void }) {
  return (
    <div role="alert" className="space-y-2 rounded-xl bg-red-50 px-4 py-3">
      <p className="break-words text-sm text-red-800">{question}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={pending} onClick={onYes} className="rounded-lg bg-red-700 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-60">
          {pending ? "Un momento…" : yes}
        </button>
        <button type="button" disabled={pending} onClick={onNo} className={`${secondaryButton} bg-white`}>
          Cancelar
        </button>
      </div>
    </div>
  );
}

type Option = { id: number; original: string | null; name: string };

/** Formulario de un dato. Se vuelve a crear cuando cambia lo guardado, así que arranca de las props. */
function AttributeForm({
  categoryId,
  attribute: a,
  onSaved,
}: {
  categoryId: string;
  attribute?: AdminAttribute;
  onSaved: (result: AttributeResult) => void;
}) {
  const [name, setName] = useState(a?.label ?? "");
  const [type, setType] = useState(a?.type ?? "select");
  const [filterable, setFilterable] = useState(a?.filterable ?? true);
  const [options, setOptions] = useState<Option[]>(() =>
    a?.options.length
      ? a.options.map((o, i) => ({ id: i, original: o, name: o }))
      : [{ id: 0, original: null, name: "" }],
  );
  const [result, setResult] = useState<AttributeResult | null>(null);
  const [pending, startTransition] = useTransition();

  const hasOptions = type === "select" || type === "multiselect";
  const typeLocked = Boolean(a?.uses);

  function save(confirmed?: string) {
    startTransition(async () => {
      const res = await saveAttribute({
        id: a?.id,
        categoryId,
        label: name,
        type,
        filterable,
        options: options.map(({ original, name }) => ({ original, name })),
        confirmed,
      }).catch(() => OFFLINE);
      if (res.ok) onSaved(res);
      setResult(res);
    });
  }

  // Al cancelar vuelven las opciones que se habían quitado.
  function cancel() {
    setResult(null);
    setOptions((prev) => {
      let next = Math.max(0, ...prev.map((p) => p.id));
      // En su lugar de siempre; las nuevas quedan al final.
      const savedOnes = (a?.options ?? []).map((o) => prev.find((p) => p.original === o) ?? { id: ++next, original: o, name: o });
      return [...savedOnes, ...prev.filter((p) => p.original === null)];
    });
  }

  const addOption = () => setOptions((prev) => [...prev, { id: Math.max(-1, ...prev.map((o) => o.id)) + 1, original: null, name: "" }]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      onChange={() => setResult(null)}
      className="space-y-3"
    >
      <label className="block">
        <span className={label}>Nombre del dato</span>
        <input required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej.: Habitaciones" className={field} />
      </label>

      <label className="block">
        <span className={label}>Qué completa el prestador</span>
        <select value={type} disabled={typeLocked} onChange={(e) => setType(e.target.value)} className={`${field} disabled:bg-surface`}>
          {Object.entries(TYPES).map(([value, text]) => (
            <option key={value} value={value}>{text}</option>
          ))}
        </select>
        {typeLocked && (
          <span className="mt-1 block text-xs text-muted">No se puede cambiar porque ya hay publicaciones que lo completaron.</span>
        )}
      </label>

      {hasOptions && (
        <fieldset className="space-y-2">
          <legend className={label}>Opciones</legend>
          {options.map((o, i) => (
            <div key={o.id} className="flex items-center gap-2">
              <input
                maxLength={60}
                value={o.name}
                onChange={(e) => setOptions((prev) => prev.map((p) => (p.id === o.id ? { ...p, name: e.target.value } : p)))}
                aria-label={`Opción ${i + 1}`}
                placeholder="Nombre de la opción"
                className={`${field} min-w-0 flex-1`}
              />
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setOptions((prev) => prev.filter((p) => p.id !== o.id));
                }}
                aria-label={`Quitar la opción ${o.name || i + 1}`}
                className="shrink-0 py-2 text-sm font-semibold text-red-700 hover:underline"
              >
                Quitar
              </button>
            </div>
          ))}
          <button type="button" onClick={addOption} className="text-sm font-semibold text-turquoise hover:underline">
            + Agregar opción
          </button>
        </fieldset>
      )}

      <label className="flex cursor-pointer items-start gap-2 text-sm text-navy">
        <input type="checkbox" checked={filterable} onChange={(e) => setFilterable(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-turquoise" />
        <span>
          <span className="font-semibold">Sirve para filtrar en el buscador</span>
          {type === "number" && <span className="block text-xs text-muted">El viajero va a poder pedir un mínimo (por ejemplo, desde 4).</span>}
        </span>
      </label>

      {result?.confirm ? (
        <Confirm question={result.message} yes="Sí, guardar y quitar" pending={pending} onYes={() => save(result.confirm)} onNo={cancel} />
      ) : (
        <>
          {result && !result.ok && <Message state={result} />}
          <button type="submit" disabled={pending} className={`btn ${a ? "btn-secondary" : "btn-primary"} !py-2 text-sm disabled:opacity-60`}>
            {pending ? "Guardando…" : a ? "Guardar dato" : "Agregar dato"}
          </button>
        </>
      )}
    </form>
  );
}

function RemoveAttribute({ id, onRemoved }: { id: string; onRemoved: (result: AttributeResult) => void }) {
  const [result, setResult] = useState<AttributeResult | null>(null);
  const [pending, startTransition] = useTransition();

  function remove(confirmed?: string) {
    startTransition(async () => {
      const res = await removeAttribute(id, confirmed).catch(() => OFFLINE);
      if (res.ok) onRemoved(res);
      setResult(res);
    });
  }

  if (result?.confirm !== undefined) {
    return <Confirm question={result.message} yes="Sí, eliminar" pending={pending} onYes={() => remove(result.confirm)} onNo={() => setResult(null)} />;
  }
  return (
    <div className="space-y-2">
      {result && !result.ok && <Message state={result} />}
      <button type="button" disabled={pending} onClick={() => remove()} className="text-sm font-semibold text-red-700 hover:underline disabled:opacity-60">
        {pending ? "Un momento…" : "Eliminar este dato"}
      </button>
    </div>
  );
}

function summary(a: AdminAttribute) {
  return [
    TYPES[a.type] ?? a.type,
    a.filterable ? "Filtra en el buscador" : "No filtra",
  ].join(" · ");
}

export function AttributesManager({ categoryId, attributes }: { categoryId: string; attributes: AdminAttribute[] }) {
  // Los avisos viven acá porque el formulario de cada dato se vuelve a crear al guardar.
  const [notice, setNotice] = useState<AttributeResult | null>(null);
  const [saved, setSaved] = useState<{ id: string; result: AttributeResult } | null>(null);
  const [adding, setAdding] = useState(false);
  const [moving, startMove] = useTransition();

  function move(id: string, step: -1 | 1) {
    startMove(async () => {
      const res = await moveAttribute(id, step).catch(() => OFFLINE);
      setNotice(res.ok ? null : res);
    });
  }

  const arrow = "flex h-8 w-8 items-center justify-center rounded-lg border border-border-soft text-navy hover:bg-surface disabled:opacity-30";

  return (
    <section className="space-y-3 border-t border-border-soft pt-4">
      <div>
        <h3 className="font-bold text-navy">Datos de cada publicación</h3>
        <p className="text-sm text-muted">
          El prestador los completa al cargar su publicación y se muestran en la ficha. Tocá uno para cambiarlo.
        </p>
      </div>

      {attributes.length > 0 && (
        <ul className="space-y-2">
          {attributes.map((a, i) => (
            <li key={a.id} className="flex items-start gap-2 rounded-xl border border-border-soft p-3">
              <details className="min-w-0 flex-1">
                <summary
                  className="cursor-pointer list-none"
                  onClick={() => {
                    setNotice(null);
                    setSaved(null);
                  }}
                >
                  <span className="block break-words text-sm font-bold text-navy">
                    {a.label} <span className="ml-1 font-semibold text-turquoise">Editar</span>
                  </span>
                  <span className="block text-xs text-muted">{summary(a)}</span>
                </summary>
                <div className="mt-3 space-y-4 border-t border-border-soft pt-3">
                  <AttributeForm
                    key={JSON.stringify(a)}
                    categoryId={categoryId}
                    attribute={a}
                    onSaved={(result) => {
                      setNotice(null);
                      setSaved({ id: a.id, result });
                    }}
                  />
                  {saved?.id === a.id && <Message state={saved.result} />}
                  <RemoveAttribute id={a.id} onRemoved={setNotice} />
                </div>
              </details>
              <div className="flex shrink-0 gap-1">
                <button type="button" disabled={moving || i === 0} onClick={() => move(a.id, -1)} aria-label={`Subir ${a.label}`} className={arrow}>
                  <ChevronUp size={16} aria-hidden />
                </button>
                <button type="button" disabled={moving || i === attributes.length - 1} onClick={() => move(a.id, 1)} aria-label={`Bajar ${a.label}`} className={arrow}>
                  <ChevronDown size={16} aria-hidden />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {notice && <Message state={notice} />}

      {adding ? (
        <div className="space-y-3 rounded-xl border border-border-soft p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-bold text-navy">Dato nuevo</p>
            <button type="button" onClick={() => setAdding(false)} className="text-sm font-semibold text-muted hover:underline">
              Cerrar
            </button>
          </div>
          <AttributeForm
            categoryId={categoryId}
            onSaved={(res) => {
              setNotice(res);
              setAdding(false);
            }}
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            setNotice(null);
            setAdding(true);
          }}
          className="text-sm font-bold text-turquoise hover:underline"
        >
          + Agregar un dato
        </button>
      )}
    </section>
  );
}
