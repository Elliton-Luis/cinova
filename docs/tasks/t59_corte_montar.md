# T59: `corte-montar`

**Objetivo:** transformar um trecho de vídeo e as palavras dele num vídeo em pé, pronto para publicar.
**Depende de:** T54, T57 e T58.
**Onde:** `cabine/ferramentas/corte_montar.ts` (casca), `cabine/ferramentas/estilo_do_corte.ts` (cores, fonte, tamanhos e posições, que a `engine/` recebe) e `engine/corte/`. Puras: `trechos_que_ficam.ts`, `grupos_de_palavras.ts`, `legenda_do_corte.ts`, `cortar_som.ts`. Com o FFmpeg: `montar.ts`.
**Referência visual:** o protótipo em `out/bastidores/live_prototipo/` (`prototipo.py`, `mascara.py`, `m.png`).

## Entrada
- `palavras` (obrigatório): só `gravacoes/<id>/palavras_<12 hex>.json`, pelo caminho real. Outro: `palavras_invalidas`. O vídeo vem do `origem.json` da mesma pasta.
- `titulo` (obrigatório): até 40 letras. Um `|` marca a quebra de linha e não conta. Mais de um: `valor_invalido`.
- `de_s` e `ate_s` (opcionais): no tempo do original.
- `mascara` (arquivo, opcional).

## O que fica
1. **Trecho:** sem `de_s` ou `ate_s`, vale da primeira à última palavra ou riso, com 0,2 s de margem. Uma palavra entra se o meio dela está no trecho. Fora do original, ou com mais de 180 s de saída: `trecho_invalido`. Saída fora de 15 a 60 s: aviso `duracao`.
2. **Silêncio:** intervalo de mais de 0,5 s sem palavra, sem riso e sem pico vira 0,2 s. Logo antes de um riso ou pico, até 0,8 s.
3. **Pico:** 0,5 s ou mais com volume 6 dB acima da mediana das janelas com palavra. Riso e pico nunca saem: grito sem palavra e barulho do jogo ficam.
4. A lista de trechos está em quadros de 30 por segundo. Imagem, som e legenda saem dela. Diferença entre imagem e som: até 1 quadro.

## Como corta
5. **Imagem:** uma entrada só, com `-ss` e `-t` no trecho e o tempo contado do zero do arquivo. `fps=30`, último quadro repetido se faltar, `select` por número de quadro e `setpts=N/30/TB`. A soma do `select` é uma árvore com parênteses: a soma simples falha com mais de 100 trechos. Não usa `-/filter_complex`, que o FFmpeg 6 não tem.
6. **Som:** o FFmpeg extrai o trecho em PCM de 48 kHz, com o filtro da T57 (o mesmo zero e a mesma mistura de faixas). Uma função pura corta por amostras, 1.600 por quadro, com 10 ms de entrada e saída em cada emenda. O WAV vira a segunda entrada. O som também é lido a partir de perto do trecho, com folga: um corte no fim de uma live de 3 h não lê as 3 h.
   - **Aceito:** MPEG-TS, e o que não é MP4, MOV, MKV ou FLV, é lido desde o começo: a busca nele cai no quadro-chave seguinte.

## O que aparece
7. **Vídeo:** 1080×1920, 30 quadros por segundo. O original cabe inteiro na tela, sobre ele mesmo desfocado e mais escuro. Vale para qualquer proporção, e respeita rotação e proporção do pixel. No processador, o corte usa `libx264 -preset veryfast -crf 19`: são muitos cortes, e o `slow` leva cerca de 3 vezes mais. O vídeo final dos perfis não muda.
8. **Camadas:** fundo, vídeo, máscara, título e legenda.
9. **Título:** centro em y=400, em uma ou duas linhas, inteiro do primeiro ao último quadro. Sem `|` e com mais de 20 letras, quebra no espaço mais perto do meio.
10. **Legenda:** centro em y=1410, uma linha, um grupo por vez. Grupo de 1 a 4 palavras, com até 16 letras quando possível. Quebra em pontuação final, troca de pessoa e intervalo maior que 0,5 s. A palavra falada cresce até 116% e ganha a cor da pessoa; as outras ficam brancas. Um grupo acaba 0,4 s depois da última palavra dele, ou quando o seguinte começa, o que vier antes. Palavra com duração zero, que a transcrição às vezes devolve, acende por no mínimo 2 quadros.
11. **Tamanho da letra:** o menor entre o do estilo e 960 / (0,45 × letras da linha), contando os 116% na legenda. Título abaixo de 80 px: `titulo_longo`.
12. **Cores:** pessoas 1 a 4, na ordem em que falam no corte. As outras e `null`: branco com destaque amarelo. Contorno escuro em tudo.
13. Texto com `{`, `}`, `\` ou quebra de linha não vira comando. Emoji sai do título e da legenda.
14. **Máscara:** PNG de 1080×1920 com transparência, fixo, com a identificação do canal. Aberto só como PNG local (`-f png_pipe`). Aceita paleta. Outro formato ou tamanho: `mascara_invalida`. Fica em `marcas/`, que entra no `.gitignore`. Sem `mascara`, vale `marcas/padrao.png`; se ele não existe, aviso `sem_mascara`. `limpar` não apaga `marcas/`.
15. **Volume:** voz original, `loudnorm` em duas passadas, -14 LUFS e pico até -1 dBTP, 48 kHz. Fora de ±1 LUFS ou acima do pico no MP4: aviso `volume`. Sem música.

## Saída
16. Grava `output/cortes_de_live/<data local>_<titulo>/video.mp4`. O nome usa só `[a-z0-9_]`, e nome ocupado ganha número. Parcial trocado no fim. Intermediários em pasta temporária, apagada no fim, com ou sem erro. O MP4 não leva dado do original.
17. `resultado`: `video`, `duracao_s`, `cortado_s`, `pessoas`, `lufs`, `pico_dbtp`. Aviso fixo: `Ninguém assistiu a este vídeo.` Progresso pelo FFmpeg. FFmpeg parado, sem avançar por 120 s, é encerrado com erro claro, e a pasta temporária é apagada. O tempo total não tem limite.
18. Erros: `original_sumiu` (ausente ou com outro tamanho), `sem_palavras`, `sem_imagem`, `video_hdr` (`smpte2084` ou `arib-std-b67`).
19. O `AGENTS.md` ganha uma linha sobre `output/cortes_de_live/`: `limpar` com `projetos_e_outputs` apaga essa pasta.

## Reaproveitar
`lerOrigem`, `SO_ARQUIVOS_LOCAIS` (`engine/audio/bruto/ler_origem.ts`); o filtro de `extrair.ts`, com a taxa por parâmetro; `corAss`, `tempoAss`, `escaparAss` (`engine/audio/legendas_ass.ts`); `executarProcesso` (`engine/ambiente/processos.ts`); codificador e plano B (`engine/ambiente/video.ts`); marcas BT.709 (`engine/render/composicao_mp4.ts`); `nomearTemporario`, `trocarVideoAnterior` (`engine/render/troca_do_video.ts`); `medirAudioEbur128` (`engine/render/medicoes_de_midia.ts`); `slugificar` (`engine/ciclo/orquestrador.ts`, mover e exportar). O FFmpeg roda na pasta temporária, com a fonte copiada para lá: o filtro `ass` não aceita `C:\`.

## Prova
- Funções puras com listas escritas à mão, inclusive 150 trechos.
- Vídeo com clarão e bipe juntos em três pontos, também em taxa variável e em `.ts`: depois do corte continuam juntos, com até 1 quadro de diferença, e a palavra acende no mesmo quadro.
- Grito sem palavra e riso no fim continuam no vídeo.
- Um quadro com legenda, um só com o título e um com a máscara, em vídeo deitado, quadrado e em pé.
- Palavra enorme e título de 40 letras dentro da margem de 60 px.
- LUFS, pico, tamanho, quadros por segundo e falta de metadados no MP4.
