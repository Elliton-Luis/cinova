# T24: explicação

O sistema agora põe sozinho a música e os efeitos no perfil `ensaio_escuro`, na altura que o usuário aprovou.

## 1. O problema, o antes e o agora

| Antes | Agora |
|---|---|
| O roteiro escolhia o volume da música no escuro, e ela quase sumia sob a voz | A engine mede a voz e a música e deixa a música 15 dB abaixo |
| Faixa mais curta que o vídeo acabava antes do fim | A faixa repete com um cruzamento de 4 s |
| O perfil não tinha efeitos automáticos | O som toca quando a imagem mostra o que ele imita: moldura, carimbo, risco |
| O som do roteiro só aceitava segundos | `~ sino quando="palavra"` toca na palavra falada |
| Um som podia sair alto demais | Cada efeito tem um teto de volume e de pico |

## 2. Onde cada peça foi, e por quê

- **`perfil.json`** guarda os números, no bloco `mixagem`, e as regras de cada som. A engine não conhece o perfil.
- **`engine/audio/musica_de_fundo.ts`** mede, repete e regula a música.
- **`engine/audio/sons_da_timeline.ts`** decide que som toca e em que quadro.
- **`engine/audio/teto_dos_efeitos.ts`** segura os sons altos.
- **`perfis/ensaio_escuro/instantes_dos_elementos.ts`** diz o quadro em que cada elemento aparece. Fica fora de `cenas/`, porque mudar o som não pode refazer a imagem.
- **`cenas/tempos_das_cenas.ts`** tem o cálculo dos tempos. A cena e o som usam a mesma conta, e por isso não se separam.

## 3. A altura da música

```ts
const volume = volumeDoRoteiro ?? paraGanho(voz - ajustes.musica_abaixo_da_voz_db - musica);
```

- `voz` e `musica` são os volumes medidos só nos trechos com fala, depois da redução da música sob a voz.
- `musica_abaixo_da_voz_db` vale 15.
- `paraGanho` transforma decibéis no multiplicador que o FFmpeg usa.
- Se o roteiro trouxer `volume=`, esse valor vale no lugar da conta.

## 4. A faixa que repete

```ts
while (duracao < totalSeg) {
  await emendarDuasVoltas(blocos.at(-1) ?? faixaAbs, dobrado, cruzamento);
  duracao = 2 * duracao - cruzamento;
}
```

O bloco dobra a cada volta. Assim, uma faixa de 2 s cobre 10 minutos com poucos passos, e a linha de comando não cresce.

## 5. O som no instante certo

```ts
const instantes = METADADOS_CENAS[cena.roteiro.tipo]?.instantes_dos_elementos?.(cena.roteiro.params, palavras, { duracao, fps });
const quadro = instantes?.[r.com];
return quadro === undefined || quadro >= duracao ? null : quadro;
```

- `r.com` é o nome do parâmetro, como `carimbo`.
- Se a cena não tem carimbo, ou se ele entraria depois do fim da cena, o som não toca.

## 6. Menos é melhor

```ts
if ([...aceitos].every((outro) => Math.abs(outro.inicio - som.inicio) >= intervalo)) aceitos.add(som);
```

- Um som automático só entra se estiver a 2 s ou mais de todos os outros. Os sons do roteiro sempre entram.
- O de maior prioridade entra primeiro.
- `sons=nenhum` cala uma cena. Acima de 11 efeitos por minuto, o `validar` avisa.

## 7. O que muda para quem já tem projetos

- As cenas de todos os projetos são refeitas **uma vez** no próximo render, porque dois arquivos comuns mudaram. A imagem fica igual.
- Os outros perfis continuam com o som de antes. Os testes comparam a lista de sons e o grafo do FFmpeg.

## 8. Limite conhecido

Voz gerada por clipes, com cerca de 150 falas ou mais, pode passar do tamanho máximo da linha de comando do Windows. O limite já existia. O áudio gravado pelo usuário não passa por esse caminho.

## 9. O que foi conferido

- Testes da task, `typecheck` e revisão independente em duas rodadas. A primeira devolveu 13 achados.
- O vídeo sobre ganância (2 min 50 s): -15,8 LUFS, pico de -3,4 dBTP, música 15,0 dB abaixo da voz e 13 efeitos.
- O usuário aprovou de ouvido a versão montada à mão que serviu de referência. Ele ainda não avaliou o som montado pelo sistema.
