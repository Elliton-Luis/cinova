# T42: explicação

O perfil `anuncio_venda` faz um anúncio curto, sem narração, com 4 cenas. O texto, as cores e a marca vêm do roteiro e do `perfil.json`.

## 1. Antes e agora

Antes não existia perfil de venda. Agora existe `perfis/anuncio_venda/` com `venda_gancho`, `venda_feed`, `venda_conversa` e `venda_oferta`.

O contrato mudou 2 vezes. As cenas de prédio e telhado saíram. Ficaram só os roteiros da Cinova.

## 2. O código que decide

Os comentários são desta explicação. `...` marca um corte no trecho.

### Parâmetro obrigatório (`engine/roteiro/validar.ts`)

```ts
for (const chave of METADADOS_CENAS[cena.tipo]?.parametros_obrigatorios ?? []) { // a ficha da cena diz o que é obrigatório
  if (!String(cena.params[chave] ?? '').trim()) {                               // ausente, vazio ou só espaço
    erros.push(`Cena "${cena.id}" (${cena.tipo}): falta o parâmetro obrigatório "${chave}".`); // o roteiro é recusado
  }
}
```

A engine não conhece o perfil. Os outros perfis novos usam o mesmo laço.

### Som no quadro da ação (`engine/audio/sons_da_timeline.ts`)

```ts
const { duracao } = cena.timeline;
const acoes = METADADOS_CENAS[cena.roteiro.tipo]?.instantes_das_acoes?.(cena.roteiro.params, duracao, fps); // a cena informa os quadros
return (acoes?.[r.acao] ?? [])
  .filter((quadro) => quadro < duracao)                      // ação depois do fim não toca
  .map((quadro) => Math.max(quadro, cena.atraso));           // nenhum som antes do atraso de começo da cena
```

O desenho e o som leem os mesmos números, de `cenas/comum/tempos.ts`.

### Lista e fundo fora da faixa (`cenas/comum/parametros.ts`)

```ts
const escrito = txt(p, chave).trim().toLowerCase();
const nome = APELIDOS[escrito] ?? escrito;                                   // principal, secundaria e apoio viram cor
return NOMES_DE_FUNDO.includes(nome) ? (nome as NomeDoFundo) : padrao;       // fundo desconhecido usa o padrão da cena
// lerLista: split(';') ... .slice(0, MAXIMO_DE_ITENS[chave])                // acima de 5, ficam os primeiros
```

### Margens (`cenas/comum/quadro.ts`)

```ts
const area: Caixa = deitado
  ? { x: 110, y: 90, w: width - 220, h: height - 180 }
  : { x: 70, y: Math.round(height * 0.125), w: width - 140, h: Math.round(height * 0.69) }; // em pé: de 12,5% a 81,5%
```

### Letra que diminui (`cenas/comum/layout_letras.ts`)

```ts
const total = tamanhos.reduce((soma, t) => soma + t * ALTURA_DA_LINHA, 0); // altura de todas as linhas
const escala = Math.min(1, altura / total);                                // só encolhe, nunca corta
```

## 3. Escolhas

- As cenas usam margens próprias, e não o `useTela` da base. As margens da base mudam com a legenda.
- O catálogo do perfil fica em `perfis/anuncio_venda/catalogo.ts`. `perfis/catalogo_cenas.ts` só o junta.
- `engine/roteiro/parser.ts` fixa `arquivo_historico` para roteiro sem `perfil:`. Sem isso, `anuncio_venda` vira o primeiro da lista.

## 4. Como cada critério é provado

| Critério | Teste |
|---|---|
| 1. `validar` e obrigatórios | `T42 comp. 1: validar aceita cinova_... sem erro` e `... sem <parametro> (ausente ou vazio) e erro que cita a cena e o parametro` |
| 2. Fora da faixa | `T42 comp. 2: fundo desconhecido usa o padrao`, `... lista acima do limite mostra so o que cabe` |
| 3. 40 caracteres | `T42 comp. 3: texto de 40 caracteres no gancho cabe nos dois formatos` |
| 4. Destaque ausente | `T42 comp. 4: destaque e riscado que nao estao no texto sao ignorados` |
| 5. Foley e volume | `T42 comp. 5: ... tem foley dentro de cada cena de acao`, `... fica entre -20 e -14 LUFS` |
| 6. Contraste | `T42 comp. 6: contraste de 4,5 ou mais no fundo <cor>` |
| 7. Margens | `T42 comp. 2, 6 e 7: cada cena de ... mostra os textos, dentro da tela e com contraste` |
| 8. Quadro 0 | `T42 comp. 8: o quadro 0 de ... ja tem texto legivel` |
| 9. Final | `T42 comp. 9: ... termina com marca, chamada e aviso por 2 s ou mais` |
| Nunca | `T42 nunca: nenhum texto ... tem porcentagem, preco...`, `T42: as cenas nao fixam marca, e a engine nao conhece o perfil` |

## 5. Estado dos testes

- Hoje rodei sem navegador: `anuncio_roteiros`, `anuncio_videos`, `anuncio_som`, `videos_dos_modelos`, `roteiro_e_perfis` e o `typecheck`. Todos passaram.
- Não rodei os testes de tela. A última rodada em `out/bastidores/ci/logs/` passou (30/12, entre 07:33 e 07:34).
- Depois dessa rodada, arquivos compartilhados de `engine/` mudaram. Os testes de tela não rodaram de novo.

## 6. O que falta e o que sobra

- **Contrato e site divergem.** O contrato pede `anuncio-cinova-em-pe`. O site tem `academia-em-pe`, e o teste confere esse (commit `0bf0345`).
- O teste de foley não cobre `venda_feed`.
- O teste de volume usa só o roteiro 9:16.
- Nenhum teste confere o trecho parado de 1,5 s, nem o limite de 9 palavras grandes.
- Nenhum teste confere a licença da música. `assets/indice.json` diz CC0.
- Um revisor leu o código antes do commit e aprovou. Ele não leu linha por linha a maior parte dos desenhos.
- Eu não assisti nem ouvi os vídeos. Não sei se uma pessoa ouviu o áudio.

## 7. Arquivos do commit

**Atenção:** o commit só da T42 não compila. `perfis/catalogo_cenas.ts` importa os catálogos da T42 à T45 e do `ensaio_vivo`. Os arquivos do perfil já trazem a T46. Recomendo um commit único, ou separar trecho por trecho com `git add -p`.

Só da T42:

- `perfis/anuncio_venda/` (a pasta inteira; inclui código da T46)
- `exemplos/anuncios/cinova_9x16.txt`, `cinova_16x9.txt`
- `assets/musicas/disco_challenge_komiku_0ed59847e1d9.mp3` (o `.gitignore` o esconde: use `git add -f`)
- `tests/anuncio_de_teste.ts`, `anuncio_fundos.test.ts`, `anuncio_limites.test.ts`, `anuncio_roteiros.test.ts`, `anuncio_som.test.ts`, `anuncio_som_de_teste.ts`, `anuncio_tela_de_teste.ts`, `anuncio_tela_deitado.test.ts`, `anuncio_tela_em_pe.test.ts`, `anuncio_videos.test.ts`
- `docs/tasks/t42_anuncio_de_venda.md` e este arquivo

Partilhados (também de outras tasks):

- `perfis/catalogo_cenas.ts`, `perfis/registro_cenas.ts` (T42 a T46, `ensaio_vivo`)
- `engine/contratos.ts`, `engine/roteiro/validar.ts`, `engine/audio/sons_da_timeline.ts`, `engine/roteiro/parser.ts`
- `assets/indice.json` (T42 e T44)
- `tests/contraste_de_teste.ts`, `tests/auditoria_de_teste.ts`, `tests/roteiro_e_perfis.test.ts`, `tests/videos_dos_modelos.test.ts`
- `docs/formatos/README.md`
- `tests/cores_fora_do_hex.test.ts` e `tests/pacote_sem_navegador.ts` (com T43, T44 e T45)
