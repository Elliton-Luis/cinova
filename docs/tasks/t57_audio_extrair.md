# T57: `audio-extrair`

**Objetivo:** tirar o som de um vídeo ou áudio, num arquivo pequeno, pronto para transcrever.
**Depende de:** T54.
**Onde:** `cabine/ferramentas/audio_extrair.ts` (casca) e `engine/audio/bruto/` (`identidade.ts`, `ler_origem.ts`, `extrair.ts`). `DIR_GRAVACOES` fica em `engine/caminhos.ts`. A ferramenta entra na lista `FERRAMENTAS`.

## Entrada
`arquivo` (obrigatório). `de_s` e `ate_s` (número, mínimo 0, opcionais): só um trecho. Um só vale: falta `de_s`, é 0; falta `ate_s`, é o fim.

## Comportamentos
1. `<id>` são os 12 primeiros caracteres do SHA-1 do original, lido em fluxo.
2. Grava `gravacoes/<id>/som.ogg`: Opus, mono, 16 kHz, 32 kbps. Com trecho: `som_<de>_<ate>.ogg`, em milissegundos arredondados. O original não muda.
3. **Tempo:** o instante 0 do som é o instante 0 do vídeo, ou `de_s`. Onde não há áudio, há silêncio, até o fim do vídeo. Vale em `.mp4`, `.mkv` e `.ts`, e em buraco a partir de 0,05 s. Se o tempo dos pacotes de áudio voltar mais de 1 s (`.ts` emendado), `tempo_quebrado`: o som sairia incompleto. `como_corrigir` traz o comando que refaz o arquivo sem recodificar.
4. **Privacidade:** o som não leva título, autor, capítulo nem outro dado do original (`-map_metadata -1 -map_chapters -1 -vn`).
5. A mesma entrada gera os mesmos bytes (`bitexact`), porque a T58 reconhece o áudio pelo conteúdo.
6. Mais de uma faixa de áudio: mistura todas e avisa `varias_faixas`. A voz não perde volume por causa das outras faixas, e a soma não estoura (`normalize=0` e limitador).
7. `gravacoes/<id>/origem.json`: caminho absoluto, tamanho, duração, largura, altura e quadros por segundo do original. É regravado em toda chamada. Capa de música não é vídeo. Largura e altura já contam a rotação. Gravação sem duração declarada (`.mkv` interrompido, `.webm` do navegador): a duração é medida pela leitura dos pacotes.
8. `resultado`: `id`, `audio`, `duracao_s` (do som), `tamanho_mb`, `inicio_s` e `tem_video`. `proximo`: o comando de `audio-transcrever`, com o caminho entre aspas.
9. A mesma entrada devolve o que existe, com `"repetido": true`. A escrita usa arquivo parcial com o PID no nome, trocado no fim.
10. Erros: `sem_som`, `arquivo_invalido` (o FFmpeg não abre, duração 0, ou lista de outros arquivos: `hls` e `concat`) e `trecho_invalido` (`ate_s` ≤ `de_s`, `de_s` ≥ duração, ou `ate_s` acima da duração em mais de 0,05 s).
11. `/gravacoes/` entra no `.gitignore` antes de tudo. `gravacoes` entra em `EscopoLimpeza` e em `alvosEscopo`. A lista padrão de `limpar` não muda. Esse escopo só apaga pastas `<id>` com `origem.json`, e nelas só o que as ferramentas gravam. Um vídeo que o usuário pôs em `gravacoes/` nunca é apagado.
12. Sem rede. Informa o progresso pelo FFmpeg: 1 h de áudio leva de 1 a 2 min.

## Reaproveitar
`executarProcesso` (`engine/ambiente/processos.ts`), `trocarPorRenomeacao` e `repetirSeOcupado` (`engine/midia/trava_de_arquivo.ts`), `medirDuracaoAudio` (`engine/render/medicoes_de_midia.ts`; ela devolve 0 na falha).

## Prova
- Vídeos pequenos montados no teste, com bipe em tempo conhecido: inteiro, em trecho, e com o áudio que começa 2 s depois do vídeo. Erro de até 0,05 s.
- Original com título secreto: o texto não está no som. Duas extrações: mesmos bytes. Duas faixas: os dois bipes aparecem.
- De ponta a ponta pelo `cli`, com `--json`.
