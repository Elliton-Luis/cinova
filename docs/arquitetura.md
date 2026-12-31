# Arquitetura

O sistema gera vídeos **100% 2D** (`9:16` e `16:9`) por código, no Windows e no Linux. Ele tem **3 camadas**.

```
├── engine/          # 1. núcleo técnico, sem estilo
│   ├── contratos.ts # interfaces entre perfis, pipeline, render e adaptadores
│   ├── ambiente/    # escolhe Python, modo gráfico e codificador em cada sistema
│   ├── roteiro/     # leitura, validação, idiomas, prompt e adaptadores de LLM
│   ├── audio/       # alinhamento, TTS, foley e mixagem em 48 kHz
│   ├── midia/       # acervo e busca de fotos livres
│   ├── video/       # composição 2D no Remotion
│   ├── render/      # segmentos por cena, composição do MP4 e qualidade
│   └── ciclo/       # orquestrador, manifesto, recados, aprovação e limpeza
│
├── perfis/          # 2. modelos de vídeo (regras, tema, foley, cenas 2D e exemplo)
│   ├── _base/
│   ├── colagem_editorial/
│   ├── documentario_escuro/
│   ├── arquivo_historico/
│   └── minimalista_dados/
│
├── cabine/          # 3. Cabine web (pagina/) e linha de comando
│
├── assets/          # fontes, sons, músicas, fotos e indice.json
├── input/           # só a entrada; input/lives/ é por onde a live entra
├── projetos/        # <perfil>/<data_nome>/manifesto.json
├── lives/           # <data>_<nome>/: uma live, com os cortes
├── marcas/          # <marca>/mascara.png: as identidades
└── output/          # <perfil>/<id>.mp4
```

## Mapa do fluxo

- `input/` é só a entrada. O que entra ali vai para outra pasta.
- `projetos/` tem os vídeos com roteiro em andamento.
- `lives/` tem as lives, com os cortes.
- `output/` tem os vídeos com roteiro prontos.
- `marcas/` tem as identidades.

### A pasta de uma live

```
lives/<data>_<nome>/
  original.<ext>          o vídeo, sem mudança
  live.json               ficha da live
  som/                    som.ogg, som_<de>_<ate>.ogg
  transcricao/            palavras_<chave>.json, trabalho_<chave>.json
  cortes/<nn>_<titulo>/   video.mp4 e corte.json
```

A pasta é completa: nenhum `.json` guarda caminho de fora. Copie a pasta para outro computador e continue.

1. Ponha o vídeo em `input/lives/`.
2. `live-guardar` cria a pasta e move o vídeo para ela.
3. `audio-extrair` grava o som em `som/`.
4. `audio-transcrever` grava as palavras em `transcricao/`.
5. `corte-montar` grava o corte em `cortes/`.

## Instalação (`cabine/preparar.ts`)

`npm run preparar` instala os pacotes Node, o `.venv`, o `requirements.txt` e o Chrome do Remotion.
Ele só confere o Node.js, o FFmpeg e o Python do sistema. Com `--verificar`, ele não instala nada.

## Etapas do projeto (`manifesto.json`)

Cada etapa guarda `status`, `progresso_pct` e `hash_entrada`.

1. **Ingestão:** move os arquivos de `input/` para `originais/`.
2. **Roteiro:** valida o `roteiro.txt` contra o `perfil.json`. Com áudio externo ausente, o projeto para em `aguardando_audio`.
3. **Mídia:** usa as fotos do projeto e do acervo. Cena sem foto e com `busca_imagem`: busca no Wikimedia Commons, no Openverse ou no Pexels (com chave). O `manifesto.json` guarda a foto de cada cena. Uma cena pode ter mais de um campo de imagem (`campos_de_imagem` no catálogo); a chave do segundo formato é `<cena>:<campo>`.
4. **Áudio:** alinha o áudio externo às palavras, ou cria as falas por TTS. Depois mixa `audio_final.wav` em 48 kHz.
5. **Prévia:** renderiza cada cena em um clipe próprio e monta `intermediarios/previa.mp4`.
6. **Qualidade:** mede LUFS, True Peak, margem fala×fundo, YAVG e resolução. O projeto fica em `em_revisao`.
7. **Final:** gera `output/<perfil>/<id>.mp4` em escala 1.0.

## Render

- Cada quadro sai do navegador em JPEG 100, na prévia e no final.
- Cada cena vira um clipe H.264 CRF 0 `yuv444p` em `intermediarios/cenas/`. A engine reaproveita os clipes das cenas que não mudaram.
- Cada cena recebe `params`, `duracao` e `palavras` (tempo da fala, em quadros desde o começo da cena). A cena marcada com `usa_tempo_da_fala` no catálogo é refeita quando o tempo de uma palavra muda.
- A prévia usa escala 0.5 quando mais de 25 s de cenas faltam no cache de escala 1.0. Senão, usa escala 1.0.
- O vídeo final usa `libx264 -preset slow -crf 18`, com teto de 8 Mbps, BT.709 e AAC 48 kHz. Os 5 perfis não têm grão (`grao_1080p: 0`).
- A engine grava o MP4 em um arquivo temporário. Se a geração falha, o vídeo anterior continua igual.

## Pausa (`engine/audio/pausas_na_timeline.ts`)

`pausa=` numa cena acrescenta tempo depois da fala. A timeline guarda as pausas em `pausas`, e sem pausa ela fica como antes.

- O áudio externo é cortado no silêncio entre as cenas. Cada trecho anda a soma das pausas anteriores.
- Falas, palavras, cenas, legendas, sons e `.srt` andam o mesmo tanto. A legenda some até 0,4 s depois da última palavra.
- Na pausa, `engine/audio/musica_na_pausa.ts` toca uma cópia da música sem a redução pela voz, de 4 a 10 dB abaixo da voz.

## Camadas por cima das cenas

A montagem final desenha o nome do canal e a linha de progresso (`sobreposicao` no `perfil.json`) com libass. Elas não entram no hash dos segmentos.
`legenda.estilo: "frases"` pede a legenda em frases, com a fonte de `assets/fontes/`. O `.srt` usa os mesmos trechos.
No catálogo, `usa_movimento` põe o movimento da obra no hash, porque ele depende das cenas vizinhas.

## Prévia de uma cena

`conferir --cena=<id_cena>` grava `intermediarios/previa_cena.mp4`, com o trecho de áudio e de legendas da cena.
A prévia completa, a folha de contato, a qualidade e o estado não mudam.

## Aprovação

O vídeo final guarda uma assinatura do roteiro, da voz, do áudio, das fotos e do perfil.
O `aprovar` exige essa assinatura igual à do projeto atual e uma qualidade sem falhas. `--forcar` ignora só a qualidade.
A aprovação guarda os assets marcados em `assets/` e apaga apenas `intermediarios/`.

## Idiomas

O padrão é `pt-br`, e a engine aceita qualquer código de idioma (`engine/roteiro/idiomas.ts`).
Textos sem espaços, como japonês e chinês, são divididos em palavras por `Intl.Segmenter`.
Se a maioria das palavras usa outro alfabeto, o alinhamento é proporcional, sem o modelo fonético.

## Cabine

- Atende só em `127.0.0.1`, sem login. Ela recusa pedidos de outra origem.
- Faz uma operação por vez em cada projeto.
- A página lê `/api/pulso` e atualiza sozinha.
- Ela serve para acompanhar, ver, editar e citar. Quem cria o projeto é o agente.
- Os recados ficam em `recados.md`, na pasta do projeto (`engine/ciclo/recados.ts`).
- Cada perfil mostra o `exemplo.mp4`. O comando `gerar-exemplo` refaz o vídeo.

## Limpeza (`engine/ciclo/limpeza_fabrica.ts`)

Exige `CONFIRMAR_LIMPEZA` e aceita simulação. Um escopo desconhecido é erro. Tem 5 escopos:

- `intermediarios`: apaga as pastas `intermediarios/`.
- `assets_baixados`: apaga fotos e músicas do acervo e mantém o `assets/indice.json`. Apaga também os `.wav` de `assets/sons/` que não são do foley do projeto. Mantém as fontes e o foley.
- `projetos_e_outputs`: esvazia `input/`, `projetos/` e `output/`. Não apaga `input/lives/`: ali pode estar o único original.
- `configuracoes`: volta o `cabine_config.json` ao padrão. Nunca toca no `.env`.
- `lives`: apaga o som de `lives/<pasta>/som/`, que se refaz, e as cópias de um `live-guardar` que parou no meio. Nunca apaga original, transcrição, corte nem arquivo do usuário. Só roda se você pedir este escopo.

As variáveis de ambiente estão no [guia do agente](guia_agente.md#10-variáveis-de-ambiente).
