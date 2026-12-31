# T48: perfil `ensaio_vivo` e a pausa contemplativa

**Objetivo:** guardar como modelo reproduzível o estilo que o usuário aprovou em 2026-12-30 ("perfeito, salve o modelo").
**Porquê (usuário):** o modelo antigo recebeu a crítica "parece mais um slide do que um vídeo". Sobre o primeiro teste: "abriu um pouco mão da didática pela beleza". Sobre o ritmo: "algumas partes podem ter pausas contemplativas [...] 2s só para ter aquele respiro em momentos marcantes".
**Referência aprovada:** uma pasta local, fora do Git. Leia `index.tsx` (animação), `recorte.py` e `camadas.py` (recortes), `folha_de_quadros.jpg` e `referencia_aprovada_2026-12-30.mp4`. É a régua visual. O código dela tem valores fixos: aproveite as contas, não a estrutura.

## A ideia
**A pintura faz o que a fala diz, e o texto ensina por cima.** A obra ocupa a tela toda, sem moldura e sem cartão. A câmera anda o tempo todo. Algo acontece dentro do quadro: quebra, cai, acende ou troca de mundo.

## Decisões
- Perfil novo em `perfis/ensaio_vivo/`. O `ensaio_escuro` não muda.
- Tema, fontes, legenda, nome do canal e linha de progresso: iguais aos do `ensaio_escuro`. `filme_antigo` vale 0,35 e não há moldura.
- Transição padrão do perfil: `dissolve`.
- `cenas_permitidas`: as 3 novas e também `ensaio_comparacao`, `ensaio_linha_tempo`, `ensaio_mapa`, `ensaio_frase` e `ensaio_encerramento`.
- A pausa é da engine e vale para todo perfil, sem `if` de perfil.

## Reaproveitar
`perfis/_base/` (params, enquadramento, fonte_pronta), `ensaio_escuro/cenas/` (texto, claridade, tempos das cenas, `quando_*`), foley de `assets/sons/`, `parametros_obrigatorios` do catálogo, `marcarRepeticoes`, `gerar-exemplo`.

## Onde cada peça vai
- `perfis/ensaio_vivo/`: `perfil.json`, `REGRAS.md`, `catalogo.ts`, `exemplo.txt`, `exemplo.mp4` (até 1,5 MB), `corte_do_exemplo.json`, `exemplo_midia/` e `cenas/`.
- Pausa: `engine/roteiro/parser.ts`, `validar.ts`, `engine/contratos.ts` e `engine/audio/`.
- Recorte: `cabine/recortar.py`, chamado por `npm run -s cli -- recortar`. OpenCV entra em `requirements.txt`.

## As cenas (obrigatórios em negrito)
Posições são frações da imagem, de 0 a 1.
1. `vivo_quadro`: **`imagem`**, `camera`, `chapeu`, `titulo`, `destaque`, `risco`, `lado` (`esquerda` ou `baixo`; padrão `baixo`), `efeito` (`nenhum`, `quebra` ou `chao_cai`; padrão `nenhum`), `area`, `recorte`, `fundo_limpo`, `brilho`, `credito`.
   - `camera="x,y,zoom;x,y,zoom"`: de 2 a 5 pontos, percorridos do começo ao fim da cena, pausa incluída.
   - `efeito=quebra`: a parte da imagem dentro de `area="x,y;x,y;..."` racha e cai em cacos sobre `fundo_limpo`. `brilho=true` acende os traços claros da área antes da quebra.
   - `efeito=chao_cai`: tudo abaixo de `area="y"` cai em cacos, o céu apaga e só o `recorte` fica, flutuando no escuro.
2. `vivo_definicao`: **`imagem`**, **`termo`**, **`significado`**, `origem`, `chapeu` (padrão "Definição"), `camera`. O texto fica à esquerda, e a obra continua viva à direita.
3. `vivo_troca`: **`imagem`**, **`recorte`**, `aureola="x,y,raio"`, `titulo`, `destaque`, `titulo_final`, `camera`. O recorte da cena anterior continua no mesmo lugar da tela, e o mundo novo acende atrás dele. A auréola se desenha em volta do ponto pedido e gira.

Os momentos aceitam `quando_efeito`, `quando_titulo`, `quando_risco`, `quando_termo`, `quando_aureola` e `quando_titulo_final`, com a mesma regra de `quando_*` do `ensaio_escuro`. Com `risco`, o traço vermelho sai junto com o efeito, se `quando_risco` faltar.

## Comportamentos
1. `pausa=<segundos>` no cabeçalho de qualquer cena, de 0,5 a 4, acrescenta esse tempo depois da fala da cena. Fora da faixa ou sem número: erro que cita a cena e a faixa.
2. Com áudio único, a voz é cortada no silêncio entre a última palavra da cena e a primeira da seguinte. Nenhuma palavra perde som, muda de velocidade ou se repete. As falas, as palavras, as cenas, as legendas, os sons e o `.srt` seguintes andam o mesmo tempo.
3. Com voz por fala (TTS), a pausa vem depois da última fala. Sem fala, ela soma à duração da cena.
4. Na pausa, a cena continua em movimento, e a legenda some até 0,4 s depois da última palavra.
5. Na pausa, a música fica de 4 a 10 dB abaixo do volume médio da voz. Ela sobe e desce em até 0,5 s, sem degrau.
6. Sem `pausa`, a timeline e o áudio de todo roteiro que já existe saem iguais aos de hoje. Exceção: o roteiro com `nome=valor` antes do segundo `|` agora dá erro (item 25). Antes, esse campo se perdia sem aviso.
7. `validar` avisa, sem recusar, quando há mais de 1 pausa a cada 7 s de vídeo ou quando a pausa passa de 2,5 s.
8. `camera` ausente: aproximação lenta. A câmera nunca mostra a borda da imagem, salvo no lado esquerdo com `lado=esquerda`, onde a obra se dissolve no preto.
9. Título de até 40 caracteres e `significado` de até 90 cabem sem corte, sem encostar na legenda e com contraste de 4,5:1. O título some antes da troca de cena: nenhum texto aparece sobre a cena seguinte.
10. Quando o título grande repete a fala, a legenda desse trecho some. A regra compara as palavras, não o texto exato.
11. Os cacos usam `random(seed)`. O mesmo quadro sai igual em 2 desenhos.
12. `efeito` sem a `area`, ou `quebra` sem `fundo_limpo`, ou `chao_cai` sem `recorte`: erro do `validar` que cita a cena e o que falta. Arquivo ausente segue a regra atual de mídia.
13. `cli -- recortar <imagem> --figura="x,y;x,y;..." [--figura=...] --saida=<nome>` grava em `assets/imagens/` o recorte com transparência (`<nome>_recorte.png`) e o fundo sem a figura (`<nome>_fundo.jpg`), do tamanho da imagem original e com a origem da obra copiada no índice. Termina em até 60 s com imagem de 1920 px. Contorno com menos de 3 pontos ou fora da imagem: erro claro, sem gravar nada.
14. Foley: `impacto` e `livro_pousando` na quebra, `impacto` e `whoosh_grave` no chão que cai, `riser_suave` antes do efeito e na troca, `sino` na auréola.
15. As 3 cenas funcionam em 16:9 e 9:16. Em 9:16, `lado=esquerda` vira texto em cima.

## REGRAS.md (é o que faz outra IA acertar)
- **Primeiro a pergunta "o que a pintura faz enquanto eu falo isto?"**, com uma tabela: tipo de frase → gesto da imagem. Exemplos: negar ou desfazer → quebra; perder a base → chão que cai; comparar dois mundos → troca com o mesmo recorte; idolatrar → auréola; definir → definição ao lado de quem encarna a ideia.
- O texto ensina: definição, risco, citação e contraste. Texto de enfeite não entra.
- A pausa: de 1,5 a 2,5 s, só depois da frase que muda a ideia. Uma pausa por ideia.
- Como escolher a obra, fazer o recorte e conferir a borda dele na folha.
- Um roteiro inteiro de exemplo e a lista "Cara profissional" de `docs/preferencias.md`.

## Nunca
- Nunca moldura, cartão ou imagem parada mais de 2 s.
- Nunca o nome do canal do usuário, a voz dele ou o conteúdo das pastas locais num arquivo que vai para o Git. O exemplo não tem voz humana e usa obras em domínio público de `assets/imagens/`.
- Nunca mudar o resultado dos outros perfis.

## Não mexer
Site, `ensaio_escuro` (só importar), as pastas locais, `input/`, `projetos/`, `output/`, `.env` e Git.

## Cuidados
- A memória do PC é curta: no máximo 2 arquivos de teste ao mesmo tempo.
- `mask` e `clipPath` em imagem grande são lentos. A referência levou menos de 5 min para 868 quadros em 1080p.

## Prova
- `tests/pausa_*.test.ts`, `tests/ensaio_vivo_*.test.ts` e `tests/recortar.test.ts`.
- O trecho de referência refeito só com roteiro, em `out/bastidores/ensaio_vivo/`, com a voz local. A folha de quadros fica ao lado da referência, com o mesmo impacto.

## Esclarecimentos (2026-12-30)
16. `pausa=` é um parâmetro da cena, escrito depois do segundo `|`, junto dos outros. Ele não chega ao componente da cena.
17. `--figura` usa frações de 0 a 1, como as outras posições.
18. O comportamento 5 (música de 4 a 10 dB abaixo da voz na pausa) vale para todo perfil, mesmo sem o bloco `mixagem`.
19. O comportamento 10 vale para todo título grande do `ensaio_vivo`, sem `citacao=true`. O `.srt` continua completo.
20. O texto grande fica acima de y=900 em 16:9 e de y=1440 em 9:16, em 1080p, quando há legenda.

## Prova que decide (usuário, 2026-12-30)
**Porquê:** "o meu trabalhador é o neon, se o sistema ficar incrivel e o neon não conseguir usar, ele não valeu de nada".
21. O Gemini Neon faz um vídeo inteiro com o `ensaio_vivo`, numa cópia limpa, só com as instruções do repositório e o áudio. Ninguém o ajuda no meio.
22. O que travar o Neon, ou o que ele fizer pior por falta de instrução, vira correção no comando, no `validar` ou no `REGRAS.md`. A task só termina quando o vídeo dele tem o nível do trecho aprovado.

## Correções da revisão (2026-12-30)
23. O corte da voz na pausa fica no silêncio entre as duas palavras reais vizinhas, mesmo com cena muda no meio. A pausa da cena muda soma à duração dela.
24. O corte é conferido no próprio áudio: o ponto mais silencioso entre as duas palavras, procurado em até 0,3 s de cada lado quando o alinhamento é estimado (`proporcional`). Sem um trecho de 40 ms ou mais, 20 dB abaixo da voz, a pausa daquela cena não entra, e a saída avisa com o nome da cena. Uma palavra nunca é cortada.
25. `pausa=` antes do segundo `|` é erro que mostra a forma certa. O mesmo vale para qualquer `nome=valor` nesse campo.
26. `recortar` não sobrescreve arquivo que existe nem a imagem de origem: erro claro. `--sobrescrever` troca só os arquivos feitos pelo próprio comando.
27. O nível da pausa é medido em LUFS, no código e no teste: música de 7 a 9 dB abaixo da voz.
28. O `REGRAS.md` diz de onde vem cada arquivo do exemplo, aponta `npm run -s cli -- referencia cenas --perfil=ensaio_vivo` e explica `aureola="x,y,raio"`. O roteiro de exemplo passa no `validar` sem aviso.

## Poucas pausas e ritmo (usuário, 2026-12-30)
**Porquê:** "não exagere nas pausas, coloque em pontos estratégicos 1 ou 2 vezes no video [...] se ele for muito parado ele fica pedante".
29. O vídeo tem 1 ou 2 pausas ao todo. `validar` avisa, sem recusar, a partir da terceira. Em vídeo de mais de 3 minutos, o limite é 1 por minuto e meio. Esta regra troca a frequência do comportamento 7; o aviso acima de 2,5 s continua.
30. O `REGRAS.md` diz onde pôr: na virada da ideia e na conclusão. O roteiro de exemplo dele tem 1 pausa.
31. Fora das pausas, o ritmo é vivo. O `REGRAS.md` manda trazer um gesto, um detalhe ou um texto novo a cada 3 a 4 s, e trocar de cena em até 8 s. Fala longa vira 2 ou mais cenas. `validar` avisa quando uma cena do `ensaio_vivo` passa de 9 s sem contar a pausa, pela faixa `ritmo` do `perfil.json`.

## O que a prova do Neon mostrou (2026-12-30)
**Porquê:** o Neon fez o vídeo inteiro sozinho (21 cenas, 2 pausas), mas ficou abaixo do nível nestes pontos. Material em `out/bastidores/teste_ias/neon_ensaio_vivo/` (`roteiro_do_neon.txt`, `relatorio.md`, `folha_final.jpg`).
32. **Tempo de leitura.** `validar` avisa, com o nome da cena e a palavra, quando um texto do `ensaio_vivo` (`quando_termo`, `quando_titulo`, `quando_titulo_final`, `quando_risco`) entra tão tarde que fica menos de 2 s na tela, e menos de 3 s no `vivo_definicao`. A pausa da cena conta como tempo de tela. O tempo é estimado pela posição da palavra na fala. O `REGRAS.md` manda usar uma palavra do começo ou do meio da fala.
33. **Cartão é slide.** O `REGRAS.md` proíbe `ensaio_comparacao` e as outras cenas de cartão, tabela ou fundo liso no meio do `ensaio_vivo`, e mostra a troca: dois lados viram `vivo_quadro` com `titulo` de contraste ("Subir é ambição. Ficar é paz."). `validar` avisa quando uma dessas cenas aparece. `ensaio_encerramento` continua permitido no fim.
34. **O gesto não some depois do começo.** O `REGRAS.md` pede um gesto forte (quebra, chão que cai, troca ou auréola) a cada 30 s, até o fim. `validar` avisa o trecho de mais de 40 s sem gesto forte, com o nome da primeira e da última cena dele. Movimento de câmera não conta.
35. **Desfazer pede quebra.** O `REGRAS.md` dá um segundo exemplo de quebra, em que o `fundo_limpo` mostra o que vem no lugar da coisa que caiu.
36. **Obra vertical em 16:9.** O `REGRAS.md` ensina: `y` perto do `foco` da ficha e `zoom` de 1 a 1,12, para não cortar a cabeça. Busto ou figura de fundo branco pede `recortar` e fundo escuro, ou outra obra.
37. **Abrir as imagens.** O `docs/guia_agente.md` diz que "Não abra as imagens" vale para escolher no acervo. No perfil que pede coordenadas, o agente abre só as obras já escolhidas.
38. **Memória.** A seção do `produzir` no `docs/guia_agente.md` manda usar `HS_NAVEGADORES=1` e `HS_CONCORRENCIA=2` no computador com pouca memória, e avisa que o trabalho pronto é aproveitado ao repetir o comando.
39. O exemplo de `perfis/ensaio_vivo/catalogo.ts` usa o termo "Ambição", como o `REGRAS.md`, e não "Filosofar".
40. O roteiro de exemplo do perfil continua sem aviso no `validar`. O `roteiro_do_neon.txt` recebe os avisos 32, 33 e 34.
41. No item 33, `ensaio_comparacao`, `ensaio_mapa` e `ensaio_linha_tempo` avisam sempre. `ensaio_frase` avisa só sem imagem.
42. A T49, item 22, troca o limite do item 34 de 40 s para 150 s, e tira do `REGRAS.md` a regra de um gesto forte a cada 30 s.
