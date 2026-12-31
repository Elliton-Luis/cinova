// T43 comp. 8: trocar as 2 cores do tema muda os desenhos e os textos, sem sobrar a cor antiga.
import './ambiente_isolado.ts';
import { MODELO } from './explicativo_de_teste.ts';
import { conferirTrocaDeCores } from './modelo_tela_de_teste.ts';

conferirTrocaDeCores(MODELO, 'T43', [[31, 90, 224], [255, 138, 61]], [
  'explica_mapa | 4s | desenhos="pessoa;celular;documento;loja;predio" estado=aceso titulo="Caminho"',
  'explica_mapa | 4s | desenhos="caminhao;dinheiro;calendario;ferramenta;caixa" estado=aceso titulo="Caminho"',
  'explica_pergunta | 4s | texto="E agora?" destaque="agora?" desenho=celular',
  'explica_etapa | 4s | desenhos="caixa;loja;caminhao" numero=2 titulo="Passo" texto="Apoio."',
  'explica_dado | 4s | valor="10" rotulo="Exemplo" fonte="Fonte de teste"',
  'explica_acao | 4s | marca="Loja" acao="Venha"',
], true);
