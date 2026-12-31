# T55: `audio-medir`

**Objetivo:** dizer onde há voz, silêncio e pico num vídeo ou áudio, no PC e de graça.
**Depende de:** T54 e T57 (identidade do arquivo, `gravacoes/` e a leitura do som).
**Onde:** `cabine/ferramentas/audio_medir.ts` (casca), `engine/audio/bruto/medir.ts` (junta os trechos, pura) e `engine/audio/bruto/detectar_voz.py`.

## Detector
Silero VAD em ONNX, com o `onnxruntime` que já vem com o Kokoro. Licença MIT, confirmada no arquivo `LICENSE` da versão 6.2.3 em 2026-12-31. O modelo fica em `assets/modelos_voz/`, fora do Git. `npm run preparar` baixa e confere o SHA-256. Sem o modelo: erro `modelo_faltando`, com o comando que resolve.

## Entrada
`arquivo` (obrigatório). `sensibilidade`: `baixa`, `media` (padrão) ou `alta`, que valem 0,65, 0,5 e 0,35 de probabilidade.

## Comportamentos
1. Extrai o som em mono, 16 kHz, com o FFmpeg, em fluxo. O vídeo não é recodificado, e o original não muda.
2. **Voz:** janelas com probabilidade acima do valor. Falha menor que 0,3 s une os dois lados. Voz menor que 0,15 s é descartada.
3. **Volume:** RMS de cada 0,5 s, em dB, comparado com a mediana dos trechos com voz do próprio arquivo. Sem voz, com a mediana do arquivo.
4. **Pico:** 0,5 s ou mais com 6 dB acima dessa mediana. `com_voz` diz se há voz junto. Grito e risada entram aqui. A ferramenta não diz o que é o som.
5. **Vazio:** trecho sem voz e sem pico com mais de 8 s.
6. Grava `gravacoes/<id>/medida.json`. `<id>` são os 12 primeiros caracteres do SHA-1 do original, lido em fluxo. Tempos em segundos, com 2 casas, em ordem e sem sobreposição do mesmo tipo.
7. `resultado`: `id`, `medida` (caminho), `duracao_s`, `voz_s`, `picos` (quantos), `vazio_s`, `volume_mediano_db`, e os 5 picos mais altos com o tempo.
8. A mesma entrada devolve a medida guardada, com `"repetido": true`. Versão nova do código ou do modelo mede de novo.
9. Arquivo sem som: erro `sem_som`. Arquivo que o FFmpeg não abre: `arquivo_invalido`. Sem voz nenhuma: aviso, não erro.
10. Duas chamadas ao mesmo tempo para o mesmo arquivo: a segunda recebe `em_andamento`. A trava de um processo morto não vale.
11. `gravacoes/` entra no `.gitignore` antes de tudo. `limpar` não apaga `gravacoes/` sem o escopo `gravacoes`, pedido pelo nome.

## Prova
- Áudio montado no teste: voz do repositório ou sintetizada, silêncio, ruído alto, voz 15 dB mais baixa e um grito. Tempos conhecidos.
- A voz baixa é achada na sensibilidade `media`. O ruído alto não vira voz. Erro de borda de até 0,3 s.
- 5 h de áudio: memória do processo até 600 MB. Medir a velocidade e escrever o número na explicação.
