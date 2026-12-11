export type AttributeOption = { id: string; key: string; options: unknown };

/**
 * Convierte los campos attr_[clave] del formulario en filas para listing_attribute_values.
 * Solo entran las claves de la categoría elegida y, si tiene lista de opciones, solo esas.
 */
export function attributeRows(formData: FormData, definitions: AttributeOption[]) {
  return definitions.flatMap((def) => {
    const allowed = Array.isArray(def.options) ? (def.options as string[]) : null;
    const values = formData
      .getAll(`attr_${def.key}`)
      .map(String)
      .filter((v) => v !== "" && (!allowed || allowed.includes(v)));
    if (!values.length) return [];
    return [{ attribute_id: def.id, value: values.length === 1 ? values[0] : values }];
  });
}
