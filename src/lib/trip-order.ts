/* Orden de las paradas de una ruta. Funciones puras: las usan las acciones del servidor
   y la pantalla (para saber qué botones habilitar). */

export type Slot = { id: string; day: number; position: number };

/** Ordena por día y posición. */
export function sortStops<T extends Slot>(stops: T[]): T[] {
  return [...stops].sort((a, b) => a.day - b.day || a.position - b.position);
}

/**
 * Recibe las paradas ya en el orden deseado y devuelve días consecutivos (1, 2, 3…, sin
 * huecos) y posiciones consecutivas dentro de cada día.
 */
export function renumber<T extends Slot>(ordered: T[]): T[] {
  let day = 0;
  let position = 0;
  let previous: number | null = null;
  // El orden por día es estable: dentro de un mismo día se respeta el orden recibido.
  return [...ordered]
    .sort((a, b) => a.day - b.day)
    .map((stop) => {
      if (stop.day !== previous) {
        previous = stop.day;
        day += 1;
        position = 0;
      }
      return { ...stop, day, position: position++ };
    });
}

/**
 * Sube (-1) o baja (+1) una parada un lugar en el recorrido. En el borde de un día pasa
 * al día de al lado: subir la primera del día 2 la deja última en el día 1.
 */
export function moveStop<T extends Slot>(stops: T[], id: string, direction: -1 | 1): T[] {
  const list = sortStops(stops);
  const from = list.findIndex((s) => s.id === id);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= list.length) return renumber(list);

  if (list[from].day === list[to].day) {
    [list[from], list[to]] = [list[to], list[from]];
  } else {
    list[from] = { ...list[from], day: list[to].day };
  }
  return renumber(list);
}

/** Manda una parada al final de otro día (puede ser un día nuevo). */
export function setStopDay<T extends Slot>(stops: T[], id: string, day: number): T[] {
  const list = sortStops(stops);
  const stop = list.find((s) => s.id === id);
  if (!stop || stop.day === day) return renumber(list);
  return renumber([...list.filter((s) => s.id !== id), { ...stop, day }]);
}
