"""T09: mais de uma chave da NVIDIA no Magpie. Sem rede, sem riva e sem ler o .env."""

import importlib
import os
import sys
import types
import unittest
from pathlib import Path
from unittest import mock

import numpy as np  # noqa: F401  (carrega antes do patch de sys.modules)

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "engine/audio/motores"))

RECUSAS = ["UNAUTHENTICATED", "PERMISSION_DENIED", "RESOURCE_EXHAUSTED"]


class ErroGrpc(Exception):
    def __init__(self, nome):
        super().__init__(nome)
        self.nome = nome

    def code(self):
        return types.SimpleNamespace(name=self.nome)


def roteirizar(respostas):
    """chamar(cliente) falso: levanta ou devolve o que o cliente mandar e anota a ordem."""
    chamados = []

    def chamar(cliente):
        chamados.append(cliente)
        if isinstance(respostas[cliente], Exception):
            raise respostas[cliente]
        return respostas[cliente]

    return chamar, chamados


class TestListaDeChaves(unittest.TestCase):
    def test_comp_1_e_3_lista_separa_apara_e_tira_vazias_e_repetidas(self):
        from chaves_nvidia import listar_chaves

        casos = [("a, b,,a", ["a", "b"]), ("  c ,a, b ,c, ", ["c", "a", "b"]), ("a", ["a"]), ("", []), (" , ,, ", []), (None, [])]
        for valor, esperado in casos:
            with self.subTest(valor=valor):
                self.assertEqual(listar_chaves(valor), esperado)


class TestTrocaDeCliente(unittest.TestCase):
    def test_comp_7_recusa_passa_para_o_proximo_cliente(self):
        from chaves_nvidia import sintetizar_com_chaves

        for nome in RECUSAS:
            with self.subTest(nome=nome):
                chamar, chamados = roteirizar({"um": ErroGrpc(nome), "dois": "audio", "tres": "outro"})
                self.assertEqual(sintetizar_com_chaves(["um", "dois", "tres"], chamar), "audio")
                self.assertEqual(chamados, ["um", "dois"])

    def test_comp_7_outra_excecao_sobe_na_hora(self):
        from chaves_nvidia import sintetizar_com_chaves

        for erro in [ErroGrpc("UNAVAILABLE"), ErroGrpc("INVALID_ARGUMENT"), ValueError("sem code")]:
            with self.subTest(erro=erro):
                chamar, chamados = roteirizar({"um": erro, "dois": "audio"})
                with self.assertRaises(type(erro)) as capturado:
                    sintetizar_com_chaves(["um", "dois"], chamar)
                self.assertIs(capturado.exception, erro)
                self.assertEqual(chamados, ["um"])

    def test_comp_7_todos_recusados_sobe_a_ultima_excecao(self):
        from chaves_nvidia import sintetizar_com_chaves

        ultimo = ErroGrpc("RESOURCE_EXHAUSTED")
        chamar, chamados = roteirizar({"um": ErroGrpc("UNAUTHENTICATED"), "dois": ultimo})
        with self.assertRaises(ErroGrpc) as capturado:
            sintetizar_com_chaves(["um", "dois"], chamar)
        self.assertIs(capturado.exception, ultimo)
        self.assertEqual(chamados, ["um", "dois"])


def rodar_magpie(valor, sintetizar):
    """Roda magpie.main() com riva, soundfile e comum falsos. `sintetizar(chave)` decide a resposta."""
    autorizacoes, pedidos = [], []
    cliente = types.ModuleType("riva.client")

    def autenticar(*_args, **opcoes):
        autorizacao = dict(opcoes["metadata_args"])["authorization"]
        autorizacoes.append(autorizacao)
        return autorizacao.removeprefix("Bearer ")

    def criar_servico(chave):
        def synthesize(*_args, **_opcoes):
            pedidos.append(chave)
            sintetizar(chave)
            return types.SimpleNamespace(audio=b"\0\0")

        return types.SimpleNamespace(synthesize=synthesize)

    cliente.Auth = autenticar
    cliente.SpeechSynthesisService = criar_servico
    cliente.AudioEncoding = types.SimpleNamespace(LINEAR_PCM=1)
    riva = types.ModuleType("riva")
    riva.client = cliente
    comum = types.ModuleType("comum")
    comum.carregar_env = lambda: None
    comum.ler_trabalhos = lambda: {"vozes": {}, "falas": [{"quem": "n", "texto": "oi", "saida": "nao_grava.wav"}]}
    soundfile = types.ModuleType("soundfile")
    soundfile.write = lambda *_args: None
    falsos = {"riva": riva, "riva.client": cliente, "comum": comum, "soundfile": soundfile}
    ambiente = {"HS_TTS_PARALELO": "1"} if valor is None else {"HS_TTS_PARALELO": "1", "NVIDIA_API_KEY": valor}
    with mock.patch.dict(sys.modules, falsos), mock.patch.dict(os.environ, ambiente), mock.patch("time.sleep"):
        if valor is None:
            os.environ.pop("NVIDIA_API_KEY", None)
        sys.modules.pop("magpie", None)
        magpie = importlib.import_module("magpie")
        try:
            magpie.main()
            erro = None
        except BaseException as capturado:  # noqa: BLE001
            erro = capturado
    return erro, autorizacoes, pedidos


def aceitar_so(boa):
    def sintetizar(chave):
        if chave != boa:
            raise ErroGrpc("UNAUTHENTICATED")

    return sintetizar


class TestMagpie(unittest.TestCase):
    def test_comp_2_uma_chave_so_funciona_como_hoje(self):
        erro, autorizacoes, pedidos = rodar_magpie("zzsegredo_um", aceitar_so("zzsegredo_um"))
        self.assertIsNone(erro)
        self.assertEqual(autorizacoes, ["Bearer zzsegredo_um"])
        self.assertEqual(pedidos, ["zzsegredo_um"])

    def test_comp_3_sem_chave_sai_com_a_mensagem_atual(self):
        for valor in [None, "", " , ,, "]:
            with self.subTest(valor=valor):
                erro, autorizacoes, pedidos = rodar_magpie(valor, aceitar_so("zz"))
                self.assertIsInstance(erro, SystemExit)
                self.assertEqual(str(erro), "NVIDIA_API_KEY nao definida no ambiente/.env")
                self.assertEqual((autorizacoes, pedidos), ([], []))

    def test_comp_7_e_nunca_cada_cabecalho_leva_uma_chave_so(self):
        erro, autorizacoes, pedidos = rodar_magpie("zzsegredo_um, zzsegredo_dois", aceitar_so("zzsegredo_dois"))
        self.assertIsNone(erro)
        self.assertEqual(sorted(autorizacoes), ["Bearer zzsegredo_dois", "Bearer zzsegredo_um"])
        self.assertEqual(pedidos, ["zzsegredo_um", "zzsegredo_dois"])

    def test_comp_8_cada_uma_das_4_tentativas_percorre_as_chaves(self):
        erro, _, pedidos = rodar_magpie("zzsegredo_um,zzsegredo_dois", aceitar_so("nenhuma"))
        self.assertIsInstance(erro, ErroGrpc)
        self.assertEqual(pedidos, ["zzsegredo_um", "zzsegredo_dois"] * 4)
        self.assertNotIn("segredo", str(erro))

    def test_comp_8_erro_que_nao_e_recusa_tenta_4_vezes_na_primeira_chave(self):
        def indisponivel(_chave):
            raise ErroGrpc("UNAVAILABLE")

        erro, _, pedidos = rodar_magpie("zzsegredo_um,zzsegredo_dois", indisponivel)
        self.assertIsInstance(erro, ErroGrpc)
        self.assertEqual(pedidos, ["zzsegredo_um"] * 4)


if __name__ == "__main__":
    unittest.main()
