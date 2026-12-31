# T48: explicação

O perfil `ensaio_vivo` mostra a pintura em tela cheia, a agir conforme a fala, com o texto por cima. Toda cena de todo perfil aceita `pausa=`, e o comando `recortar` separa uma figura da obra.

## 1. Como era e como fica

- **Antes:** o `ensaio_escuro` mostrava obras com moldura e cartões. O roteiro não tinha pausa depois da fala.
- **Agora:** 3 cenas novas (`vivo_quadro`, `vivo_definicao`, `vivo_troca`), a pausa na engine e o recorte por comando.

## 2. A pausa

### 2.1 Leitura (`engine/roteiro/pausa.ts`)

```ts
export function separarPausa(params: Record<string, unknown>): Pick<CenaRoteiro, 'pausa' | 'pausa_recusada'> {
  if (!('pausa' in params)) return {};                       // cena sem pausa: nada muda
  const { pausa } = params;
  delete params.pausa;                                       // o desenho da cena não recebe `pausa`
  const vale = typeof pausa === 'number' && pausa >= PAUSA_MINIMA_S && pausa <= PAUSA_MAXIMA_S;  // 0,5 a 4 s
  return vale ? { pausa } : { pausa_recusada: String(pausa) };  // o valor errado vira erro no `validar`
}
```

Em `engine/roteiro/parser.ts`:

```ts
if (/^[a-z_0-9]+=/i.test(tok)) throw erro(`"${tok}" está antes do segundo "|". Escreva: == ${id} ${tipo} | dissolve 4s | ${tok} (sem transição nem duração: == ${id} ${tipo} | | ${tok})`);
```

Essa linha recusa qualquer `nome=valor` antes do segundo `|`, em todo perfil. Antes, o parser aceitava a linha.

### 2.2 Onde a voz é cortada (`engine/audio/pausas_na_timeline.ts`)

```ts
// `potencias`: o volume do áudio a cada 10 ms, lido antes por `lerVozDasPausas`
if (!potencias) return { voz_s: preferido, proxima_fala_s }; // áudio que não abre: corta no meio, sem conferir
const folga = audio.metodo === 'proporcional' ? FOLGA_DO_ALINHAMENTO_ESTIMADO_S : 0;  // 0,3 s só no estimado
const janela: Intervalo = [Math.min(antes, limite) - folga, Math.max(antes, limite) + folga];  // entre as 2 palavras
const silencio = procurarSilencio(potencias, janela, medirVoz(potencias, palavras.flat()), preferido);  // 40 ms, 20 dB abaixo
const voz_s = silencio ?? (proxima === undefined ? audio.duracao_s : null);  // sem fala depois, corta no fim
return voz_s === null ? null : { voz_s, proxima_fala_s };    // null: a pausa não entra
```

Quem lê o áudio é `engine/ciclo/timeline_do_projeto.ts`. A leitura é assíncrona, para não travar o programa:

```ts
const potencias = await lerVozDasPausas(roteiro.cenas, resVoz);  // só para voz externa com `pausa`; nos outros casos, null
```

Em `engine/audio/timeline.ts`:

```ts
const corte = c.pausa ? escolherCorteDaVoz(audio, roteiro.cenas, i, potencias) : null;
if (c.pausa && !corte) console.warn(`[AVISO] Cena "${c.id}": sem 40 ms de silêncio entre as falas. A pausa desta cena não entra.`);
const pausa = corte ? paraFrames(c.pausa!) : 0;              // a pausa em quadros
// ...
inicio: iniFrame + atraso,                                   // a cena anda a soma das pausas anteriores
duracao: durFrames + pausa,                                  // e ganha a própria pausa
// ...
if (textoCena) limitarLegendaAntesDaPausa(falasTl.at(-1), fps);  // a legenda some até 0,4 s depois
pausas.push({ inicio: Math.min(fimFrame, paraFrames(corte!.proxima_fala_s)) + atraso, duracao: pausa, voz_s: corte!.voz_s });
atraso += pausa;                                             // as cenas seguintes andam
```

Em `engine/audio/barramento_de_voz.ts`:

```ts
grafo.filtros.push(`[${entrada}:a]${PREPARO_DO_AUDIO},atrim=start_sample=${de}${ate},asetpts=PTS-STARTPTS,adelay=${amostras}S|${amostras}S[t${i}]`);
```

Cada trecho da voz sai entre 2 cortes e começa mais tarde. A voz não muda de velocidade.

### 2.3 A música na pausa (`engine/audio/musica_na_pausa.ts`)

```ts
const MUSICA_ABAIXO_DA_VOZ_NA_PAUSA_DB = 8.7;                // o alvo da pausa
const db = Math.min(GANHO_MAXIMO_DB, voz - MUSICA_ABAIXO_DA_VOZ_NA_PAUSA_DB - musica);  // ganho de até 24 dB
// ...
return {
  naFala: emVolume(`1-${trechos.map((t) => t.rampa).join('-')}`),   // a música normal sai na pausa
  naPausa: emVolume(trechos.map((t) => `${t.ganho}*(pow(8,${t.rampa})-1)/7`).join('+')),  // a cópia sobe em 0,5 s
};
```

A cópia da música não passa pela redução da voz. Sem voz ou sem pausa, a mixagem segue como antes.

### 2.4 Os avisos (`engine/roteiro/pausa.ts`)

```ts
const maximo = total > VIDEO_LONGO_S ? Math.max(MAXIMO_DE_PAUSAS, Math.floor(total / SEGUNDOS_POR_PAUSA_NO_LONGO)) : MAXIMO_DE_PAUSAS;
// 2 pausas até 180 s; depois, 1 a cada 90 s
```

O mesmo arquivo avisa a pausa acima de 2,5 s. No perfil com `ritmo.avisa_no_validar`, avisa a cena com mais de 9 s.

## 3. As cenas vivas

Em `perfis/ensaio_vivo/tempos.ts`, um único cálculo diz quando cada coisa acontece. A cena desenha e o som toca nos mesmos quadros.

```ts
const risco = mandadoOu(p, 'risco', palavras, efeito ?? titulo + RISCO_DEPOIS_DO_TITULO_S * tempo.fps);  // o traço sai com o efeito
```

Em `perfis/ensaio_vivo/cenas/textos.tsx`:

```ts
const fim = Math.min(ate, duracao) - 1;                                      // último quadro do texto
const sai = interpolate(quadro, [fim - QUADROS_DE_SAIDA, fim], [1, 0], CLAMP);  // some antes da troca de cena
```

Em `perfis/ensaio_vivo/catalogo.ts` e `engine/audio/legendas_em_frases.ts`:

```ts
const DA_FALA = { usa_tempo_da_fala: true, usa_legendas: true, texto_grande_dispensa_legenda: true } as const;
const citadas = tl.cenas.filter((c) => String(c.params.citacao) === 'true' || METADADOS_CENAS[c.tipo]?.texto_grande_dispensa_legenda);
```

As 3 cenas dispensam `citacao=true`. A legenda perde o trecho que o título grande já mostra.

## 4. Os avisos da tela (`engine/roteiro/avisos_da_tela.ts`)

```ts
const sobra = segundosNaTela(cena) - entrada;   // o tempo do texto na tela, com a pausa
if (sobra >= minimo) return [];                 // 2 s, ou 3 s no `vivo_definicao`
```

```ts
const ehCartao = cartoes?.sempre.includes(cena.tipo) || (semImagem && cartoes?.sem_imagem.includes(cena.tipo));
```

Os limites vêm de `avisos_da_tela`, no `perfis/ensaio_vivo/perfil.json`. Outro perfil não recebe esses avisos.

## 5. O recorte

Em `cabine/recortar.py`:

```python
cv2.grabCut(pequena, mascara, None, np.zeros((1, 65)), np.zeros((1, 65)), ITERACOES, cv2.GC_INIT_WITH_MASK)  # separa a figura
# ...
gravar(recorte, np.dstack([figura, alfa]), [cv2.IMWRITE_PNG_COMPRESSION, 9])            # PNG com transparência
gravar(fundo, preencher_fundo(imagem, mascara), [cv2.IMWRITE_JPEG_QUALITY, 90])         # fundo sem a figura
```

Em `cabine/cli_recortar.ts`:

```ts
if (statSync(destino).ino === statSync(origem).ino) throw new Error(`"${nome}" é a própria imagem de origem. Use outro --saida.`);
if (!sobrescrever) throw new Error(`"${nome}" já existe. Use outro --saida, ou --sobrescrever para trocar um recorte feito por este comando.`);
if (feitos[nome] !== resumir(destino)) throw new Error(`"${nome}" já existe e não foi feito por este comando. Use outro --saida.`);
// ...
if (!obra) return false;    // imagem fora do índice: os recortes não entram no índice
```

## 6. Escolhas de arquitetura

- A pausa fica na engine, sem `if` de perfil.
- O desenho e os dados do perfil ficam em `perfis/ensaio_vivo/`. A engine lê os dados do catálogo e do `perfil.json`.
- O perfil reaproveita texto, tempos e imagem do `ensaio_escuro`. O `ensaio_escuro` não muda.
- A voz usa uma entrada do FFmpeg por trecho. Com `asplit` e `atrim`, o FFmpeg trava (comentário do código).

## 7. Como cada critério é provado

Em 2026-12-30, rodei 13 arquivos de teste sem navegador, das tasks T48 a T51: 229 passaram, 0 falharam. Os testes marcados com (N) usam navegador, e eu não os rodei.

| Item | Teste |
|---|---|
| 1 | `pausa_roteiro`: `pausa=0.5/2/4 e aceita`; `pausa=... e erro que cita a cena e a faixa` |
| 2 | `pausa_audio`: `nenhuma palavra e cortada ou repetida`; `pausa_timeline`: `andam o mesmo tempo` |
| 3 | `pausa_timeline`: `com TTS, a pausa vem depois da ultima fala`; `sem fala, a pausa soma` |
| 4 | `pausa_timeline`: `a legenda some ate 0,4 s`; `ensaio_vivo_camera`: `continua em movimento na pausa` (N) |
| 5, 18, 27 | `pausa_audio`: `a musica na pausa fica de 7 a 9 LU abaixo da voz, sem degrau` |
| 6 | `pausa_audio` e `pausa_timeline`: `sem pausa ... igual` |
| 7, 29, 31 | `pausa_roteiro`: testes `T48 comp. 7`, `29` e `31` |
| 8 | `ensaio_vivo_camera`: testes `T48 comp. 8` (N) |
| 9, 15, 20 | `ensaio_vivo_tela_deitado` e `_em_pe`: `cabe, nao encosta na legenda e tem contraste`; `o titulo some antes da troca` (N) |
| 10, 19 | `ensaio_vivo_perfil`: `o trecho que o titulo repete some da legenda` |
| 11 | `ensaio_vivo_efeitos`: `os cacos de ... saem iguais em 2 desenhos` (N) |
| 12 | `ensaio_vivo_perfil`: testes `T48 comp. 12` |
| 13, 17, 26 | `recortar`: testes `T48 comp. 13` e `26` |
| 14 | `ensaio_vivo_perfil`: testes `T48 comp. 14` |
| 23, 24 | `pausa_audio`: testes `T48 comp. 23` e `24` |
| 25 | `pausa_roteiro`: `antes do segundo \| e erro` |
| 28, 30 | `ensaio_vivo_perfil`: `o roteiro do REGRAS.md passa sem aviso` |
| 32, 33, 34, 41, 42 | `ensaio_vivo_avisos`: testes `T48 item 32`, `33`, `34` e `41` |
| 39, 40 | `ensaio_vivo_avisos`: `o exemplo do catalogo`; `o roteiro de exemplo do perfil passa sem aviso` |

## 8. Sem prova ou não visto

- **Itens 21 e 22 (a prova que decide):** há 2 relatórios do Neon com vídeo. A terceira pasta não tem relatório nem vídeo. Não achei registro de que um vídeo dele tem o nível aprovado.
- **Item 16:** nenhum teste confere que `pausa` sai dos parâmetros. O código faz `delete params.pausa`.
- **Itens 35 a 38:** são texto de instrução, sem teste.
- **Item 40:** nenhum teste confere os avisos no roteiro do Neon.
- **Vídeo de exemplo:** `videos_dos_modelos.test.ts` agora inclui o `ensaio_vivo`: duração, tamanho, cor e origem de cada imagem.
- **Vídeo de exemplo antigo:** o `exemplo.mp4` é anterior à câmera da T51 no disco. Refaça antes do commit.
- Os testes (N) não rodaram nesta explicação. Há registro anterior em `out/bastidores/ensaio_vivo/`, antes das tasks T49 a T51.
- Nenhuma pessoa ouviu o áudio das pausas nesta conferência.

## 9. Sobra algo solto? Abre brecha?

- **Muda roteiros antigos:** um roteiro com `== id tipo | nome=valor` agora dá erro. Antes, o campo se perdia sem aviso. O contrato registra essa exceção no item 6.
- Com áudio que não abre, a pausa entra sem conferir o silêncio.
- Com música muito baixa, o teto de 24 dB pode deixar a pausa abaixo do alvo.
- O `recortar` lê qualquer caminho de imagem que o usuário passa. Grava só em `assets/imagens/`. Não usa shell.
- O contrato T48 cita o caminho de uma pasta local privada (linhas 5, 62 e 66). Decida se o texto fica antes do commit.
- Não achei registro de revisão além das correções 23 a 28 do contrato.

## 10. Arquivos do commit

As tasks T48 a T51 dividem arquivos. Elas também dependem de arquivos das tasks T42 a T46, ainda sem commit: o catálogo importa os 4 perfis novos, e os testes usam `anuncio_de_teste.ts`. **Faça um commit só para T42 a T51**, ou separe por trecho.

Só da T48:

- `docs/tasks/t48_ensaio_vivo.md`, `docs/tasks/t48_ensaio_vivo_explicacao.md`
- `engine/roteiro/pausa.ts`, `engine/roteiro/avisos_da_tela.ts`, `engine/roteiro/plano.ts`, `engine/roteiro/tira_de_legenda.ts`
- `engine/audio/pausas_na_timeline.ts`, `engine/audio/musica_na_pausa.ts`, `engine/audio/mixagem.ts`, `engine/audio/barramento_de_voz.ts`
- `engine/audio/legendas_ass.ts`, `engine/audio/legendas_em_frases.ts`, `engine/ciclo/versao_dos_tempos.ts`
- `engine/ciclo/timeline_do_projeto.ts`, `engine/ciclo/plano_do_projeto.ts`, `cabine/cli_plano.ts` (a leitura assíncrona)
- `cabine/cli_recortar.ts`, `cabine/recortar.py`, `requirements.txt`, `docs/arquitetura.md`
- `perfis/ensaio_vivo/cenas/`: `aureola.tsx`, `brilho.tsx`, `cacos.tsx`, `fragmentos.ts`, `particulas.tsx`, `quebra.tsx`, `textos.tsx`, `vivo_definicao.tsx`, `vivo_troca.tsx`
- `perfis/ensaio_vivo/`: `corte_do_exemplo.json`, `exemplo.mp4`, `exemplo_midia/` (8 arquivos)
- `tests/`: `pausa_audio.test.ts`, `pausa_de_teste.ts`, `pausa_roteiro.test.ts`, `pausa_timeline.test.ts`, `recortar.test.ts`
- `tests/`: `ensaio_vivo_avisos.test.ts`, `ensaio_vivo_camera.test.ts`, `ensaio_vivo_efeitos.test.ts`, `ensaio_vivo_perfil.test.ts`, `ensaio_vivo_tela_de_teste.ts`, `ensaio_vivo_tela_deitado.test.ts`, `ensaio_vivo_tela_em_pe.test.ts`
- `tests/` mudados pelo item 25: `alinhamento_longo_progresso.test.ts`, `ensaio_ritmo_aprovacao.test.ts`, `ensaio_ritmo_regras.test.ts`, `folha_rapida_selos.test.ts`, `plano_tabela.test.ts`, `pacotes_do_remotion.test.ts`, `qualidade_em_paralelo.test.ts`, `qualidade_honesta.test.ts`, `ensaio_hash.test.ts`

Divididos com outra task:

- Com T49 a T51: `perfis/ensaio_vivo/` `REGRAS.md`, `catalogo.ts`, `exemplo.txt`, `perfil.json`, `parametros.ts`, `tempos.ts`
- Com T49 a T51: `perfis/ensaio_vivo/cenas/` `camera.ts`, `palco.tsx`, `chao_cai.tsx`, `vivo_quadro.tsx`; `tests/ensaio_vivo_de_teste.ts`
- Com T42 a T46: `engine/contratos.ts`, `engine/roteiro/parser.ts`, `engine/roteiro/validar.ts`, `engine/audio/timeline.ts`
- Com T42 a T46: `perfis/catalogo_cenas.ts`, `perfis/registro_cenas.ts`, `tests/contraste_de_teste.ts`
- Com T49 e T42 a T46: `cabine/cli.ts`
- Com T42 a T46: `docs/guia_agente.md`, `docs/formatos/README.md`, `docs/preferencias.md`
- Com T47: `tests/auditoria_de_teste.ts`
