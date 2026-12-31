// T43 a T45: os testes de roteiro que todo modelo pronto repete. Sem navegador.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { carregarPerfil, listarIdsPerfis } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';
import { METADADOS_CENAS } from '../perfis/catalogo_cenas.ts';
import { REPOSITORIO } from './anuncio_de_teste.ts';
import type { Modelo } from './modelo_de_teste.ts';

export type Contrato = {
  tarefa: string;
  cenas: Record<string, string[]>; // cena: parâmetros obrigatórios, em ordem alfabética
  tema: Record<string, string>;
  fontes: Record<string, RegExp>;
  esperadas: [string, Record<string, unknown>][];
  segundos: [number, number];
  obrigatorios: [string, string, string][]; // cena, parâmetro que falta, o resto da linha
  marcaDaDemo: string;
};

export function validarModelo(modelo: Modelo, texto: string, voz: 'sem_voz' | 'tts_kokoro' = 'sem_voz') {
  return validarRoteiroContraPerfil(interpretarRoteiro(texto), carregarPerfil(modelo.perfil), voz);
}

export const pastaDoPerfil = (modelo: Modelo): string => path.join(REPOSITORIO, 'perfis', modelo.perfil);

export const lerExemplo = (modelo: Modelo): string => readFileSync(path.join(pastaDoPerfil(modelo), 'exemplo.txt'), 'utf-8');

/** Os textos escritos num roteiro, com o título. */
export function textosEscritos(texto: string): string {
  const { titulo, cenas } = interpretarRoteiro(texto);
  return [titulo, ...cenas.flatMap((c) => Object.values(c.params).filter((v) => typeof v === 'string'))].join(' \n ');
}

export function testarRoteiroDoModelo(modelo: Modelo, contrato: Contrato): void {
  const { tarefa, cenas: CENAS } = contrato;
  const { perfil: id, lerDemo, proporcaoDaDemo } = modelo;

  test(`${tarefa}: o perfil ${id} tem as cenas, os obrigatorios no catalogo, o REGRAS.md e o exemplo valido`, () => {
    assert.ok(listarIdsPerfis().includes(id));
    const perfil = carregarPerfil(id);

    assert.deepEqual(Object.keys(CENAS).filter((c) => !perfil.cenas_permitidas.includes(c)), []);
    for (const [cena, obrigatorios] of Object.entries(CENAS)) {
      assert.deepEqual([...(METADADOS_CENAS[cena]?.parametros_obrigatorios ?? [])].sort(), obrigatorios, cena);
    }
    assert.ok(perfil.regras_md && perfil.regras_md.length > 100);
    assert.match(perfil.regras_md, /novo-perfil/);
    assert.equal(interpretarRoteiro(lerExemplo(modelo)).perfil, id);
    assert.deepEqual(validarModelo(modelo, lerExemplo(modelo)).erros, []);
    assert.ok(existsSync(path.join(pastaDoPerfil(modelo), 'corte_do_exemplo.json')));
  });

  test(`${tarefa} visual: o tema tem as cores e as fontes do contrato`, () => {
    const tema = carregarPerfil(id).tema as unknown as Record<string, string>;

    for (const [campo, cor] of Object.entries(contrato.tema)) assert.equal(tema[campo]?.toUpperCase(), cor, campo);
    for (const [campo, fonte] of Object.entries(contrato.fontes)) assert.match(tema[campo], fonte, campo);
  });

  test(`${tarefa} comp. 8: as cenas nao tem as 2 cores fixas nem a marca da demonstracao, e a engine nao conhece o perfil`, () => {
    const cenas = path.join(pastaDoPerfil(modelo), 'cenas');
    const cores = [contrato.tema.destaque, contrato.tema.destaque_secundario];
    for (const arquivo of readdirSync(cenas, { recursive: true }) as string[]) {
      if (!/\.tsx?$/.test(arquivo)) continue;
      const codigo = readFileSync(path.join(cenas, arquivo), 'utf-8');
      assert.doesNotMatch(codigo, new RegExp(cores.join('|'), 'i'), arquivo);
      assert.ok(!codigo.includes(contrato.marcaDaDemo), `${arquivo} fixa a marca`);
    }
    const engine = path.join(REPOSITORIO, 'engine');
    for (const arquivo of readdirSync(engine, { recursive: true }) as string[]) {
      if (!/\.(tsx?|py)$/.test(arquivo)) continue;
      assert.doesNotMatch(readFileSync(path.join(engine, arquivo), 'utf-8'), new RegExp(`['"\`]${id}['"\`]`), arquivo);
    }
  });

  test(`${tarefa} comp. 1: validar aceita a demonstracao sem erro, sem voz, nos dois formatos`, () => {
    const roteiro = interpretarRoteiro(lerDemo());

    assert.equal(roteiro.perfil, id);
    assert.equal(roteiro.formato.proporcao, proporcaoDaDemo);
    for (const formato of ['16:9', '9:16']) assert.deepEqual(validarModelo(modelo, lerDemo(formato)).erros, [], formato);
  });

  test(`${tarefa}: a demonstracao tem as cenas e os textos exatos do contrato`, () => {
    const { cenas } = interpretarRoteiro(lerDemo());

    assert.deepEqual(cenas.map((c) => c.tipo), contrato.esperadas.map(([tipo]) => tipo));
    contrato.esperadas.forEach(([, params], i) => {
      for (const [chave, valor] of Object.entries(params)) assert.equal(cenas[i].params[chave], valor, `cena ${i} ${chave}`);
    });
  });

  test(`${tarefa}: a demonstracao dura o que o contrato pede e a cena final fica 3 s ou mais`, () => {
    const tl = modelo.linha(lerDemo());
    const segundos = tl.duracao / tl.formato.fps;

    assert.ok(segundos >= contrato.segundos[0] && segundos <= contrato.segundos[1], `${segundos} s`);
    assert.ok(tl.cenas.at(-1)!.duracao / tl.formato.fps >= 3);
  });

  for (const [tipo, parametro, resto] of contrato.obrigatorios) {
    test(`${tarefa} comp. 1: ${tipo} sem ${parametro} (ausente ou vazio) e erro que cita a cena e o parametro`, () => {
      for (const params of [resto, `${resto} ${parametro}=""`]) {
        const r = validarModelo(modelo, modelo.roteiro(`== cena_sem_campo ${tipo} | 3s | ${params}`));

        assert.equal(r.valido, false, params);
        assert.ok(r.erros.some((e) => e.includes('cena_sem_campo') && e.includes(`"${parametro}"`)), r.erros.join(' | '));
      }
    });
  }

  test(`${tarefa} comp. 7: o perfil aceita narracao`, () => {
    const [tipo, obrigatorios] = Object.entries(CENAS).find(([, p]) => p.length === 1)!;
    const texto = modelo.roteiro(`== a ${tipo} | 3s | ${obrigatorios[0]}="Oi"\nnarrador: Seu cliente pediu.`);

    assert.equal(interpretarRoteiro(texto).cenas[0].falas.length, 1);
    assert.deepEqual(validarModelo(modelo, texto, 'tts_kokoro').erros, []);
  });

  test(`${tarefa} musica: a faixa da demonstracao, se houver, e CC0 ou dominio publico com origem no indice`, () => {
    const faixa = interpretarRoteiro(lerDemo()).musica?.arquivo;
    if (!faixa) return;
    const { itens } = JSON.parse(readFileSync(path.join(REPOSITORIO, 'assets', 'indice.json'), 'utf-8'));
    const ficha = itens.find((i: any) => i.caminho_relativo === faixa);

    assert.ok(ficha, `${faixa} fora de assets/indice.json`);
    assert.match(ficha.licenca, /^(CC0|public domain|dom[ií]nio p[uú]blico)/i);
    assert.match(ficha.origem, /^https:\/\//);
  });
}
