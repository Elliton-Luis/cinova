# T14, T15 e T26 a T34: explicação

Qualquer IA agora consegue fazer um vídeo do `ensaio_escuro` no nível que o usuário aprovou, só com o guia e os comandos.

## 1. O problema, o antes e o agora

| Task | Antes | Agora |
|---|---|---|
| T14 | O acervo só tinha nomes de arquivos | Cada obra tem ficha, busca e contagem de uso nos últimos 5 vídeos |
| T15 | Era preciso renderizar para ver o vídeo | `plano` mostra a tabela sem render, e `--folha` mostra até 9 cenas em uma imagem |
| T26 | Print e logo não existiam | A linha `@ selo` põe um print, e o logo entra na primeira menção da empresa |
| T27 | Não havia página do projeto | `site/` tem a página, com quatro vídeos |
| T28 | A thumb era feita à mão | `thumbs` gera três opções, e `novo-perfil` cria um perfil |
| T30 | A fala longa enchia a memória e não mostrava progresso | O áudio passa em janelas de 30 s, com progresso |
| T31 | Uma palavra ficava presa na tela, e a cena podia começar vazia | A frase entra em ritmo igual, e a cena anterior fica até a nova ter conteúdo |
| T32 | Um "não" podia sumir do roteiro sem aviso | O roteiro é comparado com a transcrição |
| T33 | O filme antigo era um script solto | É uma opção do perfil, de 0 a 1 |
| T34 | Uma IA copiou o exemplo da thumb | Os exemplos usam outros assuntos |

## 2. Onde cada peça foi, e por quê

- **`engine/midia/`** guarda o acervo, os logos e a contagem de uso. Não sabe nada de cenas do ensaio.
- **`engine/roteiro/`** lê e confere texto, sem disco: selos, plano, ritmo e fala.
- **`engine/thumbs/`** lê o `thumbs.txt` e gera as imagens. Os desenhos ficam em `perfis/_base/thumbs/`.
- **`engine/video/`** desenha o filme antigo por cima das cenas. A legenda fica fora dessa camada.
- **`perfis/ensaio_escuro/`** guarda os tempos e as regras do perfil. Não há `if` de perfil na engine: `perfis/catalogo_cenas.ts` diz o que cada cena oferece.

**Alternativas descartadas**
- Aplicar o filme com FFmpeg no vídeo pronto. A legenda tremeria, e cada correção refaria o vídeo inteiro.
- Alinhar a fala com um modelo menor. As palavras perderiam precisão.

**Exceção:** `engine/audio/alinhar.py` tem 260 linhas, acima do limite de 200. Ele já passava antes.

## 3. A fala longa, em janelas (T30)

`engine/audio/alinhar.py`

```python
for inicio in range(0, total, janela):                              # um passo a cada 30 s de áudio
    fim = min(inicio + janela, total)                               # a última janela pode ser menor
    inicio_com_sobra = max(0, inicio - sobra)                       # começa 2 s antes, se houver
    emissao, _ = modelo(onda[:, inicio_com_sobra : fim + sobra])    # o modelo lê a janela com as sobras
    primeiro = (inicio - inicio_com_sobra) // AMOSTRAS_POR_QUADRO   # quantos quadros da sobra jogar fora
    ...
    partes.append(emissao[:, primeiro:depois_do_ultimo].clone())    # guarda só o miolo e solta o resto da memória
return torch.cat(partes, dim=1)                                     # junta os miolos na ordem
```

A sobra existe porque uma palavra pode cair bem na emenda. Áudio com até 34 s segue pelo caminho antigo.

## 4. O ritmo do texto (T31)

`perfis/ensaio_escuro/cenas/tempos_da_frase.ts`

```ts
const segueAFala = quadros.every((q, i) => !i ||            // a fala serve de ritmo só se
  (q >= quadros[i - 1] &&                                   // as palavras vêm em ordem
   q - quadros[i - 1] <= ESPERA_MAXIMA_S * tempo.fps));     // e nenhuma espera passa de 1 s
const ritmo = naFala.map((_, i) => comeco + i * passo);     // senão, uma palavra a cada 0,25 s
const pausa = segueAFala || txt(p, 'risco') ? 0             // com risco, não há pausa entre orações
  : calcularPausa(naFala, ritmo, ultimo, tempo.fps);        // a segunda oração espera 2,5 s, se couber
```

A citação (`citacao=true`) continua com as palavras na hora da fala.

`perfis/ensaio_escuro/cenas/calculo_das_entradas.ts`

```ts
if (pedido && entradas[titulo] <= ultimaEntradaParaLer(...)) {                              // o roteiro atrasou o título, e ainda dá para ler
  return entradas.map((em, i) => (i === apoio ? Math.max(em, entradas[titulo]) : em));      // o apoio espera por ele
}
return entradas.map((em, i) => (i === titulo ? Math.min(em, entradas[apoio]) : em));        // senão, o título vem para junto do apoio
```

`engine/ciclo/versao_dos_tempos.ts`

```ts
if (!doPerfil.size) return '';                                                        // perfil sem estes tempos: a chave do cache não muda
for (const caminho of caminhos)
  hash.update(readFileSync(caminho, 'utf-8').replace(/\r\n/g, '\n'));                 // soma o conteúdo de cada arquivo que define tempo
```

Quando uma regra de tempo muda, o próximo render refaz os sons junto com a imagem. A fala não é alinhada de novo.

## 5. O roteiro igual à fala (T32)

`engine/roteiro/termos_da_fala.ts`

```ts
if (anterior?.texto !== palavra.texto          // palavra diferente da anterior: não é gagueira
  || anterior.frase !== palavra.frase          // outra frase: "Não. Não quero." fica com os dois
  || anterior.cena !== palavra.cena)           // outra cena: também fica
  return false;
```

A comparação tira muletas e gagueira dos dois lados. Um "não" ou um número diferente é erro. Outra palavra diferente é aviso.

## 6. O filme antigo (T33)

`engine/video/filme_antigo.tsx`

```tsx
if (!forca) return <>{children}</>;                                      // força 0: a cena sai como antes, sem nenhuma camada
const respiro = calcularRespiro(pedido);                                 // deslocamento pequeno, sorteado pelo número do quadro
<Janela pedido={pedido}>{children}</Janela>                              // na troca, desce a imagem e repete o quadro abaixo da faixa preta
<AbsoluteFill style={estiloDaLuz(calcularLuz(pedido))} />                // clareia ou escurece até 3 %
<SujeiraDoFilme pedido={pedido} />                                       // riscos, pontos, fio e marca de rolo
```

O sorteio usa o número do quadro no vídeo inteiro. O mesmo quadro sai sempre igual, em qualquer segmento.

## 7. Selos e logos (T26)

`engine/roteiro/selos.ts`

```ts
const achado = nomes.find((n) => n.termos.every((termo, k) => ditas[i + k] === termo));   // o nome inteiro foi dito a partir daqui?
if (achado && !primeiras.has(achado.logo.id)) { ... }                                     // guarda só a primeira vez de cada empresa
i += achado?.termos.length ?? 1;                                                          // pula o nome achado: "google gemini" não conta como "google"
```

## 8. A folha rápida (T15)

`engine/render/folha_rapida.ts`

```ts
if (cenas.length <= QUADROS_DA_FOLHA) return cenas;                                            // até 9 cenas: mostra todas
const passo = (cenas.length - 1) / (QUADROS_DA_FOLHA - 1);                                     // mais que isso: intervalos iguais
return Array.from({ length: QUADROS_DA_FOLHA }, (_, i) => cenas[Math.round(i * passo)]);       // com a primeira e a última
```

## 9. Sobra algo solto? Abre brecha?

- O print aparece pequeno no vídeo, e a linha marcada não se lê bem. Vai ter task própria.
- Dividir uma cena alinha a fala inteira de novo, cerca de 2 min 30 s para 170 s de áudio.
- Se o alinhamento falhar no meio, o sistema guarda uma estimativa e não tenta de novo sozinho. A qualidade avisa.
- Um selo com `lugar` escrito à mão pode cobrir texto.
- Fala com vírgula que o roteiro separa em duas cenas pode dar um erro falso.
- Nenhum comando novo envia a fala ou os prints para fora. A pasta `material/`, com a transcrição, não vai para o Git.

## 10. O que a revisão achou

- **T31:** três rodadas. A revisão achou sons que tocavam antes da imagem, apoio antes do título e arquivos fora do cache.
- **T32:** duas rodadas. "Não. Não quero." escapava. Os três ajustes seguintes só passaram por testes e pela leitura do orquestrador.
- **T33:** duas rodadas. A marca cobria o crédito, o escorregão não aparecia e o borrão manchava as cores.
- **T30:** aprovada na primeira. 124 durações sem quadro perdido.
- **T15:** aprovada na segunda.
- **T34:** só troca três textos. Não teve revisão própria.

**O que a suíte completa achou, já depois das revisões**
- Dois testes da T10 ainda exigiam o ritmo antigo: `ensaio_quadro_limites` e `ensaio_render`. O quadro real mostra o carimbo abaixo do texto. Só os testes mudaram.
- `filme_antigo_folha` falhou uma vez, com o computador sem memória livre. Passou na repetição.

**O que o preparo do envio achou**
- 19 gravações de som, todas CC0, nunca tinham ido para o Git. Quem baixava o projeto ficava sem elas. O `.gitignore` agora libera cada uma pelo nome.

## 11. Provado e sem prova

**Provado**
- A Gemini Neon Medium fez um vídeo inteiro sozinha, em uma cópia limpa: 26 min, 201 mil tokens, -15,8 LUFS e nenhuma diferença entre roteiro e fala. O usuário aprovou: "incrivel, não achei nada o que reclamar".
- O filme antigo somou 22 s a um render de 8 min 31 s.

**Sem prova**
- Ninguém conferiu a pronúncia nos quatro vídeos com voz do ElevenLabs.
- O alinhamento em janelas não rodou no Linux.
