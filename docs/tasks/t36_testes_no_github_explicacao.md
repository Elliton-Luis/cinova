# T36: explicação

Os testes do GitHub agora se dividem em 4 partes por sistema, e as medidas de texto valem igual no Windows e no Linux.

## 1. O problema, o antes e o agora

| Antes | Agora |
|---|---|
| Uma rodada só por sistema; o Windows passou de 20 minutos e o GitHub a cancelou | 4 partes por sistema, com até 25 minutos cada |
| O teste media o texto em uma imagem com um quarto do tamanho | Mede no tamanho do vídeo |
| Cerca de 90 % da "tinta" medida era a moldura, não a letra | A moldura fica fora da conta |

O vídeo não tinha defeito. A palavra "Opinião" mede 345 px sem o print e 262 px com ele, nos dois sistemas. Isso é 76 %, e o mínimo é 75 %.

## 2. O que mudou

`.github/workflows/ci.yml`

```yaml
parte: [1, 2, 3, 4]                                                                      # o GitHub cria uma máquina para cada parte
- run: node --test --test-force-exit --test-shard=${{ matrix.parte }}/4 "tests/*.test.ts"  # cada máquina roda um quarto dos arquivos
- if: ${{ !cancelled() && matrix.parte == 1 }}                                           # o Python roda só na parte 1, mesmo se os testes de Node falharem
```

`tests/ensaio_selos_tamanho_de_teste.ts`

```ts
if (ponto - comeco > MAIOR_TRACO_DE_LETRA) {                                 // traço reto com mais de 150 px: é moldura, não letra
  for (let p = comeco; p < ponto; p++) reto[indice(linha, p)] = 1;           // marca o traço para a conta ignorar
}
...
if (!aceso[i] || reto[i]) continue;                                          // soma só os pontos claros que são letra
```

**Alternativa descartada:** baixar o mínimo só no Linux. O teste deixaria passar um texto pequeno de verdade.

## 3. Sobra algo solto? Abre brecha?

- O comando do workflow repete o filtro de arquivos de `cabine/testar.ts`. Se um mudar, mude o outro.
- A divisão é por número de arquivos, não por tempo. Uma parte pode demorar mais que as outras.
- O workflow continua só com permissão de leitura.

## 4. Provado e sem prova

- **Provado:** as falhas do GitHub se repetiram em um Linux local e sumiram com a medida nova. Um texto encolhido de propósito para 70 % reprova.
- **Revisão:** só o orquestrador leu esta mudança. Não houve revisor separado.
- **Primeira rodada no GitHub:** 7 das 8 partes passaram. Faltou a parte 1 do Windows.

## 5. O prazo que parecia defeito

O teste da folha rápida faz dois renders juntos. Na máquina lenta, os 90 s acabavam, e o teste mostrava só "1 !== 0".

```ts
timeout: PRAZO_DO_COMANDO_S * 1000                         // 300 s, no lugar de 90
if (erro?.killed) { return falhar(new Error(...)); }          // o tempo acabou: a falha diz "o comando passou de 300 s" e qual comando
```

Um teste que espera um erro do comando também falha quando o tempo acaba. Antes, ele podia passar pelo motivo errado.
