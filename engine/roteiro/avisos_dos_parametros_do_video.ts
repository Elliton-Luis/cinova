// Parâmetro que vale para o vídeo todo: avisa quando as cenas que o aceitam não dizem a mesma coisa.
import { METADADOS_CENAS } from '../../perfis/catalogo_cenas.ts';
import type { CenaRoteiro } from '../contratos.ts';

export function listarAvisosDosParametrosDoVideo(cenas: CenaRoteiro[]): string[] {
  const chaves = new Set(cenas.flatMap((c) => METADADOS_CENAS[c.tipo]?.parametros_do_video ?? []));
  return [...chaves].flatMap((chave) => {
    const aceitam = cenas.filter((c) => METADADOS_CENAS[c.tipo]?.parametros_do_video?.includes(chave));
    const originais = aceitam.map((c) => String(c.params[chave] ?? '').trim());
    const escritos = originais.map((v) => v.toLowerCase());
    // Cena sem o parâmetro diz o mesmo que o padrão da ficha.
    const valores = escritos.map((v, i) => v || (METADADOS_CENAS[aceitam[i].tipo]?.padroes_do_video?.[chave]?.toLowerCase() ?? ''));
    if (new Set(valores).size < 2) return [];
    const usado = escritos.find((v, i) => v && v !== METADADOS_CENAS[aceitam[i].tipo]?.padroes_do_video?.[chave]?.toLowerCase()) ?? valores.find(Boolean);
    const diferentes = aceitam.filter((_, i) => valores[i] !== usado).map((c) => `"${c.id}"`);
    // A sugestão repete o texto do roteiro, pronto para colar.
    const texto = originais[escritos.indexOf(usado ?? '')] || (usado ?? '');
    const sugestao = /[\s;]/.test(texto) ? `"${texto}"` : texto;
    return [`O parâmetro "${chave}" vale para o vídeo todo: falta ou muda nas cenas ${diferentes.join(', ')}. Escreva ${chave}=${sugestao} em todas.`];
  });
}
