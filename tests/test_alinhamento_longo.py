import contextlib
import importlib.util
import io
import json
import re
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import numpy as np
import soundfile as sf

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "engine/audio"))
import alinhar  # noqa: E402

DUBLE = Path(__file__).resolve().parent / "duble_mms_fa"
PROGRESSO = re.compile(r"Alinhando a fala: (\d+) de (\d+) s")
LETRAS = "abcdefghij"


def carregar_duble(nome: str):
    spec = importlib.util.spec_from_file_location(nome, DUBLE / f"{nome}.py")
    modulo = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(modulo)
    return modulo


def alinhar_fala(segundos: float, instantes: list | None = None, falhar: int | None = None, sem_modelo=False):
    """Roda o modo_unico com o dublê. Devolve a saída, o estado do dublê e o texto do terminal."""
    torch, torchaudio = carregar_duble("torch"), carregar_duble("torchaudio")
    estado = torchaudio.estado
    instantes = instantes or [segundos / 4, segundos / 2]
    palavras = ["pa" + "".join(LETRAS[int(d)] for d in str(i)) for i in range(len(instantes))]
    estado.alvos = [round(t * 50) for t in instantes]
    estado.falhar_na_chamada = falhar
    terminal = io.StringIO()
    estado.mensagens_por_chamada = []
    estado.ao_chamar = lambda: estado.mensagens_por_chamada.append(len(PROGRESSO.findall(terminal.getvalue())))
    with tempfile.TemporaryDirectory() as tmp:
        pasta = Path(tmp)
        blocos = (np.arange(round(segundos * 16000)) // 320).astype("int16")
        sf.write(pasta / "voz.wav", blocos, 16000, subtype="PCM_16")
        meio = (len(palavras) + 1) // 2
        cenas = [{"id": "c1", "palavras": palavras[:meio]}, {"id": "c2", "palavras": palavras[meio:]}]
        (pasta / "cenas.json").write_text(json.dumps(cenas), encoding="utf-8")
        modulos = mock.patch.dict(sys.modules, {"torch": torch, "torchaudio": torchaudio})
        sem = mock.patch.object(alinhar, "carregar_mms_fa", return_value=None) if sem_modelo else contextlib.nullcontext()
        with modulos, sem, contextlib.redirect_stdout(terminal), contextlib.redirect_stderr(terminal):
            alinhar.modo_unico(pasta / "voz.wav", pasta / "cenas.json", pasta / "saida.json")
        saida = json.loads((pasta / "saida.json").read_text(encoding="utf-8"))
    estado.palavras = palavras
    return saida, estado, terminal.getvalue()


def tempos_de(saida: dict) -> list:
    return [t for cena in saida["cenas"] for t in cena["palavras"]]


class TestAlinhamentoDeFalaLonga(unittest.TestCase):
    def conferir_janelas(self, estado, esperadas):
        self.assertEqual(len(estado.entradas), len(esperadas), estado.entradas)
        for (inicio, fim), (inicio_esperado, fim_esperado) in zip(estado.entradas, esperadas):
            self.assertAlmostEqual(inicio, inicio_esperado, delta=0.05)
            self.assertAlmostEqual(fim, fim_esperado, delta=0.05)

    def test_comp_1_janelas_de_30_s_com_2_s_de_sobra_de_cada_lado(self):
        casos = {
            35: [(0, 32), (28, 35)],
            60: [(0, 32), (28, 60)],
            170: [(0, 32), (28, 62), (58, 92), (88, 122), (118, 152), (148, 170)],
        }
        for segundos, janelas in casos.items():
            with self.subTest(segundos=segundos):
                _, estado, _ = alinhar_fala(segundos)
                self.conferir_janelas(estado, janelas)

    def test_comp_2_audio_de_ate_34_s_passa_inteiro(self):
        for segundos in [20, 31, 34]:
            with self.subTest(segundos=segundos):
                _, estado, _ = alinhar_fala(segundos)
                self.conferir_janelas(estado, [(0, segundos)])

    def test_comp_1_e_4_a_sobra_sai_e_os_quadros_colados_cobrem_o_audio_inteiro(self):
        for segundos in [34, 35, 60, 90.5, 170]:
            with self.subTest(segundos=segundos):
                _, estado, _ = alinhar_fala(segundos)
                quadros_do_inteiro = (round(segundos * 16000) - 400) // 320 + 1
                self.assertLessEqual(abs(len(estado.colados) - quadros_do_inteiro), 1)
                desvio = np.abs(np.asarray(estado.colados) - np.arange(len(estado.colados)))
                self.assertLessEqual(float(desvio.max()), 1)

    def test_comp_3_palavras_na_emenda_nao_se_perdem_nem_se_repetem(self):
        instantes = [1.0, 27.9, 29.8, 29.98, 30.0, 30.02, 31.9, 45.0, 59.98, 60.0, 60.02, 119.9, 120.1, 149.98, 169.5]

        saida, estado, _ = alinhar_fala(170, instantes)

        self.assertEqual(saida["metodo"], "mms_fa")
        self.assertEqual(estado.tokenizadas, [estado.palavras])
        tempos = tempos_de(saida)
        self.assertEqual(len(tempos), len(instantes))
        for instante, (inicio, fim) in zip(instantes, tempos):
            self.assertAlmostEqual(inicio, instante, delta=0.06)
            self.assertAlmostEqual(fim, instante + 0.1, delta=0.06)
        self.assertEqual(saida["duracao_s"], 170.0)

    def test_comp_5_mostra_o_comeco_e_cada_janela_antes_do_fim(self):
        _, estado, terminal = alinhar_fala(170)

        mensagens = [(int(feito), int(total)) for feito, total in PROGRESSO.findall(terminal)]
        self.assertEqual({total for _, total in mensagens}, {170})
        feitos = [feito for feito, _ in mensagens]
        self.assertEqual(feitos, sorted(set(feitos)))
        self.assertTrue({30, 60, 90, 120, 150, 170} <= set(feitos), feitos)
        por_chamada = estado.mensagens_por_chamada
        self.assertGreaterEqual(por_chamada[0], 1, "falta a mensagem do começo")
        self.assertEqual(por_chamada, sorted(set(por_chamada)), "falta mensagem entre janelas")

    def test_comp_5_fala_curta_tambem_mostra_o_comeco(self):
        _, estado, terminal = alinhar_fala(20)

        self.assertRegex(terminal, r"Alinhando a fala: \d+ de 20 s")
        self.assertGreaterEqual(estado.mensagens_por_chamada[0], 1)

    def test_comp_5_alinhamento_sem_falha_nao_avisa_tempo_estimado(self):
        saida, _, terminal = alinhar_fala(90)

        self.assertEqual(saida["metodo"], "mms_fa")
        self.assertNotIn("tempo estimado", terminal)

    def test_comp_6_janela_que_falha_leva_o_arquivo_inteiro_para_a_estimativa(self):
        instantes = [5.0, 40.0, 75.0]
        estimativa, _, _ = alinhar_fala(90, instantes, sem_modelo=True)
        for chamada in [1, 2, 3]:
            with self.subTest(janela_que_falha=chamada):
                saida, _, terminal = alinhar_fala(90, instantes, falhar=chamada)
                self.assertEqual(saida, estimativa)
                self.assertEqual(saida["metodo"], "proporcional")
                self.assertIn("tempo estimado", terminal)


if __name__ == "__main__":
    unittest.main()
