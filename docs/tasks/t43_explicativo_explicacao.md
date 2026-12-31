# T43: explicação

O perfil `explicativo` mostra um serviço como um mundo desenhado. A câmera viaja de estação em estação, e cada uma acende.

## 1. Antes e agora

Antes não existia um modelo de vídeo explicativo. Agora existe `perfis/explicativo/` com 5 cenas e um desenho por arquivo.

## 2. O código que decide

Os comentários são desta explicação. `...` marca um corte no trecho.

### Valores fora da faixa (`cenas/comum/parametros.ts`)

```ts
return (NOMES_DE_DESENHO as readonly string[]).includes(nome) ? (nome as NomeDoDesenho) : 'caixa'; // desconhecido vira caixa
// ...split(';') ... .slice(0, MAXIMO_DE_ESTACOES)                      // acima de 5, ficam os 5 primeiros
const n = Math.round(Number(txt(p, 'numero', '1')));
return Number.isFinite(n) ? Math.min(total, Math.max(1, n)) : 1;        // número fora da faixa vale o mais próximo
```

### Menos de 3 desenhos é erro (`engine/roteiro/validar.ts`)

```ts
const itens = String(cena.params[chave] ?? '').split(';').filter((item) => item.trim()).length;
if (itens === 0 && !...parametros_obrigatorios?.includes(chave)) avisos.push(...); // lista opcional ausente: só aviso
else if (itens > 0 && itens < minimo) erros.push(...);                             // "desenhos" com 1 ou 2: recusa
```

A ficha declara `minimo_de_itens: { desenhos: 3 }`. A lista ausente cai no erro de obrigatório.

### A câmera contínua (`cenas/explica_etapa.tsx`)

```ts
const q = suave(t, 0, viagem);                                             // progresso da viagem, sem quique
const antes = i === 0 ? mundo.camera(0, 0, true) : aproximar(mundo.camera(i - 1, 0), 1 + DERIVA); // começa onde a anterior parou
const camera = aproximar(viajar(antes, mundo.camera(i, 0), q), deriva);    // viaja e continua a aproximar devagar
luz={k < i ? 1 : k > i ? 0 : suave(t, acende, acende + 0.6)}               // passadas acesas, futuras apagadas, a atual acende
```

### Letra que diminui (`perfis/_base/quebra.ts`)

```ts
const tamanho = Math.min(maximo, (largura / larga) * 100, altura / (partes.length * ALTURA_DA_LINHA)); // cabe na largura e na altura
if (tamanho > escolha.tamanho * GANHO_PARA_MAIS_UMA_LINHA) escolha = { linhas: partes, tamanho };      // mais linha só se a letra crescer 12%
return { linhas: escolha.linhas, tamanho: Math.max(minimo, Math.floor(escolha.tamanho)) };            // nunca abaixo do mínimo
```

A última linha respeita o mínimo mesmo quando o texto não cabe. Os testes medem o limite do contrato: 40 e 60 caracteres.

### Cores (`cenas/comum/cores.ts`)

```ts
const cor1 = t.destaque;                          // cor 1 do cliente
const cor2 = t.destaque_secundario ?? t.destaque; // cor 2; sem ela, repete a cor 1
```

Todas as outras cores são misturas do tema. Não há cor fixa nas cenas.

## 3. Escolhas

- A marca e as cores ficam no `perfil.json`, porque o cabeçalho do roteiro não tem campo para elas.
- O contrato pede 10 desenhos. A T46 somou 4, e o total é 14.
- A quebra de frase mora em `perfis/_base/`. Outros perfis a usam sem depender deste.

## 4. Como cada critério é provado

| Critério | Teste |
|---|---|
| 1. `validar` | `T43 comp. 1: validar aceita a demonstracao...` e `... sem <parametro> ... e erro` |
| 2. Fora da faixa | `T43 comp. 2: lista acima de 5...`, `... desenho desconhecido vira a caixa`, `... numero fora de 1 ao total...`, `T43: o mapa e a etapa com 2 desenhos sao erro` |
| 3. Dois formatos e margens | `T43 comp. 3, 4 e 5: cada cena em <formato>...`, `T43 comp. 3: em 9:16 ... termina em 1574 ou antes` |
| 4. Textos no limite | `T43 comp. 3 a 5: textos no limite cabem em <formato>` |
| 5. Contraste | o mesmo teste de tela e `T43: com <nome> <cor>, toda letra tem 4,5:1 ou mais` |
| 6. Quadro 0 e movimento | `T43 comp. 6: o quadro 0...`, `... nenhum trecho de 2 s fica parado`, `T43: a cena final termina parada por 3 s ou mais` |
| 7. Narração e foley | `T43 comp. 7: o perfil aceita narracao`, `... tem foley dentro dela`, `... entre -20 e -14 LUFS` |
| 8. Cores do tema | `T43 comp. 8: as cores novas substituem as antigas`, `... as cenas nao tem as 2 cores fixas...` |
| Corte contínuo | `T43: em <formato>, o ultimo quadro de um lado do corte e igual ao primeiro do outro, sem o texto` |
| Nunca | `T43 nunca: ... nao trazem numero, preco, porcentagem ou telefone inventado` |

## 5. Estado dos testes

- Hoje rodei sem navegador: `explicativo_roteiro`, `explicativo_videos`, `explicativo_som`, `videos_dos_modelos`, `roteiro_e_perfis` e o `typecheck`. Todos passaram.
- Não rodei os testes de tela. A última rodada em `out/bastidores/ci/logs/` passou (30/12, entre 07:51 e 07:56).
- Depois dessa rodada, arquivos compartilhados de `engine/` mudaram. Os testes de tela não rodaram de novo.

## 6. O que falta e o que sobra

- **Contrato e site divergem.** O contrato pede `explicativo-deitado`. O site tem `contador-deitado`, e o teste confere esse.
- O teste de movimento e o de continuidade olham quadros. Nenhum mede se a câmera parece suave.
- Um revisor leu o código antes do commit e aprovou. Ele não leu linha por linha a maior parte dos desenhos.
- Eu não assisti nem ouvi o vídeo. Não sei se uma pessoa ouviu o áudio.

## 7. Arquivos do commit

**Atenção:** o commit só da T43 não compila. `perfis/catalogo_cenas.ts` importa os catálogos da T42 à T45 e do `ensaio_vivo`. Recomendo um commit único, ou separar com `git add -p`.

Só da T43:

- `perfis/explicativo/` (a pasta inteira; inclui código da T46)
- `exemplos/explicativo/do_pedido_a_entrega.txt`
- `tests/explicativo_*.ts` (todos os arquivos com esse começo)
- `docs/tasks/t43_explicativo.md` e este arquivo

Partilhados:

- `perfis/_base/cor.ts`, `fonte_pronta.ts`, `quebra.ts` (T43, T44, T45) e `frase.tsx` (T43, T45)
- `tests/modelo_de_teste.ts`, `modelo_roteiro_de_teste.ts`, `modelo_som_de_teste.ts`, `modelo_tela_de_teste.ts`, `modelo_videos_de_teste.ts` (T43, T44, T45)
- `perfis/catalogo_cenas.ts`, `perfis/registro_cenas.ts`
- `engine/roteiro/validar.ts`
- `tests/roteiro_e_perfis.test.ts`, `tests/videos_dos_modelos.test.ts`, `docs/formatos/README.md`
