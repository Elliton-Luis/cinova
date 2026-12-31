# T60: explicação

O `npm run preparar` agora serve para o CachyOS: mostra o comando do `pacman` e abre o Chrome antes de dizer que ele está pronto.

## 1. Como era e como fica
- **Antes:** no Linux, toda instrução citava `apt`. O Chrome estava "OK" se a pasta dele existisse, mesmo sem abrir.
- **Agora:** cada sistema tem os seus comandos, e o Chrome é executado de verdade no Linux.

## 2. O comando certo (`cabine/preparacao/comandos_do_sistema.ts`)
```ts
export function comandosDoSistema(plataforma: NodeJS.Platform, ehArch: boolean): ComandosDoSistema {
  if (plataforma === 'win32') return NO_WINDOWS;   // Windows: winget, como antes
  return ehArch ? NO_ARCH : NOS_OUTROS;            // Arch: pacman; qualquer outro: apt
}
export const EH_ARCH = process.platform === 'linux' && existsSync('/usr/bin/pacman');  // procura o arquivo, não o PATH
```
No Debian existe um jogo chamado `pacman`, em outra pasta. Por isso o PATH não serve.

## 3. O Chrome (`cabine/preparacao/chrome.ts`)
```ts
const r = spawnSync(binario, ['--version'], { timeout: prazoMs, killSignal: 'SIGKILL', /* … */ });  // abre e espera até 20 s
if (r.status === 0) return null;                                                 // abriu: sem problema
const ldd = spawnSync('ldd', [binario], { encoding: 'utf-8', timeout: prazoMs }); // pergunta ao Linux o que falta
const faltam = lerBibliotecasQueFaltam(`${ldd.stdout ?? ''}\n${r.stderr ?? ''}`); // junta os nomes "not found"
if (faltam.length) return orientarSobreBibliotecas(faltam, ehArch);              // diz o pacote que resolve
```

## 4. Escolhas
- O preparo só mostra o comando. Ele nunca executa `sudo`.
- No Windows, a conferência do Chrome continua como era.
- `docs/outro_computador.md` diz o que o GitHub não leva e o que não copiar do Windows.

## 5. Teste automático
`.github/workflows/ci.yml` ganhou o trabalho `cachyos`: instala do zero num contêiner e roda os testes com um usuário comum. `--shm-size=2g` é obrigatório: com os 64 MB do padrão, o Chrome cai.

## 6. Provado e sem prova
- **Provado num CachyOS real, em contêiner:** instalação do zero com Node 26, Python 3.14 e FFmpeg 9.1; o aviso sem o `nss`; tudo "OK" com ele; vídeo criado pelo Chrome.
- **Sem prova:** a placa de vídeo. No outro computador, use `npm run preparar -- --verificar`.
