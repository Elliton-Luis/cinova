# T17: cena pessoal, silêncio e sons de ambiente (ideias 1 e 3)

**Objetivo:** um trecho íntimo dentro do vídeo, em que a mesma pintura volta com outra luz e a música para na hora certa.
**Fonte:** "seria a reflexão dentro desse novo video de filosofia"; "gostei das imagens, essa é a ideia" (2026-12-27).
**Referência:** o vídeo mudo feito em `out/`, só neste PC. **Não use esse vídeo como modelo.**
**Estado: cena pessoal parada.** O usuário viu o vídeo em 2026-12-28: "não gostei do video, achei mt abstrato, vou pensar num jeito melhor depois". Os comportamentos 1 a 6 e 10 esperam a ideia nova dele. Não proponha código para eles antes disso.

## Onde cada peça vai
- `perfis/ensaio_escuro/cenas/ensaio_memoria.tsx` e `luz_da_memoria.ts`; catálogo, registro e `REGRAS.md`.
- `engine/audio/mixagem.ts`: o silêncio da música. `engine/audio/sfx.py`: os sons.
- `engine/render/camadas_ass.ts`: as camadas somem nas cenas marcadas.

## Comportamentos
1. `ensaio_memoria` aceita `imagem`, `busca_imagem`, `foco`, `zoom`, `luz_da_cena`, `texto` (até 40), `lugar` (`centro` ou `baixo`) e `forca` (de 0.3 a 1: a opacidade do texto).
2. `luz_da_cena`: `quente`, `fresca`, `entardecer`, `fria`, `apagada` ou vazio (cores da obra). Outro valor gera aviso no `validar` e usa as cores da obra.
3. O texto fica em Gelasio itálico, sem rótulo, moldura, fio, crédito nem barra. A pintura não se move.
4. Duas cenas seguidas com a mesma imagem, `foco` e `zoom` e com `dissolve`: só a luz muda, sem salto da pintura.
5. O catálogo aceita `sem_sobreposicao: true`. Nessas cenas, o nome do canal e a linha de progresso somem. A legenda continua, sempre legível, também sobre pintura clara.
6. O `validar` avisa quando o `texto` traz palavra que a fala da cena não tem. Sem fala, não avisa.
7. `musica=silencio` em qualquer cena de qualquer perfil corta a música em 40 ms no começo dela. A música volta em 3 s na primeira cena sem esse parâmetro. Som de ambiente e voz não mudam.
8. Sons novos, feitos em código e em laço sem emenda audível: `vento_leve`, `agua_calma`, `chuva_leve`, `rua_distante`. Uso atual: `~ vento_leve 0 v0.15 dcena`.
9. Com voz, o som de ambiente mantém a margem fala×fundo mínima do `qualidade`.
10. Mudar a luz refaz só a cena que mudou.

## Nunca
- Nunca versionar a história pessoal nem um dado do lugar real.
- Nunca mudar o som ou a aparência de um projeto que não usa os parâmetros novos.

## Prova
O usuário ouve os quatro sons e aprova cada um antes do commit.
