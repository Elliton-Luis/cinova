# T53: cortes de live, o plano geral

**Objetivo:** transformar um trecho de live em vídeo curto em pé, com título e legenda dinâmica, em volume e sem custo.
**Quem opera:** o Gemini Neon, sozinho, chamando ferramentas. O Claude constrói.
**Regra de ouro:** muito simples. Entre duas opções, vale a que tem menos passos.
**Estado:** plano. Cada parte ganha um contrato próprio, que vale mais que este texto.

## Decisões do usuário (2026-12-31)
- Entrada comum: o trecho engraçado pronto, ou até 20 min. Horas são exceção.
- Corte de live é dinâmico: o silêncio encurta. No vídeo de ensaio, a pausa fica.
- Sem música. Legenda dinâmica, título, uma cor por pessoa e uma máscara com a identificação do canal.
- Primeiro reduzir no PC, depois transcrever.
- Serviço externo só grátis e sem cartão. Whisper local não: a experiência dele foi ruim.
- Muitas ferramentas pequenas e um orquestrador.

## O corte de live não é um perfil
A montagem vai direto pelo FFmpeg, sem roteiro, cena nem Remotion. Medida do protótipo em 2026-12-31: 25 s para um vídeo de 16 s, em 1080×1920, neste PC, com outros testes rodando.
O vídeo dentro de uma cena do Remotion fica para o perfil futuro com o rosto do usuário.

## O que resolve cada problema

| Problema | Solução | Custo e condição |
|---|---|---|
| achar voz e silêncio | Silero VAD, no PC | MIT, uso comercial livre |
| texto, tempo da palavra, pessoa e riso | **Speechmatics** | US$ 100 de crédito, sem cartão, vale 12 meses: 133 h no modelo Enhanced (US$ 0,75/h), o que marca riso |
| reserva, sem pessoa nem riso | Groq, Whisper | cota diária, arquivo de até 25 MB; o cartão não foi confirmado |
| escolher o corte e o título | Neon | assinatura que o usuário já tem |
| achar o rosto (versão 2) | YuNet, no PC, pelo OpenCV já instalado | MIT, uso comercial livre |
| legenda, título e montagem | FFmpeg, já no projeto | grátis, sem abrir navegador |

Fora da escolha: AssemblyAI e Gladia usam o áudio do plano grátis para treino (a AssemblyAI não deixa desligar). NVIDIA não dá o tempo da palavra. Azure parece pedir cartão e cobra para separar pessoas. ElevenLabs é pago.

**A confirmar na primeira chamada real à Speechmatics:** separar pessoas e marcar riso em português, preço dessas opções, e a qualidade com gíria e jogo alto.

## O caminho

**Trecho pronto:** `audio-extrair` → `audio-transcrever` → `corte-montar`.
**Trecho a procurar:** `audio-medir` → `audio-reduzir` → `audio-transcrever` → `transcricao-ler` → o Neon escolhe → `cortes-validar` → o usuário marca → `corte-montar`, uma vez por corte.

| Ferramenta | Faz uma coisa |
|---|---|
| `audio-extrair` | tira o som do vídeo, em arquivo pequeno |
| `audio-medir` | acha voz, silêncio e picos |
| `audio-reduzir` | monta o áudio curto e o mapa de tempo |
| `audio-transcrever` | envia e guarda palavras, pessoas e risos, no tempo original |
| `transcricao-ler` | mostra o texto curto, inteiro ou de um intervalo |
| `palavras-corrigir` | troca uma palavra errada, como um apelido, sem transcrever de novo |
| `cortes-validar` | confere os tempos e as notas da escolha |
| `video-quadros` | grava a folha com grade numerada |
| `corte-montar` | corta, encurta os silêncios, põe legenda, cor e título, e grava o vídeo |

## Regras do vídeo
1. 9:16, 1080×1920, voz original, -14 LUFS, pico até -1 dBTP, de 15 a 60 s.
2. **Título:** até 40 letras, no topo, inteiro no primeiro quadro.
3. **Legenda:** de 1 a 4 palavras por vez. A palavra falada cresce e ganha destaque. Letra com contorno e contraste de 4,5:1 contra ele.
4. **Cor por pessoa:** até 4 cores. A quinta pessoa usa branco. Se duas falam juntas, vale quem começou.
5. **Enquadramento da versão 1:** `inteiro`, com o vídeo todo sobre ele mesmo desfocado. Depois vêm `recorte` e `dois` (rosto em cima, jogo embaixo).
6. **Silêncio:** sem voz e sem pico por mais de 0,5 s, encurta para 0,2 s. Logo antes de um riso ou pico, até 0,8 s. Riso e grito nunca saem.
   - **Elenco:** `marcas/<canal>/elenco.md`, fora do Git do cinova, guarda os apelidos e as piadas de cada grupo. O Neon lê antes do título e pergunta o que falta.
   - **Dono da gravação:** o Neon pergunta de quem é a live. Se for de outra pessoa, o corte leva o crédito dela e só sai com a autorização dela.
7. **Escolha:** nota de 0 a 2 em 4 perguntas: prende em 2 s? faz sentido sozinho? tem ponto alto? acaba logo depois? Menos de 6 pontos não entra. No máximo 10 cortes, e o usuário marca os que quer.

## Transcrição
8. Envia só áudio: Opus, mono, 32 kbps, perto de 15 MB por hora. O vídeo nunca sai do PC.
9. Um arquivo vai inteiro até 4 h, porque a Speechmatics aceita até 1 GB. Pedaços só acima disso, ou no Groq acima de 25 MB.
10. O mesmo áudio não é enviado duas vezes. O resultado fica em `gravacoes/<id>/`, fora do Git, e `limpar` não o apaga sem pedido.
11. O envio exige `--enviar`. A troca de serviço nunca é automática.
12. As chaves ficam no `.env`: `SPEECHMATICS_API_KEY` e `GROQ_API_KEY`. Só o usuário as escreve, e nenhum erro as mostra.
13. Uma conta por serviço. Várias contas para somar crédito grátis violam o que esses serviços costumam permitir, e o projeto não faz isso.

## Ordem de construção (um contrato e um commit cada)

| Fase | Parte | Entrega |
|---|---|---|
| **1. Trecho pronto** | T54 casca das ferramentas | base |
| | T57 `audio-extrair` e T58 `audio-transcrever`, com serviço de mentira | palavras com tempo e pessoa |
| | T59 `corte-montar`: `inteiro`, legenda, cor e título | **primeiro vídeo** |
| | `palavras-corrigir` | apelido certo na legenda |
| | `REGRAS.md` curto e teste do Neon | o Neon faz sozinho |
| **2. Achar o corte** | T55 `audio-medir` e T56 `audio-reduzir` | menos minutos |
| | `transcricao-ler`, `cortes-validar` | lista de cortes |
| **3. Rosto** | `video-quadros`, `recorte`, `dois` e YuNet | rosto enquadrado |

## Portões
- **Fim da fase 1:** o Neon, numa cópia limpa, entrega 1 vídeo a partir de um trecho pronto, sem ajuda.
- **Fim da fase 2:** 3 cortes de um vídeo de 20 min. O usuário postaria pelo menos 2.
- Até haver live real, o teste usa uma de mentira: 2 vozes do Kokoro, jogo alto, silêncio, fala baixa e risada livre.

## Nunca
- Mudar o vídeo original. Pôr live, áudio ou transcrição no Git. Mostrar chave. Usar live de outra pessoa sem permissão. Pôr nome de perfil na `engine/`.
