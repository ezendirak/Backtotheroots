import type { APIRoute } from 'astro';
import { DEFAULT_LOCALE, LOCALES, NOINDEX, PAGES, localePath, type PageId } from '../i18n';

/*
 * Sitemap con las versiones de cada página enlazadas entre sí por `hreflang`,
 * igual que en el <head> de cada página (layouts/Base.astro). Todo sale de la
 * tabla de slugs de src/i18n: cambiar un slug actualiza también el sitemap.
 * El dominio sale de `site` en astro.config.mjs.
 */
export const GET: APIRoute = ({ site }) => {
  if (!site) throw new Error('Falta `site` en astro.config.mjs');
  const url = (lang: (typeof LOCALES)[number], page: PageId) => new URL(localePath(lang, page), site).href;

  const entradas = PAGES.filter((page) => !NOINDEX.includes(page)).flatMap((page) => {
    const alternativas = [
      ...LOCALES.map((code) => `    <xhtml:link rel="alternate" hreflang="${code}" href="${url(code, page)}"/>`),
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${url(DEFAULT_LOCALE, page)}"/>`,
    ].join('\n');
    return LOCALES.map((lang) => `  <url>\n    <loc>${url(lang, page)}</loc>\n${alternativas}\n  </url>`);
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entradas.join('\n')}
</urlset>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
