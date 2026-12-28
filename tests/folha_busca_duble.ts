// Dublê da internet para a busca de imagem da folha: uma foto do Commons, com os bytes de HS_FOTO_DE_TESTE.
// Com HS_SEM_REDE, todo pedido falha.
import { readFileSync } from 'node:fs';

globalThis.fetch = (async (entrada: string | URL) => {
  if (process.env.HS_SEM_REDE) throw new Error('sem rede');
  const url = new URL(String(entrada));
  if (url.hostname === 'fotos.teste') {
    return new Response(readFileSync(process.env.HS_FOTO_DE_TESTE!), { headers: { 'content-type': 'image/png' } });
  }
  if (url.hostname !== 'commons.wikimedia.org') return Response.json({});
  const info = {
    url: 'https://fotos.teste/torre.png', mime: 'image/png', width: 1600, height: 900,
    extmetadata: { LicenseShortName: { value: 'CC0' } },
  };
  return Response.json({ query: { pages: { 1: { pageid: 1, title: 'File:torre.png', imageinfo: [info] } } } });
}) as typeof fetch;
