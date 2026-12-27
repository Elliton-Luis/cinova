"""Adaptador TTS NVIDIA Magpie (fallback em nuvem via NVIDIA_API_KEY).
cfg: {"provedor": "magpie", "voz": "Magpie-Multilingual.PT-BR.Diego", "idioma": "pt-BR"}
"""

from concurrent.futures import ThreadPoolExecutor
import os
import sys
import time

import numpy as np
import soundfile as sf
from chaves_nvidia import listar_chaves, sintetizar_com_chaves
from comum import carregar_env, ler_trabalhos

SERVIDOR = "grpc.nvcf.nvidia.com:443"
FUNCTION_ID_PADRAO = "877104f7-e885-42b9-8de8-f6e4c6303969"
SR = 44100


def criar_clientes(chaves: list[str]) -> list:
    import riva.client

    funcao = os.environ.get("NVIDIA_TTS_FUNCTION_ID", FUNCTION_ID_PADRAO)
    return [
        riva.client.SpeechSynthesisService(
            riva.client.Auth(
                None,
                use_ssl=True,
                uri=SERVIDOR,
                metadata_args=[["function-id", funcao], ["authorization", f"Bearer {chave}"]],
            )
        )
        for chave in chaves
    ]


def main() -> None:
    t = ler_trabalhos()
    carregar_env()
    chaves = listar_chaves(os.environ.get("NVIDIA_API_KEY"))
    if not chaves:
        sys.exit("NVIDIA_API_KEY nao definida no ambiente/.env")

    import riva.client

    clientes = criar_clientes(chaves)

    def sintetizar(fala: dict) -> None:
        cfg = t["vozes"].get(fala["quem"], {})
        voz = cfg.get("voz", "Magpie-Multilingual.PT-BR.Diego")
        if not voz.startswith("Magpie"):
            voz = f"Magpie-Multilingual.{voz}"
        for tentativa in range(4):
            try:
                resp = sintetizar_com_chaves(
                    clientes,
                    lambda tts: tts.synthesize(
                        fala["texto"],
                        voice_name=voz,
                        language_code=cfg.get("idioma", "pt-BR"),
                        sample_rate_hz=SR,
                        encoding=riva.client.AudioEncoding.LINEAR_PCM,
                    ),
                )
                break
            except Exception:  # noqa: BLE001
                if tentativa == 3:
                    raise
                time.sleep(2 * (tentativa + 1))
        audio = np.frombuffer(resp.audio, dtype=np.int16)
        sf.write(fala["saida"], audio, SR)

    with ThreadPoolExecutor(int(os.environ.get("HS_TTS_PARALELO", "4"))) as pool:
        list(pool.map(sintetizar, t["falas"]))


if __name__ == "__main__":
    main()
