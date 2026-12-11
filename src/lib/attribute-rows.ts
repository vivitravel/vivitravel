export type AttributeOption = { id: string; key: string; type: string; options: unknown };

/**
 * Convierte los campos attr_[clave] del formulario en filas para listing_attribute_values.
 * Solo entran las claves de la categoría elegida y, si tiene lista de opciones, solo esas.
 * Los datos de tipo número se guardan como número (así se pueden filtrar por mínimo).
 * Si llega una opción que ya no existe (el admin la renombró con el formulario abierto),
 * se conserva lo que estaba guardado en vez de borrarlo.
 */
export function attributeRows(formData: FormData, definitions: AttributeOption[], saved?: Map<string, unknown>) {
  return definitions.flatMap<{ attribute_id: string; value: string | number | string[] }>((def) => {
    const allowed = Array.isArray(def.options) ? (def.options as string[]) : null;
    const sent = formData.getAll(`attr_${def.key}`).map(String).filter((v) => v !== "");
    const values = sent.filter((v) => !allowed || allowed.includes(v));
    if (values.length < sent.length && saved?.has(def.id)) {
      return [{ attribute_id: def.id, value: saved.get(def.id) as string | string[] }];
    }
    if (!values.length) return [];
    if (def.type === "number") {
      const n = Number(values[0]);
      return Number.isFinite(n) && n >= 0 ? [{ attribute_id: def.id, value: n }] : [];
    }
    return [{ attribute_id: def.id, value: values.length === 1 ? values[0] : values }];
  });
}

/**
 * Aplica a un valor guardado los cambios de opciones (nombre viejo → nuevo, o null si se quitó).
 * Devuelve undefined si el valor no cambia y null si no queda nada.
 */
export function remapValue(value: unknown, changes: Map<string, string | null>) {
  const list = Array.isArray(value) ? value.map(String) : [String(value)];
  if (!list.some((v) => changes.has(v))) return undefined;
  const next = list.flatMap((v) => {
    if (!changes.has(v)) return [v];
    const to = changes.get(v);
    return to ? [to] : [];
  });
  if (!next.length) return null;
  return next.length === 1 ? next[0] : next;
}
