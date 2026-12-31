# T46: explicação

Os 4 perfis de venda agora servem a clientes de outros ramos. Cada um aceita o desenho, as cores e os textos do cliente.

## 1. O problema

Uma IA pequena fez uma clínica e uma pizzaria só com as instruções. A clínica saiu com carrinho de compra. A pizzaria saiu sem pizza.

## 2. O código que decide

Os comentários são desta explicação. `...` marca um corte no trecho.

### Assunto do desenho (`explicativo/cenas/comum/parametros.ts`)

```ts
if (!nome) return 'entrega';                                     // sem o parâmetro, o vídeo fica como antes
return (TEMAS_DO_DESENHO as readonly string[]).includes(nome) ? (nome as TemaDoDesenho) : 'servico'; // desconhecido: tema neutro
```

### Produto e valor desconhecido (`anuncio_venda/cenas/comum/parametros.ts`, `engine/roteiro/validar.ts`)

```ts
if (!nome) return null;                                                                   // sem produto, a cena fica como antes
return (PRODUTOS as readonly string[]).includes(nome) ? (nome as NomeDoProduto) : PRODUTO_PADRAO; // desconhecido vira sacola
if (valor && !aceitos.includes(valor.toLowerCase())) avisos.push(`... O vídeo usa "${padrao}" ...`); // avisa, sem recusar
```

### Frase da demonstração (`engine/roteiro/validar.ts`)

```ts
const frases = new Map((perfil.frases_da_demonstracao ?? []).map((f) => [normalizarFrase(f), f])); // lista do perfil.json
return Object.values(cena.params)
  .flatMap((valor) => String(valor).split(';'))        // cada item de lista é comparado sozinho
  .map((trecho) => frases.get(normalizarFrase(trecho))) // só a frase inteira conta
  .filter((frase) => frase !== undefined)
  .map((frase) => `... é frase da demonstração ...`);   // vira aviso, não erro
```

### O mesmo produto não se repete igual (`engine/audio/timeline.ts`)

```ts
const vez = quantas.get(`${chave}=${valor}`) ?? 0;  // quantas cenas anteriores usaram o mesmo produto
if (vez) cena.vez = vez;                            // a primeira aparição não muda
quantas.set(`${chave}=${valor}`, vez + 1);
```

`Produto` usa `VARIACOES[vez % 4]`. A segunda aparição é um detalhe de perto. `vez` entra no hash do segmento.

A contagem vale para o vídeo todo, e não só para cenas seguidas.

### Cores do cliente no anúncio (`anuncio_venda/cenas/comum/paleta.ts`)

```ts
if (!cor1 && !cor2) return { COR, FUNDOS, doCliente: false };      // sem cor nova, a paleta de fábrica
const p = ajustar(cor1 ?? COR.vermelho);                           // escurece a cor só até o texto ler
const a = tomDeApoio(escura, clara);                               // apoio: mesmo matiz da cor mais escura
const saturacao = Math.max(...canais) - Math.min(...canais) < SEM_MATIZ ? 0 : s * 0.75; // preto ou cinza: apoio sem matiz
```

### Faixa do topo (`lancamento/cenas/comum/parametros.ts`)

```ts
if (nome === 'nenhum') return { tipo: 'nenhum' };                  // tira a faixa
const abas = valor.split(';')....slice(0, MAXIMO_DE_ABAS);         // no máximo 4 abas
return abas.length < MINIMO_DE_ABAS || nome === 'semana' ? { tipo: 'semana' } : { tipo: 'abas', abas }; // 1 aba volta ao padrão
```

### O dedo não cobre o aviso (`anuncio_venda/cenas/desenhos/assinatura.tsx`)

```ts
const largura = Math.min(caixa.w * 0.96, 2 * (ateOndeX - eixo - 24)); // o aviso termina antes da ponta do dedo
```

### Cor inválida (`perfis/_base/cor.ts`)

A revisão achou um defeito: uma cor como `"red"` virava `#NaNNaNNaN` em 3 perfis. Agora vale a regra do `anuncio_venda`:

```ts
const valida = (cor: string, reserva: string): string => (lerHex(cor) ? cor.trim() : reserva);  // sem hex, fica a cor do perfil
```

Uma cor sem `#`, como `FF0000`, também é ignorada. O teste é `tests/cores_fora_do_hex.test.ts`.

## 3. Como cada item é provado

| Item | Teste (`tests/reproduziveis_*.test.ts`) |
|---|---|
| 1 a 3. Tema do desenho e desenhos novos | `T46 comp. 1`, `T46 comp. 2`, `T46 comp. 3` (`desenhos`, `explicativo`) |
| 4. Tabela e roteiros | `T46 comp. 4` (`explicativo`) |
| 5. Produto | `T46 comp. 5` (`produtos`, `anuncio`) |
| 6. Com quem o anúncio fala | `T46 comp. 6` (`anuncio`) |
| 7. Dedo | `T46 comp. 7` (`dedo`) |
| 8. Frase repetida | `T46 comp. 8` (`anuncio`) |
| 9 e 10. Guia e folha | `T46 comp. 9` (`instrucoes`), `T46 comp. 10` (`folha`) |
| 11 a 14. Cores | `T46 item 11` a `item 14` (`cores_do_anuncio`) |
| 15 e 16. Volume e folha | `T46 item 15` (`volume`), `T46 item 16` (`folha`) |
| 19. Rótulos | `T46 item 19` (`rotulos`) |
| 21. Faixa do topo | `T46 item 21` (`topo`, `topo_na_tela`) |
| 22. Produto repetido | `T46 item 22` (`produto_seguido`) |
| 24 a 27. Tom de apoio | `T46 itens 24 e 25`, `item 26`, `item 27` (`cores_do_anuncio`) |

## 4. Estado dos testes

- Hoje rodei sem navegador: `reproduziveis_anuncio`, `_explicativo`, `_instrucoes`, `_topo`, `_volume` e o `typecheck`. Todos passaram.
- Não rodei os testes de tela.
- Em 30/12 às 08:22, `T46 item 12` falhou uma vez em `out/bastidores/ci/logs/`.
- Às 08:51, `out/bastidores/anuncios/cores_final.log` passou 30 de 30. O arquivo do teste mudou às 08:53, sem rodada registrada depois.
- Os outros testes de tela passaram na rodada da manhã. Arquivos de `engine/` mudaram depois.

## 5. O que falta e o que sobra

- Um `valor`, uma `marca`, uma `acao` ou uma `chamada` muito longa não gera aviso. A letra para no tamanho mínimo, e o texto pode sair da tela.
- Itens 17, 18, 20, 23 e 28 a 31 são texto de instrução. Só o item 17 do anúncio tem teste.
- O item 19 pede volume com folga no `explicativo`. O `REGRAS.md` diz `volume=1.3`, mas nenhum teste usa esse valor.
- "A demonstração não muda" só tem teste nas cores e no tema do desenho.
- Um revisor leu o código antes do commit e aprovou. Ele não leu linha por linha a maior parte dos desenhos.
- Eu não vi os quadros. Não sei se uma pessoa aprovou o resultado.

## 6. Arquivos do commit

**Atenção:** a T46 não se separa das T42 a T45. O código dela está dentro das pastas desses perfis. Recomendo um commit único para as 5.

Só da T46:

- `tests/anuncio_modelo_de_teste.ts`
- `tests/reproduziveis_anuncio.test.ts`, `_cores_do_anuncio`, `_dedo`, `_desenhos`, `_explicativo`, `_folha`, `_instrucoes`, `_produto_seguido`, `_produtos`, `_rotulos`, `_topo`, `_topo_na_tela`, `_volume`
- `tests/reproduziveis_regras_de_teste.ts` (os testes da T45 também o usam)
- `docs/video_que_vende.md`
- `docs/tasks/t46_perfis_reproduziveis.md` e este arquivo

Partilhados:

- dentro de `perfis/anuncio_venda/`, `explicativo/`, `lancamento/` (T42, T43, T44)
- `engine/contratos.ts`, `engine/roteiro/validar.ts`, `engine/audio/timeline.ts`
- `engine/render/hash_segmento.ts`, `engine/video/composicao.tsx`, `perfis/_base/params.ts`
- `engine/roteiro/avisos_dos_parametros_do_video.ts`, `perfis/catalogo_cenas.ts`
- `docs/guia_agente.md`, `docs/preferencias.md` (têm trechos de outras tasks)
- `tests/contraste_de_teste.ts`
