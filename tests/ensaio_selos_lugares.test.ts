// T26 comp. 6 e "Nunca sobre a legenda": o lugar do selo diante da legenda, do título e do crédito.
import { PASTA_DADOS_TESTE, fala, gravarCor, montar, noAcervo, type CenaDeSelo } from './ensaio_selos_de_teste.ts';
import { caixaDe, cruzam, desenhar, gravarPrint, prepararQuadrosComSelos, type Caixa } from './ensaio_selos_quadro_de_teste.ts';
import { lerPixels } from './quadro_de_teste.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { gerarAssEmFrases } from '../engine/audio/legendas_em_frases.ts';
import { DIR_FONTES } from '../engine/caminhos.ts';

const grande = gravarPrint('lugar', 800, 500);
const FALAS = fala('veja agora');
const selo = (imagem: string, extra = '') => `imagem="${imagem}" quando="veja" ${extra}`;
const cena = (selos: string[], mais: CenaDeSelo = {}): CenaDeSelo => ({ selos, falas: FALAS, ...mais });
const PARADO = 80;
// O crédito tem letra miúda: em 0,25 o traço some no Linux. O texto é medido no tamanho do vídeo.
const TAMANHO_DO_VIDEO = 1;
const TUDO_NA_TELA = 200;

gravarCor(noAcervo('originais', 'selos', 'escura.png'), '0x202020', '600x800');
prepararQuadrosComSelos([cena([selo(grande)], { tipo: 'ensaio_imagem', params: 'imagem="originais/selos/escura.png"' })]);

/** A caixa que a legenda de duas linhas cheias ocupa, pintada pelo mesmo .ass do vídeo. */
function areaDaLegenda(formato: string): Caixa {
  const [largura, altura] = formato === '16:9' ? [480, 270] : [270, 480];
  const frase = 'uma frase bem comprida para encher as duas linhas da legenda deste video de teste ate a borda';
  const tl = montar([{ falas: frase.split(' ').map((p, i): [string, number] => [p, 0.5 + i * 0.2]) }], { formato });
  const pasta = path.join(PASTA_DADOS_TESTE, 'quadros');
  gerarAssEmFrases(tl, path.join(pasta, 'area.ass'), largura, altura);
  cpSync(DIR_FONTES, path.join(pasta, 'fontes'), { recursive: true });
  assert.match(readFileSync(path.join(pasta, 'area.ass'), 'utf-8'), /Dialogue:/);
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `color=white:s=${largura}x${altura}:r=10:d=3`,
    '-vf', 'ass=area.ass:fontsdir=fontes', '-ss', '1.5', '-frames:v', '1', 'area.png'], { cwd: pasta, encoding: 'utf-8' });
  assert.equal(r.status, 0, r.stderr);
  const rgb = lerPixels(readFileSync(path.join(pasta, 'area.png')));
  return caixaDe(Array.from({ length: largura * altura }, (_, i) => i).filter((i) => rgb[i * 3] < 200)
    .map((i) => ({ x: i % largura, y: Math.floor(i / largura) })));
}

test('T26 Nunca e comp. 6: o selo nao fica sobre a legenda, no lugar padrao e nos de baixo', async (t) => {
  for (const formato of ['16:9', '9:16']) {
    const legenda = areaDaLegenda(formato);
    for (const lugar of ['', 'lugar=baixo_direita', 'lugar=centro', 'lugar=direita']) {
      await t.test(`${formato} ${lugar || 'padrao'}`, async () => {
        const q = await desenhar(cena([selo(grande, lugar)]), PARADO, formato);
        const area = caixaDe(q.pontos('magenta'));

        assert.ok(!cruzam(area, legenda), `${JSON.stringify(area)} cobre a legenda ${JSON.stringify(legenda)}`);
      });
    }
  }
});

test('T26 comp. 6: o lugar padrao nao cobre o titulo nem o credito', async (t) => {
  const TIPOS: [string, string][] = [
    ['ensaio_frase', 'texto="Quem duvida aprende"'],
    ['ensaio_imagem_texto', 'titulo="Quem duvida aprende"'],
    ['ensaio_encerramento', 'titulo="Pense bem"'],
    ['ensaio_definicao', 'termo="Duvida" significado="Perguntar de novo"'],
    // Sem título nem faixa, o único texto é o crédito.
    ['ensaio_imagem', 'imagem="originais/selos/escura.png" credito="Autor desconhecido, domínio público"'],
  ];
  const claros = (q: { rgb: Buffer; largura: number }) => Array.from({ length: q.rgb.length / 3 }, (_, i) => i)
    .filter((i) => q.rgb[i * 3] > 140 && q.rgb[i * 3 + 1] > 130 && q.rgb[i * 3 + 2] > 110)
    .map((i) => ({ x: i % q.largura, y: Math.floor(i / q.largura) }));
  for (const formato of ['16:9', '9:16']) {
    for (const [tipo, params] of TIPOS) {
      await t.test(`${formato} ${tipo}`, async () => {
        const com = await desenhar(cena([selo(grande)], { tipo, params }), TUDO_NA_TELA, formato, TAMANHO_DO_VIDEO);
        const area = caixaDe(com.pontos('magenta'));
        const ate = (folga: number) => (p: { x: number; y: number }) =>
          cruzam(area, { x0: p.x - folga, x1: p.x + folga, y0: p.y - folga, y1: p.y + folga });
        // Até 32 pontos do print é o próprio papel; texto que entra por baixo dele aparece logo depois.
        const texto = claros(com).filter((p) => !ate(32)(p));

        assert.ok(texto.length > 0, 'o texto da cena sumiu');
        assert.equal(texto.filter(ate(64)).length, 0, 'o texto encosta no selo');
      });
    }
  }
});
