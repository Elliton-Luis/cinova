// T28 comp. 13 a 15 e o bloco `thumb` do perfil.json. Tudo numa cópia do repositório: perfis/ real não muda.
import { REPOSITORIO, ciano, corLisa, ffmpeg, gerar, gerarOk, lerImagem, opcao, rodarCli } from './thumbs_de_teste.ts';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import { ambienteDoFilho, copiar, copiarRepositorio } from './copia_do_repositorio.ts';

const copia = copiarRepositorio({ comDependencias: true });
for (const pasta of ['fontes', 'papelaria']) copiar(path.join(REPOSITORIO, 'assets', pasta), path.join(copia.raiz, 'assets', pasta));
after(copia.apagar);
// Sons falsos: sem eles o `conferir` chamaria o Python, que a cópia não tem.
const sfx = readFileSync(path.join(REPOSITORIO, 'engine', 'audio', 'sfx.py'), 'utf-8');
mkdirSync(path.join(copia.raiz, 'assets', 'sons'), { recursive: true });
for (const [, nome] of sfx.matchAll(/^def (\w+)\(\) -> np\.ndarray:/gm)) {
  ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000', '-t', '0.3', '-ac', '2',
    path.join(copia.raiz, 'assets', 'sons', `${nome}.wav`)]);
}

const nosPerfis = (...partes: string[]) => path.join(copia.raiz, 'perfis', ...partes);
const lerJson = (id: string) => JSON.parse(readFileSync(nosPerfis(id, 'perfil.json'), 'utf-8'));
const arvore = () => (readdirSync(nosPerfis(), { recursive: true }) as string[]).sort();

// Os dados da cópia são a própria cópia: `novo-perfil`, `criar` e `conferir` ficam dentro dela.
const envDaCopia = () => {
  const env = ambienteDoFilho({ HS_CODIFICADOR: 'cpu' });
  delete env.HS_RAIZ_DADOS;
  return env;
};
const cli = (args: string[], duble?: string[]) => rodarCli(args, { raiz: copia.raiz, env: envDaCopia(), duble });
const novo = (...args: string[]) => cli(['novo-perfil', ...args]);

async function criado(id: string, base: string, ...mais: string[]): Promise<void> {
  const r = await novo(`--id=${id}`, `--base=${base}`, ...mais);
  assert.equal(r.status, 0, r.saida);
  assert.ok(existsSync(nosPerfis(id, 'perfil.json')), `não criou perfis/${id}/:\n${r.saida}`);
}

test('T28 comp. 13: copia perfil.json e REGRAS.md com id e nome novos, sem o vídeo de exemplo', async () => {
  await criado('canal_de_teste', 'ensaio_escuro', '--nome=Canal de Teste');

  assert.deepEqual(lerJson('canal_de_teste'), { ...lerJson('ensaio_escuro'), id: 'canal_de_teste', nome: 'Canal de Teste' });
  assert.equal(existsSync(nosPerfis('canal_de_teste', 'exemplo.mp4')), false);
  const regras = readFileSync(nosPerfis('canal_de_teste', 'REGRAS.md'), 'utf-8');
  const daBase = readFileSync(nosPerfis('ensaio_escuro', 'REGRAS.md'), 'utf-8').replaceAll('\r\n', '\n');
  const inicio = regras.slice(0, 1500);
  assert.match(inicio, /ensaio[_ ]escuro/i, 'o aviso diz de que base veio');
  assert.match(inicio, /mud|troqu|troc|alter|ajust/i, 'o aviso diz o que mudar');
  assert.ok(regras.replaceAll('\r\n', '\n').length > daBase.length, 'o aviso vem antes das regras da base');
  assert.ok(regras.replaceAll('\r\n', '\n').includes(daBase.split('\n').slice(2, 12).join('\n')), 'as regras da base vieram');
});

test('T28 comp. 14: o perfil novo funciona em perfis, validar, criar e conferir', async () => {
  await criado('canal_mudo', 'documentario_escuro');
  const roteiro = path.join(copia.raiz, 'roteiro_novo.txt');
  const cenas = ['a', 'b', 'c'].map((id) => `== ${id} doc_abertura | corte 1s | titulo="Cena ${id}"`);
  writeFileSync(roteiro, ['titulo: Perfil novo', 'perfil: canal_mudo', 'fps: 12', ...cenas, ''].join('\n'));

  const perfis = await cli(['perfis']);
  const validar = await cli(['roteiro', 'validar', roteiro, '--perfil=canal_mudo', '--sem-voz']);
  const criar = await cli(['criar', '--perfil=canal_mudo', `--roteiro=${roteiro}`, '--sem-voz', '--sem-input']);

  assert.match(perfis.saida, /canal_mudo .*doc_abertura/);
  assert.equal(validar.status, 0, validar.saida);
  assert.equal(criar.status, 0, criar.saida);
  const id = /Projeto criado: (\S+)/.exec(criar.saida)![1];
  const conferir = await cli(['previa', id], ['remotion_duble_de_opcoes.ts']);
  assert.match(conferir.saida, /Prévia pronta/, conferir.saida);
});

test('T28 comp. 15: uma pasta _novo_<id> que sobrou não impede nem entra no perfil novo', async () => {
  mkdirSync(nosPerfis('_novo_canal_retomado'), { recursive: true });
  writeFileSync(nosPerfis('_novo_canal_retomado', 'sobra.txt'), 'de uma execução que parou');

  await criado('canal_retomado', 'ensaio_escuro');

  assert.deepEqual(readdirSync(nosPerfis('canal_retomado')).sort(), ['REGRAS.md', 'perfil.json']);
  assert.equal(lerJson('canal_retomado').id, 'canal_retomado');
});

describe('T28 comp. 15: recusas sem deixar nada', () => {
  const RECUSADOS: [string, string[]][] = [
    ['id com maiúscula', ['--id=MeuCanal', '--base=ensaio_escuro']],
    ['id com hífen', ['--id=meu-canal', '--base=ensaio_escuro']],
    ['id com espaço', ['--id=meu canal', '--base=ensaio_escuro']],
    ['id com acento', ['--id=canção', '--base=ensaio_escuro']],
    ['id que sai de perfis/', ['--id=../fora', '--base=ensaio_escuro']],
    ['id vazio', ['--id=', '--base=ensaio_escuro']],
    ['sem id', ['--base=ensaio_escuro']],
    ['id que já existe', ['--id=documentario_escuro', '--base=ensaio_escuro']],
    ['base que não existe', ['--id=canal_orfao', '--base=nao_existe']],
    ['sem base', ['--id=canal_sem_base']],
  ];
  for (const [caso, args] of RECUSADOS) {
    test(caso, async () => {
      const antes = arvore();
      const json = readFileSync(nosPerfis('documentario_escuro', 'perfil.json'), 'utf-8');

      const r = await novo(...args);

      assert.notEqual(r.status, 0, r.saida);
      assert.deepEqual(arvore(), antes, 'perfis/ mudou');
      assert.equal(readFileSync(nosPerfis('documentario_escuro', 'perfil.json'), 'utf-8'), json);
      assert.equal(existsSync(path.join(copia.raiz, 'fora')), false, 'criou fora de perfis/');
    });
  }

  test('falha no meio da cópia não deixa pasta pela metade', async () => {
    mkdirSync(nosPerfis('base_quebrada', 'REGRAS.md'), { recursive: true }); // pasta no lugar do arquivo
    writeFileSync(nosPerfis('base_quebrada', 'perfil.json'), readFileSync(nosPerfis('ensaio_escuro', 'perfil.json')));

    const r = await novo('--id=canal_partido', '--base=base_quebrada');

    assert.notEqual(r.status, 0, r.saida);
    assert.equal(existsSync(nosPerfis('canal_partido')), false, 'sobrou perfis/canal_partido/');
  });
});

test('T28 bloco thumb: estilos limita a lista e cor_do_carimbo pinta o carimbo', async () => {
  await criado('canal_de_cores', 'ensaio_escuro');
  const json = lerJson('canal_de_cores');
  json.thumb = { estilos: ['carimbo'], cor_do_carimbo: '#00FFFF', cor_forte: '#E0AD3C' };
  writeFileSync(nosPerfis('canal_de_cores', 'perfil.json'), JSON.stringify(json, null, 2));
  const obra = corLisa('escura', '0x181818');
  // A obra é a dos dados isolados do teste; o perfil, as fontes e a papelaria são os da cópia.
  const permitido = await gerarOk([opcao(1, 'carimbo', `imagem="${obra}" texto="Plano" carimbo="Fim"`)],
    { perfil: 'canal_de_cores', raiz: copia.raiz });
  const proibido = await gerar([opcao(1, 'cruza', `imagem="${obra}" texto="Amém"`)],
    { perfil: 'canal_de_cores', raiz: copia.raiz });

  assert.ok(lerImagem(permitido.jpg(1)).conta(ciano) > 800, 'o carimbo não saiu na cor do perfil');
  assert.notEqual(proibido.status, 0, proibido.saida);
  assert.match(proibido.saida, /cruza/);
  assert.match(proibido.saida, /carimbo/, 'o erro diz os disponíveis');
  assert.equal(existsSync(proibido.jpg(1)), false);
});

test('T28: os testes não deixam perfil no repositório', () => {
  for (const id of ['canal_de_teste', 'canal_mudo', 'canal_de_cores', 'canal_partido', 'base_quebrada', 'canal_retomado', '_novo_canal_retomado']) {
    assert.equal(existsSync(path.join(REPOSITORIO, 'perfis', id)), false, id);
  }
});
