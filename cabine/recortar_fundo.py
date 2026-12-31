"""Fundo sem as figuras: o buraco e coberto com blocos da propria obra, da mesma altura."""

import cv2
import numpy as np

FOLGA_DO_BURACO = 0.012  # fracao da largura: apaga a franja da figura
BLOCO = 0.045  # fracao da largura
PONTOS_DO_BLOCO = 24  # quantos pontos de cada lado a procura compara
CONTEXTO_DO_OBJETO = 0.16  # fracao da largura: com o que um ponto e comparado, na mesma linha
PERCENTIL_DO_OBJETO = 88  # acima disso o ponto pertence a um objeto destacado
PESO_DO_OBJETO = 6000.0
PESO_DA_ALTURA = 500.0  # por bloco de distancia na vertical: ceu com ceu, campo com campo
PESO_DA_DISTANCIA = 250.0  # por largura de imagem na horizontal
PESO_DO_REPETIDO = 350.0


def marcar_objetos(imagem: np.ndarray, buraco: np.ndarray) -> np.ndarray:
    # Objeto: o que foge da cor que domina a linha em volta (haste, carrinho, rocha na nevoa).
    lab = cv2.cvtColor(imagem, cv2.COLOR_BGR2LAB).astype(np.float32)
    limpo = (buraco == 0).astype(np.float32)[..., None]
    janela = (max(3, int(imagem.shape[1] * CONTEXTO_DO_OBJETO)) | 1, 5)
    entorno = cv2.blur(lab * limpo, janela) / np.maximum(cv2.blur(limpo, janela)[..., None], 1e-3)
    fuga = cv2.blur(np.linalg.norm(lab - entorno, axis=2), (9, 9))
    return (fuga > np.percentile(fuga[buraco == 0], PERCENTIL_DO_OBJETO)).astype(np.float32)


def somar_janelas(mapa: np.ndarray, lado: int) -> np.ndarray:
    # Soma de cada janela lado x lado, indexada pelo canto de cima.
    total = cv2.integral(mapa.astype(np.float32), sdepth=cv2.CV_64F)
    return total[lado:, lado:] - total[:-lado, lado:] - total[lado:, :-lado] + total[:-lado, :-lado]


class Colcha:
    def __init__(self, imagem: np.ndarray, buraco: np.ndarray):
        self.lado = max(12, int(imagem.shape[1] * BLOCO))
        self.salto = max(1, self.lado // PONTOS_DO_BLOCO)
        self.tela = imagem.astype(np.float32)
        self.fonte = self.tela.copy()
        self.sabido = (buraco == 0).astype(np.float32)
        self.proibido = somar_janelas(buraco > 0, self.lado) > 0
        self.custo_fixo = somar_janelas(marcar_objetos(imagem, buraco), self.lado) / self.lado**2 * PESO_DO_OBJETO
        self.usos = np.zeros_like(self.custo_fixo)

    def escolher(self, x: int, y: int) -> tuple[int, int]:
        lado, salto = self.lado, self.salto
        alvo = self.tela[y : y + lado : salto, x : x + lado : salto]
        sabido = np.repeat(self.sabido[y : y + lado : salto, x : x + lado : salto, None], 3, axis=2)
        # Primeiro so na mesma altura; sem lugar (figura na largura toda), em qualquer altura.
        for folga in (lado // 6, len(self.tela)):
            topo = max(0, y - folga)
            fim = min(self.proibido.shape[0], y + folga + 1)
            if topo >= fim or self.proibido[topo:fim:salto, ::salto].all():
                continue
            # A procura olha 1 ponto a cada `salto`: o bloco sai igual, muito mais depressa.
            faixa = self.fonte[topo : fim + lado - 1 : salto, ::salto]
            erro = cv2.matchTemplate(faixa, alvo, cv2.TM_SQDIFF, mask=sabido) / max(1.0, sabido.sum())
            proibido = self.proibido[topo:fim:salto, ::salto]
            altos, largos = min(erro.shape[0], proibido.shape[0]), min(erro.shape[1], proibido.shape[1])
            linhas, colunas = np.mgrid[0:altos, 0:largos] * salto
            linhas += topo
            custo = np.nan_to_num(erro[:altos, :largos], nan=0.0, posinf=1e12)
            custo += (self.custo_fixo[topo:fim:salto, ::salto] + self.usos[topo:fim:salto, ::salto])[:altos, :largos]
            custo += np.abs(linhas - y) / lado * PESO_DA_ALTURA + np.abs(colunas - x) / self.tela.shape[1] * PESO_DA_DISTANCIA
            custo[proibido[:altos, :largos]] = np.inf
            melhor = np.unravel_index(np.argmin(custo), custo.shape)
            if np.isfinite(custo[melhor]):
                return int(colunas[melhor]), int(linhas[melhor])
        raise SystemExit("a figura cobre a imagem inteira: nao sobra textura para o fundo")

    def colar(self, x: int, y: int) -> None:
        lado = self.lado
        de_x, de_y = self.escolher(x, y)
        bloco = self.fonte[de_y : de_y + lado, de_x : de_x + lado]
        sabido = self.sabido[y : y + lado, x : x + lado]
        # Onde ja havia imagem, o bloco novo entra aos poucos a partir da borda do que falta.
        distancia = cv2.distanceTransform((sabido > 0).astype(np.uint8), cv2.DIST_L2, 3) if (sabido == 0).any() else sabido * lado
        peso = np.where(sabido > 0, np.clip(1 - distancia / (lado / 3), 0, 1), 1.0)[..., None]
        self.tela[y : y + lado, x : x + lado] = self.tela[y : y + lado, x : x + lado] * (1 - peso) + bloco * peso
        sabido[:] = 1
        raio = lado // 2
        self.usos[max(0, de_y - raio) : de_y + raio, max(0, de_x - raio) : de_x + raio] += PESO_DO_REPETIDO

    def cobrir(self) -> np.ndarray:
        lado = self.lado
        altura, largura = self.sabido.shape
        passo = lado * 2 // 3
        lugares = {(min(x, largura - lado), min(y, altura - lado)) for y in range(0, altura, passo) for x in range(0, largura, passo)}
        medir = lambda p: int(self.sabido[p[1] : p[1] + lado, p[0] : p[0] + lado].sum())
        faltam = {p: medir(p) for p in sorted(lugares) if medir(p) < lado * lado}
        while faltam:
            # De fora para dentro: primeiro o bloco que mais encosta no que ja se sabe.
            x, y = max(faltam, key=faltam.get)
            self.colar(x, y)
            # So os vizinhos do bloco colado mudam de conta.
            for p in [p for p in faltam if abs(p[0] - x) < lado and abs(p[1] - y) < lado]:
                faltam[p] = medir(p)
                if faltam[p] >= lado * lado:
                    del faltam[p]
        return self.tela


def estimar_tom(imagem: np.ndarray, buraco: np.ndarray, lado: int) -> np.ndarray:
    # O tom esperado em cada ponto do buraco: passa de um lado ao outro na mesma linha.
    esperado = imagem.astype(np.float32)
    limpo = (buraco == 0).astype(np.float32)[..., None]
    perto = cv2.blur(esperado * limpo, (lado, 5)) / np.maximum(cv2.blur(limpo, (lado, 5))[..., None], 1e-3)
    colunas = np.arange(imagem.shape[1])
    linhas_sabidas = []
    for y, linha in enumerate(buraco):
        sabidas = colunas[linha == 0]
        if not len(sabidas):
            continue
        linhas_sabidas.append(y)
        for canal in range(3):
            esperado[y, linha > 0, canal] = np.interp(colunas[linha > 0], sabidas, perto[y, sabidas, canal])
    # Linha toda coberta (figura na largura toda): o tom vem de cima e de baixo.
    for y in set(range(len(buraco))) - set(linhas_sabidas):
        acima = max((n for n in linhas_sabidas if n < y), default=None)
        abaixo = min((n for n in linhas_sabidas if n > y), default=None)
        vizinhas = [n for n in (acima, abaixo) if n is not None]
        pesos = [1 / abs(n - y) for n in vizinhas]
        esperado[y] = sum(esperado[n] * w for n, w in zip(vizinhas, pesos)) / sum(pesos)
    return esperado


def preencher_fundo(imagem: np.ndarray, mascara: np.ndarray) -> np.ndarray:
    folga = max(9, int(imagem.shape[1] * FOLGA_DO_BURACO)) | 1
    buraco = cv2.dilate(mascara, np.ones((folga, folga), np.uint8))
    colcha = Colcha(imagem, buraco)
    cheio = colcha.cobrir()
    # A textura vem dos blocos e o tom vem das bordas: bloco de outro tom nao vira mancha.
    suave = lambda quadro: cv2.GaussianBlur(quadro, (0, 0), colcha.lado / 3)
    cheio += suave(estimar_tom(imagem, buraco, colcha.lado)) - suave(cheio)
    peso = cv2.GaussianBlur(cv2.dilate(buraco, np.ones((folga, folga), np.uint8)), (folga * 2 + 1, folga * 2 + 1), 0)
    peso = np.maximum(peso, buraco)[..., None] / 255
    return np.clip(imagem * (1 - peso) + cheio * peso, 0, 255).astype(np.uint8)
