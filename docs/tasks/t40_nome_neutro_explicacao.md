# T40: nome neutro nos exemplos

Os exemplos, os testes e os vídeos públicos usavam o nome de um canal real. Agora eles usam um nome neutro. O comportamento do Cinova não muda.

## O que mudou

**Roteiro do exemplo** (`exemplos/o_medico_que_mandou_lavar_as_maos/roteiro.txt`):

```
canal: Cinova
== fim ensaio_encerramento | corte 3s | titulo="Cinova"
```

- `canal:` escreve o nome no alto da tela durante o vídeo.
- `titulo` da cena `fim` escreve o nome no cartão final.

**Regras do perfil** (`perfis/ensaio_escuro/REGRAS.md`): o exemplo usa `Nome do Canal`. Quem copia o exemplo vê onde pôr o próprio nome.

**Preferências** (`docs/preferencias.md`): o nome e o símbolo do canal ficam em `canal/canal.md`. O Git do Cinova ignora essa pasta.

**Testes** (9 arquivos `tests/ensaio_*.test.ts`): o nome virou `Canal de Teste`, com o mesmo número de letras. Assim, os casos de nome médio e longo medem a mesma coisa. Nenhuma exigência mudou.

**Vídeos** (`exemplos/o_medico_que_mandou_lavar_as_maos/video.mp4` e os 4 de `site/videos/`): foram refeitos com `produzir`, a partir dos mesmos áudios. Eles também receberam o som e o efeito de filme atuais (T38).

## Conferência

- Os 9 arquivos de teste passam, um por vez.
- Os 4 vídeos são aprováveis em `qualidade`: de -17 a -16,5 LUFS, e True Peak de no máximo -2,4 dBTP.
- Olhei quadros do começo, do meio e do fim de cada vídeo. Nenhum humano assistiu nem ouviu os vídeos.
- O histórico do Git não mudou.
