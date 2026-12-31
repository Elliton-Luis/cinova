# T44: perfil `lancamento` e 1 vídeo de demonstração

**Objetivo:** modelo pronto de lançamento ou demonstração de produto digital (aplicativo, site, sistema), que serve a qualquer cliente.
**Porquê (usuário, 2026-12-29):** "estudar modelos de videos que empresas pagam para fazer e aprendermos a fazer melhor e mais rápido, algo que venda, que impressione e deixar como perfil pre pronto"; "vamos fazer mais genérico"; "faltou os outros".
**Estudo:** `out/bastidores/modelos/lancamento.md` (local; tempos são dedução).

## A ideia que impressiona
A tela do produto é **reconstruída em código**: as peças da interface chegam em camadas, se encaixam e passam a funcionar. A câmera entra em close no detalhe que importa, e o cursor faz a ação de verdade.

## Visual
- Escuro e preciso: fundo `#0F1115`, interface clara `#FFFFFF` e `#F3F4F6`, texto `#F5F5F2`, cor 1 `#C8F04B` (lima), cor 2 `#FF6B4A`. Títulos em Archivo pesado, interface em Inter.
- Contraste forte entre o palco escuro e a interface clara. Sombra curta e dura, leve inclinação 2D das camadas na entrada, que termina reta.
- Movimento rápido e seco, com desaceleração longa. Cortes na batida da música. Simétrico e centralizado.
- "NÃO PODE TER CARA DE IA": sem gradiente roxo ou azul, vidro, neon, partículas, emoji ou painel genérico cheio de gráficos sem sentido. Todo texto da interface é real e legível.

## Onde cada peça vai
- `perfis/lancamento/`: `perfil.json`, `REGRAS.md`, `exemplo.txt`, `exemplo.mp4` (10 s, 540×960, até 1,5 MB), `corte_do_exemplo.json`, `catalogo.ts`, `cenas/` e `cenas/interface/` (peças da tela).
- Roteiro: `exemplos/lancamento/agenda_do_dia.txt` (9:16). Site: `site/videos/restaurante-em-pe.mp4` e `.jpg`, 720×1280, até 4 MB, `+faststart`.

## As 5 cenas (obrigatórios em negrito)
1. `lanca_gancho`: **`texto`**, `destaque`. Poucas palavras enormes, até 40 caracteres; uma peça da interface já atravessa a tela.
2. `lanca_tela`: **`produto`**, **`titulo`**, `itens` (lista com `;`, de 2 a 5, cada um `texto|detalhe`). O celular (9:16) ou a janela (16:9) se monta em camadas, com a lista do cliente.
3. `lanca_acao`: **`titulo`**, **`campo`**, **`digitado`**, `botao`. Close: o cursor ou o dedo digita e aperta.
4. `lanca_resultado`: **`titulo`**, `itens` (como acima), `novo` (item que entra), `aviso_na_tela`. O item novo encaixa na lista e o aviso chega.
5. `lanca_final`: **`marca`**, **`chamada`**, `apoio`, `aviso`. Parado por pelo menos 3 s.

## Roteiro de demonstração (textos exatos, de 20 a 28 s)
1. gancho "Agenda cheia. / Cabeça leve." destaque "Cabeça leve."
2. tela: produto "Agenda do Dia", titulo "Tudo num lugar só.", itens "09:00 Ana|Corte;10:30 Bruno|Barba;14:00 Carla|Escova"
3. acao: titulo "Marque em segundos.", campo "Nome do cliente", digitado "Diego", botao "Confirmar"
4. resultado: titulo "O cliente recebe o aviso.", itens iguais aos da cena 2, novo "16:00 Diego|Corte", aviso_na_tela "Horário confirmado"
5. final: marca "Agenda do Dia", chamada "Comece hoje", apoio "O seu dia, em ordem.", aviso "Produto fictício. Vídeo de demonstração."

## Comportamentos e proibições
Valem os comportamentos 1, 3 (margens de 12% e 18% em 9:16), 4 a 8 da T43 e os "Nunca" e "Não mexer" dela, com `parametros_obrigatorios` e `minimo_de_itens` do catálogo. Item sem `|` sai só com o texto. Lista acima do limite: ficam os primeiros.

## Prova
`tests/lancamento_*.test.ts`, vídeo final com `qualidade` e folhas de quadros em `out/bastidores/lancamento/`, com os quadros de cada corte.
