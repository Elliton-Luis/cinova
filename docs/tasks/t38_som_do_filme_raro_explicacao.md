# T38: explicação

O som do projetor agora toca no começo, no fim e em no máximo 2 mudanças de tópico, com 60 s ou mais entre um momento e outro.

## 1. O problema, o antes e o agora

O usuário aprovou o som e o volume, mas achou que ele se repetia demais. No roteiro da ganância (169,5 s, 4 trocas), ele passa de 6 momentos para 3:

| Momento | Antes | Agora |
|---|---|---|
| Começo | 0,0 a 3,0 s | igual |
| Troca em 21,4 s | com som | sem som: menos de 60 s do começo |
| Troca em 66,8 s | com som | com som |
| Troca em 104,2 s | com som | sem som: 37,5 s depois da última com som |
| Troca em 153,9 s | com som | sem som: 15,6 s antes do fim |
| Fim | 166,5 a 169,5 s | igual |

## 2. Onde cada peça foi, e por quê

- **`engine/roteiro/som_do_filme.ts`** escolhe as trocas com som. A tabela do `plano` e a mixagem já leem esse resultado, então as duas mostram o mesmo.
- **`REGRAS.md`** e **`docs/guia_agente.md`** pedem `filme=troca` só na mudança real de tópico.

## 3. O código

```ts
for (const quadro of listarQuadrosDeTroca(timeline)) {             // as trocas, na ordem do vídeo
  if (comSom.length === TROCAS_COM_SOM_MAXIMAS) break;             // já tem 2: para
  const anterior = comSom.at(-1) ?? 0;                             // a última com som, ou o começo do vídeo
  if (quadro - anterior >= menorDistancia && duracao - quadro >= menorDistancia) comSom.push(quadro); // longe dela e do fim: ganha o som
}
```

**Alternativa descartada:** pedir à IA que marque menos trocas. A regra ficaria na mão de cada modelo, e a imagem perderia o escorregão.

## 4. Sobra algo solto? Abre brecha?

- A imagem continua com o escorregão em toda troca.
- Um projeto já produzido refaz o áudio na próxima produção, porque a assinatura do áudio inclui este arquivo.
- Nenhum dado novo entra ou sai do computador.

## 5. O que a revisão achou

Aprovada na primeira rodada. Ela corrigiu uma frase do contrato: a partir de 3 minutos, duas trocas podem ter som.

## 6. Provado e sem prova

- **Provado:** 19 testes novos e os testes da T35 ajustados passam.
- **Sem prova:** ninguém ouviu um vídeo inteiro com a regra nova.
