# T29: piloto e revisor em texto

**Objetivo:** uma IA simples chega ao mesmo nível de vídeo, com mais rodadas se preciso, e quase sem abrir imagem.
**Porquê (usuário, 2026-12-28):** "deixar o processo tão bem alinhado que basicamente qualquer IA minimamente inteligente consegue fazer o video no mesmo nivel que você, mesmo que demora ou precisa de mais de 1 rodada, ele precisa fazer sem gastar todos os tokens do mundo lendo imagens".
**Depende de:** T14 (fichas do acervo), T15 (plano), T26 (selos) e T28 (thumbs).

## Ideia
O sistema guarda o que a IA experiente faz de cabeça. A IA lê uma instrução curta, escreve texto, e o sistema responde com a lista do que corrigir, da mais grave para a mais leve.

## Onde cada peça vai
- `engine/piloto/`: descobre a etapa do projeto e monta a instrução. Função pura, sem estilo.
- `engine/render/revisor/`: mede as cenas no quadro pronto e devolve os achados.
- `perfis/<id>/etapas/*.md`: a instrução de cada etapa, com um exemplo bom e um ruim. `perfil.json`, bloco opcional `revisao`: os limites do estilo.
- `cabine/cli_piloto.ts`: os comandos `proximo` e `revisar`.

## Comportamentos do piloto
1. `cli -- proximo [<id_projeto>]` responde, em até 60 linhas: a etapa atual, o que ler, o que escrever, em que arquivo, o comando seguinte e quando a etapa está pronta.
2. Etapas: `canal`, `perfil`, `tema`, `fala`, `fatos`, `cenas`, `imagens`, `som`, `previa`, `revisao`, `thumbs`, `publicacao`, `entrega`. A etapa sai dos arquivos do projeto, sem estado novo gravado.
3. A instrução traz só a parte das regras que vale para aquela etapa e aquele perfil.
4. Na etapa `cenas`, a resposta traz a fala já dividida em ideias, com o tempo de cada uma, e sugere os tipos de cena que servem.
5. Na etapa `imagens`, a resposta traz, para cada cena, até 5 obras do acervo em uma linha de texto cada (T14).
6. `proximo` repetido sem mudança dá a mesma resposta. Ele nunca altera o projeto.

## Comportamentos do revisor
7. `cli -- revisar <id_projeto>` escreve cada achado em uma linha: gravidade, cena, tempo, o defeito, a medida e a correção sugerida, com o parâmetro pronto para copiar.
8. **Medidas do quadro:** texto fora da tela ou cortado; texto sobre texto; selo ou legenda sobre texto; contraste do texto com o fundo; texto menor que o mínimo; tela quase toda preta ou estourada; cena sem nada até 0,5 s.
9. **Medidas do conjunto:** síntese que copia a fala; cena longa ou curta demais; mesmo tipo de cena ou recurso em sequência; imagem repetida; som demais, de menos ou alto; música fora da medida; trecho sem mudança na tela.
10. **Rosto:** com a ficha da obra (`foco`), avisa quando um texto ou selo cobre o ponto principal.
11. A primeira linha é o resumo: `Pronto`, `Quase: 3 ajustes` ou `Refaça: 2 graves`. Os mesmos arquivos dão sempre o mesmo resultado.
12. `revisar` mede as caixas dos elementos que o Remotion desenha. Ele não usa IA nem internet.
13. `revisar --folha` gera uma imagem só, com até 9 cenas e até 1.200 px de largura: primeiro as que têm achado. É a única imagem que a IA precisa abrir.

## Nunca
- Nunca dizer que o vídeo está bom: o revisor diz só o que mediu. O gosto é da pessoa.
- Nunca achado sem correção sugerida.
- Nunca `if (perfil === ...)` na `engine/`.

## Prova: a IA simples
1. Uma cópia limpa do repositório, uma IA pequena, a mesma fala de teste e só a frase do `README.md`.
2. Meta: vídeo, 3 thumbs, título e descrição, em até 4 rodadas de `revisar`, com até 3 imagens abertas e até 150 mil tokens lidos.
3. Defeitos plantados: um projeto de teste tem um de cada item 8, 9 e 10, e o `revisar` acha todos.
4. O usuário compara o vídeo da IA pequena com o de referência, sem saber qual é qual.
5. Se a IA erra, a correção entra no sistema (instrução, medida ou ficha), nunca numa conversa. A prova roda de novo.
