# T37: explicação

Um comando que para no meio agora sai com erro e mensagem. Se o navegador do render cair numa thumb ou na folha rápida, o sistema tenta mais uma vez sozinho.

## 1. O problema, o antes e o agora

| Caso | Antes | Agora |
|---|---|---|
| O comando para antes de terminar | código 0, sem mensagem | código 1, "O comando thumbs parou antes de terminar. Execute de novo." |
| O navegador cai numa thumb ou na folha | texto cru em inglês, espera de 120 s ou espera sem fim | nova tentativa, e a imagem sai |
| Cai duas vezes, ou cai na prévia ou no vídeo final | igual ao de cima | código 1, "O navegador do render caiu ou perdeu a conexão. Execute de novo." |

## 2. Onde cada peça foi, e por quê

- **`cabine/cli.ts`** tem a trava, porque só ali se sabe se o comando acabou.
- **`engine/render/queda_do_navegador.ts`** (novo) vigia o navegador. Os quadros parados e os segmentos usam o mesmo arquivo.
- **`engine/render/quadros_parados.ts`** tem a segunda tentativa.
- **`engine/render/renderizar_segmentos.ts`** cancela o render na queda, sem nova tentativa.

## 3. A trava

```ts
process.on('exit', (codigo) => {                                // roda sempre que o processo vai acabar
  if (comandoTerminou || codigo !== 0) return;                  // terminou bem, ou já saiu com erro: não faz nada
  console.error(`O comando ${process.argv[2] ?? 'ajuda'} parou antes de terminar. Execute de novo.`);
  process.exitCode = 1;                                         // troca o falso sucesso por erro
});
```

## 4. A vigia

```ts
websocket?.addEventListener('close', () => { caiu = true; falhar(new NavegadorCaiu()); aoCair(); }); // a conexão fechou: o navegador caiu
return await Promise.race([operacao, queda]);                                                       // vale o que vier primeiro: o render ou a queda
```

```ts
if (!(erro instanceof NavegadorCaiu)) throw erro;      // imagem ausente ou roteiro errado: não adianta repetir
return renderizarNumNavegadorNovo(aoNavegador);        // só a queda ganha outra tentativa, com navegador novo
```

**Alternativa descartada:** só aumentar o prazo. Uma promessa que nunca acaba não melhora com mais tempo.

## 5. Sobra algo solto? Abre brecha?

- A vigia usa uma peça interna do Remotion 4.0.551. Se ela sumir em outra versão, o comando avisa que ficou sem vigia e continua.
- Na queda da prévia, o texto em inglês do Remotion aparece antes da mensagem em português.
- Depois de uma queda, a Cabine pode manter um servidor interno aberto até fechar.
- Nenhum dado novo sai do computador.

## 6. O que a revisão achou

Aprovada na primeira rodada. O revisor matou o navegador na prévia e na folha rápida, uma e duas vezes.

## 7. Provado e sem prova

- **Provado:** com o navegador morto de propósito, `thumbs` gera as três imagens em 8 a 12 s.
- **Sem prova:** a causa exata do código 0 no GitHub, rodada `52421596748`. Ninguém conseguiu repetir. Se voltar, o teste falha com a mensagem nova, e ela mostra em que comando.

## 8. Depois do primeiro envio

Na rodada `52439379679`, a trava mostrou "O comando thumbs parou antes de terminar" em dois testes do Windows.

- **Causa provável, sem prova:** `thumbs_estilos` e `thumbs_texto` rodavam até 8 comandos `thumbs` juntos numa máquina pequena.
- **Mudança:** `umaVezNaFila`, em `tests/thumbs_de_teste.ts`, deixa no máximo 2 gerações ao mesmo tempo em cada arquivo. Nenhuma conferência saiu.
- **Custo:** os dois arquivos podem demorar mais.
