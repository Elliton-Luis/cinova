// T11 comp. 13: o vídeo aprovado escrito só com cenas ensaio_*, com os recursos da referência.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';
import { METADADOS_CENAS } from '../perfis/catalogo_cenas.ts';

// Na ordem da referência: abertura, dueto, astrônomo, frase, comparação, melancolia, pergunta, gravura,
// busto, X nas esferas, Platão, detalhe, São Tomé, "Não.", cartas com dois detalhes e a marca.
const ROTEIRO = `
titulo: Filosofar
perfil: ensaio_escuro
legendas: false
musica: nenhuma
== abertura ensaio_imagem | 14s | imagem="originais/atenas.jpg" modo="cheia" foco="0.5,0.46" zoom="1.1" titulo="filosofar" texto="A importância de"
== dueto ensaio_dueto | 18s | esq_imagem="originais/prece.jpg" esq_texto="“Vocês creem sem base alguma.”" dir_imagem="originais/bomba.jpg" dir_texto="Religiosa da ciência." final_titulo="Ela só aceita." final_texto="Isso faz sentido?"
== astronomo ensaio_imagem | 6s | imagem="originais/astronomo.jpg" modo="cheia" foco="0.5,0.42" texto="Ninguém precisa julgar tudo sozinho." credito="Vermeer, O Astrônomo" entrada="direita"
== fe ensaio_frase | 7s | texto="Quando você aceita algo sem duvidar, o nome disso é fé." destaque="fé."
== comparacao ensaio_comparacao | 6s | esq_titulo="Fé" esq_texto="aceitar sem duvidar" dir_titulo="Ciência" dir_texto="o saber" carimbo="NÃO É CIÊNCIA" foco="esquerda"
== perdeu ensaio_imagem_texto | 6s | imagem="originais/melancolia.jpg" chapeu="HOJE EM DIA" titulo="se perdeu uma capacidade:" texto="filosofar"
== como ensaio_frase | 5s | texto="Como assim?"
== pensar ensaio_imagem | 6s | imagem="originais/flammarion.jpg" modo="cheia" titulo="Pensar" texto="mesmo sem saber se aquilo é verdade." entrada="circulo"
== fisica ensaio_imagem_texto | 12s | imagem="originais/busto.jpg" lado="direita" chapeu="UM EXEMPLO" titulo="A Física de Aristóteles" texto="physis: a natureza, em grego" entrada="sobe"
== esferas ensaio_imagem_texto | 14s | imagem="originais/esferas.jpg" titulo="A maior parte já foi descartada." marca="x" quando_marca="descartada" quando_marca_some="valor"
== platao ensaio_imagem_texto | 9s | imagem="originais/platao.jpg" chapeu="O QUE DÁ PARA APRENDER" titulo="O que Aristóteles pensava." entrada="direita"
== detalhe ensaio_imagem | 7s | imagem="originais/atenas.jpg" modo="cheia" foco="0.42,0.66" zoom="2.5" titulo="Organizar o raciocínio" texto="é algo muito perdido." credito="Rafael, A Escola de Atenas (detalhe)"
== tome ensaio_imagem | 5s | imagem="originais/tome.jpg" modo="cheia" foco="0.5,0.42" titulo="se tiverem certeza." texto="Só acreditam" credito="Caravaggio, São Tomé"
== nao ensaio_frase | 6s | texto="Mesmo que eu nunca tenha certeza, eu vou pensar sobre isso." resposta="Não."
== cartas ensaio_imagem | 5s | imagem="originais/cartas.jpg" modo="cheia" foco="0.5,0.4" titulo="Querem ganhar." texto="Não querem jogar."
== carta_um ensaio_imagem | 5s | imagem="originais/cartas.jpg" modo="cheia" foco="0.42,0.24" zoom="2.4"
== carta_dois ensaio_imagem | 5s | imagem="originais/cartas.jpg" modo="cheia" foco="0.87,0.76" zoom="2.5"
== fim ensaio_encerramento | 5s | imagem="originais/marca.png" titulo="Canal de Teste"
`;

test('T11 comp. 13: o roteiro do video aprovado passa na validacao, sem avisos', () => {
  const r = validarRoteiroContraPerfil(interpretarRoteiro(ROTEIRO), carregarPerfil('ensaio_escuro'), 'sem_voz');

  assert.deepEqual([r.erros, r.avisos], [[], []]);
});

test('T11 comp. 13: o catalogo apresenta cada parametro usado no roteiro aprovado', () => {
  // É o catálogo que o agente lê para escrever o roteiro. quando_ e tom valem por nome genérico.
  const faltam = interpretarRoteiro(ROTEIRO).cenas.flatMap((c) => {
    const texto = (METADADOS_CENAS[c.tipo]?.parametros ?? []).join('\n');
    return Object.keys(c.params)
      .filter((nome) => !nome.startsWith('quando_') && !new RegExp(`(?<![a-z_])${nome}(?![a-z_])`).test(texto))
      .map((nome) => `${c.tipo}: ${nome}`);
  });

  assert.deepEqual([...new Set(faltam)], []);
});
