# Usar em outro computador

Use este guia para passar o projeto do Windows para o Linux, por exemplo para o CachyOS (família Arch).

## Instalar

1. No Arch, execute `sudo pacman -S --needed nodejs npm git ffmpeg python nss ttf-dejavu`.
2. Execute `git clone <url-do-repositório> cinova`.
3. Execute `cd cinova`.
4. Execute `npm run preparar`.
5. Se aparecer `[FALTA]`, execute o comando que a linha mostra e repita o passo 4.
6. Execute `npm run preparar -- --verificar`.

O preparo não executa `sudo` e não instala pacotes do sistema.

Não copie `node_modules/`, `.venv/` nem `.venv_ia/` do Windows. Elas têm programas que só rodam no Windows.

## O que o GitHub não leva

O `git clone` não traz os itens abaixo. Copie à mão os que você quer usar.

| Item | O que guarda | Precisa copiar? |
|---|---|---|
| `.env` | Chaves de serviços. | Sim, se você usa um serviço com chave. Não envie este arquivo a ninguém. |
| `material/` | Transcrições e anotações. | Só se você quer consultar as anotações. |
| `input/` | Áudios, roteiros e fotos que ainda não entraram num projeto. | Só se há trabalho por começar. |
| `lives/` | Uma pasta por live, com tudo o que é dela. | Sim, para as lives que você quer continuar. |
| `marcas/` | Máscaras com a identificação do canal. | Sim, se você usa máscara. |
| `canal/` | Gosto, exemplos e selos. | Sim, para manter o mesmo estilo. |
| `projetos/` | Um projeto por vídeo. | Só os projetos que você vai editar. |
| `cabine_config.json` | As suas escolhas na Cabine. | Não. A Cabine cria outro. Copie para manter as escolhas. |
| `output/` | Vídeos prontos. | Não para usar o projeto. Copie os vídeos que você quer guardar. |
| `assets/imagens/` | Imagens guardadas para usar de novo. | Sim, se um projeto usa essas imagens. |
| `assets/musicas/` | Músicas guardadas. | Sim, se um projeto usa essas músicas. |
| `assets/biblioteca/` | Arquivos da sua biblioteca. | Sim, se você usa a biblioteca. |
| `assets/vozes/` | Vozes e falas guardadas. | Sim, se um projeto usa essas vozes. |
| `assets/modelos_tts/` | Modelos da voz local Kokoro. | Não. O preparo mostra os comandos que baixam os modelos. |

## Lives

Cada pasta de `lives/` é completa. Copie a pasta para o computador novo e continue de onde parou.

## Placa de vídeo

A linha `render` de `npm run preparar -- --verificar` mostra o codificador do vídeo final.

O padrão é `libx264`, que usa o processador. Para conferir a placa, execute `env HS_CODIFICADOR=gpu npm run preparar -- --verificar`. Se a linha sair com `[AVISO]`, o FFmpeg não conseguiu usar a placa.
