# T30: alinhamento de fala longa

**Objetivo:** alinhar uma fala de vários minutos sem estourar a memória e sem parecer travado.
**Porquê:** na prova do guia, uma voz de 2 min 50 s passou de 4 min e de 3,3 GB, sem nenhuma mensagem. Um agente pensa que travou e desiste.

## Onde
`engine/audio/alinhar.py`, função `modo_unico`. O `modo_clipes` não muda.

## Comportamentos
1. O áudio passa pelo modelo em janelas de 30 s, com 2 s de sobra de cada lado. A sobra é descartada, e as janelas são coladas. O alinhamento continua único, sobre o áudio inteiro.
2. Áudio de até 34 s passa inteiro, como hoje.
3. Os tempos ficam a até 0,06 s dos tempos de hoje em pelo menos 98% das palavras. Não há palavra perdida nem repetida na emenda.
4. O número de quadros colados bate com o do áudio inteiro, com diferença de no máximo 1.
5. O terminal mostra o começo e cada janela: `Alinhando a fala: 60 de 170 s`. A mensagem chega na hora, também quando o comando roda pela linha de comando do projeto.
6. Se uma janela falha, o arquivo inteiro cai na estimativa de hoje, com um aviso no terminal que diz `tempo estimado`.

## Nunca
- Nunca enviar o áudio para fora do computador.
- Nunca pacote novo.

## Prova
A voz de 2 min 50 s: tempo total e memória máxima, antes e depois.
