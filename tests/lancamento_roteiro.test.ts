// T44: perfil, demonstração, textos exatos, obrigatórios, listas e o que ela nunca diz. Sem navegador.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MODELO } from './lancamento_de_teste.ts';
import { lerExemplo, testarRoteiroDoModelo, textosEscritos, validarModelo } from './modelo_roteiro_de_teste.ts';

const ITENS = '09:00 Ana|Corte;10:30 Bruno|Barba;14:00 Carla|Escova';

testarRoteiroDoModelo(MODELO, {
  tarefa: 'T44',
  cenas: {
    lanca_gancho: ['texto'],
    lanca_tela: ['produto', 'titulo'],
    lanca_acao: ['campo', 'digitado', 'titulo'],
    lanca_resultado: ['titulo'],
    lanca_final: ['chamada', 'marca'],
  },
  tema: { fundo: '#0F1115', texto: '#F5F5F2', destaque: '#C8F04B', destaque_secundario: '#FF6B4A' },
  fontes: { fonte_titulo: /Archivo/, fonte_corpo: /Inter/ },
  esperadas: [
    ['lanca_gancho', { texto: 'Agenda cheia. / Cabeça leve.', destaque: 'Cabeça leve.' }],
    ['lanca_tela', { produto: 'Agenda do Dia', titulo: 'Tudo num lugar só.', itens: ITENS }],
    ['lanca_acao', { titulo: 'Marque em segundos.', campo: 'Nome do cliente', digitado: 'Diego', botao: 'Confirmar' }],
    ['lanca_resultado', {
      titulo: 'O cliente recebe o aviso.', itens: ITENS, novo: '16:00 Diego|Corte', aviso_na_tela: 'Horário confirmado',
    }],
    ['lanca_final', {
      marca: 'Agenda do Dia', chamada: 'Comece hoje', apoio: 'O seu dia, em ordem.',
      aviso: 'Produto fictício. Vídeo de demonstração.',
    }],
  ],
  segundos: [20, 28],
  obrigatorios: [
    ['lanca_gancho', 'texto', 'destaque="x"'],
    ['lanca_tela', 'produto', 'titulo="Oi"'],
    ['lanca_tela', 'titulo', 'produto="Loja"'],
    ['lanca_acao', 'titulo', 'campo="Nome" digitado="Ana"'],
    ['lanca_acao', 'campo', 'titulo="Oi" digitado="Ana"'],
    ['lanca_acao', 'digitado', 'titulo="Oi" campo="Nome"'],
    ['lanca_resultado', 'titulo', 'novo="x|y"'],
    ['lanca_final', 'marca', 'chamada="Ligue"'],
    ['lanca_final', 'chamada', 'marca="Loja"'],
  ],
  marcaDaDemo: 'Agenda do Dia',
});

const tela = (itens: string) =>
  validarModelo(MODELO, MODELO.roteiro(`== cena_da_lista lanca_tela | 3s | produto="Loja" titulo="Oi" itens="${itens}"`));

test('T44: itens com menos de 2 e erro que cita a cena e o parametro; 2 bastam', () => {
  const um = tela('09:00 Ana|Corte');

  assert.equal(um.valido, false);
  assert.ok(um.erros.some((e) => e.includes('cena_da_lista') && e.includes('"itens"')), um.erros.join(' | '));
  assert.deepEqual(tela('Ana;Bruno').erros, []);
});

test('T44: item sem "|" e lista acima de 5 nao sao erro', () => {
  assert.deepEqual(tela('a;b;c;d;e;f;g').erros, []);
});

test('T44 nunca: a demonstracao e o exemplo nao trazem preco, porcentagem, telefone ou depoimento', () => {
  for (const texto of [MODELO.lerDemo(), lerExemplo(MODELO)]) {
    assert.doesNotMatch(textosEscritos(texto), /%|R\$|por\s?cento|depoimento|\b0800\b|\d{4}-\d{4}/i);
  }
});
