import type { Locale } from '../i18n';

/**
 * Una ficha tal y como la guarda Decap con i18n `single_file`: el castellano
 * completo y, colgando, los idiomas que ya estén traducidos.
 */
export type Traducible<T> = { es: T; ca?: Partial<T>; en?: Partial<T> };

/**
 * Aplana una ficha al idioma pedido: parte del castellano y le encima lo que
 * exista traducido. Un campo sin traducir se queda en castellano — nunca en
 * blanco, nunca con un hueco en la página.
 *
 *     const p = localize(entry.data, lang);
 *     p.place;   // ya está en el idioma que toca
 */
export function localize<T extends object>(data: Traducible<T>, lang: Locale): T {
  const traducido = lang === 'es' ? undefined : data[lang];
  if (!traducido) return data.es;

  const salida = { ...data.es };
  for (const [clave, valor] of Object.entries(traducido)) {
    if (valor !== undefined) salida[clave as keyof T] = valor as T[keyof T];
  }
  return salida;
}

type Secciones = Record<string, Record<string, unknown>>;

/**
 * Lector de los textos de una página, ya atado a su idioma:
 *
 *     const t = usePageText(entry.data, 'home', lang);
 *     t('hero.title');
 *
 * El fallback es por texto, no por sección: si el catalán tiene traducido el
 * titular pero no el botón, el botón sale en castellano y el titular en catalán.
 *
 * Si el texto no existe ni siquiera en castellano, revienta el build en vez de
 * publicar una página con un hueco. Es intencionado (CLAUDE.md §3).
 */
export function usePageText(
  data: Traducible<Secciones>,
  id: string,
  lang: Locale
): (path: string) => string {
  const traducido = lang === 'es' ? undefined : data[lang];

  return (path) => {
    const [section, field] = path.split('.');
    if (!section || !field) {
      throw new Error(`El texto "${path}" no tiene la forma "seccion.campo"`);
    }

    const value = traducido?.[section]?.[field] ?? data.es[section]?.[field];
    if (typeof value !== 'string') {
      throw new Error(`Falta el texto "${path}" en src/content/pages/${id}.json`);
    }
    return value;
  };
}

/**
 * Una lista de textos de una página (los talleres de Nosotras, por ejemplo).
 * Si el idioma no tiene la lista traducida, sale la castellana entera. Los
 * elementos vacíos se descartan. Si no existe, lista vacía: igual que con las
 * imágenes (ver `usePageImage`), un panel viejo puede borrarla al guardar.
 */
export function usePageList(data: Traducible<Secciones>, lang: Locale, path: string): string[] {
  const [section, field] = path.split('.');
  if (!section || !field) throw new Error(`La lista "${path}" no tiene la forma "seccion.campo"`);
  const traducido = lang === 'es' ? undefined : data[lang]?.[section]?.[field];
  const value = Array.isArray(traducido) ? traducido : data.es[section]?.[field];
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === 'string' && v.trim() !== '');
}

/**
 * Un dato no traducible y opcional de una página, como un enlace. Se lee del
 * castellano; si falta, `undefined` y la plantilla no pinta lo que dependa de él.
 */
export function usePageValue(data: Traducible<Secciones>, path: string): string | undefined {
  const [section, field] = path.split('.');
  const value = section && field ? data.es[section]?.[field] : undefined;
  return typeof value === 'string' && value.trim() !== '' ? value : undefined;
}

/**
 * La foto de una sección de una página (`hero.image`, `who.image`…). Las fotos
 * no se traducen: se leen siempre del castellano.
 *
 * Si falta, devuelve `undefined` y la plantilla pinta la sección sin foto. No
 * revienta el build a propósito: un panel abierto con una configuración vieja
 * (sin el campo) borra la imagen al guardar, y eso ya tumbó la publicación una
 * vez (29 de noviembre de 2026). Mejor una cabecera sin foto que una web parada.
 */
export function usePageImage(data: Traducible<Secciones>, path: string): ImageMetadata | undefined {
  const [section, field] = path.split('.');
  const value = section && field ? data.es[section]?.[field] : undefined;
  return typeof value === 'object' && value !== null && 'src' in value ? (value as ImageMetadata) : undefined;
}

/**
 * Convierte en enlaces los `[texto](https://…)` que escribe el botón «enlace»
 * del panel (widget markdown), y nada más: todo lo demás se escapa, así que un
 * texto del panel nunca puede meter HTML en la página. Pensado para usarse con
 * `set:html`. Los enlaces abren en otra pestaña porque siempre son externos.
 */
export function conEnlaces(texto: string): string {
  const escapado = texto
    .trim()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    // Decap escapa con «\» algunos signos (\. \- \!…): se le quita la barra.
    .replace(/\\([\\`*_{}[\]()#+\-.!])/g, '$1');
  return escapado.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener">$1</a>'
  );
}
