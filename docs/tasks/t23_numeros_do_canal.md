# T23: aprender com os números (ideia 16)

**Objetivo:** mostrar em que cena o público saiu.
**Depende de:** pelo menos um vídeo publicado e um arquivo real exportado do YouTube Studio. **Sem esse arquivo, a task não começa:** o formato dele ainda não foi visto.

## Onde cada peça vai
`engine/publicacao/numeros.ts` (pura), `projetos/<perfil>/<id>/numeros.json` e `cabine/cli_numeros.ts`.

## Comportamentos
1. `cli -- numeros <id> <arquivo.csv>` lê a curva de retenção e a liga às cenas do vídeo final.
2. Mostra, por cena: tempo, quem estava no começo, quem estava no fim e a diferença por segundo. As 3 maiores quedas vêm primeiro.
3. A queda dos primeiros 10 s aparece separada, porque existe em todo vídeo.
4. Se o projeto mudou depois do vídeo final, o comando avisa que as cenas podem não combinar.
5. Arquivo fora do formato: erro com a coluna que falta, sem gravar.
6. `cli -- numeros --comparar` junta os vídeos do perfil: tipo de cena, duração da cena e queda média. Com menos de 5 vídeos, diz `Poucos vídeos para concluir.`
7. Uma regra só muda no `REGRAS.md` com o OK do usuário.

## Nunca
- Nunca acessar a conta do YouTube nem pedir senha ou chave.
- Nunca pôr os números no Git.
- Nunca apresentar coincidência como causa.
