// T43 comp. 5 e 8: letra legível sobre o botão e as faixas com a cor do cliente.
import './ambiente_isolado.ts';
import { MODELO } from './explicativo_de_teste.ts';
import { conferirLetraSobreCorDoCliente } from './modelo_tela_de_teste.ts';

const LISTA = 'desenhos="pessoa;celular;documento"';

conferirLetraSobreCorDoCliente(MODELO, 'T43', [
  'explica_pergunta | 5s | texto="Seu pedido chegou?" destaque="chegou?" desenho=celular',
  `explica_mapa | 5s | ${LISTA} estado=aceso titulo="O caminho" rotulos="Pedido;Conferência;Entrega"`,
  `explica_etapa | 5s | ${LISTA} numero=2 titulo="A equipe confere" texto="Nada segue com erro."`,
  'explica_dado | 5s | valor="48 h" rotulo="Tempo de exemplo" fonte="Fonte de teste"',
  'explica_acao | 5s | marca="Loja Modelo" acao="Faça o seu pedido" contato="Na rua de cima" aviso="Exemplo."',
]);
