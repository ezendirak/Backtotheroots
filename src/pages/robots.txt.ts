import type { APIRoute } from 'astro';

/* Se genera para que el dominio salga de `site` en astro.config.mjs y no haya
   otro sitio con la dirección escrita a mano. /admin es el panel de la ONG. */
export const GET: APIRoute = ({ site }) => {
  if (!site) throw new Error('Falta `site` en astro.config.mjs');
  const texto = `User-agent: *
Disallow: /admin/

Sitemap: ${new URL('/sitemap.xml', site).href}
`;
  return new Response(texto, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
