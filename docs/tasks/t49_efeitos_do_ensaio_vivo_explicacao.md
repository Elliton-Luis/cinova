# T49: explicação

O `vivo_quadro` ganha 6 efeitos (`poeira`, `fogo`, `lanterna`, `engrenagem`, `esboco`, `multidao`) num registro único, com `quebra` e `chao_cai`. O `validar` avisa efeito repetido, curto demais e momentos fortes demais.

**Atenção antes do commit:** o comando `referencia efeitos` mostra uma linha "pronta" que o roteiro recusa (seção 7).

## 1. Como era e como fica

- **Antes:** só `quebra` e `chao_cai`. O vídeo repetia o gesto.
- **Agora:** 8 efeitos desta task e da T48. A T50 soma mais 8.

## 2. O registro (`perfis/ensaio_vivo/efeitos/`)

O contrato de um efeito, em `tipos.ts`:

```ts
export type Efeito = {
  nome: string;
  diz: string; // a ideia, em até 60 caracteres
  frase: string; // um exemplo de fala
  pede: Requisito[];
  exemplo: string; // os parâmetros, prontos para copiar
  segundos_minimos: number; // a cena mais curta: o efeito acaba 0,5 s antes do fim dela
  segundos_ideais: number;
  som: { nome: string; volume: number; duracao_s?: number }; // o de quem não tem `montar` vem do perfil.json
  camera?: (escrita: PontoDeCamera[], params: Params) => PontoDeCamera[]; // sem isto, vale a do roteiro
  montar?: (recursos: Recursos) => Desenho; // sem isto, a cena tem o seu componente
};
```

Em `registro.ts`:

```ts
export const EFEITOS_DO_QUADRO: Efeito[] = [quebra, chao_cai, poeira, fogo, lanterna, engrenagem, esboco, multidao, ouro, restauro, gravura, constelacao, agua, tinta, derreter, tear];

export function listarFaltasDoEfeito(params: Params): string[] {
  const efeito = lerEfeito(params);                       // o efeito escrito na cena
  return (efeito?.pede ?? [])
    .filter((r) => !(r.vale ? r.vale(params) : txt(params, r.parametro).trim()))  // o que falta ou não vale
    .map((r) => `efeito=${efeito!.nome} precisa de ${r.forma}.`);                  // erro com a forma certa
}
```

Um efeito novo precisa de 1 arquivo, 1 `import` e 1 nome nessa lista. `quebra` e `chao_cai` estão no registro, mas o desenho deles continua em `cenas/`.

## 3. O desenho (`perfis/ensaio_vivo/cenas/efeito.tsx`)

```ts
setDesenho({ desenhar: efeito.montar!(recursos) });       // monta o efeito uma vez
// ...
cancelRender(new Error(`O efeito "${efeito.nome}" falhou ao montar: ${(erro as Error).message}`));  // falha para o render
// ...
const u = Math.min(1, Math.max(0, (quadro - inicio) / Math.max(1, fim - inicio)));  // fração do efeito
const s = u * efeito.segundos_ideais + Math.max(0, quadro - fim) / fps;             // cena curta aperta o efeito
desenho.desenhar({ u, s, cena: quadro / Math.max(1, duracao - 1) });
```

O acaso vem de `sorteio(semente)` e `ruido(..., semente)`, com números fixos.

Em `perfis/ensaio_vivo/tempos.ts`:

```ts
const ultimo = Math.max(1, duracao - Math.round(SOBRA_DO_EFEITO_PRONTO_S * fps));  // 0,5 s antes do fim
const tarde = Math.max(0, ultimo - Math.round((efeito.segundos_minimos - SOBRA_DO_EFEITO_PRONTO_S) * fps));
const inicio = Math.min(tarde, mandadoOu(p, 'efeito', palavras, COMECO_DO_EFEITO_S * fps));  // palavra tardia é adiantada
return { inicio, fim: Math.min(ultimo, inicio + Math.round(efeito.segundos_ideais * fps)) };
```

## 4. Os sons

Em `perfis/ensaio_vivo/catalogo.ts`:

```ts
const som = efeito?.montar ? efeito.som : null;   // o som vem da ficha do efeito
return som ? [{ som: som.nome, com: 'efeito', volume: som.volume, duracao_s: som.duracao_s, prioridade: 5 }] : [];
```

`engine/audio/sons_da_timeline.ts` junta esses sons aos do perfil. `engine/audio/sfx.py` sintetiza `vento`, `brasa` e `lapis`.

## 5. Os avisos

Em `engine/roteiro/avisos_de_momentos.ts`:

```ts
const teto = maximo + Math.floor(Math.max(0, total - ate) / cada);  // 3, mais 1 a cada 90 s depois de 120 s
// ...
if (anterior?.fim === i - 1 && ficha.continua_o_momento?.(cenas[i - 1], cena.params)) anterior.fim = i;  // chão + troca = 1
```

Em `engine/roteiro/avisos_de_efeito.ts`:

```ts
const livres = (METADADOS_CENAS[segunda.tipo]?.efeitos_ao_alcance?.(segunda.params) ?? []).filter((e) => !usados.has(e));
const troca = livres.length ? ` Na cena "${segunda.id}", use ${livres.slice(0, SUGESTOES).join(', ')}.` : '';  // até 3
```

Em `engine/midia/avisos_de_repeticao.ts`:

```ts
const recentes = anteriores.filter((a) => a.perfil === roteiro.perfil).slice(0, PROJETOS_DO_EFEITO);  // os 2 últimos
```

O limite de momentos vem de `"momentos": { "maximo": 3, "ate_s": 120, "mais_um_a_cada_s": 90 }`, no `perfil.json`. O mesmo arquivo põe `max_sem_gesto_s` em 150.

## 6. Como cada critério é provado

Os testes sem navegador rodaram em 2026-12-30, junto com os da T48 (229 passaram, 0 falharam). Os testes (N) usam navegador, e eu não os rodei.

| Item | Teste |
|---|---|
| 1 a 6, 11 | `ensaio_vivo_biblioteca`: `com o que pede e aceito`; `ensaio_vivo_biblioteca_tela`: `comeco, meio e fim de ...` (N) |
| 4 | `ensaio_vivo_biblioteca`: `a area da engrenagem e centro e raio`; `ensaio_vivo_engrenagem`: `a engrenagem so avanca` |
| 7 | `ensaio_vivo_biblioteca`: `em cena menor que a minima avisa`; `ensaio_vivo_avisos`: testes `T49 item 7` |
| 8 | `ensaio_vivo_biblioteca`: testes `T49 item 8` |
| 9 | `ensaio_vivo_biblioteca`: `toca o som dele, que o projeto tem, e sons=nenhum desliga` |
| 10 | `ensaio_vivo_biblioteca`: testes `T49 item 10` |
| 12, 14 | `ensaio_vivo_biblioteca`: testes `T49 item 12` e `14` |
| 13 (igual entre renders) | `ensaio_vivo_biblioteca_tela`: `conferirMesmoQuadro` (N) |
| 15, 17 | `ensaio_vivo_biblioteca_cli`: testes `T49 item 15` e `17` |
| 16 | `ensaio_vivo_biblioteca`: `a engine nao tem nome de efeito entre aspas` |
| 21, 22 | `ensaio_vivo_momentos`: testes `T49 item 22`; `ensaio_vivo_avisos`: testes `T48 item 34` |

## 7. Corrigido antes do commit

A escrita desta explicação achou três defeitos. Os três têm teste, e cada teste falha com o código antigo.

1. **Linha pronta recusada (item 17).** O comando `referencia efeitos` mostrava a linha com um `|` só, e o parser a recusava. Agora, em `cabine/cli_efeitos.ts`:

   ```ts
   console.log(`  pronto: == id ${cena.tipo} | | imagem="originais/imagens/obra.jpg" ${efeito.exemplo}`);
   ```

   O campo vazio entre os dois `|` é o da transição e da duração. O parser aceita as 16 linhas.
2. **Palavra atrasada (item 7).** `quebra` e `chao_cai` podiam acabar no último quadro. Em `perfis/ensaio_vivo/tempos.ts`, o golpe de 1 s agora começa no máximo 1,5 s antes do fim. O `validar` avisa a palavra que chega depois disso. Os testes estão em `ensaio_vivo_avisos` e `ensaio_vivo_tempos`.
3. **Nome de gesto na engine (item 16).** A mensagem do trecho parado citava gestos deste perfil. O texto agora vem de `gestos_fortes`, no `perfil.json`. Sem o campo, a engine usa um texto genérico.

O contrato mudou em um ponto: o fogo parte de perto da base, e não de um canto (item 2).

## 8. Sem prova ou não visto

- **Item 13:** nenhum teste mede o tempo de render. Nenhum teste compara navegadores paralelos.
- **Itens 18, 19, 20 e 23:** são regra de texto ou de estilo. Não há teste próprio.
- **Aparência:** há folhas em `out/bastidores/t49/`. Não achei registro de que o usuário comparou o resultado final com a amostra.
- Os testes (N) não rodaram nesta explicação.
- Uma revisão anterior devolveu 10 pontos, e todos foram corrigidos. As três correções da seção 7 vieram depois dela.

## 9. Sobra algo solto? Abre brecha?

- O som novo nasce do `sfx.py`. O Git ignora os `.wav`: cada instalação gera os dela.
- A lista de efeitos usados depende dos roteiros dos projetos locais.
- Não vi brecha: os efeitos só leem as imagens da cena.

## 10. Arquivos do commit

As tasks T48 a T51 dividem arquivos e dependem das T42 a T46. **Faça um commit só**, ou separe por trecho (ver T48, seção 10).

Só da T49:

- `docs/tasks/t49_efeitos_do_ensaio_vivo.md`, `docs/tasks/t49_efeitos_do_ensaio_vivo_explicacao.md`
- `perfis/ensaio_vivo/efeitos/`: `tipos.ts`, `quebra.ts`, `chao_cai.ts`, `poeira.ts`, `fogo.ts`, `engrenagem.ts`, `esboco.ts`
- `perfis/ensaio_vivo/efeitos/base/`: `gl.ts`, `ruido.ts`, `tela2d.ts`
- `perfis/ensaio_vivo/cenas/efeito.tsx`
- `engine/roteiro/avisos_de_efeito.ts`, `engine/roteiro/avisos_de_momentos.ts`, `engine/midia/avisos_de_repeticao.ts`
- `cabine/cli_efeitos.ts`
- `tests/`: `ensaio_vivo_biblioteca.test.ts`, `ensaio_vivo_biblioteca_cli.test.ts`, `ensaio_vivo_biblioteca_tela.test.ts`, `ensaio_vivo_tempos.test.ts`, `ensaio_vivo_momentos.test.ts`, `ensaio_vivo_engrenagem.test.ts`, `efeitos_vivo_de_teste.ts`, `efeitos_tela_de_teste.ts`

Divididos com outra task:

- Com T50: `perfis/ensaio_vivo/efeitos/` `registro.ts`, `lanterna.ts`, `multidao.ts`; `engine/audio/sfx.py`
- Com T48, T50, T51: `perfis/ensaio_vivo/` `REGRAS.md`, `catalogo.ts`, `perfil.json`, `tempos.ts`, `cenas/vivo_quadro.tsx`
- Com T42 a T46: `engine/audio/sons_da_timeline.ts`, `engine/contratos.ts`, `engine/roteiro/validar.ts`, `perfis/catalogo_cenas.ts`
- Com T48 e T42 a T46: `cabine/cli.ts`
