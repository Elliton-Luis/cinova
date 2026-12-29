# T39: explicação do selo do canal

O comando `thumbs` cola um selo no canto de cada thumb. O desenho do selo fica em `canal/selo_da_thumb/`, que o Git do Cinova ignora. Sem essa pasta, a thumb sai igual a antes, byte a byte.

## Onde o selo entra (`engine/thumbs/gerar_thumbs.ts`)

```ts
const selos = await carregarSelosDoCanal(pub);
...
await renderizarThumbs(thumbs, pub);
await colarSelos(opcoes, pedido.saida, selos, pub);
```

- A primeira linha lê os `.png` antes do render. Se um deles está estragado, o comando para antes de gravar as thumbs.
- A última linha cola o selo depois do render e antes da folha. Assim, a folha também mostra o selo.
- `colarSelos` pula as linhas com `selo=nao`. Com `lado=direita`, ela usa o canto esquerdo.

## Como o código lê o selo (`lerSelo`, em `engine/thumbs/selo_do_canal.ts`)

- Ele confere a assinatura do PNG e lê a largura e a altura nos bytes 16 e 20.
- Ele recusa um selo que não é quadrado e um PNG que o FFmpeg não lê sem erro.
- Ele guarda a cor viva mais comum do selo. Pixels com alfa abaixo de 128, cinzas e escuros não contam.

## Como o código escolhe a cor (`escolherSelo`)

```ts
const servem = medidos.filter((m) => m.parte <= PARTE_QUE_SERVE);
if (servem.length) return servem[(pedido.numero - 1) % servem.length].selo;
return medidos.reduce((menor, m) => (m.parte < menor.parte ? m : menor)).selo;
```

- `parte` é quanto do canto da thumb tem uma cor a até 25 graus da cor do selo.
- A primeira linha guarda os selos com `parte` de até 12%.
- A segunda alterna entre eles pelo número da thumb.
- A terceira vale quando nenhum serve: fica o selo com a menor `parte`.

## Como o código cola (`montarFiltroDoSelo` e `colarSeloNaThumb`)

- O selo tem 112 px e fica a 28 px das bordas, com uma sombra desfocada por baixo.
- Só o selo muda de espaço de cor. O fundo não é convertido, porque a conversão escurecia a thumb inteira.
- O FFmpeg grava num arquivo temporário. Só depois do sucesso o arquivo substitui a thumb.

## Outras mudanças

- `validar_thumbs.ts` aceita só `selo=nao`. Outro valor é erro.
- `caminhos.ts` ganhou `DIR_SELOS_DO_CANAL`.
- `GUIA.md`, `docs/guia_agente.md` e `referencia thumbs` explicam a pasta e o `selo=nao`.

## Conferência

- Os 27 casos de `tests/thumbs_selo_*` passam. O typecheck também.
- Nas 18 thumbs reais, o desvio de cor fora do canto é de 0,001 em 255.
- A revisão aprovou sem correção obrigatória.

## Limites conhecidos

- Um PNG com bytes depois do fim é recusado como estragado. Grave o selo de novo.
- Se a colagem falhar no meio, parte das thumbs fica sem selo. O comando termina com erro. Rode de novo.
