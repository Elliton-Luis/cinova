# T20: pacote de publicação e legenda em inglês (ideias 12 e 15)

**Objetivo:** uma pasta com tudo o que o YouTube pede.
**Fonte:** "a ideia é ter o video pronto ao fim, thumbs, titulo, descrição, tudo" (2026-12-27).
**Depende de:** T14 (créditos pela ficha) e T16 (fontes).

## Onde cada peça vai
- `projetos/<perfil>/<id>/publicacao.txt`: escrito pelo agente.
- `output/<perfil>/<id>_publicacao/`: `thumb_1.jpg` a `thumb_3.jpg`, `titulo_e_descricao.txt`, `legenda_<idioma>.srt`.
- `engine/publicacao/`: `ler_publicacao.ts`, `capitulos.ts`, `creditos.ts`, `legenda_traduzida.ts` (puras) e `montar_pacote.ts`.
- `perfis/ensaio_escuro/thumb/`: o desenho da thumb. O `perfil.json` diz que o perfil tem thumb.

## Comportamentos
1. `cli -- pacote <id>` exige o vídeo final que combina com o projeto atual. Senão: `Execute produzir de novo.`
2. `publicacao.txt` tem `titulo:`, `outros_titulos:` (até 3), `thumb_imagem:`, `thumb_foco:`, `thumb_frase:` (até 24), `thumb_risco:` (a palavra negada) e `descricao:` até o fim do arquivo.
3. Título com mais de 100 caracteres: erro. Com mais de 60: aviso de corte no celular. Descrição final com mais de 5.000 caracteres: erro.
4. O aviso aparece quando o título repete a frase da thumb.
5. **Thumb:** a T28 substitui este item. 1280×720, JPEG até 2 MB, um rosto ou uma obra, a frase e o risco. O comando gera também `thumb_pequena.jpg`, com 168×94, para conferir a leitura.
6. **Capítulos:** `capitulo="..."` numa cena marca o começo de um capítulo. O primeiro é sempre `0:00`. Com menos de 3 capítulos, ou com um menor que 10 s, a descrição sai sem capítulos, e o comando diz por quê.
7. **Créditos:** a lista de obras e a música que o vídeo usa de verdade, com autor, título e licença. CC BY sem autor: erro. Obra sem ficha: aviso com o endereço de origem.
8. **Legenda em outro idioma:** `legenda_en.txt` na pasta do projeto tem uma linha por bloco do `.srt`. O comando grava o `.srt` com os mesmos tempos. Número de linhas diferente: erro que mostra os dois números.
9. Rodar de novo troca os arquivos do pacote inteiro ou não troca nenhum.

## Nunca
- Nunca enviar nada ao YouTube.
- Nunca usar imagem gerada por IA na thumb.
- Nunca citar uma obra que não aparece no vídeo.

## Prova
O usuário escolhe entre 3 thumbs do mesmo vídeo, vistas também no tamanho pequeno.
