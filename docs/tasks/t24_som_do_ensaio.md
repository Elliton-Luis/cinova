# T24: música audível e efeitos no ensaio

**Objetivo:** o vídeo que o Gemini monta sai com a música e os efeitos que o usuário aprovou, sem ajuste à mão.
**Fonte (2026-12-28):** "a musica tá baixa, isso quando tem"; "adicione mais efeitos, vc adicionou pouquissimos"; "vamos evitar o exagero, coloque alguns aqui e ali em partes importantes ou mais bonitas"; "sim os dois ficaram bons"; "evite colocar sons demais e poluir e sons altos também é bom evitar".
**Referência aprovada:** `out/bastidores/sons/video_com_sons_v2.mp4`, feito por `out/bastidores/sons/montar2.py` (só neste PC).

## O que acontece hoje
- A música some na fala: com o `volume` da tabela do `REGRAS.md` (0.40), a faixa de teste fica a -48 LUFS sob a voz. O compressor da `mixagem.ts` (limite 0.015, razão 10) abaixa quase tudo.
- Só aumentar o `volume` não resolve: a música salta nas pausas da fala.
- O perfil só tem um efeito automático: `whoosh_grave` a 0.14 em `ensaio_imagem`. O `REGRAS.md` não fala de efeitos.
- O som do roteiro (`~`) só aceita segundos desde o começo da cena, não a palavra da fala.

## Onde cada peça vai
- `engine/contratos.ts` e `engine/audio/mixagem.ts`: o bloco `mixagem` do perfil. `engine/audio/timeline.ts`: o instante dos sons.
- `engine/roteiro/parser.ts` e `validar.ts`: o som preso à palavra. Reaproveite `engine/roteiro/tempo_dos_elementos.ts`.
- `perfis/ensaio_escuro/perfil.json` e `REGRAS.md`: os valores e as instruções.

- `perfis/catalogo_cenas.ts`: cada cena do ensaio com som automático ganha `instantes_dos_elementos`.

## Decisões
- **O instante tem uma fonte só.** Hoje cada `.tsx` calcula quando o elemento entra. Mova esse cálculo para um `.ts` puro em `perfis/ensaio_escuro/cenas/`. A cena e o catálogo usam a mesma função. A aparência não muda em nenhum quadro. A ligação entre parâmetro e instante, que só serve ao som, fica fora de `cenas/`, em `perfis/ensaio_escuro/instantes_dos_elementos.ts`: mudar o som não refaz a imagem.
- **Assinatura:** `instantes_dos_elementos(params, palavras, { duracao, fps })` devolve `Record<string, number>`: nome do parâmetro e quadro contado do começo da cena. Parâmetro ausente não aparece no resultado. A engine lê a função pelo catálogo, sem conhecer o perfil.
- **`foley_padrao`:** a regra ganha `com` (nome do parâmetro), `valor` (opcional: só com esse valor, como `circulo`), `prioridade` (número, maior ganha) e `intervalo_min_s` no bloco `mixagem`. Regra sem `com` funciona como hoje.
- **Volume dos sons:** o `perfil.json` traz `volume` fixo por regra, já medido para dar o nível do comportamento 13.

## Reaproveitar
`quadroMandado`, `listarPalavrasDaCena` e `calcularEntradaDosElementos` (`engine/roteiro/tempo_dos_elementos.ts`); `sonsDaCena` (`engine/audio/timeline.ts`); as medições de LUFS de `engine/render/`.

## Comportamentos
1. O perfil aceita `mixagem`, opcional: `musica_abaixo_da_voz_db`, `musica_reducao_razao`, `musica_reducao_limite`, `efeito_pico_max_dbfs`. Sem o bloco, o som sai igual ao de hoje.
2. Com o bloco e sem `volume` no roteiro, a engine mede a faixa e calcula o volume. No ensaio, a música fica 18 dB abaixo da voz (era 15 até 2026-12-28; o usuário pediu menos) durante a fala, com tolerância de 2 dB.
3. Com `volume` no roteiro, vale o valor do roteiro.
4. Na pausa da fala, a música sobe no máximo 6 dB em relação ao trecho com fala.
5. A música toca do começo ao fim. Faixa mais curta que o vídeo repete com cruzamento de 4 s, sem emenda seca. Em faixa menor que 12 s, o cruzamento é um terço da faixa.
6. Em vídeo sem voz e sem `volume`, a música fica a -20 LUFS.
7. `~ carimbo_borracha quando="ciência"` toca quando a palavra é dita. `quando="ciência#2"` usa a segunda vez, como nos outros elementos.
8. Palavra que a fala da cena não tem: o `validar` avisa, e o som toca no começo da cena.
9. O `foley_padrao` aceita `com`, o nome de um parâmetro da cena. O som só toca se a cena usa o parâmetro, e no instante em que o elemento aparece na tela.
10. Sons automáticos do ensaio: `risco` com `caneta_papel`; `carimbo` com `carimbo_borracha`; `termo` com `caneta_papel`; `resposta` com `impacto`; `entrada=circulo` com `whoosh_grave`; `entrada=direita` com `papel_deslizando`; imagem emoldurada com `papel_pousando` (não vale para `modo=cheia`, fundo do `ensaio_frase` nem as imagens do dueto); segunda imagem do dueto com `whoosh`; `ensaio_encerramento` com `sino`.
11. Cena com `~` no roteiro usa só os sons do roteiro. `sons=nenhum` na cena desliga os automáticos dela.
12. Entre dois sons automáticos há pelo menos 2 s, também entre cenas vizinhas. No conflito, fica o de maior prioridade: `resposta`, `carimbo`, `risco`, `ensaio_encerramento`, `entrada=circulo` e depois os outros. Com prioridade igual, fica o que toca antes. Um som automático a menos de 2 s de um som do roteiro (`~`) não toca.
13. O volume dos sons do ensaio segue a versão aprovada: de -27 a -20 LUFS no momento mais alto, com pico até -9 dBFS. A versão aprovada é o teto: nenhum som automático passa dela. Som do roteiro acima do teto é abaixado até ele: o teto é -20 LUFS no momento mais alto e -9 dBFS de pico, o que vier primeiro.
14. O relatório de `qualidade` mostra quantos efeitos o vídeo tem e quantos dB a música fica abaixo da voz.
15. O `validar` do ensaio avisa com mais de 11 efeitos por minuto (a quantidade aprovada). Poucos efeitos não geram aviso. Sem o áudio, a duração vem da duração da cena ou de 2,4 palavras por segundo.

## Instruções do Gemini (`REGRAS.md`)
- Troque a conta de volume e a tabela por uma linha: `musica: arquivo="..."`, sem `volume`.
- Explique em até 12 linhas: os sons automáticos, o `~` com `quando` e a regra "som só no que a imagem mostra ou na frase mais forte; na dúvida, sem som".
- Mostre um exemplo de tensão: `relogio` baixo antes de uma resposta, que para na resposta.

## Nunca
- Nunca mudar o som dos outros perfis.
- Nunca pôr `if (perfil === ...)` na `engine/`.
- Nunca deixar um efeito mais alto que a voz.

## Prova
Refaça o áudio do vídeo de teste só com o roteiro. O usuário compara com a referência aprovada antes do commit.

## Cuidados
- Projeto já mixado refaz o áudio quando o bloco `mixagem`, o `foley_padrao` ou os sons do roteiro mudam. A imagem não é refeita.
- Roteiro antigo do ensaio com `volume` continua válido. O `exemplo.txt` do perfil perde o `volume`; o `exemplo.mp4` não é refeito nesta task.
- `sons=nenhum` muda só o áudio: a imagem da cena não é refeita.
- Vídeo de áudio externo e vídeo com fala por clipes seguem as mesmas regras.
- **Fora desta task:** voz por clipes com cerca de 150 falas ou mais esbarra no limite de 32.767 caracteres da linha de comando do Windows. O limite é anterior a esta task e não atinge o áudio externo.
