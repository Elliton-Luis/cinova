"""Dublê do torch para o alinhamento: tensor sobre numpy. Não usa o torch real."""

import contextlib

import numpy as np


class Tensor:
    def __init__(self, valores):
        self.valores = np.asarray(valores)

    @property
    def shape(self):
        return self.valores.shape

    def size(self, eixo=None):
        return self.shape if eixo is None else self.shape[eixo]

    def dim(self):
        return self.valores.ndim

    def __len__(self):
        return len(self.valores)

    def __getitem__(self, indice):
        return Tensor(self.valores[indice])

    def unsqueeze(self, eixo):
        return Tensor(np.expand_dims(self.valores, eixo))

    def squeeze(self, eixo=None):
        return Tensor(np.squeeze(self.valores, eixo))

    def narrow(self, eixo, inicio, tamanho):
        return Tensor(np.take(self.valores, range(inicio, inicio + tamanho), axis=eixo))

    def numpy(self):
        return self.valores

    def _mesmo(self, *_, **__):
        return self

    to = cpu = detach = float = clone = contiguous = _mesmo


def from_numpy(valores):
    return Tensor(valores)


def cat(tensores, dim=0, axis=None):
    return Tensor(np.concatenate([t.valores for t in tensores], axis=dim if axis is None else axis))


concat = cat
inference_mode = no_grad = contextlib.nullcontext
