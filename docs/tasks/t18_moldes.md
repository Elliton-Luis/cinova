# T18: sequências prontas (ideia 2)

**Objetivo:** o agente parte de uma sequência boa de 2 a 4 cenas e troca o conteúdo.
**Fonte:** "esse risco de todo video ficar igual mata, vamos dar essa liberdade" (2026-12-27).
**Depende de:** T14 (memória de uso) e T17 (cena pessoal).

## Onde cada peça vai
- `perfis/<id>/moldes/<nome>.txt`: cabeçalho com `para:` e `troque:`, e as cenas no formato do `roteiro.txt`.
- `engine/roteiro/moldes.ts`: leitura. `cli -- moldes`: o comando.

## Moldes do `ensaio_escuro`
| Nome | Sequência |
|---|---|
| `pergunta_e_virada` | obra em tela cheia, pergunta, resposta que contraria |
| `obra_e_detalhe` | obra inteira, corte seco para o detalhe que a fala cita |
| `mito_e_documento` | o que se conta, o carimbo, o que o documento diz |
| `ontem_e_hoje` | dueto que cresce e uma frase que junta os dois |
| `palavra_dificil` | a palavra na fala, a definição, o uso num exemplo |
| `memoria` | a pintura que volta com outra luz, o silêncio e a frase final |

## Comportamentos
1. `cli -- moldes --perfil=<id>` lista nome, para que serve e o que trocar. `cli -- moldes <nome> --perfil=<id>` imprime as cenas.
2. O molde traz lacunas `<assim>`. O `validar` recusa um roteiro com lacuna: `Falta trocar "<assim>" na cena "...".`
3. A cena copiada guarda `molde=<nome>`. O render ignora esse parâmetro, e ele não entra no hash.
4. O `validar` avisa quando o mesmo molde aparece 2 vezes no vídeo, quando a mesma dupla de moldes seguidos repete o vídeo anterior e quando nenhuma cena do vídeo está sem molde.
5. Todo molde passa em `validar` com as lacunas preenchidas, nas duas proporções.
6. Perfil sem a pasta `moldes/`: `O perfil "..." não tem moldes.`, com código 0.

## Fixo e livre
Fixo: cores, letras, molduras e legenda. Livre: obras, ordem, lado, entrada, ritmo e número de cenas.

## Nunca
- Nunca montar o vídeo inteiro a partir de moldes sem uma cena livre.
