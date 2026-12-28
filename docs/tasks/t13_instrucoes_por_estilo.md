# T13: instruções separadas por estilo (ideia 7)

**Objetivo:** quem cria um vídeo lê só o que vale para o estilo dele.
**Porquê:** hoje a leitura obrigatória tem cerca de 45 KB, e `docs/preferencias.md` manda coisas opostas (cortes de 1,5 a 3 s contra ideias de 5 a 14 s). Fonte: "analise se não estamos perdendo mt contexto com esse tanto de prompt" (2026-12-27).
**Tipo:** só documentos. Não muda código. Dispensa subagentes.

## Onde cada peça vai
| Conteúdo de hoje | Lugar novo |
|---|---|
| Preferências que valem para todo vídeo (custos, imagens livres, música sem clichê, acervo) | `docs/preferencias.md` |
| Preferências de um estilo que existe | `perfis/<id>/REGRAS.md`, sem repetir o que já está lá |
| Terror, VHS, analog horror, fitas, Caderno de Campo, Cold Storage, vozes em inglês | `docs/preferencias_antigas.md`, fora da leitura obrigatória |
| Instalação e variáveis de ambiente (seções 9 e 10 do guia) | `docs/instalacao.md` |
| Regras para mudar o código (seção 11 do guia) e `docs/arquitetura.md` | leitura só de quem muda o código |

## Comportamentos
1. `AGENTS.md` separa duas leituras: **criar um vídeo** (`docs/guia_agente.md`, `perfis/<id>/REGRAS.md`, `docs/preferencias.md`) e **mudar o código** (`docs/arquitetura.md`, `docs/tasks/`).
2. A leitura de quem cria um vídeo `ensaio_escuro` fica em até 28 KB, com o `AGENTS.md`.
3. Toda linha de preferência de hoje existe num dos lugares novos, com a data. Uma lista de conferência na explicação mostra origem e destino.
4. Duas regras lidas juntas nunca se contradizem. Se duas preferências do usuário se contradizem no mesmo estilo, vale a mais nova, e a explicação cita as duas.
5. Todo link e todo caminho citado existe. As skills `nova-historia` e `video-analog-horror`, em `.claude/skills/`, passam a ler `docs/preferencias_antigas.md`.

## Nunca
- Nunca apagar uma preferência do usuário.
- Nunca reescrever as palavras do usuário que estão entre aspas.

## Prova
Um agente novo cria o roteiro de um tema só com a leitura nova. Comparar com a leitura de hoje: tokens lidos e erros do `validar`.
