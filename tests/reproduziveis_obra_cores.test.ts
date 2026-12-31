// T45 correções 1 e 2: a natureza fica com a cor dela, e o fundo deriva da cor do cliente.
import './ambiente_isolado.ts';
import { prepararAuditoria, tela, type Tela } from './auditoria_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { conferirContrasteDosTextos, luminancia, type Cor } from './contraste_de_teste.ts';
import { comCor } from './modelo_tela_de_teste.ts';
import { MODELO } from './obra_de_teste.ts';

prepararAuditoria();

// Nenhuma das cores de teste é verde ou marrom: todo verde do quadro é natureza.
const AZUL = { destaque: '#142D5C', destaque_secundario: '#1F5AE0' };
const MAGENTA = { destaque: '#7A1F6B', destaque_secundario: '#D63AA0' };
const CLARO = { destaque: '#FFE08A', destaque_secundario: '#CDE8FF' };
const HOJE = [18, 52, 59];
const TERRA = [[181, 121, 74], [138, 90, 54]];

const ANTES = 'obra_antes | 4s | titulo="Hoje, o terreno."';
const FINAL = 'obra_final | 4s | marca="Loja" chamada="Venha ver" apoio="Aberta hoje." aviso="Exemplo."';
const ETAPA = 'obra_etapa | 4s | numero=2 titulo="Fazer a base" texto="Tudo se apoia nela." rotulos="Sapata"';

type Tema = typeof AZUL | null;

async function desenhar(cena: string, tema: Tema = null, semTexto = false, formato = '16:9'): Promise<Tela> {
  const tl = MODELO.mudo(MODELO.roteiro(`== c1 ${cena}`, formato));
  return tela(tema ? { ...tl, tema: { ...tl.tema, ...tema } } : tl, Math.floor(tl.duracao * 0.85), semTexto);
}

function fracao({ rgb }: Tela, vale: (r: number, g: number, b: number) => boolean): number {
  let n = 0;
  for (let i = 0; i < rgb.length; i += 3) n += Number(vale(rgb[i], rgb[i + 1], rgb[i + 2]));
  return n / (rgb.length / 3);
}
const verde = (quadro: Tela) => fracao(quadro, (r, g, b) => g > r + 12 && g > b + 12);

/** A cor mais comum da faixa de cima: o céu da prancha. */
function fundoDe({ rgb, largura, altura }: Tela): Cor {
  const contagem = new Map<string, number>();
  for (let i = 0; i < largura * Math.floor(altura / 8) * 3; i += 3) {
    const chave = `${rgb[i]},${rgb[i + 1]},${rgb[i + 2]}`;
    contagem.set(chave, (contagem.get(chave) ?? 0) + 1);
  }
  return [...contagem].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number) as Cor;
}

test('T45 correcao 1: arvores, mato e terra ficam verdes e marrons com qualquer cor do cliente', async () => {
  for (const cena of [ANTES, FINAL]) {
    const [azul, magenta] = [await desenhar(cena, AZUL, true), await desenhar(cena, MAGENTA, true)];

    assert.ok(verde(azul) > 0.002, `${cena.split(' ')[0]}: sem verde, ${verde(azul)}`);
    assert.ok(Math.abs(verde(azul) - verde(magenta)) < 0.001, `${cena.split(' ')[0]}: o verde muda com a cor`);
    assert.ok(Math.abs(comCor(azul, TERRA) - comCor(magenta, TERRA)) < 0.002, `${cena.split(' ')[0]}: a terra muda com a cor`);
  }
  assert.ok(comCor(await desenhar(ANTES, AZUL, true), TERRA) > 0.01, 'sem terra');
});

test('T45 correcao 2: sem cor de cliente o fundo e o de hoje; com ela, um tom escuro da cor', async () => {
  const [hoje, azul, magenta] = [
    fundoDe(await desenhar(ANTES, null, true)), fundoDe(await desenhar(ANTES, AZUL, true)), fundoDe(await desenhar(ANTES, MAGENTA, true)),
  ];

  assert.ok(hoje.every((v, i) => Math.abs(v - HOJE[i]) <= 12), `hoje: ${hoje}`);
  assert.ok(azul[2] > azul[0] && azul[2] > azul[1] && luminancia(azul) < 0.15, `azul: ${azul}`);
  assert.ok(magenta[0] > magenta[1] && magenta[2] > magenta[1] && luminancia(magenta) < 0.15, `magenta: ${magenta}`);
});

for (const [nome, tema] of [['azul', AZUL], ['magenta', MAGENTA], ['claro', CLARO]] as const) {
  test(`T45 correcao 2: textos com 4,5 de contraste ou mais com a cor ${nome}`, async () => {
    for (const formato of ['16:9', '9:16']) {
      for (const cena of [ETAPA, FINAL]) {
        const com = await desenhar(cena, tema, false, formato);

        conferirContrasteDosTextos(com.textos, await desenhar(cena, tema, true, formato));
      }
    }
  });
}
