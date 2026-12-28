# T10: perfil `ensaio_escuro`

**Objetivo:** um perfil simples e bem acabado para vídeos falados de opinião, filosofia e história, com textos que entram no tempo da voz.
**Fonte:** pedido do usuário de 2026-12-27: "um video mais simples, embora muito bem feito"; "eu gosto dessas cores amarelo, vermelho e preto"; "gostei, pode criar o perfil com esse visual", sobre `out/bastidores/amostra_visual/amostra_visual.mp4`.
**Referência visual:** código da amostra aprovada em `out/bastidores/amostra_visual/src/index.tsx` e as imagens de `out/bastidores/referencias_ensaio/`. A pasta `out/` não vai para o Git: copie o que for preciso. As imagens mostram a organização da tela; nunca copie textos nem imagens delas.

## Decisões
- Padrão `16:9`, 24 fps, sem grão. Funciona também em `9:16`.
- Cores: fundo `#0D0A09`, texto `#EDE6D6`, texto suave `#8F887B`, amarelo `#E0AD3C` (destaque), vermelho `#D9322A` (carimbo e alerta).
- Fontes OFL: Cormorant Garamond (títulos), Inter (corpo), Bebas Neue (carimbo) e IBM Plex Mono Regular (chapéu e datas). Os arquivos estão em `out/bastidores/amostra_visual/publico/`.
- O fundo tem textura leve e parada, e poucos pontos de poeira. O visual fica parado quando ninguém fala, sem enfeite.

- **Tom** (usuário, 2026-12-27: "um ar intelectual, mas que seja compreensivel por qualquer um, imagens mostrando, evite criar imagens como fazemos nos shorts, exceto se for realmente preciso"): imagens reais primeiro (pintura, gravura, manuscrito, mapa, foto de época). Desenho feito em código só quando nenhuma imagem real mostra a ideia. O texto na tela usa palavras simples e explica o termo difícil na primeira vez. O `REGRAS.md` traz essas regras.

## Onde cada peça vai
- `perfis/ensaio_escuro/`: `perfil.json`, `REGRAS.md`, `exemplo.txt`, `exemplo.mp4`, `corte_do_exemplo.json`, `exemplo_midia/` com `ORIGEM.md`, e `cenas/` com um arquivo por cena e um de peças comuns.
- `perfis/catalogo_cenas.ts` e `perfis/registro_cenas.ts`: as seis cenas.
- `assets/fontes/` e `assets/fontes/LICENCA.txt`: as quatro fontes. `perfis/_base/fontes.ts`: as famílias novas.
- Tempo da fala: função pura num `.ts` em `engine/roteiro/` (testável no Node). Reaproveite `palavrasVisiveis` de `engine/roteiro/palavras.ts`.
- `docs/formatos/README.md` e os textos que dizem "4 perfis".

## Cenas
| Tipo | Parâmetros |
|---|---|
| `ensaio_frase` | `texto` (até 110), `destaque` (palavras em amarelo com sublinhado ondulado), `chapeu` |
| `ensaio_comparacao` | `esq_titulo`, `esq_texto`, `dir_titulo`, `dir_texto`, `carimbo`, `carimbo_lado` (`esquerda` ou `direita`), `foco` (`esquerda`, `direita` ou vazio: o outro lado escurece) |
| `ensaio_imagem_texto` | `imagem`, `busca_imagem`, `credito`, `lado`, `chapeu`, `titulo` (até 60), `destaque`, `texto` (até 140), `carimbo` |
| `ensaio_imagem` | `imagem`, `busca_imagem`, `credito`, `faixa` (até 60), `carimbo`. A imagem fica inteira no centro, sobre ela mesma desfocada e escura |
| `ensaio_mapa` | `centro`, `ramos="Título: item, item; Título: item"` (2 a 4 ramos, até 3 itens cada), `alerta` (título do ramo em vermelho) |
| `ensaio_linha_tempo` | `titulo`, `subtitulo`, `eventos="1277\|texto;1323\|texto"` (2 a 5), `alerta` (datas em vermelho) |

## Comportamentos
1. O perfil aparece sozinho na lista de perfis, na Cabine e na CLI, sem `if` por perfil na `engine/`. Um roteiro com as seis cenas passa em `validarRoteiroContraPerfil`.
2. **Tempo da fala:** a composição entrega a toda cena, além de `params` e `duracao`, a lista `palavras` da cena: `{ texto, inicio, fim }`, em quadros contados do começo da cena. Sem fala ou sem tempo de palavras, a lista é vazia. As cenas antigas ignoram a lista e continuam iguais.
3. **Quando cada elemento entra** (função pura): a comparação ignora maiúscula, acento e pontuação.
   a. Em `ensaio_frase`, cada palavra do `texto` entra quando a palavra igual é dita, na ordem. Uma palavra não dita entra junto com a anterior que foi dita; antes da primeira dita, entra com ela.
   b. Os outros elementos entram na primeira vez em que a fala diz a primeira palavra do elemento com 4 letras ou mais (sem palavra assim, a primeira palavra).
   c. O parâmetro opcional `quando_<elemento>="palavra"` manda no item b. `palavra#2` é a segunda vez em que ela é dita. Elemento: o nome do parâmetro (`quando_carimbo`, `quando_dir_titulo`); em `ramos` e `eventos`, uma lista separada por `;`, na ordem. Se a palavra não é dita, vale o item b.
   d. Sem fala, ou sem achar a palavra, os elementos entram em intervalos iguais nos primeiros 60 % da cena, na ordem da leitura. O carimbo é o último.
   e. Nenhum elemento entra antes do que vem antes dele na ordem da leitura, exceto se `quando_` mandar. Todo elemento entra até 0,7 s antes do fim da cena. Título e imagem principal entram no começo, até 0,3 s, exceto se `quando_` mandar.
4. O cache dos segmentos: mudar o tempo de uma palavra refaz só as cenas que usam o tempo da fala. O catálogo marca essas cenas com `usa_tempo_da_fala: true`. Para as outras, o tempo das palavras não muda o hash. Mudar uma peça comum das cenas `ensaio_*` ou a função do tempo refaz os segmentos que a usam, e nenhum das outras cenas.
5. Texto no limite de caracteres cabe na tela nas duas proporções, sem cortar e sem encostar na borda (margem de 5 %). Texto longo diminui a fonte. Acentos aparecem inteiros.
6. O carimbo nunca cobre o texto ao lado dele.
7. Sem `imagem` e sem resultado de busca, a cena mostra só o texto, bem composto, sem quadro vazio. `credito` aparece pequeno, junto da imagem.
8. Parâmetro mal escrito (`ramos` sem `:`, `eventos` sem `|`, lista vazia) não quebra o render: o item aparece só com o que tem.
9. Tudo é determinístico: `useCurrentFrame()` e `random(seed)`.
10. O vídeo de exemplo segue os comportamentos 1 a 7 da T08: 10 s, 960×540, até 1,5 MB, sem narração, com sons, tema próprio, sem pessoa nem marca real, foto em domínio público ou CC0 com origem registrada. Ele mostra a frase, a comparação com carimbo e a imagem com texto.
11. `perfil.json`: `transicao_padrao` `dissolve`, legenda `editorial_limpa` na fonte Inter, `max_cenas` 200 (um vídeo de 10 minutos), `min_cenas` 3, e `brilho_min_yavg` medido num vídeo real do perfil. `foley_padrao` só com som que combina com o tempo da animação.
12. `REGRAS.md` explica quando usar cada cena, os limites de texto, uma troca visual a cada 4 a 8 s, no máximo um carimbo a cada 5 cenas, texto na tela que resume a fala em vez de repeti-la (exceto na frase de impacto), imagens livres para uso comercial (domínio público e CC0 primeiro; CC BY com crédito) e `quando_`.

13. Com `legendas: false`, as cenas `ensaio_*` centralizam o conteúdo na tela e a imagem usa até 84 % da altura em `16:9`, como na amostra aprovada. Com `legendas: true`, deixam livre a faixa da legenda. Ligar ou desligar a legenda refaz só essas cenas.

14. A medida de volume e de pico (`medirAudioEbur128`, em `engine/render/medicoes_de_midia.ts`) lê só o resumo final do FFmpeg (`Summary:`). As linhas por instante, que começam em -70 LUFS, não valem. Defeito achado no vídeo de teste de 119 s: mediu -70 LUFS num áudio de -14,2 LUFS.

15. Um elemento vazio não conta: não ocupa lugar na ordem, não atrasa os outros e não entra na divisão dos intervalos. O destaque do título entra junto com o título e não segura o texto. O `chapeu` entra no começo da cena, junto com o título.
16. Todo elemento, item de ramo e sublinhado termina a sua entrada antes do fim da cena.
17. As fotos soltas de `input/` vão sozinhas para `ensaio_imagem` e `ensaio_imagem_texto` sem imagem, como já vão para as cenas de foto atuais. O catálogo marca a cena que aceita foto; a engine não cita nome de cena nova.

## Nunca
- Nunca muda a aparência das cenas e dos perfis atuais.
- Nunca inclui arquivo de `out/` nem imagem das referências no projeto.

## Cuidados
- Arquivos de até 200 linhas e funções de até 40. Reaproveite `resolverSrcMidia` e a textura de papel, tornando públicos os ajudantes privados no lugar certo.
- Sem o alinhamento fino (`.venv_ia`), o tempo das palavras é uma estimativa. A task da transcrição resolve isso; não trate aqui.
