# Guia do agente: do tema ao vídeo aprovado

## 1. Antes de começar

1. Execute `npm run preparar -- --verificar`. Se faltar um item, execute `npm run preparar`.
2. Execute `npm run -s cli -- recados <id_projeto>`, se o projeto já existe.
3. Leia `perfis/<id>/REGRAS.md` do perfil escolhido.
4. Consulte os perfis, as cenas e os sons.

```bash
npm run -s cli -- perfis
npm run -s cli -- referencia cenas --perfil=colagem_editorial
npm run -s cli -- referencia sons
```

## 2. Projeto novo

Escreva o roteiro, valide o arquivo e crie o projeto.

```bash
npm run -s roteiro -- validar <arquivo> --perfil=<id>
npm run -s cli -- criar --perfil=<id> --roteiro=<arquivo>
```

O `criar` move os arquivos de `input/` para `projetos/<perfil>/<id>/originais/`. Ele também grava `locucao_elevenlabs.txt`.

| Voz | Como pedir | O que acontece |
|---|---|---|
| Áudio externo (ElevenLabs) | `--modo-voz=externo` | O projeto espera em `aguardando_audio`. |
| Sem narração | `--sem-voz` | Só os efeitos sonoros do perfil. |
| Voz local Kokoro | `--modo-voz=tts_kokoro` | Exige os modelos da seção 9. |
| NVIDIA Magpie | `--modo-voz=tts_magpie` | Exige `NVIDIA_API_KEY` no `.env`. |

Sem `--modo-voz`, um roteiro `colagem_editorial` sem linha `@narrador` fica sem narração.
Com o áudio já em `input/`, use `--avancar` para gerar a prévia na mesma execução.

### Acervo

Escolha imagem e música pelo texto do acervo. Não abra as imagens para escolher. Se o perfil pede coordenadas (`ensaio_vivo`), abra só as obras já escolhidas.

```bash
npm run -s cli -- acervo [imagens|musicas] [--busca="..."]   # uma linha por item, com os usos
npm run -s cli -- acervo medir                               # preenche tamanho, LUFS e duração que faltam
npm run -s cli -- acervo anotar <id> campo="valor"           # aceita mais de um campo
```

- No lugar do `<id>`, o `anotar` aceita o caminho. A listagem mostra os dois. Em `ideias` e `clima`, separe os termos com vírgula.
- `usos` conta os 5 projetos mais recentes que têm `roteiro.txt`. Conta o caminho `assets/...` do roteiro e o que `busca_imagem` trouxe do acervo.
- O `validar` e o `criar` avisam quando a imagem, a música ou a primeira cena repete. O aviso não recusa o roteiro.

### Plano antes do render

`npm run -s cli -- plano <roteiro.txt | id_projeto>` mostra uma linha por cena e os avisos, sem renderizar. Sem áudio alinhado, o tempo é estimado. Leia o plano e corrija o roteiro antes do `conferir`.

## 3. Projeto só com tema

O comando `criar --tema="..."` deixa o projeto em `aguardando_roteiro`, com o `prompt_roteiro.txt`.

1. Pesquise o tema.
2. Escreva `roteiro.txt` na pasta do projeto.
3. Execute `npm run -s roteiro -- validar <pasta>/roteiro.txt --perfil=<id>`.
4. Execute `npm run -s roteiro -- locucao <pasta>/roteiro.txt`.
5. Grave a saída em `<pasta>/locucao_elevenlabs.txt`, em UTF-8. No PowerShell 5.1, o `>` grava UTF-16.

**Prints do usuário:** antes de montar, pergunte se ele tem prints ou fotos para o vídeo. Projeto novo: ponha os arquivos em `input/` antes do `criar` e use `@ selo imagem="originais/imagens/<arquivo>"`. Projeto que já existe: ponha em `originais/selos/` e use `@ selo imagem="originais/selos/<arquivo>"`. O `perfis/ensaio_escuro/REGRAS.md` explica os selos e o logo automático. Só o perfil `ensaio_escuro` tem selos conferidos.

## 4. Áudio externo

1. Entregue o texto de `locucao_elevenlabs.txt` ao usuário.
2. Peça o áudio em `input/`. O usuário também pode enviar o áudio pela Cabine.
3. Execute `npm run -s cli -- anexar-audio <id_projeto>`.
4. Execute `npm run -s conferir -- <id_projeto>`.

## 5. Prévia e qualidade

1. Execute `npm run -s cli -- recados <id_projeto>`.
2. Execute `npm run -s conferir -- <id_projeto> --folha` e olhe `intermediarios/folha_rapida.jpg`. São até 9 quadros parados; escolha outros com `--cenas=a,b`.
3. Execute `npm run -s conferir -- <id_projeto>`. A engine refaz só as cenas que mudaram.
4. Abra `intermediarios/conferir.jpg` e confira margens, contraste e tipografia.
5. Mostre ao usuário LUFS, True Peak, YAVG e margem fala×fundo.
6. Diga que nenhuma pessoa assistiu nem ouviu o vídeo.

A folha rápida não mostra a legenda nem o nome do canal. Ela não substitui o vídeo na aprovação.

Para ver uma só cena, use `--cena=<id_cena>`. A engine grava `intermediarios/previa_cena.mp4`. A prévia completa, a qualidade e o estado não mudam.

## 6. Recados do usuário

O usuário cita uma cena, o roteiro, um instante ou um arquivo na Cabine. O recado fica em `recados.md`, na pasta do projeto.

```bash
npm run -s cli -- recados                                  # abertos de todos os projetos
npm run -s cli -- recados <id_projeto>
npm run -s cli -- recados <id_projeto> --resolver=<numero>
```

Se dois perfis têm o mesmo id, use `<perfil>/<id>`. Um recado não altera o roteiro nem o vídeo.

## 7. Vídeo final e aprovação

1. Execute `npm run -s produzir -- <id_projeto>`. O vídeo sai em `output/<perfil>/<id>.mp4`.
2. Peça a confirmação do usuário.
3. Execute `npm run -s aprovar -- <id_projeto>`.

Se o computador tem pouca memória, defina `HS_NAVEGADORES=1` e `HS_CONCORRENCIA=2` antes do `produzir`. Se o comando parar, repita: ele aproveita o trabalho pronto.

Regras da aprovação:

- Sem vídeo final, o `aprovar` gera o vídeo antes.
- Se o projeto mudou depois do vídeo final, o `aprovar` recusa. Execute `produzir` de novo.
- Se a qualidade tem falha, o `aprovar` recusa. `--forcar` ignora só essa falha, com ordem do usuário.
- A aprovação guarda os assets marcados em `assets/` e apaga `intermediarios/`.

### Thumbs

Escreva `thumbs.txt` na pasta do projeto, com 3 opções em 3 estilos diferentes. Cada opção ocupa uma linha.

```
== 1 carimbo | | imagem="originais/imagens/a.jpg" foco="0.36,0.40" zoom=1.6 texto="Valia / uma casa." carimbo="Murchou"
== 2 desmorona | | imagem="assets/imagens/b.jpg" texto="Certeza"
== 3 cruza | | imagem="assets/imagens/c.jpg" texto="Ninguém viu." negativo=cor
```

```bash
npm run -s cli -- referencia thumbs [--perfil=<id>]   # estilos, textos de cada um e exemplos
npm run -s cli -- thumbs <id_projeto>                 # grava em output/<perfil>/<id>_thumbs/
npm run -s cli -- thumbs --arquivo=<thumbs.txt> --saida=<pasta> --perfil=<id>   # sem projeto
```

- O comando grava `thumb_1.jpg`, `thumb_2.jpg`, `thumb_3.jpg` e `folha.jpg`. Olhe a folha no tamanho pequeno.
- O caminho da imagem começa na pasta do `thumbs.txt` ou em `assets/`.
- Em todos os estilos valem `foco`, `zoom`, `luz` e `logo=<nome>`.
- `lado=direita` troca a obra e o texto de lado. O `cruza` é centrado: nele, `lado` gera um aviso.
- Valores aceitos: `foco="x,y"` de 0 a 1, `zoom` de 1 a 3, `luz` de 0.5 a 2, `lado=esquerda|direita`, `negativo=cor`, `recorte=sim|nao`, `selo=nao`.
- `texto` aceita até 24 caracteres, e `carimbo` aceita até 12. ` / ` quebra a linha.
- O bloco `thumb` do `perfil.json` define os estilos permitidos, as cores e as fontes.
- No tema escuro, o `objeto` usa fundo escuro e recorta o fundo claro da foto. `recorte=nao` desliga o recorte.
- No tema claro, o `objeto` usa papel.
- Se `canal/selo_da_thumb/` tem `.png`, cada thumb recebe o selo do canal. `selo=nao` tira o selo daquela thumb. A seção "A pasta do canal" do `GUIA.md` explica a regra.
- Gerar de novo com menos opções apaga as `thumb_N.jpg` antigas do projeto. Com `--saida`, nada é apagado.
- As thumbs não mudam o estado do projeto nem a qualidade do vídeo.

### Perfil novo

```bash
npm run -s cli -- novo-perfil --id=<id> --base=<perfil> [--nome="..."]
```

O comando cria `perfis/<id>/` com `perfil.json` e `REGRAS.md`, copiados da base. O perfil novo funciona na hora, com as cenas da base. Depois, mude as regras e as cores.

### Vídeo de um cliente

Use este caminho quando o cliente tem marca e cores próprias. Os perfis para isso são `explicativo`, `anuncio_venda`, `lancamento` e `obra_em_etapas`.

1. Execute `npm run -s cli -- novo-perfil --id=<cliente> --base=<perfil>`. O comando grava a pasta `perfis/<cliente>/`, dentro do repositório. Não envie o perfil de um cliente ao Git sem ordem do usuário.
2. Mude as 2 cores em `perfis/<cliente>/perfil.json`: `tema.destaque` (cor 1) e `tema.destaque_secundario` (cor 2).
3. Leia `perfis/<cliente>/REGRAS.md`. Para vídeo de venda, leia também `docs/video_que_vende.md` e responda a seção 6 antes do render.
4. Copie o molde que o `REGRAS.md` indica para `out/bastidores/<cliente>/roteiro.txt`. Escreva `perfil: <cliente>` e os textos do cliente.
5. Execute `npm run -s roteiro -- validar <arquivo> --perfil=<cliente>`. Corrija os erros e os avisos.
6. Execute `npm run -s cli -- criar --perfil=<cliente> --roteiro=<arquivo>`. Para vídeo sem narração, junte `--sem-voz`.
7. Execute `npm run -s conferir -- <id_projeto> --folha`. Olhe `intermediarios/folha_rapida.jpg`: cada cena aparece com os textos principais na tela.
8. Execute `npm run -s conferir -- <id_projeto>`. Mostre os números de qualidade.

**Antes do vídeo final:** abra os quadros e responda a lista "Cara profissional em todo vídeo", de `docs/preferencias.md`. Um "não" pede correção. A lista pergunta se tudo é deste cliente, se cada cena mostra algo novo, se as cores são as dele, se a frase é de gente, se tudo se lê, se a voz parece de gente e se o final pede uma ação só.

9. Execute `npm run -s produzir -- <id_projeto>`. O vídeo final sai em `output/<cliente>/<id_projeto>.mp4`.

**Para mudar o roteiro de um projeto criado:**

1. Edite `projetos/<cliente>/<id_projeto>/roteiro.txt`. O arquivo que você usou no `criar` não muda o projeto.
2. Execute `npm run -s roteiro -- validar projetos/<cliente>/<id_projeto>/roteiro.txt --perfil=<cliente>`.
3. Execute `npm run -s conferir -- <id_projeto>`. A engine refaz só as cenas que mudaram.
4. Se a fala mudou e o áudio é externo, gere a locução de novo e execute `anexar-audio`.

Não execute `criar` outra vez para corrigir um texto: o comando abre um projeto novo.

## 8. Formato de `roteiro.txt`

```txt
titulo: Título Editorial Claro
perfil: documentario_escuro
formato: 16:9
idioma: pt-br

== abertura doc_abertura | dissolve 4.5s | chapeu="CAPÍTULO 01" titulo="A Arquitetura da Decisão" subtitulo="Subtítulo conciso"
narrador: Texto natural falado nesta cena.

== evidencia doc_foto_texto | dissolve 6.0s | busca_imagem="central bank building" fonte="ARQUIVO" titulo="Previsibilidade" texto="Síntese analítica enxuta."
narrador: Quando o comando fica claro, o prêmio de risco recua.
```

### Pausa

`pausa=2` numa cena, depois do segundo `|`, acrescenta 2 s depois da fala dela. Use de 0.5 a 4 s, em qualquer perfil.

- A voz para sem cortar palavra, e a música sobe. A imagem continua em movimento.
- As falas, as legendas, os sons e o `.srt` seguintes andam juntos.
- Use 1 ou 2 pausas no vídeo inteiro: na virada da ideia e na conclusão. Vídeo parado fica pedante.
- O `validar` avisa a partir da terceira pausa e a pausa acima de 2,5 s. Em vídeo de mais de 3 minutos, o limite é 1 a cada minuto e meio.
- No `ensaio_vivo`, o `validar` também avisa a cena com mais de 9 s, sem contar a pausa.

```
== virada vivo_quadro | | imagem="originais/imagens/a.jpg" titulo="A ideia muda" pausa=2
```

### Legenda

A legenda é escolha do usuário. Se ele ainda não disse, pergunte antes de escrever o roteiro.

- `legendas: true` no cabeçalho coloca a legenda.
- `legendas: false` no cabeçalho tira a legenda. Use só `true` ou `false`, porque qualquer outro valor desliga.
- Sem a linha, vale o padrão do perfil. Os 5 perfis atuais mostram legenda.
- `legenda_tira` é um texto de cena do `colagem_editorial`. A linha `legendas:` não controla esse texto.
- O vídeo final com fala sai com um arquivo `.srt` ao lado, mesmo com `legendas: false`.

### Nome do canal

A linha `canal: Nome` no cabeçalho mostra o nome no alto do vídeo. Só os perfis com `sobreposicao` no `perfil.json` usam essa linha.

### Roteiro igual à fala
Grave a transcrição da fala em `material/transcricao.txt`, ou passe `--transcricao=<arquivo>` a `validar` e a `criar`. O sistema compara a transcrição com o roteiro.

- Um "não" ou um número que falta ou muda é erro.
- Outra palavra que muda é aviso.
- Sem transcrição, `validar` diz "Fala × roteiro: não conferido".

### Filme antigo

A linha `filme_antigo: 0` a `1` no cabeçalho dá a força do efeito. Ela vale mais que o campo `filme_antigo` do `perfil.json`. Sem os dois, o vídeo sai sem o efeito.

O parâmetro `filme=troca` numa cena faz o filme escorregar no começo dela. Use de 1 a 4 trocas num vídeo de mais de 1 minuto. Marque `filme=troca` só na mudança real de tópico. A folha rápida e as thumbs saem sem o efeito.

Com o efeito ligado, a cena com `filme=troca` entra por corte seco quando o roteiro não escolhe a transição. Se ele escolhe outra, o `plano` avisa. O `validar` avisa o valor desconhecido de `filme` e a troca na primeira cena.

Com o efeito ligado, o projetor e o chiado tocam no começo e no fim. O sistema escolhe quais trocas têm som: no máximo 2, a 60 s ou mais do começo, do fim e da última troca com som. A troca sem som continua com o escorregão. A força multiplica o volume, e o campo `mixagem.som_do_filme_abaixo_da_voz_db` do perfil dá a distância da voz (padrão 16). A linha `som_do_filme: nao` no cabeçalho tira só o som. O `plano` mostra os segundos.

Para pedir um desses sons num ponto, escreva `~ projetor_rodando d3` (ou `duracao=3`). Ele é um efeito comum e conta no limite por minuto.

### Música de fundo

A linha `musica: arquivo="..." volume=0.07` no cabeçalho põe a música de fundo. A engine baixa a música durante a fala.

- Se o `perfil.json` tem o bloco `mixagem`, escreva a linha sem `volume`. A engine calcula o volume.

- `musica: nenhuma` faz o vídeo sair sem música, em todos os perfis. O `validar` não avisa.
- O perfil com `exige_musica_por_padrao` no `perfil.json` avisa quando falta a linha. O `REGRAS.md` dele diz como escolher a faixa e o volume.

### Idioma

- A linha `idioma:` define o idioma do projeto. Sem a linha, vale `pt-br`.
- Qualquer código serve, como `en-us` ou `ja`. A opção `--idioma` vence a linha.
- As vozes locais têm padrão só para alguns idiomas. Kokoro: `pt`, `en`, `es`, `fr`, `it`, `hi`, `ja` e `zh`. Magpie: `pt`, `en` e `es`.
- Para outro idioma, declare `@narrador` ou use áudio externo.
- Para fixar uma voz local, escreva no cabeçalho `@narrador: kokoro pm_alex | vel 1.05 | idioma pt-br`.

### Cuidados

- Não use `|` fora de aspas no valor de um parâmetro, porque `|` separa as colunas da linha `==`. Em listas (`itens`, `legenda_tira`), use `;`.
- No `lancamento`, `itens` e `novo` aceitam `|` dentro de aspas: `itens="09:00 Ana|Corte;10:30 Bruno|Barba"`.
- Respeite `cenas_permitidas` e `max_chars_param` de `perfis/<id>/perfil.json`.

### Recorte de uma figura

O perfil `ensaio_vivo` usa a figura separada da obra e o fundo sem ela.

```bash
npm run -s cli -- recortar assets/imagens/<obra>.jpg --figura="x,y;x,y;x,y" --saida=<nome>
```

Os pontos são frações de 0 a 1. Use um `--figura` para cada figura. O comando grava `assets/imagens/<nome>_recorte.png` e `<nome>_fundo.jpg`. Abra o recorte e confira a borda.

## 9. Instalação opcional

Voz local Kokoro, sem chave. No Windows, use o Git Bash. No Linux, os comandos rodam no `bash` e no `fish`.

```bash
curl -fL --create-dirs https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx -o assets/modelos_tts/kokoro-v1.0.onnx
curl -fL --create-dirs https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin -o assets/modelos_tts/voices-v1.0.bin
```

Alinhamento fino (MMS_FA) para o áudio externo. Sem ele, a engine estima o tempo de cada palavra.

```bash
# Linux
python3 -m venv .venv_ia
.venv_ia/bin/python -m pip install torch torchaudio -r requirements_ia.txt

# Windows
py -3 -m venv .venv_ia
.venv_ia\Scripts\python -m pip install torch torchaudio -r requirements_ia.txt
```

## 10. Variáveis de ambiente

Coloque as variáveis no `.env`. O modelo é o `.env.exemplo`. O `preparar`, o `studio` e o `npm test` não leem o `.env`.

| Variável | Efeito |
|---|---|
| `HS_GL` | Força o modo gráfico do render: `angle`, `swangle`, `egl`, `swiftshader` ou `vulkan`. |
| `HS_CODIFICADOR` | `gpu` usa a placa de vídeo no vídeo final. O padrão é o `libx264`. |
| `HS_CHROME` | Caminho de outro Chrome para o render. |
| `HS_NAVEGADORES` | Número de navegadores do render. Padrão: até 3. |
| `HS_CONCORRENCIA` | Quadros ao mesmo tempo em cada navegador. |
| `HS_TTS_PARALELO` | Falas do Magpie ao mesmo tempo. Padrão: 4. |
| `HS_RAIZ_DADOS` | Outra pasta para `assets/`, `input/`, `projetos/` e `output/`. |
| `HS_IA_URL`, `HS_IA_CHAVE` | API compatível com OpenAI, para o provedor `api`. |
| `NVIDIA_API_KEY` | Roteirista NVIDIA e voz Magpie. Aceita mais de uma chave, separadas por vírgula (`chave1,chave2`): se a NVIDIA recusar uma, o projeto usa a próxima. |
| `NVIDIA_TTS_FUNCTION_ID` | Outra função do Magpie. |
| `PEXELS_API_KEY` | Liga a busca de fotos no Pexels. |
| `PORT` | Porta da Cabine. Padrão: 3000. |

## 11. Regras para mudar o código

- `engine/` e `cabine/` rodam direto no Node, só com `.ts`. Os componentes `.tsx` entram por `perfis/registro_cenas.ts` e `engine/video/`.
- Carregue as fontes com `staticFile('fontes/<arquivo>.ttf')`. Nunca monte o caminho com `new URL(..., import.meta.url)`.
