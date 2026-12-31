# T56: `audio-reduzir`

**Objetivo:** montar um áudio curto só com o que pode ter algo bom, e o mapa de volta para o tempo original.
**Depende de:** T55.
**Onde:** `cabine/ferramentas/audio_reduzir.ts`, `engine/audio/bruto/reduzir.ts` e `engine/audio/bruto/mapa_de_tempo.ts` (puras).

## Entrada
`medida` (o caminho que `audio-medir` devolveu, obrigatório). `folga_s` (padrão 2, de 0 a 10). `antes_do_pico_s` (padrão 10, de 0 a 60).

## Comportamentos
1. Fica: toda voz com `folga_s` de cada lado, e todo pico com `antes_do_pico_s` antes e `folga_s` depois. Trechos que se tocam viram um. Nada passa do começo nem do fim do arquivo.
2. Sai: o resto. Nunca sai um trecho de 8 s ou menos: ele fica, para não picotar a conversa.
3. Grava `gravacoes/<id>/reduzido_<chave>.ogg`: Opus, mono, 16 kHz, 32 kbps. `<chave>` vem das opções. Entre dois trechos há 0,3 s de silêncio, para as palavras não grudarem.
4. Grava `gravacoes/<id>/mapa_<chave>.json`: lista de `{original_de, original_ate, reduzido_de, reduzido_ate}`.
5. `paraOriginal(t)` e `paraReduzido(t)` são inversas dentro dos trechos, com erro de até 0,01 s. Tempo no silêncio da emenda vai para a borda mais próxima. Tempo que saiu do áudio devolve `null` em `paraReduzido`.
6. `resultado`: `audio`, `mapa`, `original_s`, `reduzido_s`, `reducao_porcento` e `minutos_a_transcrever` (o reduzido, arredondado para cima em 0,1). Não mostra dinheiro: o preço muda, e a ferramenta não o conhece.
7. Se nada sai, o áudio inteiro vai para o arquivo reduzido, com o aviso `nada_a_tirar`.
8. Se nada fica: erro `nada_ficou`, com a sugestão de medir com `sensibilidade=alta`.
9. Se a medida é de outra versão ou o original mudou ou sumiu: erro `medida_velha`, com o comando que mede de novo.
10. A mesma entrada devolve o que já existe, com `"repetido": true`. Escrita em arquivo parcial, trocado no fim.
11. Sem rede. Nenhuma ferramenta desta task envia dado para fora.

## Prova
- Função pura: lista de trechos escrita à mão, com vizinhos que se tocam, começo e fim do arquivo, pico dentro da voz e buraco de 8,0 s e de 8,1 s.
- Áudio com bipes em tempos conhecidos: cada bipe achado no reduzido volta ao tempo original com erro de até 0,05 s.
- Fim a fim: `audio-medir` e `audio-reduzir` por linha de comando, com `--json`, usando só o que a primeira devolveu.
