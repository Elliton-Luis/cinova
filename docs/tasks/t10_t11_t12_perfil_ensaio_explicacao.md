# T10, T11 e T12: explicação

O perfil novo `ensaio_escuro` transforma uma fala gravada num vídeo com pinturas antigas, texto grande, legenda e música. As três tasks saem juntas, porque a T11 e a T12 refizeram o visual da T10.

## 1. O problema, o antes e o agora

| Antes | Agora |
|---|---|
| Nenhum perfil servia para vídeo falado de opinião e filosofia | `perfis/ensaio_escuro/`, com 9 cenas |
| Texto entrava em tempo fixo | Texto entra na palavra que a voz diz |
| Legenda só palavra a palavra ou em tira | Legenda por frase, que não repete a frase marcante da tela |
| Uma imagem por cena | Uma cena pode ter mais de uma imagem |
| Imagem ou fonte que não carregava gerava quadro vazio, sem erro | O render tenta 3 vezes e para com o nome do arquivo e da cena |
| Música com nome errado gerava vídeo mudo, sem aviso | O `validar` avisa, e o render não começa |

## 2. Onde cada peça foi, e por quê

- **`perfis/ensaio_escuro/`** tem cores, cenas e regras de escrita. A `engine/` não conhece o perfil: tudo o que é próprio dele vem do `perfil.json`.
- **`engine/roteiro/tempo_dos_elementos.ts`** calcula quando cada texto entra. Fica na engine porque outro perfil pode usar.
- **`engine/render/sobreposicoes.ts`** junta o que fica por cima do vídeo: legenda, nome do canal, linha de progresso e `.srt`.
- **Reaproveitado:** a busca de imagens, a mixagem com a música mais baixa sob a voz e o cache por cena já existiam.
- **Descartado:** legenda desenhada pelo React (obrigaria a refazer cenas a cada mudança) e um perfil separado para reflexão pessoal (ela será um trecho deste).

## 3. O texto entra com a voz

`engine/roteiro/tempo_dos_elementos.ts`:
```ts
const mandado = mandados[i];                       // o roteiro escreveu quando_titulo="palavra"
const livre = () =>
  quadroDaPalavraChave(elemento.texto, palavras)   // senão: a primeira palavra do texto com 4 letras ou mais, se a voz a diz
  ?? quadroDoIntervalo(posicao, total, tempo.duracao); // senão: divide os primeiros 60% da cena
```
Um texto nunca entra nos últimos 0,7 s da cena, porque ninguém teria tempo de ler.

## 4. A legenda não mistura falas

`engine/audio/trechos_de_legenda.ts`:
```ts
// fecha a frase quando muda a fala ou quando a pausa é longa, mesmo sem ponto final
if (anterior && (anterior.fala !== palavra.fala || palavra.inicio - anterior.fim > PAUSA_QUE_SEPARA_S)) aberta = null;
if (!aberta) frases.push((aberta = []));           // começa outra frase
```
Sem essa linha, uma fala sem ponto aparecia 12 s antes da voz.

## 5. Nenhum quadro sai sem a imagem

`perfis/_base/midia.ts`:
```ts
const onde = cena ? `Cena "${cena}": ` : '';       // diz em que cena faltou
return cancelRender(new Error(`${onde}não foi possível carregar ${tipo} "${arquivo}".`)); // para o render inteiro
```
Isso vale para todos os perfis.

`engine/render/servidor_do_pacote.ts` abre um só servidor para o render inteiro. Antes, o Remotion abria um por cena:
```ts
if (nome === null) { resposta.writeHead(400).end(); return; }                      // endereço malformado não derruba o render
if (!arquivo.startsWith(raiz + path.sep)) { resposta.writeHead(403).end(); return; } // não lê fora do pacote
servidor.listen(0, '127.0.0.1', pronto);                                           // porta livre, só para este PC
```

## 6. O nome da sua foto não vai para o GitHub

O `assets/indice.json` agora é versionado. `engine/midia/acervo.ts`:
```ts
const DO_USUARIO = /^(input[\\/]|usuario)/;        // origem de foto enviada pela pasta input/ ou pela Cabine
if (doUsuario) return relRaiz;                     // copia a foto para o PC e sai antes de escrever no índice
```

## 7. O acervo

São 42 imagens e 8 músicas, CC0 ou domínio público, com a origem de cada uma no índice. Foto e música novas continuam fora do Git, até alguém usar `git add -f`.

## 8. O que muda nos outros perfis

- **Legenda na tela e aparência:** iguais.
- **`.srt`:** agora tem os mesmos blocos da legenda na tela.
- **Projeto antigo:** o próximo render refaz todas as cenas uma vez, porque o código comum mudou.
- **Projeto antigo com música apagada:** agora para com erro, em vez de sair sem música.

## 9. Exceções às regras

- `engine/roteiro/parser.ts` (249 linhas) e `engine/ciclo/orquestrador.ts` (884) já passavam do limite de 200 linhas e cresceram um pouco.

## 10. Revisão e provas

- O revisor devolveu quatro vezes e aprovou na quinta rodada, autorizada pelo usuário. Ele achou a legenda adiantada, o carimbo pequeno em 9:16, o `.srt` diferente da tela e o exemplo sem música.
- A suíte tem 1.414 testes de Node e 25 de Python, e todos passam. Uma rodada anterior teve 12 falhas: o auditor dos testes media a tela antes de a imagem chegar. Com o PC ocupado, o render real não perdeu a imagem em nenhum de 384 quadros.
- Quatro vídeos de temas diferentes passaram pelo projeto. O usuário assistiu à primeira versão deles: "ficou muito bom, todos os videos".

## 11. Riscos

- **Solto:** sem o alinhador opcional (`.venv_ia`), o tempo de cada palavra é estimado, e a legenda pode sair um pouco fora da voz.
- **Solto:** `CormorantGaramond` e `IBMPlexMono-Regular` ficaram no projeto, mas nenhuma cena as usa. São 1,3 MB.
- **Solto:** no dueto que cresce, o texto final pode entrar tarde. O roteiro corrige com `quando_final_titulo`.
- **Solto:** as preferências ainda têm regras de outros estilos que contradizem este. A próxima task separa por estilo.
- **Sem prova:** o visual em 9:16 só foi conferido por testes e quadros parados.
- **Brecha:** nenhuma conhecida.
