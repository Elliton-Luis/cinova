# Perfis de Vídeo 2D (Video Profiles)

Cada perfil vive em `perfis/<id>/` com seu contrato técnico (`perfil.json`) e suas diretrizes editoriais estritas (`REGRAS.md`). Novos perfis podem ser adicionados criando uma nova pasta em `perfis/` sem modificar a `engine/`.

| Perfil (`id`) | Proporção padrão | Identidade visual e quando usar | Regras estritas |
|---|---|---|---|
| `colagem_editorial` | `9:16` (aceita `16:9`) | Mesa analógica de papel (`#F1ECE1` / `#FAF7F1`), recortes, carimbos, balança/gráficos, `Archivo` + `DM Serif Display` e foley tátil automático (com ou sem voz). Veja também [colagem_editorial.md](colagem_editorial.md). | `perfis/colagem_editorial/REGRAS.md` |
| `documentario_escuro` | `16:9` (aceita `9:16`) | Documentário cinematográfico escuro (`#0B0D12`) com destaque ouro (`#E8B949`), `Barlow Condensed` + `Oswald` + `EB Garamond` e fotos com Ken Burns suave. | `perfis/documentario_escuro/REGRAS.md` |
| `arquivo_historico` | `16:9` (aceita `9:16`) | Dossiê investigativo sobre mesa escura (`#171411`), fotografias em ficha creme (`#E6DEC8`), `Cinzel` + `Special Elite`. | `perfis/arquivo_historico/REGRAS.md` |
| `minimalista_dados` | `9:16` (aceita `16:9`) | Grade técnica escura (`#0E1318`) com destaque ciano (`#38BDF8`), `Archivo` + `IBM Plex Mono`, foco em indicadores, economia e tecnologia. | `perfis/minimalista_dados/REGRAS.md` |
| `ensaio_escuro` | `16:9` (aceita `9:16`) | Ensaio falado de opinião, filosofia e história. Fundo quase preto (`#0C0B0A`), texto marfim (`#F3EDE2`), dourado (`#D4A857`) e vermelho (`#D4695A`), `Gelasio` + `Inter`, imagens reais livres e textos que entram no tempo da voz. | `perfis/ensaio_escuro/REGRAS.md` |
| `ensaio_vivo` | `16:9` (aceita `9:16`) | Ensaio falado em que a pintura faz o que a fala diz: quebra, cai, troca de mundo ou acende, com o texto que ensina por cima. Tema e fontes do `ensaio_escuro`, obra em tela cheia e pausas depois das frases fortes. | `perfis/ensaio_vivo/REGRAS.md` |
| `anuncio_venda` | `9:16` (aceita `16:9`) | Anúncio curto e sem narração que vende o produto de um cliente. Cartaz de rua com cores chapadas e letras enormes, `Archivo`, foley automático. | `perfis/anuncio_venda/REGRAS.md` |
| `explicativo` | `9:16` (aceita `16:9`) | Vídeo que explica um serviço ou processo: ilustração plana em fundo claro (`#F4F1EA`), 2 cores de marca (`#1F5AE0` e `#FF8A3D`), `Archivo` + `Inter`. A câmera viaja de estação em estação (com ou sem voz). | `perfis/explicativo/REGRAS.md` |
| `obra_em_etapas` | `9:16` (aceita `16:9`) | A obra do começo ao fim no mesmo terreno visto em corte: casa, prédio ou rua, com máquinas trabalhando. Fundo azul-petróleo (`#12343B`), `Barlow Condensed` + `IBM Plex Mono`, foley automático (com ou sem voz). | `perfis/obra_em_etapas/REGRAS.md` |
| `lancamento` | `9:16` (aceita `16:9`) | Lançamento ou demonstração de aplicativo, site ou sistema: palco escuro (`#0F1115`), interface clara montada em código, lima (`#C8F04B`) e coral (`#FF6B4A`), `Archivo` + `Inter`. O cursor faz a ação e os cortes caem na batida. | `perfis/lancamento/REGRAS.md` |

Cada perfil tem um vídeo de exemplo em `perfis/<id>/exemplo.mp4`. A Cabine mostra o vídeo em `Modelos`.

Os formatos de analog horror ainda não têm perfil neste projeto.
