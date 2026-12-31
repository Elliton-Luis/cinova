// T31 comp. 14: regras de tempo novas refazem os sons sem alinhar a fala outra vez.
import { cli, gravarRoteiro, criarProjeto, PASTA_DADOS_TESTE, type OpcoesDaCli } from './plano_de_teste.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { ambienteDoFilho, copiar, copiarRepositorio } from './copia_do_repositorio.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';

// As mudanças de código são feitas numa cópia temporária do repositório.
let copia: ReturnType<typeof copiarRepositorio>;
const atalhoDoPython = () => path.join(copia.raiz, '.venv');
// O alinhamento usa o Python do projeto: a cópia recebe um atalho, removido antes de a cópia ser apagada.
before(() => {
  copia = copiarRepositorio({ comDependencias: true });
  symlinkSync(path.resolve(import.meta.dirname, '../.venv'), atalhoDoPython(), 'junction');
  copiar(path.resolve(import.meta.dirname, '../assets/fontes'), path.join(copia.raiz, 'assets/fontes'));
});
after(() => {
  if (copia && existsSync(atalhoDoPython())) unlinkSync(atalhoDoPython());
  copia?.apagar();
});

const DEFINEM_TEMPOS = [
  'perfis/ensaio_escuro/cenas/tempos_das_cenas.ts', 'engine/roteiro/tempo_dos_elementos.ts',
  'engine/roteiro/palavras.ts', 'perfis/_base/leitura_de_params.ts', 'engine/midia/logos.ts',
];

const CHAVE = `
const modulo = (relativo) => import(new URL(relativo, process.env.T_RAIZ).href);
const { calcularHashAudio } = await modulo('engine/ciclo/timeline_do_projeto.ts');
const { interpretarRoteiro } = await modulo('engine/roteiro/parser.ts');
const { carregarPerfil } = await modulo('engine/perfis_loader.ts');
const texto = 'titulo: C\\nperfil: ensaio_escuro\\nfps: 24\\n== c1 ensaio_frase | 4s | texto="Ideia"\\n';
const manifesto = { modo_voz: 'sem_voz', caminhos: {} };
console.log(calcularHashAudio(texto, interpretarRoteiro(texto), manifesto, carregarPerfil('ensaio_escuro'),
  process.env.HS_RAIZ_DADOS));
`;

function chaveDoAudio(): string {
  const env = ambienteDoFilho({ HS_RAIZ_DADOS: PASTA_DADOS_TESTE, T_RAIZ: `${pathToFileURL(copia.raiz).href}/` });
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', CHAVE], { encoding: 'utf-8', env });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim();
}

test('T31 comp. 14: mudar um arquivo dos tempos muda a chave do audio, e o fim de linha nao', async (t) => {
  for (const relativo of DEFINEM_TEMPOS) {
    await t.test(relativo, () => {
      const arquivo = path.join(copia.raiz, relativo);
      const original = readFileSync(arquivo, 'utf-8');
      const emLf = original.replace(/\r\n/g, '\n');
      const chaveCom = (texto: string) => { writeFileSync(arquivo, texto); return chaveDoAudio(); };

      const [lf, crlf, mudado] = [emLf, emLf.replace(/\n/g, '\r\n'), `${emLf}\n// mudança do teste\n`].map(chaveCom);
      writeFileSync(arquivo, original);

      assert.equal(crlf, lf);
      assert.notEqual(mudado, lf);
    });
  }
});

/** Um projeto com voz externa de 220 Hz, já alinhado, na cópia. */
async function projetoNaCopia(nome: string): Promise<{ id: string; pasta: string; o: OpcoesDaCli; alinhou: () => number }> {
  const registro = path.join(PASTA_DADOS_TESTE, `${nome}.alinhamentos`);
  writeFileSync(registro, '');
  const o: OpcoesDaCli = {
    raiz: copia.raiz, dubles: ['remotion_duble.ts', 'ritmo_alinhamento_duble.ts'], env: { T_ALINHAMENTOS: registro },
  };
  const roteiro = gravarRoteiro(nome, ['== a ensaio_frase | | texto="Ideia"', 'um dois três quatro cinco seis']);
  const projeto = await criarProjeto(roteiro, 'externo', o);
  const voz = path.join(PASTA_DADOS_TESTE, `${nome}.wav`);
  ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=220:sample_rate=48000', '-t', '6', '-ac', '2', voz]);
  await cli(['anexar-audio', projeto.id, voz], o);
  await cli(['previa', projeto.id], o);
  return { ...projeto, o, alinhou: () => readFileSync(registro, 'utf-8').split('\n').filter(Boolean).length };
}

const mudarRegras = () => appendFileSync(path.join(copia.raiz, DEFINEM_TEMPOS[0]), '\n// regra nova do teste\n');

test('T31 comp. 14: a previa com regras novas nao alinha a fala outra vez', async () => {
  const p = await projetoNaCopia('realinha');
  const antes = p.alinhou();

  mudarRegras();
  await cli(['previa', p.id], p.o);

  assert.ok(antes > 0, 'o dublê não viu o primeiro alinhamento');
  assert.equal(p.alinhou(), antes);
});
