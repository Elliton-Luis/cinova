# T44: explicação

O perfil `lancamento` monta a tela de um produto em código. A lista se encaixa, o cursor digita e aperta, e o aviso chega.

## 1. Antes e agora

Antes não existia modelo para aplicativo, site ou sistema. Agora existe `perfis/lancamento/` com 5 cenas.

## 2. O código que decide

Os comentários são desta explicação. `...` marca um corte no trecho.

### Item da lista (`cenas/comum/parametros.ts`)

```ts
const [antes, ...resto] = bruto.split('|');
const detalhe = resto.join('|').trim();                                  // sem "|", o detalhe fica vazio
const comHora = /^(\d{1,2}(?:[:h]\d{2}|h))\s+(.+)$/.exec(antes.trim()); // "09:00 Ana" vira hora e texto
// lerItens: ...split(';') ... .slice(0, MAXIMO_DE_ITENS)                // acima de 5, ficam os primeiros
```

### Mínimo de itens (`lancamento/catalogo.ts` e `engine/roteiro/validar.ts`)

```ts
minimo_de_itens: { itens: 2 },                                       // ficha de lanca_tela e lanca_resultado
else if (itens > 0 && itens < minimo) erros.push(...);              // com 1 item, o roteiro é recusado
```

Sem `itens`, o `validar` só avisa que a lista sai vazia.

### Um tempo para o desenho e o som (`cenas/comum/tempos.ts`)

```ts
export const BATIDA = 60 / 130;                                      // a música tem 130 batidas por minuto
const ajuste = (fim, referencia) => Math.min(1, fim / referencia);   // cena curta anda mais depressa
const k = Math.min(1, Math.max(0.3, (fim - PARADO_NO_FIM_S) / b(3.2))); // final: reserva 3,05 s parados
```

### Cor do cliente legível (`cenas/comum/palco.tsx`)

```ts
const serveDeForma = (tom) => contraste(tom, sobreAGrade) >= 3 && contraste(letraEm(tom), tom) >= 4.5; // forma 3:1, letra 4,5:1
const forma = (cor) => noMatiz(cor, serveDeForma, tema.texto);       // muda só a luz da cor; o matiz fica
```

### Destaque no gancho (`cenas/lanca_gancho.tsx`)

A revisão achou um defeito: a cor só valia para o bloco inteiro. Agora vale para um trecho:

```tsx
const comeco = linhas.join(' ').indexOf(trecho);        // acha o trecho no texto corrido, mesmo com quebra de linha
if (comeco < 0 || de >= ate) return linha;              // a linha sem o trecho fica como estava
return [linha.slice(0, de), <span key="trecho" style={{ color: cor }}>{linha.slice(de, ate)}</span>, linha.slice(ate)];
```

O teste é `tests/lancamento_destaque.test.ts`.

## 3. Escolhas

- A tela é desenhada em código, sem captura de um aplicativo real.
- A mesma quebra de frase da T43 serve aqui (`perfis/_base/quebra.ts`).

## 4. Como cada critério é provado

| Critério (do contrato e da T43) | Teste |
|---|---|
| 1. `validar` | `T44 comp. 1: ... sem <parametro> ... e erro`, `T44: itens com menos de 2 e erro` |
| 3. Margens e formatos | `T44 comp. 3, 4 e 5: cada cena em <formato>...` |
| 4. Textos no limite | `T44 comp. 3 a 5: textos no limite cabem em <formato>` |
| 5. Contraste | `T44: com <nome> <cor>, toda letra tem 4,5:1 ou mais` |
| 6. Quadro 0 e movimento | `T44 comp. 6: ...`, `T44: a cena final termina parada por 3 s ou mais` |
| 7. Narração e foley | `T44 comp. 7: ...` (roteiro e som) |
| 8. Cores | `T44 comp. 8: as cores novas substituem as antigas` |
| Lista e item sem `\|` | `T44: lista acima de 5 fica com os 5 primeiros`, `T44: item sem "\|" sai so com o texto` |
| Nunca | `T44 nunca: ... nao trazem preco, porcentagem, telefone ou depoimento` |

## 5. Estado dos testes

- Hoje rodei sem navegador: `lancamento_roteiro`, `lancamento_videos`, `lancamento_som`, `videos_dos_modelos`, `roteiro_e_perfis` e o `typecheck`. Todos passaram.
- Não rodei os testes de tela. A última rodada em `out/bastidores/ci/logs/` passou (30/12, entre 08:01 e 08:07).
- Depois dessa rodada, arquivos compartilhados de `engine/` mudaram. Os testes de tela não rodaram de novo.

## 6. O que falta e o que sobra

- **Contrato e site divergem.** O contrato pede `lancamento-em-pe`. O site tem `restaurante-em-pe`, e o teste confere esse.
- Não há aviso quando o trecho de `destaque` não existe no texto. A frase fica sem cor.
- O cursor tem cor fixa (branco com contorno escuro) em 3 cenas.
- Nenhum teste confere se o corte cai na batida da música.
- Um revisor leu o código antes do commit e aprovou. Ele não leu linha por linha a maior parte dos desenhos.
- Eu não assisti nem ouvi o vídeo. Não sei se uma pessoa ouviu o áudio.

## 7. Arquivos do commit

**Atenção:** o commit só da T44 não compila. `perfis/catalogo_cenas.ts` importa os catálogos da T42 à T45 e do `ensaio_vivo`. Recomendo um commit único, ou separar com `git add -p`.

Só da T44:

- `perfis/lancamento/` (a pasta inteira; inclui código da T46)
- `exemplos/lancamento/agenda_do_dia.txt`
- `assets/musicas/roda_de_kart_komiku_4df6451cab2c.mp3` (o `.gitignore` o esconde: use `git add -f`)
- `tests/lancamento_*.ts` (todos os arquivos com esse começo)
- `docs/tasks/t44_lancamento.md` e este arquivo

Partilhados:

- `perfis/_base/cor.ts`, `fonte_pronta.ts`, `quebra.ts`
- `tests/modelo_*.ts` (T43, T44, T45)
- `assets/indice.json` (T42 e T44)
- `perfis/catalogo_cenas.ts`, `perfis/registro_cenas.ts`, `engine/roteiro/validar.ts`
- `tests/roteiro_e_perfis.test.ts`, `tests/videos_dos_modelos.test.ts`, `docs/formatos/README.md`
