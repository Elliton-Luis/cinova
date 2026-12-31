// T43: o roteiro de demonstração do explicativo e a linha do tempo dele. Não abre navegador.
import { criarModelo } from './modelo_de_teste.ts';

export const MODELO = criarModelo('explicativo', 'explicativo/do_pedido_a_entrega.txt', '16:9');
export const { perfil: PERFIL, DEMO, lerDemo, roteiro: roteiroExplicativo, linha: linhaDoExplicativo, mudo: explicativoMudo } = MODELO;
export const DESENHOS = ['pessoa', 'celular', 'documento', 'loja', 'predio', 'caminhao', 'dinheiro', 'calendario', 'ferramenta', 'caixa',
  'consulta', 'mensagem', 'escudo', 'grafico']; // os 4 últimos são da T46
