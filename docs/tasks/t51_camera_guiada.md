# T51: câmera guiada e reta no `ensaio_vivo`

## Porquê (usuário, 2026-12-30)
"Tente deixar o movimento mais guiado, linear, menos flutuante."

## Causa, lida no código
- `cenas/camera.ts` passa os pontos por uma curva. A câmera faz arcos, passa do ponto e volta.
- Cada trecho entre dois pontos dura o mesmo tempo, seja curto ou longo. A velocidade muda sozinha no meio da cena.
- O limite da borda age a cada quadro. A câmera entorta quando encosta na borda da obra.
- No `chao_cai`, o recorte sobe e desce (`ALTURA_DO_FLUTUAR`).

## Comportamentos
1. Entre dois pontos, a câmera anda em linha reta na tela e em velocidade constante, do primeiro ao último quadro. Um ponto da obra que está parado no alvo do zoom não desvia para os lados.
2. A posição e o tamanho da janela visível andam juntos, na mesma proporção. O zoom não acelera nem freia aos olhos: ele cresce na mesma razão a cada quadro.
3. O limite da borda vale para os pontos do roteiro, antes do caminho. No meio do caminho, a câmera nunca corrige a rota e nunca mostra a borda.
4. Com 3 ou mais pontos, o tempo de cada trecho é proporcional ao caminho dele: a velocidade é uma só. Na mudança de direção, a passagem é suave, dura até 0,5 s e não passa do ponto.
5. A câmera não para antes do fim da cena, nem na pausa da voz.
6. O recorte do `chao_cai` não sobe nem desce. Ele fica firme, e só a câmera anda.
7. `vivo_troca` continua a receber o recorte no mesmo lugar em que a cena anterior acabou, sem salto. Isso pede a `camera` escrita nas duas cenas, como o `REGRAS.md` manda.
8. O tremor do impacto (12 quadros) continua.
9. O `REGRAS.md` diz: uma cena tem um movimento só, com 2 pontos, e a câmera vai do que a fala começa a dizer até o detalhe que ela cita. O terceiro ponto só entra quando a fala cita um segundo detalhe. Não aproxime e afaste na mesma cena.
10. O `validar` avisa a cena de `ensaio_vivo` em que o `zoom` sobe e depois desce, ou desce e depois sobe, mais de 5%. O aviso diz a cena e pede 2 pontos. Aviso nunca recusa.
11. Os exemplos do `REGRAS.md`, do catálogo e o `exemplo.txt` seguem a regra 9, sem aviso.

## Prova
Testes sem navegador para 1 a 5 e 10. Um trecho em vídeo de 10 s em `out/bastidores/t51/`, com o antes e o depois lado a lado.
