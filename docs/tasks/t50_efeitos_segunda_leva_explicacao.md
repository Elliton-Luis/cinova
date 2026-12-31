# T50: explicação

O `vivo_quadro` ganha mais 8 efeitos: `ouro`, `tinta`, `agua`, `derreter`, `tear`, `constelacao`, `restauro` e `gravura`. O `recortar` passa a cobrir o lugar da figura com textura da própria obra, e a `multidao` e a `lanterna` são corrigidas.

## 1. Como era e como fica

- **Antes:** os efeitos ficavam batidos. O `_fundo.jpg` saía borrado, a `multidao` mostrava pés soltos, e a luz da `lanterna` saía da tela em `9:16`.
- **Agora:** cada efeito é 1 arquivo e 1 linha no registro (ver T49).

## 2. Os 8 efeitos (`perfis/ensaio_vivo/efeitos/`)

| Efeito | Pede | O trecho que decide | O que faz |
|---|---|---|---|
| `ouro` | nada | `desenhar({ ...fixos, s, solto: ..., rachado: suave(0.65, 0.95, s), enchido: suave(1.8, 4.2, s) * 1.25 })` | parte a obra em 30 cacos e enche as rachaduras de ouro |
| `tinta` | `fundo_limpo` | `const FAIXA_DE_TINTA = 0.9;` | atrasa o fundo atrás da tinta; a tela fica escura por um instante |
| `agua` | `fundo_limpo` | `const velocidade = Math.max(PIXELS_POR_SEGUNDO, (canto + FOLGA_DO_ANEL) / 1.02 / CHEGADA_S);` | o anel chega aos 4 cantos mesmo em obra alta |
| `derreter` | `fundo_limpo` | `const massa = -150 + andou(0.6, 3.2) ** 1.7 * (medida[1] + 320);` | a tinta desce, e 16 gotas saem pela borda |
| `tear` | `fundo_limpo` | `aperto: 1 - suave(ASSENTA_S, 5, s)` | a trama cobre a obra e depois assenta na imagem nova |
| `constelacao` | nada | `const pontos = acharEstrelas(imagem, obra.width, obra.height);` | põe até 110 estrelas nos cantos fortes da imagem |
| `restauro` | nada | `limpo: s > 0.8 ? 0.02 + 1.1 * Math.min(1, (s - 0.8) / 3.7) : -1` | o verniz sai no caminho do pano |
| `gravura` | nada | `avanco: suave(0.7, 4.3, s) * 1.12` | a obra vira linhas, da esquerda para a direita |

`base/passada.ts` prepara a tela, as texturas e o ruído para 7 deles. `engine/audio/sfx.py` ganha o som `gota`, para a `agua`.

## 3. As correções

### 3.1 O fundo sem a figura (`cabine/recortar_fundo.py`)

```python
# Primeiro so na mesma altura; sem lugar (figura na largura toda), em qualquer altura.
for folga in (lado // 6, len(self.tela)):
    ...
    erro = cv2.matchTemplate(faixa, alvo, cv2.TM_SQDIFF, mask=sabido) / max(1.0, sabido.sum())  # bloco parecido com a borda
    ...
    custo[proibido[:altos, :largos]] = np.inf    # nunca copia um bloco que toca a figura
```

```python
colcha = Colcha(imagem, buraco)
cheio = colcha.cobrir()                          # cobre o buraco, de fora para dentro
suave = lambda quadro: cv2.GaussianBlur(quadro, (0, 0), colcha.lado / 3)
cheio += suave(estimar_tom(imagem, buraco, colcha.lado)) - suave(cheio)   # acerta o tom pelas bordas
```

### 3.2 A multidão (`efeitos/multidao.ts`)

```ts
const PE_DA_FRENTE = 1.12; // abaixo da borda: os pés da frente saem da tela
if (nevoa > 0) { /* apaga a base da figura com um degradê */ }
if (nevoa > 0) cobrirBase(contexto, cor, pe, sprite.height * BASE_NA_NEVOA, suave(0.5, 3, s));  // névoa na cor do fundo
```

### 3.3 A lanterna (`efeitos/lanterna.ts`)

```ts
const recuar = (v: number) => Math.min(1 - MARGEM_DA_LUZ, Math.max(MARGEM_DA_LUZ, v));  // o ponto fica a 12% da borda
```

A luz segue o mesmo caminho da câmera (`camera: caminho`).

## 4. Como cada critério é provado

Os testes sem navegador rodaram em 2026-12-30, junto com os da T48 (229 passaram, 0 falharam). Os testes (N) usam navegador, e eu não os rodei.

| Item | Teste |
|---|---|
| 1 a 8 (aceitos, pede, gesto forte) | `ensaio_vivo_leva2`: `e aceito com o que pede`; `sem ... e recusado` |
| 1 a 8 (ficha, duração, som) | `ensaio_vivo_leva2`: `a ficha de`; `em cena menor que a minima`; `toca o som dele` |
| 1 a 8 (desenho) | `ensaio_vivo_leva2_tela`: `comeco, meio e fim de ...` em 16:9 e 9:16 (N) |
| 2 (escuro até 0,4 s) | `ensaio_vivo_leva2_tela`: `a tinta tem um instante escuro` (N) |
| 3 (4 cantos) | `ensaio_vivo_leva2_tela`: `os 4 cantos do ultimo quadro sao do fundo limpo` (N) |
| Referência | `ensaio_vivo_leva2`: `referencia efeitos lista os oito`; `a engine nao tem nome de efeito` |
| 9 | `recortar_textura`: testes `T50 item 9` |
| 10 | `ensaio_vivo_leva2_palco`: `a base das fileiras de tras se mistura ao fundo` (N) |
| 11 | `ensaio_vivo_leva2_palco`: `o ponto mais claro fica dentro da tela` (N) |

## 5. Sem prova ou não visto

- **Aparência:** nenhum teste mede "a trama parece tecido" (item 5) nem "figuras reconhecíveis" (item 6). Há folhas em `out/bastidores/t50/`. Uma pessoa precisa olhar.
- **Item 4:** não achei teste próprio para as pontas redondas das gotas.
- **Item 9:** não vi teste do limite de 60 s com imagem grande e várias figuras, além do prazo do comando.
- **Item 10:** o teste mede a base das fileiras de trás. Não mede a fileira da frente.
- Os testes (N) não rodaram nesta explicação.
- Não achei registro de revisão desta task.

## 6. Sobra algo solto? Abre brecha?

- A linha pronta de `referencia efeitos` falhava também para estes 8. A correção está na T49, seção 7.
- A figura que cobre a imagem inteira faz o `recortar` falhar: "nao sobra textura para o fundo".
- O `constelacao` acha cantos da imagem, e não figuras. Numa obra com muito detalhe, as estrelas podem cair fora das figuras.
- Não vi brecha de segurança.

## 7. Arquivos do commit

As tasks T48 a T51 dividem arquivos e dependem das T42 a T46. **Faça um commit só**, ou separe por trecho (ver T48, seção 10).

Só da T50:

- `docs/tasks/t50_efeitos_segunda_leva.md`, `docs/tasks/t50_efeitos_segunda_leva_explicacao.md`
- `perfis/ensaio_vivo/efeitos/`: `ouro.ts`, `tinta.ts`, `agua.ts`, `derreter.ts`, `tear.ts`, `constelacao.ts`, `restauro.ts`, `gravura.ts`, `base/passada.ts`
- `cabine/recortar_fundo.py`
- `tests/`: `ensaio_vivo_leva2.test.ts`, `ensaio_vivo_leva2_palco.test.ts`, `ensaio_vivo_leva2_tela.test.ts`, `efeitos_leva2_de_teste.ts`, `recortar_textura.test.ts`

Divididos com outra task:

- Com T49: `perfis/ensaio_vivo/efeitos/` `registro.ts`, `lanterna.ts`, `multidao.ts`; `engine/audio/sfx.py`
- Com T48, T49, T51: `perfis/ensaio_vivo/` `REGRAS.md`, `catalogo.ts`
- Com T48: `cabine/recortar.py`, que importa `recortar_fundo.py`
