# T22: gravador na Cabine (ideia 13)

**Objetivo:** gravar a fala no navegador e marcar o erro na hora.
**Fonte:** "e se criassimos uma ferramenta por aqui para ter total integração" (2026-12-27).
**Depende de:** T19.

## Onde cada peça vai
- `cabine/pagina/gravador.js` e `cabine/pagina/gravador_processador.js` (AudioWorklet).
- `cabine/rotas_gravacoes.ts`: rotas atrás de `cabine/protecao.ts`.

## Comportamentos
1. A página pede o microfone só no clique em **Gravar**. Sem permissão: `Libere o microfone no navegador.`
2. Grava WAV mono de 48 kHz, sem cancelamento de eco, redução de ruído nem ganho automático do navegador.
3. O navegador envia um pedaço a cada 5 s. Se a página fechar, a gravação até o último pedaço continua guardada.
4. Mostra o tempo, o nível e um aviso quando o som estoura.
5. **Errei** (botão ou tecla `E`) grava a marca em `marcas.json`. A gravação não para.
6. A T19 usa a marca: propõe o corte do começo da frase errada até a repetição dela. A linha vem marcada em `cortes.md` com o motivo `errei`.
7. **Parar** grava em `gravacoes/<data_nome>/original.wav`. O usuário ouve antes de seguir.
8. O roteiro ou os tópicos podem ficar na tela, com letra grande.
9. Limite de 60 min. Aos 55, aparece um aviso. Pedaço repetido não duplica o som; pedaço fora de ordem é recusado.
10. Com menos de 1 GB livre no disco, não começa.

## Nunca
- Nunca gravar sem um sinal visível na página.
- Nunca aceitar gravação de outro site ou de outra máquina.
- Nunca enviar o som para fora: isso é só da T19, com `--enviar`.

## Corridas em par
Duas abas gravando: a segunda recebe `Já há uma gravação em andamento.`

## Segurança
Usa o microfone e grava em disco: passa pelo revisor de segurança.
