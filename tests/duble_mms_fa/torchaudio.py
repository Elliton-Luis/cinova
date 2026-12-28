"""Dublê do MMS_FA. O quadro f do "modelo" leva o número do quadro do áudio inteiro.

O teste grava no áudio, a cada 320 amostras (20 ms), o número do bloco. Assim o alinhador
sabe de que ponto do áudio veio cada quadro colado, sem olhar para as janelas.
"""

import os
import time
from pathlib import Path
from types import SimpleNamespace

import numpy as np

TAXA = 16000
PASSO, CAMPO = 320, 400


class Estado:
    def __init__(self):
        self.entradas = []  # (início_s, fim_s) de cada chamada ao modelo
        self.tokenizadas = []
        self.colados = []  # número do quadro de origem, na ordem entregue ao alinhador
        self.alvos = None  # quadro em que cada palavra é dita
        self.falhar_na_chamada = None
        self.ao_chamar = None


estado = Estado()


def _esperar_o_terminal():
    """Segura a segunda janela até o teste avisar que leu a mensagem de progresso."""
    sinal = os.environ.get("DUBLE_SINAL")
    if not sinal or len(estado.entradas) != 2:
        return
    limite = time.monotonic() + 15
    while not Path(sinal).exists() and time.monotonic() < limite:
        time.sleep(0.05)
    Path(os.environ["DUBLE_RESULTADO"]).write_text("na hora" if Path(sinal).exists() else "atrasada")


def _modelo(onda):
    amostras = onda.valores[0]
    quadros = (len(amostras) - CAMPO) // PASSO + 1
    origem = np.rint(amostras[np.arange(quadros) * PASSO + PASSO // 2] * 32768)
    inicio = round(float(amostras[PASSO // 2]) * 32768) * PASSO / TAXA
    estado.entradas.append((inicio, inicio + len(amostras) / TAXA))
    if estado.ao_chamar:
        estado.ao_chamar()
    _esperar_o_terminal()
    if len(estado.entradas) == estado.falhar_na_chamada:
        raise RuntimeError("memória insuficiente")
    emissao = np.stack([origem, origem], axis=1)[None].astype("float32")
    return type(onda)(emissao), None


def _tokenizar(palavras):
    estado.tokenizadas.append(list(palavras))
    return palavras


def _alinhar(emissao, palavras):
    estado.colados = emissao.valores[:, 0].tolist()
    total = len(estado.colados)
    alvos = estado.alvos or [(i + 1) * total // (len(palavras) + 1) for i in range(len(palavras))]
    origem = np.asarray(estado.colados)
    posicoes = [int(np.argmin(np.abs(origem - alvo))) for alvo in alvos]
    return [[SimpleNamespace(start=p, end=p + 5)] for p in posicoes]


_bundle = SimpleNamespace(
    get_model=lambda with_star=False: _modelo,
    get_tokenizer=lambda: _tokenizar,
    get_aligner=lambda: _alinhar,
    sample_rate=TAXA,
)
pipelines = SimpleNamespace(MMS_FA=_bundle)
functional = SimpleNamespace(resample=lambda onda, de, para: onda)
