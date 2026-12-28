# T12: visual editorial no perfil `ensaio_escuro`

**Objetivo:** o perfil produz, só com `roteiro.txt`, um vídeo com o visual do teste livre do Gemini, sem os defeitos dele.
**Fonte:** usuário, 2026-12-27, sobre o vídeo do Gemini: "eu achei o dele incrivel, mais rico"; "Eu prefiro o Gemini com correções"; "Eu gostei da LEgenda, é inclusivo, meu medo é a poluição"; "o texto grande sempre deve ser uma sintese útil, algo que facilita aprender, não uma mera representação"; "textos estrangeiros ou palavras dificeis devem ter seus significados".
**Referência visual:** `out/bastidores/teste_livre/carbon/video.mp4` e o código em `out/bastidores/referencia_aprovada/gemini_carbon/src/`. A pasta `out/` não vai para o Git: copie o que for preciso.
**Base:** T10 e T11. Este contrato manda no visual: cores, fontes, molduras, fundo e organização da tela seguem a referência. Os recursos da T11 (dueto, risco, X, `foco`, `zoom`, `entrada`) continuam e recebem o visual novo.

## Defeitos da referência que não podem voltar
- Texto de 12 a 16 px em 720p, ilegível no celular.
- Pintura tão escura que a figura some (Aristóteles, de Rembrandt).
- Textos de duas cenas misturados durante a troca.
- Conteúdo que a fala não diz ("Observação, Categoria, Estrutura"; "Volume I, II, III").
- Texto grande igual à legenda, exceto na frase marcante.
- Fonte do sistema, que falta no Linux: use uma fonte OFL parecida, dentro de `assets/fontes/`.

## Camadas da tela
| Camada | Regra |
|---|---|
| Rótulo da parte | `chapeu`, em maiúsculas pequenas e espaçadas |
| Título | a síntese; uma parte pode ficar em itálico dourado com `destaque` |
| Apoio | uma frase menor, que completa o título |
| Significado | `termo` e `significado`, juntos |
| Obra | moldura dupla ou tela cheia, com autor e título em `credito` |
| Legenda | só ela ocupa a faixa de baixo |
| Canal e progresso | nome do canal no alto à esquerda; linha dourada fina no topo |

## Comportamentos
1. `canal: <nome>` no cabeçalho do roteiro mostra o nome do canal em todas as cenas, exceto em `ensaio_encerramento`. Sem o campo, nada aparece.
2. A linha de progresso cresce do começo ao fim do vídeo. O `perfil.json` liga o recurso, e a engine não cita o perfil. Mudar uma cena ou a duração do vídeo não refaz os segmentos das outras cenas por causa da linha nem do nome do canal.
3. O perfil usa a legenda por padrão. A legenda tem no máximo 2 linhas, nunca encosta em outro texto e nunca cobre rosto em obra emoldurada. Nenhum outro elemento entra na faixa dela, nas duas proporções.
4. Cada cena mostra ao mesmo tempo no máximo um rótulo, um título, um apoio e um significado.
5. `ensaio_definicao` (cena nova): `imagem`, `busca_imagem`, `credito`, `chapeu`, `termo` (até 24), `origem` (idioma, até 20), `significado` (até 90), `texto` (até 110). Mostra o cartão de definição da referência.
6. `ensaio_imagem_texto`, `ensaio_imagem` e `ensaio_frase` aceitam `termo` (até 24) e `significado` (até 60), num bloco discreto junto do texto. O significado entra com o termo. Com só um dos dois, a validação avisa e a cena mostra o que existe.
7. **Aviso de cópia:** `validar` avisa quando o título, o apoio ou a frase de uma cena copia a fala dela. Copiar é ter 5 palavras ou mais na mesma sequência da fala, ou ter 80 % ou mais das palavras de conteúdo na fala, com 5 ou mais dessas palavras. A comparação ignora maiúscula, acento e pontuação. É aviso, não erro, e diz a cena e o texto. O parâmetro `citacao=true` desliga o aviso daquela cena. Com ele, a legenda gravada não mostra os trechos que já estão inteiros no texto grande, e volta no resto da fala. O `.srt` continua completo. O catálogo diz quais parâmetros são de síntese; a engine não cita cena.
8. Em 1920×1080, nenhum texto fica com menos de 30 px, exceto o rótulo, o crédito e o nome do canal, com no mínimo 24 px. Em 1080×1920, os mínimos são 36 px e 28 px.
9. O contraste do texto com o fundo atrás dele é de 4,5 para 1 ou mais, também sobre a obra em tela cheia.
10. A obra emoldurada aparece com o brilho original ou mais clara. Na tela cheia, só a região do texto escurece. `luz` (0,5 a 2) ajusta uma obra escura.
11. Na troca de cena, o texto da cena que sai some antes de o texto da cena que entra aparecer. As obras podem se misturar.
12. Movimento: a obra pode ter a aproximação lenta e leve da referência. Duas cenas seguidas nunca têm o mesmo movimento, e `movimento=nenhum` para a obra.
13. O sépia da T11 deixa de ser o padrão: a obra usa as cores originais. `tom=sepia` liga o tom. `tom=original` continua válido.
14. Um roteiro da T11 continua válido e recebe o visual novo.
15. O MP4 final sai com um arquivo `.srt` ao lado, com o mesmo texto e os mesmos tempos da legenda, também quando a legenda está desligada.
16. `REGRAS.md`: regras do texto (abaixo), quando usar cada cena, um exemplo completo e uma tabela com fala, cópia ruim e síntese boa. O que as regras da T11 dizem contra este contrato sai.
17. `out/bastidores/t12/roteiro_referencia.txt` cobre a fala inteira do vídeo de teste, sem avisos de cópia, e vira um vídeo completo.

18. **Leitura sobre a obra:** nenhuma caixa escura com borda visível atrás do texto. A obra inteira escurece de leve, como na referência, e um degradê largo parte da borda da tela até o lado do texto. O escurecimento entra junto com o texto: nunca aparece uma área escura vazia. O contraste do comportamento 9 continua valendo.
19. **Gravura clara:** uma obra quase toda branca (gravura, diagrama) não estoura a tela. `ensaio_*` aceita `inverter=true` (traço claro em fundo escuro, como as esferas da referência), e a tela cheia reduz o brilho dela.
20. **Legenda por frase:** cada bloco termina no fim de uma frase ou numa vírgula sempre que couber. Um bloco nunca junta o fim de uma frase com o começo de outra, nem fica com uma palavra só, exceto se a frase tiver uma palavra. Vale só para o perfil que liga o recurso no `perfil.json`.
21. **Legenda limpa:** a legenda e o `.srt` usam a fala do roteiro, que o agente escreve sem gagueira, repetição nem palavra cortada, com maiúscula no começo da frase. O tempo vem do áudio, mesmo com essas diferenças. Exemplo: o áudio diz "raciona-racionalização" e "o que que as pessoas"; a legenda mostra "racionalização" e "o que as pessoas".
22. **Sem tela vazia:** toda cena mostra o título, a obra ou a primeira palavra até 0,5 s depois do começo.

## Regras do texto (vão para o `REGRAS.md`)
1. O texto grande é uma síntese que ajuda a aprender, e não copia a fala. Exemplo: a fala diz "já não são mais fontes confiáveis do que é a física", e a tela diz "Superada como física".
2. A exceção é a frase marcante: ela aparece inteira no texto grande, com as palavras da fala e `citacao=true`. Exemplo: "Mesmo que eu nunca tenha certeza, mesmo que isso não esteja certo, eu vou pensar sobre isso." Nunca troque uma frase dessas por uma síntese.
3. Frase marcante é a que a pessoa repetiria para um amigo: tem uma ideia completa, força própria e o jeito de falar do autor. A maioria das cenas não tem uma.
4. A tela só traz ideias que a fala tem. A única exceção é o significado de uma palavra.
5. Toda palavra estrangeira ou difícil recebe o significado na primeira vez, em palavras simples.
6. Confira o significado em um dicionário ou em uma fonte conhecida. Se não achar, não ponha. Nunca invente.
7. Use `citacao=true` só para a frase marcante e para as palavras de outra pessoa.

8. A síntese mantém o sentido e soa como português falado. Leia-a sozinha antes de usar. "Sem dúvida nenhuma, é fé" está errado: a fala diz que aceitar sem duvidar é fé.
9. No vídeo de teste, estas frases são marcantes e aparecem inteiras: "Quando você aceita algo sem duvidar, o nome disso é fé."; "Mesmo que eu nunca tenha certeza [...] eu vou pensar sobre isso."; "Elas não querem jogar o jogo, elas querem ganhar."

## Nunca
- Nunca muda os outros perfis, nem o visual nem a legenda deles.
- Nunca põe na `engine/` um `if` por perfil ou por nome de cena.

## Cuidados
- Arquivos de até 200 linhas e funções de até 40.
- Cada arquivo de teste termina em cerca de 1 minuto. Divida `ensaio_quadro_marcas` (3,5 min) e `ensaio_quadro_mascara` (4,5 min) sem perder casos.
- A linha de progresso e o nome do canal podem entrar na montagem final, onde a legenda já entra.

## Correções da revisão (rodada 2, 2026-12-27)

A revisão devolveu a T10, a T11 e a T12 juntas. Estes itens valem como comportamento.

1. **Fim da frase na legenda.** A frase acaba na pontuação final, no fim da fala ou numa pausa longa. Um bloco nunca mistura duas falas nem aparece antes da voz da sua primeira palavra. Exemplo: "o medo governa" (quadro 0) e "Ninguém pergunta por quê." (quadro 288) formam dois blocos.
2. **Tempo do corte da legenda.** Uma fala de 400 palavras sem pontuação fica pronta em menos de 1 s.
3. **Elemento vazio.** Um elemento sem conteúdo não conta no intervalo dos outros, mesmo no começo da cena. Numa `ensaio_imagem` sem imagem e só com `faixa`, a faixa aparece até 0,5 s.
4. **Coluna em 9:16.** Com legenda, imagem, `chapeu`, `titulo`, `texto`, `termo`, `destaque` e `carimbo` nos limites do perfil, a coluna não invade a faixa da legenda. A letra não fica menor que o mínimo legível do perfil. Se não couber, a imagem cede espaço primeiro.
5. **Itens do mapa.** Todos os itens de um ramo estão inteiros na tela antes do prazo da T10 (3e), mesmo quando a voz cita o ramo no fim da cena.
6. **Fonte da legenda.** A fonte da legenda em frases e do nome do canal vem do `perfil.json`. A `engine/` não fixa o nome da fonte.
7. **Arquivo `.srt`.** Um projeto sem falas não apaga um `.srt` que já existe. Nos perfis sem legenda em frases, o `.srt` tem os mesmos blocos e tempos da legenda gravada. Na legenda que rola, em que a linha anterior continua apagada na tela, o `.srt` traz só a linha nova: nenhuma palavra da fala aparece duas vezes. O último bloco acaba, no máximo, no fim do vídeo.
8. **Nome do canal longo.** A validação avisa quando `canal` não cabe na largura da tela.
9. **Índice do acervo.** O `assets/indice.json` vai para o Git. Por isso, nome ou caminho de foto enviada pelo usuário nunca entra nele. A limpeza `assets_baixados` apaga as mídias e mantém o índice.
10. **Licença das fontes.** `assets/fontes/` tem o texto da OFL 1.1 e a linha de copyright de cada fonte nova, copiada da origem oficial.

Fora desta rodada: o movimento que depende da posição da cena (sugestão 8) e as fotos soltas em cenas só de texto (sugestão 9). Os dois só custam tempo de render ou uma foto a mais, e entram na task do catálogo.

### Defeitos vistos nos quatro vídeos de temas diferentes

Vídeos: `out/bastidores/temas/{teseu,semmelweis,noite,tulipas}/video.mp4`. Os itens continuam a numeração acima.

11. **Crédito sobre obra clara.** O `credito` em tela cheia não cria uma mancha escura oval. Ele fica legível (contraste mínimo de 4,5) com um escurecimento sem borda visível. Decisão: um degradê reto, da largura inteira da tela, escuro no alto e transparente logo abaixo do crédito. Ele serve também ao nome do canal. Não use elipse nem degradê de canto.
12. **Quadro vazio.** O quadro da `ensaio_definicao` só aparece junto com o termo. O rótulo pode vir antes, sem o quadro.
13. **`ensaio_frase` com imagem** aceita `credito` e `foco`, com o mesmo significado das outras cenas.
14. **`ensaio_dueto` que cresce.** O texto da esquerda some antes de a imagem da direita passar por cima dele.
15. **`ensaio_mapa` com poucos ramos.** Com 2 ramos, o mapa ocupa pelo menos 70% da largura útil em 16:9.
16. **`ensaio_comparacao`.** Os dois títulos têm a mesma altura de letra e a mesma linha de base, e os textos começam na mesma linha. Um título de uma palavra longa diminui a letra antes de quebrar.
17. **Metade vazia na comparação.** O primeiro quadro fica no centro até o segundo chegar, como no dueto.

### Mídia que não carrega

18. **Nunca gravar sem a mídia.** Se uma imagem ou uma fonte que a cena usa não carrega, o render tenta de novo no máximo 2 vezes. Se ela ainda faltar, o render para com um erro em português que diz o arquivo e a cena. Vale para todos os perfis. A cena sem imagem no roteiro, ou com a busca sem resultado, continua a funcionar como antes: nesse caso não há arquivo para carregar.
19. **Um servidor por render.** O render de um vídeo usa um só servidor local para todos os segmentos e o fecha no fim, também quando há erro. Assim o navegador não reusa uma conexão morta.

### Música

20. **Todo vídeo do `ensaio_escuro` tem música de fundo,** baixa e do clima do tema, mesmo sem voz. O `REGRAS.md` diz como escolher a faixa pelas tags do `assets/indice.json`, como escrever `musica` no cabeçalho do roteiro e qual volume usar. O `validar` avisa quando o roteiro deste perfil não tem `musica`. O aviso vem de um dado do `perfil.json`, sem regra por perfil na `engine/`. Se o usuário pedir um vídeo sem música, o roteiro usa `musica: nenhuma` no cabeçalho: o vídeo sai sem música, e o `validar` não avisa. Vale para todos os perfis.
    - Volume com voz: música a -38 LUFS, quase imperceptível.
    - Volume sem voz: música a -20 LUFS, porque ela é o único som do vídeo.

### Rodada 5 (autorizada pelo usuário em 2026-12-27)

21. **Exemplo com música.** O `gerar-exemplo` leva para a pasta temporária a faixa que o `exemplo.txt` declara. O exemplo do `ensaio_escuro` sai com a música.
22. **Música que não existe.** Se a faixa de `musica` não existe, o `validar` e o `criar` avisam com o nome do arquivo. O `produzir` e o `conferir` param com erro antes do render. Vale para todos os perfis.
23. **Pedido malformado.** O servidor do pacote responde 400 a um endereço malformado, como `/%ZZ`, e o render segue.
24. **Só a página do render lê o pacote.** O servidor não envia `Access-Control-Allow-Origin`.
