# T34: exemplos das thumbs que não viram resposta

## Por quê
No teste de 2026-12-28, a Neon copiou "Lucro" e o carimbo do nosso exemplo para um vídeo sobre a Netflix. O exemplo do catálogo fala do mesmo assunto do vídeo de teste.

## O que muda
1. Em `perfis/_base/thumbs/catalogo.ts`, os exemplos usam outros assuntos, iguais aos de `docs/guia_agente.md`:
   - `carimbo`: `texto="Valia / uma casa." carimbo="Murchou"`
   - `desmorona`: `texto="Certeza"`
   - `cruza`: `texto="Ninguém viu."`
2. Os outros parâmetros de cada exemplo ficam iguais.
3. `npm run -s cli -- referencia thumbs --perfil=ensaio_escuro` mostra os textos novos.

## Nunca
- O exemplo de um estilo nunca deixa de ser aceito pelo comando `thumbs`.

## Prova
- Cada um dos três exemplos gera a imagem sem erro e sem texto cortado.
