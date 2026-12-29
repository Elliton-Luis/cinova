// T35 segunda revisão: onde as gravações são achadas, o que muda a chave do áudio e a gravação que falta.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { resolverArquivoSom } from '../engine/audio/adaptadores_voz.ts';
import { calcularHashAudio } from '../engine/ciclo/timeline_do_projeto.ts';
import type { ManifestoProjeto, PerfilVideo } from '../engine/contratos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { ambienteDoFilho, copiarRepositorio } from './copia_do_repositorio.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';

const REPOSITORIO = path.resolve(import.meta.dirname, '..');
const DO_FILME = ['projetor_ligando', 'projetor_rodando', 'chiado_de_filme'];

// Este caso vem antes dos que gravam sons na pasta de dados.
test('T35 revisao 2: com a pasta de dados fora do repositorio, toda gravacao de origens.json e achada nele', async () => {
  const lista = path.join(REPOSITORIO, 'assets', 'sons', 'origens.json');

  for (const nome of Object.keys(JSON.parse(readFileSync(lista, 'utf-8')))) {
    assert.equal(await resolverArquivoSom(nome), path.join(REPOSITORIO, 'assets', 'sons', `${nome}.wav`), nome);
  }
});

const gravar = (nome: string, hz: number) =>
  ffmpeg(['-f', 'lavfi', '-i', `sine=frequency=${hz}:sample_rate=48000:duration=1`,
    path.join(PASTA_DADOS_TESTE, 'assets', 'sons', `${nome}.wav`)]);

function chave(perfil: PerfilVideo, cabecalho: string[] = []): string {
  const texto = ['titulo: Chave', `perfil: ${perfil.id}`, ...cabecalho,
    `== a ${perfil.cenas_permitidas[0]} | 8s | texto="Ideia"`, ''].join('\n');
  const manifesto = { modo_voz: 'sem_voz', caminhos: {} } as unknown as ManifestoProjeto;
  return calcularHashAudio(texto, interpretarRoteiro(texto), manifesto, perfil, PASTA_DADOS_TESTE);
}

describe('T35 revisao 2: trocar o conteudo de um WAV do filme muda a chave do audio so de quem usa o som', () => {
  const CASOS: [string, string, string[], boolean][] = [
    ['o ensaio_escuro', 'ensaio_escuro', [], true],
    ['um perfil sem o campo, com filme_antigo: 1', 'documentario_escuro', ['filme_antigo: 1'], true],
    ['som_do_filme: nao', 'ensaio_escuro', ['som_do_filme: nao'], false],
    ['filme_antigo: 0', 'ensaio_escuro', ['filme_antigo: 0'], false],
    ['um perfil sem filme_antigo', 'documentario_escuro', [], false],
  ];
  after(() => DO_FILME.forEach((nome) => rmSync(path.join(PASTA_DADOS_TESTE, 'assets', 'sons', `${nome}.wav`), { force: true })));

  for (const [nome, perfil, cabecalho, muda] of CASOS) {
    test(`T35 revisao 2: ${nome} ${muda ? 'muda' : 'mantem'} a chave`, () => {
      for (const som of DO_FILME) {
        gravar(som, 500);
        const antes = chave(carregarPerfil(perfil), cabecalho);

        gravar(som, 900);

        assert.equal(chave(carregarPerfil(perfil), cabecalho) !== antes, muda, som);
      }
    });
  }
});

test('T35 revisao 2: a falta de uma gravacao da o erro com o arquivo e git checkout, sem chamar o Python', (t) => {
  // A cópia não tem .venv: quem tentasse o Python falharia com outra mensagem.
  const copia = copiarRepositorio({ comDependencias: false });
  t.after(() => copia.apagar());
  const modulo = pathToFileURL(path.join(copia.raiz, 'engine', 'audio', 'adaptadores_voz.ts')).href;

  for (const nome of ['chiado_de_filme', 'pagina_virando_1']) {
    rmSync(path.join(copia.raiz, 'assets', 'sons', `${nome}.wav`));
    const codigo = `const { resolverArquivoSom } = await import(${JSON.stringify(modulo)}); await resolverArquivoSom('${nome}');`;

    const r = spawnSync(process.execPath, ['--input-type=module', '-e', codigo], {
      env: ambienteDoFilho({ HS_RAIZ_DADOS: PASTA_DADOS_TESTE }), encoding: 'utf-8',
    });

    assert.notEqual(r.status, 0, nome);
    assert.match(r.stderr, new RegExp(`git checkout[^\\n]*assets/sons/${nome}\\.wav`));
    assert.doesNotMatch(r.stderr, /Python|sfx\.py/);
  }
});
