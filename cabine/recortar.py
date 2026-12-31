"""Separa uma figura da pintura (GrabCut) e preenche o lugar dela no fundo.

python cabine/recortar.py <imagem> <figuras.json> <recorte.png> <fundo.jpg>
figuras.json = [[[x, y], ...], ...], em fracoes da imagem.
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np

from recortar_fundo import preencher_fundo

LARGURA_DO_CALCULO = 640
ITERACOES = 4
MENOR_PEDACO = 0.004  # fracao da area de calculo
FOLGA_DA_CAIXA = 0.04
FOLGA_DO_CONTORNO = 5  # pixels da largura de calculo


def separar_figura(pequena: np.ndarray, pontos: np.ndarray) -> np.ndarray:
    altura, largura = pequena.shape[:2]
    mascara = np.full((altura, largura), cv2.GC_BGD, np.uint8)
    x, y, w, h = cv2.boundingRect(pontos)
    folga = int(max(w, h) * FOLGA_DA_CAIXA) + 2
    mascara[max(0, y - folga) : y + h + folga, max(0, x - folga) : x + w + folga] = cv2.GC_PR_BGD
    cv2.fillPoly(mascara, [pontos], int(cv2.GC_PR_FGD))
    # O miolo do contorno e figura com certeza.
    cheio = np.zeros_like(mascara)
    cv2.fillPoly(cheio, [pontos], 255)
    lado = max(3, int(min(w, h) * 0.12)) | 1
    mascara[cv2.erode(cheio, np.ones((lado, lado), np.uint8)) > 0] = cv2.GC_FGD
    cv2.setRNGSeed(7)
    cv2.grabCut(pequena, mascara, None, np.zeros((1, 65)), np.zeros((1, 65)), ITERACOES, cv2.GC_INIT_WITH_MASK)
    # Quem traca o contorno vai por fora da figura: longe dele nada e figura (o vao entre as pernas).
    perto = cv2.dilate(cheio, np.ones((FOLGA_DO_CONTORNO, FOLGA_DO_CONTORNO), np.uint8)) > 0
    return np.where(perto & ((mascara == cv2.GC_FGD) | (mascara == cv2.GC_PR_FGD)), 255, 0).astype(np.uint8)


def montar_mascara(imagem: np.ndarray, figuras: list) -> np.ndarray:
    altura, largura = imagem.shape[:2]
    escala = min(1.0, LARGURA_DO_CALCULO / largura)
    pequena = cv2.resize(imagem, (round(largura * escala), round(altura * escala)), interpolation=cv2.INTER_AREA)
    h, w = pequena.shape[:2]
    soma = np.zeros((h, w), np.uint8)
    for figura in figuras:
        soma |= separar_figura(pequena, np.array([[x * (w - 1), y * (h - 1)] for x, y in figura], np.int32))
    total, rotulos, medidas, _ = cv2.connectedComponentsWithStats(soma)
    for i in range(1, total):
        if medidas[i, cv2.CC_STAT_AREA] < MENOR_PEDACO * w * h:
            soma[rotulos == i] = 0
    soma = cv2.morphologyEx(soma, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    grande = cv2.GaussianBlur(cv2.resize(soma, (largura, altura), interpolation=cv2.INTER_CUBIC), (9, 9), 0)
    return np.where(grande > 140, 255, 0).astype(np.uint8)


def gravar(destino: str, imagem: np.ndarray, opcoes: list) -> None:
    ok, dados = cv2.imencode(Path(destino).suffix, imagem, opcoes)
    if not ok:
        raise SystemExit("nao foi possivel codificar a imagem")
    Path(destino).write_bytes(dados.tobytes())


def main() -> None:
    origem, arquivo_das_figuras, recorte, fundo = sys.argv[1:5]
    imagem = cv2.imdecode(np.fromfile(origem, np.uint8), cv2.IMREAD_COLOR)
    if imagem is None:
        raise SystemExit("a imagem nao abre")
    mascara = montar_mascara(imagem, json.loads(Path(arquivo_das_figuras).read_text(encoding="utf-8")))
    if not mascara.any():
        raise SystemExit("nenhuma figura foi encontrada dentro do contorno")
    alfa = cv2.GaussianBlur(cv2.erode(mascara, np.ones((3, 3), np.uint8)), (5, 5), 0)
    # Cor zerada onde nada aparece: o PNG fica varias vezes menor.
    figura = np.where(alfa[..., None] > 0, imagem, 0).astype(np.uint8)
    gravar(recorte, np.dstack([figura, alfa]), [cv2.IMWRITE_PNG_COMPRESSION, 9])
    gravar(fundo, preencher_fundo(imagem, mascara), [cv2.IMWRITE_JPEG_QUALITY, 90])


if __name__ == "__main__":
    main()
