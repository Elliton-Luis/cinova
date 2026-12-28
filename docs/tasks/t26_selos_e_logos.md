# T26: selos de print e logo automático

**Objetivo:** pôr por cima da cena o print que o usuário manda e o logo da empresa na primeira vez que a fala a cita.
**Porquê (usuário, 2026-12-28):** "adicionar automaticamente a logo da empresa quando ela for mencionada a primeira vez no video"; "eu mandar prints e fotos já vai se tornar algo recorrente [...] 3 fotos que mudaram tudo"; "não deixe poluido, complexo demais".

## Reaproveitar
- As linhas `~` do parser (`engine/roteiro/parser.ts`), `quadroMandado` e `listarPalavrasDaCena` (`engine/roteiro/tempo_dos_elementos.ts`).
- O caminho que leva a imagem da cena ao render: `engine/midia/imagens_das_cenas.ts`, `engine/render/pasta_publica.ts`.
- `engine/audio/sons_da_timeline.ts` para o som, com o intervalo mínimo que já existe.
- Desenhos aprovados: `out/bastidores/ganancia/selos.py` (print) e `out/ferramentas/selo_de_carta.py` (carta). Só para olhar: o código novo é React, sem Python.

## Onde cada peça vai
- `engine/roteiro/selos.ts`: leitura da linha `@ selo` e escolha do logo automático. Funções puras.
- `engine/midia/logos.ts`: leitura de `assets/logos/origens.json`.
- `perfis/_base/selo.tsx`: os dois desenhos.
- `perfis/ensaio_escuro/perfil.json`: bloco `selos` com `logo_automatico: true`. Perfil sem o bloco não tem logo automático.
- `perfis/catalogo_cenas.ts`: o lugar padrão do selo em cada tipo de cena do ensaio.

## Comportamentos
1. Dentro da cena, `@ selo imagem="originais/selos/netflix.png" quando="compartilhar" lugar=direita` põe um print. Aceita `ate="palavra"`. `quando` e `ate` seguem a regra que `~ som quando=` já usa, com `#2` para a segunda vez.
2. `@ selo logo=netflix quando="netflix"` põe o selo de carta com `assets/logos/netflix.png`.
3. Print: recorte inteiro da imagem, borda creme, sombra e inclinação de 1,5 a 4 graus, que varia pela cena e nunca muda entre renders. A imagem não é cortada nem ampliada mais que 1,6 vez.
4. Selo de carta: papel creme, borda picotada, fio dourado duplo e carimbo de correio claro no canto, que não cobre o logo. Sem o nome da empresa escrito.
5. Entrada em 4 a 6 quadros, de maior para o tamanho certo, como quem bate um carimbo. Saída em 6 quadros. Sem `ate`, o selo fica até 0,3 s antes do fim da cena.
6. `lugar` aceita `alto_esquerda`, `alto_direita`, `baixo_direita`, `direita` e `centro`. Sem `lugar`, vale o padrão do tipo de cena, que não cobre título, legenda, crédito nem o texto do carimbo da cena. Vale em 16:9 e em 9:16.
7. Uma cena aceita no máximo 2 selos. Se dois estão juntos na tela, ficam lado a lado, sem se cobrir.
8. **Logo automático:** na primeira vez que a fala do vídeo cita uma empresa do `origens.json`, o selo de carta entra nessa palavra e fica 4 s, ou até 0,3 s antes do fim da cena. Só a primeira vez. Maiúscula e acento não importam. Nome com mais de uma palavra ("casas bahia") precisa de todas, em sequência.
9. Cada item do `origens.json` aceita `nomes` (lista do que se fala; sem ela, vale a chave com espaço no lugar de `_`) e `ambiguo: true`. Item ambíguo nunca entra sozinho. São ambíguos: `99`, `americanas`, `azul`, `boticario`, `caixa`, `claro`, `claude`, `ea`, `enjoei`, `ford`, `globo`, `gol`, `inter`, `latam`, `meta`, `natura`, `notion`, `oi`, `puma`, `riachuelo`, `shell`, `slack`, `stone`, `tesla`, `tim`, `vale`, `visa`, `vivo`, `x`, `xp`, `zoom`.
10. Nome ambíguo na fala: o `validar` avisa, sem recusar: `A fala diz "vale". Se for a empresa, ponha: @ selo logo=vale quando="vale".` Um aviso por empresa.
11. Se o roteiro já põe o logo dessa empresa em qualquer cena, o automático não entra. Se a cena da primeira menção já tem 2 selos, o automático também não entra, e o `validar` avisa. No máximo 5 logos automáticos por vídeo: do sexto em diante, só aviso.
12. `logos: nenhum` no cabeçalho do roteiro desliga o automático no vídeo inteiro.
13. Som: o selo de carta toca `carimbo_borracha` e o print toca `papel_pousando`, com o volume que o `foley_padrao` do ensaio já usa para carimbo e imagem. Seguem o intervalo mínimo e o teto da T24. `sons=nenhum` cala também o selo.
14. Erros do `validar` e do `criar`, com o nome da cena: imagem que não existe, logo que não existe (com até 3 nomes parecidos), `lugar` desconhecido, mais de 2 selos, `@ selo` sem `imagem` nem `logo`, ou com os dois.
15. Mudar um selo refaz só a cena dele. O logo automático que muda de cena refaz só as duas cenas tocadas.
16. **Texto legível:** no lugar padrão, a cena com selo mostra o texto com pelo menos 85% do tamanho que ele tem sem selo (logo) ou 75% (print ou dois selos), em 16:9 e em 9:16. Se não couber, o selo diminui: a carta até 150 px de largura e o print até 300 px. O texto pode mudar de lugar ou quebrar em mais linhas. O selo continua sem cobrir título, legenda, crédito e carimbo. Cena com `busca_imagem` que não achou imagem conta como cena sem obra.
17. **Som com `~`:** o selo toca o seu som também na cena que tem `~`. O `~` só troca os sons automáticos da cena. Valem o intervalo mínimo e o teto da T24; no conflito, o som pedido com `~` ganha.
18. `@ selo` sem `quando` entra 0,5 s depois do começo da cena.

## Nunca
- Nunca a mesma empresa com dois logos automáticos no vídeo.
- Nunca o selo sobre a legenda.
- Nunca `if (perfil === ...)` na `engine/`.
- Nunca um caminho de fora do projeto ou de `assets/`: valem as proteções de caminho das outras imagens.
- Roteiro antigo sem selo e sem empresa citada: a imagem e o som não mudam.

## Documentar
`REGRAS.md` do ensaio (como pedir, quando usar, de 3 a 5 prints em 3 minutos), `docs/guia_agente.md` (pergunte ao usuário se ele tem prints antes de montar) e a ajuda do `referencia`.

## Fora desta task
Transições novas (T25), recorte automático de dado pessoal e print em perfil que não é o ensaio.
