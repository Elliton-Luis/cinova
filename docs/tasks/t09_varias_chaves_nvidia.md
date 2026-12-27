# T09: aceitar mais de uma chave da NVIDIA

**Objetivo:** `NVIDIA_API_KEY` aceita uma ou mais chaves. Se a NVIDIA recusar uma chave, o projeto usa a próxima.
**Fonte:** pedido do usuário de 2026-12-27: "coloque que ele aceita mais de uma, por enquanto vai ser só uma mesmo".

## Decisões
- O nome da variável continua `NVIDIA_API_KEY`. As chaves ficam separadas por vírgula: `NVIDIA_API_KEY=chave1,chave2`. É o mesmo formato de `ELEVENLABS_KEYS`, que o usuário já usa.
- Não há escolha de chave na Cabine nem na CLI.

## Onde cada peça vai
- `engine/ambiente/chaves_nvidia.ts`: exporta `listarChavesNvidia(valor?: string): string[]`. Sem argumento, lê `process.env.NVIDIA_API_KEY`.
- `engine/roteiro/provedores_texto.ts`: usa a função nova nos três pontos que hoje leem a variável.
- `engine/audio/motores/chaves_nvidia.py`: exporta `listar_chaves(valor)` e `sintetizar_com_chaves(clientes, chamar)`. Só usa a biblioteca padrão, para o teste rodar sem `riva` instalado.
- `engine/audio/motores/magpie.py`: usa o módulo novo.
- `docs/guia_agente.md`: a linha de `NVIDIA_API_KEY` explica o formato.

## Comportamentos
1. A lista separa por vírgula, tira espaços em volta, ignora parte vazia e tira repetida. A ordem é a do arquivo. `"a, b,,a"` vira `["a", "b"]`.
2. Com uma chave só, tudo funciona como hoje, inclusive as mensagens de erro.
3. Variável ausente, vazia ou só com vírgulas e espaços: o provedor `nvidia` fica indisponível e dá `NVIDIA_API_KEY não configurada.` O Magpie sai com a mensagem atual.
4. No provedor de texto (`listarModelos` e `gerar`), HTTP 401, 402, 403 ou 429 passa para a próxima chave, na ordem. Cada chamada tenta cada chave no máximo uma vez e começa pela primeira.
5. Outro erro (HTTP 400, 404 ou 500, tempo limite, falha de conexão, resposta sem texto) não troca de chave: o erro sai como hoje.
6. Com duas ou mais chaves e todas recusadas, a mensagem é `NVIDIA Build: as <N> chaves foram recusadas. Última resposta: HTTP <código> ao acessar <rota>.`
7. No Magpie, `sintetizar_com_chaves(clientes, chamar)` recebe um cliente por chave e chama `chamar(cliente)`. Se a exceção tem `code()` com nome `UNAUTHENTICATED`, `PERMISSION_DENIED` ou `RESOURCE_EXHAUSTED`, passa para o próximo cliente. Outra exceção sobe na hora. Se todos recusam, sobe a última exceção.
8. As 4 tentativas com espera que o Magpie já faz continuam. Cada tentativa percorre as chaves.
9. O processo filho de `agy` e de `opencode` não recebe `NVIDIA_API_KEY`, `HS_IA_CHAVE`, `PEXELS_API_KEY`, `ELEVENLABS_KEYS` nem `FREESOUND_API_KEY`.

## Nunca
- Nunca uma chave, nem parte dela, aparece em mensagem de erro, log ou arquivo.
- Nunca a lista inteira com vírgulas vai no cabeçalho `Authorization`.

## Não mexer
- Os outros provedores (`api`, `agy`, `opencode`), fora o item 9. A transcrição de áudio fica para outra task.

## Cuidados
- Nenhum teste usa a rede nem a chave real. Ninguém lê nem mostra o `.env`.
