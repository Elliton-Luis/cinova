# T60: preparo e testes no CachyOS

**Objetivo:** o usuário cria o projeto no Windows e usa num CachyOS (família Arch). Lá, tudo instala e funciona seguindo só o que o `npm run preparar` diz.

**Medido em 2026-12-31**, na imagem `cachyos/cachyos`, com Node 26.15, Python 3.14.10 e FFmpeg 9.1: o preparo instala tudo, e as 295 conferências das ferramentas novas passam. Falhas achadas:
- As instruções de instalação citam só `apt`, que não existe lá.
- O preparo diz `[OK] Chrome do Remotion` só porque a pasta existe. Faltavam `libnss3`, `libnssutil3` e `libnspr4`: o Chrome não abriria.

## Comportamento
1. **Instrução certa:** no Linux, é Arch se existe o arquivo `/usr/bin/pacman` (não procure no PATH: no Debian há um jogo com esse nome). No Arch, use `sudo pacman -S --needed ffmpeg` e `sudo pacman -S --needed python`. Nos outros, continua `apt`. No Windows, nada muda.
2. **Python fora do intervalo no Arch:** `sudo pacman -S --needed uv`, depois `uv python install 3.14` e `uv python update-shell`; abra outro terminal. Sem nenhum Python, a instrução é só a do item 1.
3. **Chrome conferido de verdade, só no Linux:** o binário é `node_modules/.remotion/chrome-headless-shell/<versão>/linux64/chrome-headless-shell-linux64/chrome-headless-shell` (a `<versão>` muda com o Remotion: use o caminho que `ensureBrowser` devolve, ou procure a pasta sem fixar o número), ou o de `HS_CHROME`. Se não existe, `[FALTA]` ausente, mesmo que a pasta tenha a versão do Windows. Se existe, o preparo o executa com `--version` e prazo de 20 s. Se não abre, `[FALTA]` com todas as bibliotecas que o `ldd` marca como `not found`. Para `libnss3`, `libnssutil3` e `libnspr4`: `sudo pacman -S --needed nss`, ou `sudo apt install libnss3`. Para outra, mostra o nome e, no Arch, `pacman -F <nome>`. Vale com `--verificar`. No Windows, o item fica como hoje.
4. **Fonte de reserva:** a instrução do Arch inclui `ttf-dejavu`, o plano B das legendas. Sem a fonte: `[AVISO]`, não `[FALTA]`.
5. **Voz local (Kokoro):** sem os modelos em `assets/modelos_tts/`, `[AVISO]` opcional com os comandos `curl`, que rodam em `bash` e em `fish`. O bloco de `docs/guia_agente.md` que usa `base=...` muda para a mesma forma.
6. O preparo não executa `sudo` nem instala pacote do sistema.
7. **CI:** um trabalho a mais em `.github/workflows/ci.yml`, no contêiner `cachyos/cachyos`, nas mesmas 4 partes, com os testes de Python na parte 1. Antes do `checkout`: `pacman -Syu --noconfirm --needed nodejs npm git ffmpeg python nss ttf-dejavu uv`. Cria um usuário, dá a ele a pasta e roda preparo, `typecheck` e testes com ele, não com `root`. Se o `python` do sistema sair do intervalo, usa o 3.14 do `uv`.
8. **`docs/outro_computador.md`**, com link no `README.md`:
   - Passos com `git clone`. Não copie `node_modules/`, `.venv/` nem `.venv_ia/` do Windows.
   - O que o GitHub não leva: `.env`, `material/`, `input/`, `lives/`, `marcas/`, `canal/`, `projetos/`, `output/`, `assets/imagens/`, `assets/musicas/`, `assets/biblioteca/`, `assets/vozes/` e `assets/modelos_tts/`. Diga o que cada pasta guarda e qual é dispensável.
   - Cada pasta de `lives/` é completa (T61): copie a pasta e continue de onde parou.
   - `npm run preparar -- --verificar` mostra o codificador: é a conferência da placa de vídeo.
   - Sem nome de canal, de pessoa nem de live.

## Testes
- Comandos por sistema: função pura, com o sistema e o Arch por parâmetro.
- Os testes que esperam `apt` (`preparar.test.ts` comp. 11 e `preparar_versao_do_python.test.ts` acerto B) passam a esperar o comando do sistema onde rodam. Os outros não mudam.
- Chrome que falha ao abrir e cita uma biblioteca: `[FALTA]` com o comando certo. Chrome que não responde: para no prazo.

## Fora
Placa de vídeo no contêiner: ele não a enxerga.
