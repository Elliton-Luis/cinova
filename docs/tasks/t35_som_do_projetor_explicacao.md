# T35: explicação

O vídeo com filme antigo agora tem som de projetor e chiado, só no começo, nas trocas de assunto e no fim.

## 1. O problema, o antes e o agora

| Antes | Agora |
|---|---|
| O filme antigo só tinha imagem | O projetor e o chiado tocam em três momentos, 16 dB abaixo da voz |
| `~ som duracao=3` perdia a duração sem aviso | Vale o mesmo que `d3` |
| `limpar` apagava as gravações que vêm com o projeto | Os sons de `origens.json` ficam |
| Se faltasse uma gravação, o erro falava de Python | O erro diz o arquivo e o comando que o recupera |

## 2. Onde cada peça foi, e por quê

- **`engine/roteiro/som_do_filme.ts`** decide que som toca e em que quadro. Fica fora de `filme_antigo.ts`, porque esse arquivo entra no hash da imagem.
- **`engine/audio/som_do_filme.ts`** mede e toca. Tem barramento próprio, para não contar nos efeitos por minuto.
- **`engine/midia/gravacoes_do_acervo.ts`** lista as gravações do projeto. A limpeza e o erro claro usam a mesma lista.
- **`perfil.json`** guarda a distância da voz, em `som_do_filme_abaixo_da_voz_db`.

**Alternativa descartada:** criar o som por código, no `sfx.py`. As gravações reais são livres e não precisam ser imitadas.

## 3. Os momentos

`engine/roteiro/som_do_filme.ts`

```ts
const ponta = Math.min(Math.round(DURACAO_DA_PONTA_S * fps), Math.floor(duracao / 2)); // 3 s, ou metade do vídeo se ele for curto
return [
  nasPontas('projetor_ligando', 0),                    // começo: o projetor liga
  nasPontas('chiado_de_filme', 0),                     // e o chiado toca junto
  ...nasTrocas,                                        // 1,5 s de projetor em cada filme=troca
  nasPontas('projetor_rodando', duracao - ponta),      // fim: projetor
  nasPontas('chiado_de_filme', duracao - ponta),       // e chiado
].filter((j) => j.fim > j.inicio);                     // descarta janela vazia, em vídeo de 1 quadro
```

## 4. Momentos próximos viram um

```ts
const anterior = [...juntas].reverse().find((j) => j.som === janela.som);                     // a última janela do mesmo som
if (!anterior || janela.inicio - anterior.fim >= menorPausa) juntas.push({ ...janela });      // 0,6 s ou mais entre elas: ficam duas
else if (janela.fim > anterior.fim) Object.assign(anterior, { fim: janela.fim, ... });        // menos que isso: a anterior estica até o fim desta
```

## 5. O volume e as bordas

`engine/audio/som_do_filme.ts`

```ts
const entrada = ['-stream_loop', '-1', '-t', segundos(s.duracao)];                      // repete o arquivo até encher a janela
const volume = maisAlto === null ? 0 : s.volume * 10 ** ((alvoLufs - maisAlto) / 20);   // leva o trecho mais alto até o alvo; s.volume é a força do filme
const atraso = Math.ceil((s.inicio * SR_FINAL) / fps);                                  // arredonda para cima: o som nunca vem antes da imagem
```

Depois disso, `afade` faz o som entrar em 0,15 s e sair em 0,6 s na troca, ou em 1 s nas pontas.

## 6. Quando o áudio se refaz

`engine/ciclo/versao_dos_tempos.ts`

```ts
const doSom = comSomDoFilme ? ARQUIVOS_DO_SOM_DO_FILME.map(...) : [];                             // as regras do som só entram para quem usa
if (!caminhos.length) return '';                                                                  // quem não usa fica com a chave de antes
for (const gravacao of comSomDoFilme ? listarGravacoesDoFilme() : []) hash.update(readFileSync(gravacao)); // trocar a gravação também refaz o áudio
```

## 7. Sobra algo solto? Abre brecha?

- Um projeto antigo do `ensaio_escuro` refaz o áudio uma vez, porque o `perfil.json` mudou.
- Um som do filme trocado só em `originais/` de um projeto não refaz o áudio guardado.
- O som não envia nada para fora e não lê dado novo da pessoa.

## 8. O que a revisão achou

- Um silêncio de 10 ms na emenda, quando o som repetia. Os arquivos foram refeitos com um cruzamento de 0,5 s.
- Um buraco audível entre janelas encostadas. Elas agora viram uma.
- A chave do áudio não via a troca de uma gravação. Agora vê.
- Um teste copiava o repositório sem as gravações, e a prova da emenda era fraca. Os dois foram corrigidos.
- Seis testes antigos mediam efeitos e música e passaram a ouvir o projetor. Cinco usam `som_do_filme: nao`. Um ganhou as gravações que faltavam na sua cópia.

## 9. Provado e sem prova

**Provado:** no trecho de 19,75 s, a voz fica 10,8 dB acima do fundo (mínimo 6). Sem o som do filme, fica 11,8 dB. No meio do trecho, o som do filme é silêncio total.

**Sem prova:** as medidas dizem que ele é discreto. Se soa bem, só quem ouve diz.
