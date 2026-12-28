# T19: áudio bruto por comando (ideia 11)

**Objetivo:** da gravação de improviso até a voz limpa, com o usuário aprovando cada corte.
**Fonte:** "os cortes estão muito bons, a voz youtube ficou muito boa"; "aumente um pouco a tolerancia antes do corte exceto se tiver um som imediatamente antes" (2026-12-27).
**Porquê extra:** a transcrição dá o tempo real de cada palavra, e a legenda deixa de depender de estimativa.

## Decisão que falta
Qual serviço transcreve. Recomendação: ElevenLabs, porque foi o que o usuário testou, com a NVIDIA como segunda opção. **O áudio sai do PC nos dois casos.**

## Onde cada peça vai
- `gravacoes/<data_nome>/`, com `gravacoes/` no `.gitignore` antes do primeiro arquivo: `original.*`, `transcricao.json`, `cortes.md`, `cortado.wav`, `voz.wav`, `palavras.json`.
- `engine/audio/bruto/`: `transcrever.ts`, `propor_cortes.ts` (pura), `cortar.py`, `tratar.ts`. `cabine/cli_audio.ts`: os comandos.

## Comportamentos
1. `cli -- audio novo <arquivo>` copia a gravação e a transcreve. Antes do envio, mostra o serviço, a duração e o tamanho. Só envia com `--enviar`.
2. Sem chave: erro com o nome da variável, sem o valor. Chave recusada: tenta a próxima. Todas recusadas: erro, e a cópia continua guardada.
3. Transcrição pronta nunca é pedida de novo para o mesmo arquivo (compara por SHA-1).
4. `cortes.md` traz uma linha por corte: `- [x] 3 | 15,40–15,58 | recomeço | "o que que as"`. Motivos: `hesitação`, `repetição`, `recomeço`, `palavra interrompida`, `pedido na fala` (o autor diz "apaga isso", "errei", "de novo").
5. Vem marcado o que é claro. Vem desmarcado o que muda o sentido ou o que tem baixa certeza. **Repetição com intenção** ("algum dia, algum dia") vem desmarcada.
6. `cli -- audio cortar <id>` aplica só as linhas marcadas. Linha mal escrita para o comando com o número dela, sem gerar áudio.
7. **Borda do corte:** até 0,28 s de folga depois da palavra que fica e 0,20 s antes da próxima, só enquanto o som está abaixo de -45 dB. Com som ao lado, corta no ponto mais baixo entre as palavras.
8. Hesitação grudada na voz (borda acima de -38 dB) fica, e o relatório diz qual.
9. Emenda com cruzamento de 20 ms. **A pausa do autor fica inteira por padrão** ("é no silencio que mora o controle do invididuo", 2026-12-28). `--encurtar-pausas` liga o ritmo rápido: 0,8 s depois de `.`, `?` ou `!` e 0,5 s no resto. O silêncio que sobra em volta de um erro cortado não é pausa do autor: fica no máximo 0,8 s.
10. `cli -- audio tratar <id>` aplica o perfil `youtube` do Veludo depois dos cortes. Resultado: -16 LUFS e pico até -1,5 dBTP.
11. `criar --gravacao=<id>` cria o projeto com `voz.wav`, e os tempos de `palavras.json` valem no lugar do alinhamento. Palavra do roteiro que não está na gravação recebe o tempo entre as vizinhas.
12. Relatório final: tempo antes e depois, cortes feitos e pausas reduzidas.

## Nunca
- Nunca mudar nem apagar o arquivo original.
- Nunca cortar sem a linha marcada em `cortes.md`.
- Nunca mostrar a chave, nem em erro.
- Nunca pôr gravação ou transcrição no Git.

## Corridas em par
`cortar` duas vezes ao mesmo tempo: a segunda recusa com `Já há um corte em andamento.`

## Segurança
Envia dado pessoal (voz) para fora: passa pelo revisor de segurança.
