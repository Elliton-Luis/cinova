# T45: explicação

O perfil `obra_em_etapas` mostra uma casa, um prédio ou uma rua em obra, no mesmo terreno visto em corte.

## 1. Antes e agora

Antes não existia modelo de obra. Agora existe `perfis/obra_em_etapas/` com 5 cenas.

## 2. O código que decide

Os comentários são desta explicação. `...` marca um corte no trecho.

### Valores fora da faixa (`cenas/comum/parametros.ts`)

```ts
const nome = txt(p, 'obra', 'casa').trim().toLowerCase().replace('é', 'e');    // "prédio" vale "predio"
return (OBRAS as readonly string[]).includes(nome) ? (nome as Obra) : 'casa';  // desconhecida vale casa
return Number.isFinite(n) ? Math.min(TOTAL_DE_ETAPAS, Math.max(1, n)) : 1;     // etapa de 1 a 4
```

### A obra continua entre as cenas (`cenas/obra_etapa.tsx`)

```ts
const p = numero - 1 + limitar((t - comeca) / (termina - comeca)); // p vai de numero-1 a numero; a etapa 2 começa onde a 1 acaba
```

A câmera depende só de `p` e da obra (`cenas/comum/mundo.ts`). Por isso o fim de uma cena é igual ao começo da outra.

### Cores do cliente (`cenas/comum/cores.ts`)

```ts
if (t.destaque.toUpperCase() === MARCA_DE_FABRICA.toUpperCase()) return t.fundo; // sem cor de cliente, nada muda
if (entre(grau, 18, 65)) return SOMBRA_DE_FABRICA;                               // amarelo e laranja: azul-petróleo
luz: MARCA_DE_FABRICA,                                                           // janela acesa sempre amarela
folha: verde(0.34),                                                              // planta nunca usa a cor do cliente
```

Outros tons escuros saem da cor do cliente, com contraste conferido. O azul-marinho é avivado, para continuar azul.

### Aviso de `obra` esquecida (`engine/roteiro/avisos_dos_parametros_do_video.ts`)

```ts
const valores = escritos.map((v, i) => v || (...padroes_do_video?.[chave] ?? '')); // cena sem "obra" conta como casa
if (new Set(valores).size < 2) return [];                                          // todas iguais: sem aviso
```

## 3. Escolhas

- A vista é fixa e a obra muda diante dela. O contrato pede isso.
- O `cores.ts` lê o `perfil.json` para saber a cor de fábrica.

## 4. Como cada critério é provado

| Critério | Teste |
|---|---|
| 1. `validar` | `T45 comp. 1: ...` |
| Fora da faixa | `T45: obra desconhecida ou ausente vale casa`, `... numero fora de 1 a 4`, `... rotulos e itens acima de 3` |
| 3 a 5. Formatos, limite, contraste | `T45 comp. 3, 4 e 5: ...`, `T45 comp. 3 a 5: textos no limite...` |
| 6. Quadro 0 e movimento | `T45 comp. 6: ...`, `T45: a cena final termina parada...` |
| 7. Som | `T45 comp. 7: ...` |
| 8. Cores | `T45 comp. 8: ...` e `T45 luz quente comp. 8` |
| Continuidade | `T45: em <formato>, o ultimo quadro ... e igual ao primeiro do outro` |
| Correções 1 e 2 (natureza, fundo) | `T45 correcao 1: ...`, `T45 correcao 2: ...` |
| Correções 3 e 4 (rua) | `T45 correcao 3: a rua comeca com asfalto`, `T45 correcao 4: ... mais da metade de fundo vazio` |
| Correções 5, 6, 7 e 9 | `T45 correcao 5` (máquinas), `6` (24 px), `7` (REGRAS), `9` (folha) |
| Itens 10 a 12 | `tests/obra_cliente_cores.test.ts` (matiz, 3:1, 4,5:1, luz, amarelo, azul) |
| Cena sem `obra` | `tests/obra_cliente_aviso.test.ts` |
| Nunca | `T45 nunca: ... nao prometem prazo, custo ou seguranca` |

## 5. Estado dos testes

- Hoje rodei sem navegador: `obra_roteiro`, `obra_cliente_aviso`, `obra_cliente_cores`, `reproduziveis_obra_regras`, `obra_videos`, `obra_som`, `videos_dos_modelos` e o `typecheck`. Todos passaram.
- Não rodei os testes de tela. A última rodada em `out/bastidores/ci/logs/` passou (30/12, até 08:30), inclusive `obra_tema` com 9 testes.
- Depois dessa rodada, arquivos compartilhados de `engine/` mudaram. Os testes de tela não rodaram de novo.

## 6. O que falta e o que sobra

- A correção 8 (palavra de morador) está no `REGRAS.md`, sem teste.
- Nenhum teste confere a ordem da construção, nem "nada flutua". Só uma pessoa vê isso.
- Nenhum teste confere que o texto novo entra só com a etapa nova.
- Um revisor leu o código antes do commit e aprovou. Ele não leu linha por linha a maior parte dos desenhos.
- Eu não assisti nem ouvi o vídeo. Não sei se uma pessoa ouviu o áudio.

## 7. Arquivos do commit

**Atenção:** o commit só da T45 não compila. `perfis/catalogo_cenas.ts` importa os catálogos da T42 à T45 e do `ensaio_vivo`. Recomendo um commit único, ou separar com `git add -p`.

Só da T45:

- `perfis/obra_em_etapas/` (a pasta inteira)
- `exemplos/obra/casa_em_etapas.txt`
- `tests/obra_*.ts` e `tests/reproduziveis_obra_*.ts`
- `docs/tasks/t45_obra_em_etapas.md` e este arquivo

Partilhados:

- `perfis/_base/cor.ts`, `fonte_pronta.ts`, `frase.tsx`, `quebra.ts`
- `tests/modelo_*.ts` (T43, T44, T45), `tests/contraste_de_teste.ts`
- `engine/roteiro/avisos_dos_parametros_do_video.ts` (T44, T45, T46)
- `perfis/catalogo_cenas.ts`, `perfis/registro_cenas.ts`, `engine/roteiro/validar.ts`
- `tests/roteiro_e_perfis.test.ts`, `tests/videos_dos_modelos.test.ts`, `docs/formatos/README.md`
