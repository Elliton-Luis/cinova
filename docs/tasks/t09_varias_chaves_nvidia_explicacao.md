# T09: explicação

`NVIDIA_API_KEY` agora aceita uma ou mais chaves, separadas por vírgula. Se a NVIDIA recusar uma, o projeto usa a próxima.

## Antes e agora
**Antes:** o roteirista e a voz Magpie liam o valor inteiro como uma chave só. Duas chaves na linha davam erro de acesso.

**Agora** (`engine/ambiente/chaves_nvidia.ts`):

```ts
for (const chave of chaves) {
  try {
    return await chamar(chave); // a primeira chave aceita encerra a busca
  } catch (e) {
    ultimoCodigo = (e as { status?: number }).status ?? 0;
    // com uma chave só, ou com erro que não é recusa, o erro sai como antes
    if (chaves.length === 1 || !CODIGOS_DE_CHAVE_RECUSADA.includes(ultimoCodigo)) throw e;
  }
}
```

- **Recusa** é HTTP 401, 402, 403 ou 429 (chave inválida, sem crédito, sem permissão ou no limite de uso). Um erro 500 ou uma falha de conexão não troca de chave, porque a próxima teria o mesmo problema.
- **Magpie** (`engine/audio/motores/chaves_nvidia.py`): segue a mesma regra, com os códigos do gRPC. As 4 tentativas com espera continuam.
- **Programas externos:** `agy` e `opencode` não recebem mais `ELEVENLABS_KEYS` nem `FREESOUND_API_KEY`. As outras chaves já eram retiradas.

## Escolhas
- O nome da variável não mudou, então quem tem uma chave só não faz nada.
- A regra fica em `engine/ambiente/`, e não no roteirista, para a transcrição futura usar a mesma lista.

## Abre brecha?
Nenhuma chave entra em mensagem de erro ou log. Ponto anterior a esta task: se uma chave tiver um caractere inválido, a biblioteca do Magpie pode mostrar o cabeçalho no erro. Ninguém testou esse caso.

## Provas
35 testes em Node, 9 em Python e o typecheck passam no Windows. A revisão aplicou 4 mutantes, e os testes pegaram os 4. Ninguém testou a troca com duas chaves reais, nem o Magpie com a NVIDIA de verdade.
