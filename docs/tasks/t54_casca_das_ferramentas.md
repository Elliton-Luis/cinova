# T54: casca das ferramentas

**Objetivo:** o jeito único de declarar, validar, chamar e listar uma ferramenta. O orquestrador é o Gemini Neon.
**Princípio:** "ter muitas ferramentas e 1 orquestrador muito bom" (usuário, 2026-12-31).
**Onde:** `cabine/ferramentas/` (`tipos.ts`, `validar_entrada.ts`, `executar.ts`, `catalogo.ts`). `cabine/cli.ts` ganha só a chamada. As ferramentas antigas não mudam.

## Comportamentos
1. Uma ferramenta é um objeto: `nome`, `descricao`, `parametros`, `exemplo`, `gasta`, `executar(entrada)`. `executar` não imprime, não lê `process.argv` e não chama outra ferramenta.
2. Parâmetro: `nome`, `tipo` (`arquivo`, `numero`, `inteiro`, `opcao`, `texto`, `sim_nao`), `obrigatorio`, `padrao`, `minimo`, `maximo`, `opcoes`, `descricao`.
3. `cli -- <nome> --param=valor`. Não há parâmetro por posição. `sim_nao` aceita `--x` e `--x=nao`.
4. Entrada errada não executa nada. Todos os erros da entrada saem juntos. Códigos: `parametro_desconhecido` (com o nome mais parecido), `parametro_faltando`, `valor_invalido` (com o limite ou as opções), `arquivo_nao_encontrado`.
5. Com `--json`, stdout tem um objeto JSON só, em uma linha:
   - certo: `{"ok":true,"ferramenta":"…","resultado":{…},"avisos":[],"proximo":"…"}`
   - errado: `{"ok":false,"ferramenta":"…","erros":[{"codigo":"…","motivo":"…","como_corrigir":"…"}]}`
6. Sem `--json`: o mesmo conteúdo em linhas curtas. Os dois saem do mesmo objeto, já convertido por JSON.
7. Saída: 0 certo, 2 entrada errada, 1 falha na execução. Exceção não prevista vira `falha_interna`, inclusive a que escapa da Promise (evento `error` de um fluxo, rejeição sem `await`). A mensagem do erro não sai, porque pode ter segredo. Isso vale também para outros erros que escapem depois do primeiro, até o processo sair. O stderr recebe uma linha: `falha_interna <codigo do sistema> em <até 3 locais do repositório, com linha>`.
8. Progresso só em stderr: `progresso 40%`, no máximo uma linha a cada 5 s. O valor fica entre 0 e 100, e valor não finito é ignorado.
9. `cli -- ferramentas` lista nome e descrição. Com `--json`, traz tudo, menos `executar`. `cli -- ferramentas --nome=<x>` mostra uma. A lista e a validação leem o mesmo objeto.
10. `resultado` em JSON tem até 4.000 caracteres. O que é maior vai para arquivo, e `resultado` traz o caminho. A ferramenta grava esse arquivo. Se `resultado` passar do limite, a casca devolve `falha_interna`.
11. Dois nomes iguais, ou nome igual a um comando antigo, falham ao carregar.

## Assinaturas
- `executar(entrada, contexto)` devolve `{ resultado, avisos?, proximo? }`, direto ou em Promise. `contexto.progresso(porcento)` informa o andamento.
- `executarFerramenta(ferramenta, args, saidas)` devolve o código de saída. `saidas` tem `stdout`, `stderr` e, opcional, `agora` (relógio em ms).
- `montarCatalogo(ferramentas, comandosAntigos)` devolve `{ ferramentas, achar(nome) }`.
- `listarFerramentas(catalogo, args, saidas)` atende o item 9. Nome que não existe: `valor_invalido`, saída 2. O teto do item 10 não vale para a lista.
- Erro previsto: a ferramenta lança `FalhaDaFerramenta(codigo, motivo, comoCorrigir)`. Sai com esse código e saída 1.
- `arquivo` relativo é procurado na pasta atual e depois em `RAIZ_DADOS`. Chega a `executar` como caminho absoluto.

## Prova
Uma ferramenta de mentira, só nos testes, cobre 1 a 11 sem navegador. `npm run typecheck` passa.
