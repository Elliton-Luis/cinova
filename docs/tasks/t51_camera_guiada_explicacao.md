# T51: explicação

A câmera do `ensaio_vivo` anda em linha reta e em velocidade constante, sem passar do ponto nem corrigir a rota na borda. O recorte do `chao_cai` fica firme, e o `validar` avisa a câmera que aproxima e afasta.

## 1. Como era e como fica

- **Antes (causa descrita no contrato):** os pontos passavam por uma curva, cada trecho durava o mesmo tempo, a borda corrigia a cada quadro e o recorte subia e descia.
- **Agora:** as 4 causas saíram.

## 2. O caminho (`perfis/ensaio_vivo/cenas/camera.ts`)

```ts
function andarNoTrecho(a: PontoDeCamera, b: PontoDeCamera, t: number): PontoDeCamera {
  const [z0, z1] = [Math.max(0.01, a.zoom), Math.max(0.01, b.zoom)];
  const zoom = z0 * (z1 / z0) ** t;                          // o zoom cresce na mesma razão a cada quadro
  const f = Math.abs(z1 - z0) < 1e-6 ? t : (1 / z0 - 1 / zoom) / (1 / z0 - 1 / z1);  // quanto o centro andou
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, zoom };                // o centro anda em linha reta
}
```

```ts
function marcarTempos(pontos: PontoDeCamera[]): number[] {
  const trechos = pontos.slice(1).map((b, i) => medirTrecho(pontos[i], b));  // o tamanho de cada trecho
  const total = trechos.reduce((soma, v) => soma + v, 0);
  let andado = 0;
  return [0, ...trechos.map((v, i) => (total ? (andado += v) / total : (i + 1) / trechos.length))];  // trecho longo leva mais tempo
}
```

```ts
const meia = MEIA_CURVA_S / Math.max(0.1, duracao_s);        // 0,25 s para cada lado: curva de até 0,5 s
const perto = tempos.slice(1, -1).map((t) => Math.abs(p - t)).sort((a, b) => a - b)[0];  // distância à mudança de direção
const cabe = Math.min(meia, p, 1 - p);
return perto < cabe ? suavizarMudanca(pontos, tempos, p, cabe) : lerNaLinha(pontos, tempos, p);  // média só perto da mudança
```

## 3. A borda e o relógio (`cenas/palco.tsx`)

```ts
const pontos = camera.map((p) => limitarPonto(p, alturaDoQuadro, tela, { esquerdaLivre }));  // limita antes do caminho
const ponto = lerPontoNoTempo(pontos, quadro / Math.max(1, duracao - 1), duracao / fps);     // anda até o último quadro
```

A `duracao` inclui a pausa. A câmera não para na pausa.

## 4. O chão que cai (`cenas/chao_cai.tsx`)

```tsx
<Pintura src={recorte} altura={altura} />     // o recorte não tem deslocamento: só a câmera se move
```

O tremor do impacto continua: `QUADROS_DO_TREMOR = 12`, em `palco.tsx`.

## 5. O aviso (`engine/roteiro/avisos_de_camera.ts`)

```ts
const FOLGA_DO_ZOOM = 1.05;                                              // 5%
if (subiu && zoom * FOLGA_DO_ZOOM < maior) return true;                  // subiu e agora desce
if (desceu && zoom > menor * FOLGA_DO_ZOOM) return true;                 // desceu e agora sobe
```

```ts
.map((cena) => `Cena "${cena.id}": a camera aproxima e afasta na mesma cena. Use 2 pontos, do todo ao detalhe que a fala cita.`);
```

A regra de 1 movimento com 2 pontos está no `REGRAS.md`.

## 6. Como cada critério é provado

Os testes sem navegador rodaram em 2026-12-30, junto com os da T48 (229 passaram, 0 falharam). Os testes (N) usam navegador, e eu não os rodei.

| Item | Teste |
|---|---|
| 1, 2, 3, 5 | `ensaio_vivo_camera_guiada`: `reta e constante ate o ultimo quadro`, em 16:9 e 9:16 |
| 4 | `ensaio_vivo_camera_guiada`: `3 pontos tem uma so velocidade`; `a passagem nao passa do ponto` |
| 6 | `ensaio_vivo_chao_firme`: `o recorte do chao_cai nao sobe nem desce` (N) |
| 7 | `ensaio_vivo_efeitos`: `na troca, o recorte fica no mesmo lugar` (N) |
| 10 | `ensaio_vivo_camera_guiada`: testes `T51 comp. 10` |
| 11 | `ensaio_vivo_camera_guiada`: `os exemplos do REGRAS.md, do catalogo e o exemplo.txt nao aproximam e afastam` |

Há um trecho de antes e depois em `out/bastidores/t51/camera_antes_depois.mp4`.

## 7. Sem prova ou não visto

- **Item 8:** não achei teste do tremor de 12 quadros.
- **Item 9:** é regra de texto, sem teste.
- **Item 7, limite:** o recorte só fica no lugar se o roteiro repetir o ponto. Sem `camera`, a `vivo_troca` começa em `{ x: 0.5, y: 0.47, zoom: 1.12 }`, e não no fim da cena anterior.
- Nenhum registro diz que o usuário viu o trecho de antes e depois.
- Os testes (N) não rodaram nesta explicação.
- Não achei registro de revisão desta task.

## 8. Sobra algo solto? Abre brecha?

- **Refaça o `exemplo.mp4`:** o arquivo no disco é anterior a `camera.ts`, `palco.tsx` e `chao_cai.tsx`. O vídeo mostra a câmera antiga.
- A `lanterna` usa `lerPontoNoTempo` sem a duração da cena. A curva da luz usa 5 s como duração.
- Não vi brecha: a task só muda o desenho e um aviso.

## 9. Arquivos do commit

As tasks T48 a T51 dividem arquivos e dependem das T42 a T46. **Faça um commit só**, ou separe por trecho (ver T48, seção 10).

Só da T51:

- `docs/tasks/t51_camera_guiada.md`, `docs/tasks/t51_camera_guiada_explicacao.md`
- `engine/roteiro/avisos_de_camera.ts`
- `tests/ensaio_vivo_camera_guiada.test.ts`, `tests/ensaio_vivo_chao_firme.test.ts`

Divididos com outra task:

- Com T48: `perfis/ensaio_vivo/cenas/` `camera.ts`, `palco.tsx`, `chao_cai.tsx`
- Com T48 a T50: `perfis/ensaio_vivo/` `REGRAS.md`, `catalogo.ts`, `exemplo.txt`
- Com T42 a T46: `engine/roteiro/validar.ts`, `perfis/catalogo_cenas.ts`
