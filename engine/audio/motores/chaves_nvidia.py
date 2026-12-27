"""Rodizio de chaves da NVIDIA. So usa a biblioteca padrao."""

CODIGOS_DE_CHAVE_RECUSADA = ("UNAUTHENTICATED", "PERMISSION_DENIED", "RESOURCE_EXHAUSTED")


def listar_chaves(valor: str | None) -> list[str]:
    partes = (parte.strip() for parte in (valor or "").split(","))
    return list(dict.fromkeys(parte for parte in partes if parte))


def chave_foi_recusada(erro: Exception) -> bool:
    codigo = getattr(erro, "code", None)
    return callable(codigo) and getattr(codigo(), "name", None) in CODIGOS_DE_CHAVE_RECUSADA


def sintetizar_com_chaves(clientes, chamar):
    for posicao, cliente in enumerate(clientes, start=1):
        try:
            return chamar(cliente)
        except Exception as erro:
            if posicao == len(clientes) or not chave_foi_recusada(erro):
                raise
