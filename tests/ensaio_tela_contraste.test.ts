// T12 comp. 9: contraste do texto sobre obra clara.
import './ambiente_isolado.ts';
import { test } from 'node:test';
import { prepararAuditoria, PROPORCOES } from './auditoria_de_teste.ts';
import { CENAS, linhaDaCena } from './cenas_de_teste_t12.ts';
import { conferirContraste } from './contraste_de_teste.ts';

prepararAuditoria();

test('T12 comp. 9: contraste de 4,5 ou mais, sobre obra clara', async (t) => {
  const casos: [string, Record<string, string>][] = [
    ['cheia', { ...CENAS.ensaio_imagem, modo: 'cheia' }], ['frase sobre obra', { ...CENAS.ensaio_frase, imagem: 'claro.png' }],
    ['imagem_texto', CENAS.ensaio_imagem_texto], ['definicao', CENAS.ensaio_definicao],
  ];
  for (const [formato] of PROPORCOES) {
    for (const [nome, params] of casos) {
      const tipo = nome === 'cheia' ? 'ensaio_imagem' : `ensaio_${nome.split(' ')[0]}`;
      await t.test(`${formato} ${nome}`, () => conferirContraste(linhaDaCena(tipo, params), formato));
    }
  }
});
