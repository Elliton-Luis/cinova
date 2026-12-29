# Guia: do seu jeito até o vídeo pronto

Este arquivo é para quem acabou de clonar o projeto. Abra o seu agente de IA (Claude Code, Codex, Gemini CLI ou outro) na pasta do projeto e diga:

> Leia o GUIA.md inteiro. Prepare o projeto, me entreviste, monte o meu perfil e faça o primeiro vídeo comigo.

Você não precisa saber programar. Você precisa de Node.js 22.18 ou mais novo, Python 3.11 a 3.14, FFmpeg e uma ideia. Nenhuma chave paga é obrigatória.

Veja aonde dá para chegar: `exemplos/o_medico_que_mandou_lavar_as_maos/video.mp4`.

---

O resto deste arquivo é para o agente. Siga na ordem.

## 1. O que o sistema faz e o que você faz

| O sistema faz | Você, agente, faz |
|---|---|
| Anima as cenas no tempo da voz | Pesquisa, confere os fatos e escreve o roteiro |
| Mistura voz, música e efeitos | Escolhe a música e a obra de cada ideia |
| Busca imagens livres e guarda a origem | Olha cada imagem e recusa a que não combina |
| Põe o logo na primeira vez que a fala cita uma empresa | Pede os prints à pessoa |
| Gera a legenda, o vídeo e as thumbs | Escreve o título, a descrição e as frases das thumbs |
| Mede o volume e o brilho | Assiste aos quadros e corrige |

O projeto ainda não transcreve áudio, não corta gravação e não publica no YouTube.

**Gaste poucos tokens.** Trabalhe com texto e números. Abra uma imagem só quando uma decisão depende dela:

1. Escolha obra e música com `npm run -s cli -- acervo --busca="..."`. Cada item é uma linha de texto. Não abra o acervo imagem por imagem.
2. Resolva primeiro tudo o que o `validar` acusa. Depois execute `npm run -s cli -- plano <id_projeto>` e leia a tabela e os avisos. Isso não renderiza nada.
3. Olhe a folha rápida: uma imagem com até 9 cenas. Depois da prévia, olhe a folha `intermediarios/conferir.jpg`, e não quadro por quadro. Depois de uma correção, use `--cena=<id_cena>`.
4. Leia só o `REGRAS.md` do perfil escolhido. Não leia os outros perfis nem o código da `engine/`.
5. Trabalhe em rodadas: um vídeo bom na terceira rodada vale mais que um vídeo apressado na primeira.

## 2. Prepare o computador

1. Execute `npm run preparar`.
2. Execute `npm run preparar -- --verificar`. Toda linha deve começar com `[OK]` ou `[AVISO]`.
3. Se a pessoa vai usar a própria voz, sugira o alinhamento fino da seção 9 do `docs/guia_agente.md`. Com ele, o texto entra na palavra certa. Sem ele, a engine estima o tempo.
4. Se a pessoa quer voz sintética, baixe os modelos da mesma seção.
5. Nunca abra nem mostre o arquivo `.env`.

## 3. Entreviste a pessoa

Se `canal/canal.md` já existe, leia o arquivo e pule esta seção. Senão, pergunte em blocos curtos, de 3 a 4 perguntas por vez. Se a pessoa não souber responder, ofereça 2 ou 3 opções com exemplo.

**Bloco 1: o canal**
1. Qual é o nome do canal, e sobre o que ele fala?
2. Quem você quer que assista?
3. O que a pessoa deve pensar ou sentir quando o vídeo acaba?

**Bloco 2: a voz**
1. Você vai gravar a sua voz ou usar uma sintética?
2. Você lê um texto pronto ou fala de improviso?
3. Você faz pausas de propósito? Posso cortar silêncio, ou não?

**Bloco 3: o visual**
1. Diga três palavras que descrevem o visual que você quer.
2. Você prefere pinturas antigas, fotos, prints, gráficos ou uma mistura?
3. O vídeo é na horizontal ou na vertical? Com legenda?
4. O que você acha feio ou cansativo em outros vídeos?

**Bloco 4: exemplos** (o mais importante)
1. Mande de 3 a 5 vídeos, prints ou thumbs de que você gosta.
2. O que prende você em cada um?
3. Mande um exemplo do que você não quer.

**Bloco 5: som e thumb**
1. Você quer música forte, discreta ou nenhuma?
2. Você quer muitos efeitos, poucos ou nenhum?
3. A thumb deve chocar, ironizar, perguntar ou ser calma?

Copie `docs/modelos/canal.md` para `canal/canal.md` e preencha com as palavras da pessoa. O repositório público nunca recebe essa pasta.

### A pasta do canal

A pasta `canal/` é da pessoa, e o Git do Cinova a ignora. Ela pode ser um repositório privado: `git clone <endereço> canal`.

A pasta aceita:

- `canal.md`: a ficha do canal.
- `referencias/`: os exemplos da pessoa.
- `selo_da_thumb/`: um ou mais `.png` quadrados, com o selo do canal.
- Os outros arquivos que a pessoa quiser guardar. O Cinova não os lê.

Com um `.png` em `selo_da_thumb/`, o comando `thumbs` põe o selo em cada thumb:

- O selo tem 112 px numa thumb de 1280×720, a 28 px das bordas, com sombra leve.
- Ele fica no alto à direita. Com `lado=direita`, ele fica no alto à esquerda.
- Com mais de um `.png`, o comando evita a cor que o canto da thumb já tem. Entre os selos que servem, ele alterna pela ordem de nome.
- `selo=nao` numa linha do `thumbs.txt` tira o selo daquela thumb.

## 4. Aprenda com os exemplos

É assim que você "treina": você olha, descreve, testa e anota.

1. Guarde os exemplos em `canal/referencias/`.
2. Olhe cada imagem. De um vídeo, tire um quadro a cada 5 segundos com o FFmpeg.
3. Descreva em `canal/canal.md`: fundo, cores, tipo de letra, tamanho do texto, quantidade de elementos, ritmo e tom da frase.
4. Separe a ideia da cópia. Use o princípio ("uma palavra enorme sobre a imagem"). Nunca copie a imagem, o texto ou a marca de outro canal.
5. Mostre à pessoa o que você entendeu, em 5 linhas, e pergunte se é isso.

O `docs/preferencias.md` é o gosto do dono do projeto. Leia como exemplo de anotação bem-feita. O gosto da pessoa vale mais.

## 5. Monte o perfil dela

Um perfil é o estilo do vídeo: cores, letras, sons e regras. Ele fica em `perfis/<id>/`.

1. Veja os perfis prontos com `npm run -s cli -- perfis` e os vídeos em `perfis/<id>/exemplo.mp4`.
2. Se um deles serve, use esse perfil e siga para a seção 6.
3. Senão, crie um a partir do mais parecido:

```bash
npm run -s cli -- novo-perfil --id=meu_canal --base=ensaio_escuro --nome="Meu Canal"
```

4. Mude em `perfis/meu_canal/perfil.json`, nesta ordem:
   - `tema`: cores e fontes. Use fontes de `assets/fontes/`.
   - `legenda`: tamanho e cor.
   - `mixagem`: volume da música e limite de efeitos por minuto.
   - `foley_padrao`: o som de cada elemento.
   - `thumb`: estilos permitidos, cores e fontes das thumbs.
5. Reescreva `perfis/meu_canal/REGRAS.md` com o tom, o ritmo e as proibições da pessoa.
6. Faça uma amostra de 20 segundos, com 3 cenas. Mostre à pessoa antes de fazer um vídeo inteiro.
7. Corrija até ela dizer que é isso.

Um desenho de cena totalmente novo exige código. Nesse caso, leia o `AGENTS.md` e o `docs/arquitetura.md`, e avise a pessoa de que demora mais.

## 6. Prepare o conteúdo

Pergunte antes de cada vídeo:

1. Qual ideia deve ficar na cabeça de quem assiste?
2. Você tem prints ou fotos que provam o que você diz? De 3 a 5 prints mudam o vídeo.
3. Há um assunto ou nome que não pode aparecer?

Depois, escolha o caminho da voz:

- **Voz sintética:** escreva o roteiro e use `--modo-voz=tts_kokoro`.
- **Texto lido pela pessoa:** escreva o roteiro, mostre a locução e peça a gravação em `input/`.
- **Improviso:** transcreva o áudio com a ferramenta que a pessoa tiver. Peça autorização antes de enviar o áudio a um serviço de fora. Tire gagueira e repetição, e mantenha as palavras, o sentido e as pausas dela. Grave a transcrição em `material/transcricao.txt`: o sistema compara o roteiro com ela e acusa um "não" ou um número trocado.

Confira cada data, nome e número em uma fonte. Se a fala da pessoa tem um erro de fato, avise antes de montar.

## 7. Escreva o roteiro

1. Leia o `REGRAS.md` do perfil inteiro e `exemplos/o_medico_que_mandou_lavar_as_maos/roteiro.txt`.
2. Consulte as cenas e os sons: `npm run -s cli -- referencia cenas --perfil=<id>` e `npm run -s cli -- referencia sons`.
3. Escolha uma obra por ideia. Procure primeiro com `npm run -s cli -- acervo imagens --busca="..."` e prefira a que mostra `usos: 0`. Depois use `busca_imagem`, com o termo em inglês.
4. Use só imagem de domínio público, CC0 ou CC BY com crédito. Nunca use imagem gerada por IA.
5. Escolha uma música que não dispute a atenção com a fala. Veja as faixas com `npm run -s cli -- acervo musicas`.
6. Valide: `npm run -s roteiro -- validar <arquivo> --perfil=<id>`. Resolva os erros e leia cada aviso. Um erro é normal aqui: "a imagem do selo não existe", quando o print ainda está em `input/`. Nesse caso, `validar` e `plano` terminam com código 1. O `criar` move o print para o projeto e valida de novo.

O que separa um vídeo bom de um vídeo comum:

- O texto grande dá nome à ideia, em 3 a 5 palavras. Ele não copia nem encurta a fala. A fala conta que o médico perdeu o emprego por mandar lavar as mãos; a tela diz "Punido por acertar".
- O que importa entra cedo e fica. Não prenda o texto principal a uma palavra dita no fim da cena.
- A frase mais forte aparece inteira na tela.
- Palavra difícil ganha um significado simples.
- Cada cena usa um recurso por vez, e cenas seguidas não repetem o recurso.
- O silêncio também comunica. Não encha toda pausa.
- De 5 a 8 efeitos por minuto bastam.

## 8. Monte e corrija

```bash
npm run -s cli -- criar --perfil=<id> --roteiro=<arquivo> --modo-voz=externo
npm run -s cli -- anexar-audio <id_projeto>      # só se o áudio chegou depois: o criar já pega o de input/
npm run -s cli -- plano <id_projeto>             # tabela em texto, sem render (antes da folha, o tempo é estimado)
npm run -s conferir -- <id_projeto> --folha      # uma imagem com até 9 cenas, sem legenda nem nome do canal
npm run -s conferir -- <id_projeto>              # prévia completa
npm run cabine                                   # opcional: acompanhar em http://localhost:3000
```

1. Prepare cada print, um de cada vez. Um print de página inteira fica ilegível no vídeo.
   - Corte só o logo e a frase que a fala cita: de 1 a 3 linhas, mais largo do que alto.
   - Cubra nome, e-mail e outros dados pessoais.
   - Marque de amarelo as palavras que provam a fala.
   - Um comando faz os três. Troque os números, em pixels, e olhe o resultado:
     `ffmpeg -i input/print.png -vf "crop=900:220:40:300,format=rgba,drawbox=x=0:y=0:w=200:h=30:color=0xFFFFFF:t=fill,drawbox=x=120:y=150:w=300:h=34:color=yellow@0.45:t=fill" -frames:v 1 -update 1 input/print_cortado.png`
   - Tire o original de `input/` e use `@ selo imagem="originais/imagens/print_cortado.png"`. Se o projeto já existe, use a pasta `originais/selos/` dele.
   - Prefira pôr o print numa `ensaio_frase`. Ao lado de uma obra emoldurada, ele pode cobrir a obra.
2. A primeira execução com a voz da pessoa é a mais lenta: o alinhamento leva perto do tempo da fala e mostra o progresso. O render não mostra progresso e leva de 3 a 9 minutos. Não interrompa.
3. Abra `intermediarios/conferir.jpg` e olhe cada cena. Ela mostra um instante do meio: um texto que ainda está entrando parece incompleto. Para ver a cena completa, use `--folha`.
4. Procure texto cortado, rosto coberto, imagem que não combina e palavra que entra fora da hora.
5. Corrija e execute `conferir` de novo. A engine refaz só as cenas que mudaram.
6. Mostre a prévia à pessoa e aplique as correções dela.

## 9. Faça as thumbs e o título

Uma boa thumb conta uma **virada**: o que se esperava e no que deu. O tema sozinho ("Plano novo", "O médico") não faz ninguém clicar.

1. Veja os estilos: `npm run -s cli -- referencia thumbs --perfil=<id>`. O perfil pode proibir um estilo. Não copie os textos do exemplo.
2. Escreva a virada do vídeo em uma frase: "Esperavam ___, e deu em ___."
3. Escreva 8 ideias em `thumbs_ideias.md`, na pasta do projeto. Em cada uma, anote a frase, a imagem e o que a pessoa vê acontecer na imagem.
4. Dê 1 ponto para cada "sim". Seja um crítico duro: se hesitou, é "não".
   - **Assunto:** esqueça o vídeo e olhe só a frase com a imagem. Escreva do que um desconhecido acharia que o vídeo trata. Se ele pensaria em outro assunto, como golpe, crime ou doença, é "não".
   - **Verdade:** copie o trecho da fala que prova a frase. Sem trecho, é "não". Se a fala diz que a cidade encolheu, "Cidade fantasma" é mentira.
   - **Virada:** a frase tem o antes e o depois, ou a promessa e a queda?
   - **Sozinha:** quem nunca ouviu falar do assunto entende a frase, sem o título?
   - **Cena:** a imagem mostra a virada, quem a causou ou a consequência? Se a frase e o efeito já contam tudo, uma imagem de clima serve, desde que não sugira outro assunto.
   - **Efeito:** o risco, o carimbo ou a quebra diz algo que o texto não diz?
   - **Voz alta:** escreva a frase inteira, com o risco e o carimbo, como alguém a diria numa conversa. Se ela precisa de explicação ou soa estranha, é "não".
5. Escolha 3 ideias com 7 pontos, em 3 estilos e com 3 imagens diferentes. Se faltar ideia com 7 pontos, escreva mais.
6. Escreva `thumbs.txt`. O `texto` tem até 24 caracteres, e o `carimbo` tem até 12.
7. Execute `npm run -s cli -- thumbs <id_projeto>`. As imagens saem em `output/<perfil>/<id_projeto>_thumbs/`.
8. Olhe a `folha.jpg` e diga qual é a mais fraca e por quê. **Refaça essa pelo menos uma vez**, com outra ideia. Compare as duas versões com as mesmas perguntas e fique com a melhor. A nova nem sempre ganha.

O que cada estilo diz:

| Estilo | Use quando | Bom | Fraco, e por quê |
|---|---|---|---|
| `risco` | uma mentira cobre uma verdade | "Era ~~azar~~ mão suja." | "Queriam ~~cura~~ morreram.": não soa como frase |
| `carimbo` | alguém quis algo, e o carimbo dá o resultado | "Valia uma casa." + MURCHOU | "Tulipas" + PROIBIDO: só o tema e uma etiqueta |
| `desmorona` | a palavra é aquilo que cai, e a imagem mostra o fim. As últimas letras quebram: confira na miniatura se ainda dá para ler, e deixe a figura principal longe dos pedaços | "Certeza" quebrando sobre um náufrago | "História" quebrando: nada caiu |
| `cruza` | a obra é escura e dá para ler a palavra inteira | "Ninguém viu." sobre um céu negro | "Voltou.": quem voltou? |
| `objeto` | um objeto comum esconde o absurdo | "Papel" + "eles não compraram a flor" | um objeto bonito, sem ironia |

O que olhar na imagem:

- Um só ponto de atenção: um rosto, uma mão, uma caveira. Ele fica claro, e o fundo fica escuro.
- O rosto faz algo que combina com a frase: engana, conta dinheiro, se assusta.
- O texto não cobre os olhos nem as mãos que contam a cena.

Regras da frase:

- Use de 2 a 5 palavras, contando o carimbo. Tom de veredito, com ironia.
- A frase tem de ser verdade no vídeo. Choque não é mentira.
- O título completa a thumb, sem repetir a frase dela, em até 60 caracteres.
- Não use o mesmo estilo em três vídeos seguidos.

## 10. Entregue

1. Execute `npm run -s produzir -- <id_projeto>`.
2. Mostre os números de `npm run -s qualidade -- <id_projeto>`.
3. Diga que nenhuma pessoa assistiu nem ouviu o vídeo ainda.
4. Copie tudo para `output/<numero>_<assunto>/`. Não mova: o `aprovar` procura o vídeo no lugar original.
   - `video.mp4` e `legenda.srt`, copiados de `output/<perfil>/`, onde se chamam `<id_projeto>.mp4` e `<id_projeto>.srt`;
   - `thumb_1.jpg`, `thumb_2.jpg` e `thumb_3.jpg`, copiadas da pasta de thumbs;
   - `titulo_e_descricao.txt`, com 1 título, 2 opções, a descrição, os capítulos, as obras e a música;
   - `creditos.txt`, com autor, licença e endereço de cada imagem.
5. Abra a pasta para a pessoa.
6. Execute `npm run -s aprovar -- <id_projeto>` só depois do "sim" dela.

## 11. Melhore a cada vídeo

1. Pergunte: "O que você mudaria?" e "Em que momento você se distraiu?"
2. Anote cada resposta na tabela de `canal/canal.md`, com as palavras da pessoa e a regra que ficou.
3. Se a mesma correção aparecer duas vezes, passe a regra para o `REGRAS.md` ou o `perfil.json` do perfil dela.
4. No vídeo seguinte, leia `canal/canal.md` antes de tudo.

## 12. Se algo der errado

| Problema | O que fazer |
|---|---|
| Falta um programa | Execute `npm run preparar` e leia a linha que não começa com `[OK]`. |
| O texto entra fora da hora | Use `quando_<elemento>="palavra"` ou instale o alinhamento fino. |
| A busca não acha uma boa imagem | Baixe uma obra livre, ponha em `input/` e use `imagem="..."`. |
| O texto grande parece legenda | Reescreva como síntese. O `validar` avisa quando ele copia a fala. |
| O logo entra na hora errada | Escreva `logos: nenhum` no cabeçalho e use `@ selo logo=...`. |
| A música distrai | Aumente `musica_abaixo_da_voz_db` no `perfil.json` ou troque a faixa. |
| O render fica lento ou trava | Leia as variáveis `HS_` na seção 10 do `docs/guia_agente.md`. |

## Onde aprender mais

- `docs/guia_agente.md`: todos os comandos e o formato do roteiro.
- `docs/formatos/README.md`: os perfis prontos.
- `docs/arquitetura.md`: como o projeto funciona por dentro.
- `AGENTS.md`: regras para mudar o código.
