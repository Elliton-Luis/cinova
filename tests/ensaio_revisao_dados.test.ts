// T12, rodada 2, itens 8, 9 e 10: nome do canal longo, índice do acervo e licença das fontes. Sem render.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ARQ_INDICE_ASSETS, DIR_ASSETS, DIR_PROJETOS } from '../engine/caminhos.ts';
import { executarLimpezaFabrica, TOKEN_CONFIRMACAO_LIMPEZA } from '../engine/ciclo/limpeza_fabrica.ts';
import { promoverAssetParaAcervo } from '../engine/midia/acervo.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';

const avisosDoCanal = (canal: string, formato: string) => validarRoteiroContraPerfil(
  interpretarRoteiro(`titulo: C\nperfil: ensaio_escuro\nformato: ${formato}\ncanal: ${canal}\n== a ensaio_frase | 3s | texto="Um"\n`),
  carregarPerfil('ensaio_escuro'), 'sem_voz',
).avisos.filter((a) => /canal/i.test(a)).length;

test('T12 r2 item 8: a validacao avisa quando o nome do canal nao cabe na largura', () => {
  const [longo, medio] = ['Crivo Racional '.repeat(7).trim(), 'Crivo Racional de Filosofia e Ciências Humanas Ltda'];

  assert.deepEqual([avisosDoCanal('Crivo Racional', '16:9'), avisosDoCanal('Crivo Racional', '9:16')], [0, 0]);
  assert.deepEqual([avisosDoCanal(longo, '16:9'), avisosDoCanal(longo, '9:16')], [1, 1]);
  assert.deepEqual([avisosDoCanal(medio, '16:9'), avisosDoCanal(medio, '9:16')], [0, 1], `${medio.length} letras`);
});

const projeto = path.join(DIR_PROJETOS, 'ensaio_escuro', '2099-01-01_indice');
function promover(arquivo: string, origem: string, conteudo: string): string | null {
  mkdirSync(path.join(projeto, 'originais/imagens'), { recursive: true });
  writeFileSync(path.join(projeto, 'originais/imagens', arquivo), conteudo);
  const nome = arquivo.replace(/\.\w+$/, '');
  // Como o orquestrador grava o asset no manifesto.
  return promoverAssetParaAcervo(projeto, {
    id: `img_${nome}`, tipo: 'imagem', caminho_no_projeto: `originais/imagens/${arquivo}`, origem,
    tags: [nome], reutilizavel: true,
  });
}
const indice = () => (existsSync(ARQ_INDICE_ASSETS) ? readFileSync(ARQ_INDICE_ASSETS, 'utf-8') : '');

test('T12 r2 item 9: nome e caminho de foto do usuario nunca entram no indice', () => {
  promover('joaquina_na_praia.png', 'input/joaquina_na_praia.png', 'foto pessoal');
  promover('rembrandt.png', 'https://commons.wikimedia.org/wiki/File:Rembrandt.png', 'obra livre');

  assert.match(indice(), /rembrandt/i, 'a obra livre continua no índice');
  assert.doesNotMatch(indice(), /joaquina|praia|input\//i);
});

test('T12 r2 item 9: a limpeza assets_baixados apaga as midias e mantem o indice', () => {
  const midias = ['imagens/a.png', 'musicas/b.mp3'].map((m) => path.join(DIR_ASSETS, m));
  for (const m of midias) writeFileSync(m, 'midia');
  writeFileSync(ARQ_INDICE_ASSETS, '{"versao":1,"itens":[]}\n');
  assert.ok(ARQ_INDICE_ASSETS.startsWith(PASTA_DADOS_TESTE));

  executarLimpezaFabrica({ escopos: ['assets_baixados'], confirmacao: TOKEN_CONFIRMACAO_LIMPEZA });

  assert.deepEqual(midias.filter((m) => existsSync(m)), []);
  assert.equal(indice(), '{"versao":1,"itens":[]}\n', 'o índice foi apagado ou mudado');
});

const FONTES = fileURLToPath(new URL('../assets/fontes/', import.meta.url));
const textos = () => readdirSync(FONTES).filter((f) => !/\.(ttf|otf)$/i.test(f))
  .map((f) => readFileSync(path.join(FONTES, f), 'utf-8')).join('\n');

test('T12 r2 item 10: cada fonte tem a linha de licenca, e o texto da OFL existe', () => {
  const semLinha = readdirSync(FONTES).filter((f) => /\.(ttf|otf)$/i.test(f) && !textos().includes(f));
  assert.deepEqual(semLinha, []);
  for (const trecho of [/SIL OPEN FONT LICENSE Version 1\.1/i, /PERMISSION (&|AND) CONDITIONS/i, /TERMINATION/]) {
    assert.match(textos(), trecho);
  }
});

test('T12 r2 item 10: cada fonte nova tem a linha de copyright', () => {
  const linhas = textos().split('\n').filter((l) => /copyright.*\d{4}|\d{4}.*copyright/i.test(l)).join('\n');
  const faltam = ['Bebas', 'Cormorant', 'Gelasio', 'Plex', 'Inter'].filter((f) => !new RegExp(f, 'i').test(linhas));

  assert.deepEqual(faltam, []);
});
