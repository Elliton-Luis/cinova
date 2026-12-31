# T49: biblioteca de efeitos do `ensaio_vivo`

## Porquê (usuário, 2026-12-30)
"Os itens quebrando é muito bom, mas ficou muito repetitivo, vamos trazer variedade." Sobre a amostra dos seis: "sinceramente espetacular, pode criar eles como reutilizaveis, mas acho que vamos precisar de outros, serão muitos vídeos [...] lembre que o neon tem que conseguir replicar".

## Referência aprovada
`out/bastidores/efeitos_novos/seis_efeitos_novos.mp4` e o código da amostra, `efeitos.py` (Python, só referência de aparência). O resultado no Remotion tem o mesmo nível visual.

## Comportamentos
### Os efeitos novos do `vivo_quadro` (`efeito=<nome>`)
1. `poeira`: a figura se desfaz em grãos, e o vento leva. Pede `recorte` e `fundo_limpo`.
2. `fogo`: a obra queima a partir de um ponto perto da base, com brasa e fagulhas, e o `fundo_limpo` aparece atrás. Pede `fundo_limpo`.
3. `lanterna`: a obra fica no escuro, uma luz quente percorre os pontos da `camera` e, no fim, clareia tudo. Não pede nada além da `imagem`.
4. `engrenagem`: os anéis de um desenho circular giram em velocidades e sentidos diferentes. Pede `area="x,y,raio"` (centro e raio, como na `aureola`). O código acha as divisões dos anéis sozinho, pelos círculos do desenho.
5. `esboco`: o desenho se risca sobre papel antigo e depois ganha a cor da obra. Só pede a `imagem`.
6. `multidao`: a figura do `recorte` se repete em fileiras até encher a tela, com névoa na distância. Pede `recorte` e `fundo_limpo`.
7. `quando_efeito` marca o começo do efeito, como hoje. O efeito termina ao menos 0,5 s antes do fim da cena. Cena curta demais para o efeito recebe aviso no `validar`, com a duração mínima dele.
8. Falta de um arquivo ou parâmetro pedido: `validar` recusa, com o nome da cena, o que falta e um exemplo da forma certa.
9. Cada efeito toca o som dele, da pasta de sons do projeto ou sintetizado pelo projeto: vento, brasa, lápis. Sem som de terceiros sem licença. `sons=nenhum` desliga.
10. Os seis contam como gesto forte (T48, item 34).

### Fácil de crescer
11. Um efeito novo é um arquivo em `perfis/ensaio_vivo/efeitos/` e uma linha no registro dele. Nenhum outro arquivo do perfil muda. `quebra` e `chao_cai` entram no mesmo registro, com o mesmo resultado de hoje.
12. Cada efeito declara no registro: `nome`, `diz` (a ideia, em até 60 caracteres), `frase` (um exemplo de fala), `pede` (os parâmetros), `segundos_minimos` e o som.
13. O tempo de render de uma cena com efeito novo é de no máximo 2 vezes o da mesma cena com `quebra`. O resultado é idêntico entre dois renders e entre navegadores paralelos: ruído só com semente fixa.

### Sem repetição
14. `validar` avisa quando o mesmo efeito aparece 2 vezes no vídeo. O aviso cita até 3 efeitos ainda não usados que a cena já pode usar com o que ela tem.
15. `validar` avisa quando um efeito já apareceu nos 2 projetos mais recentes do mesmo perfil. É aviso, nunca recusa, e segue o modelo de `engine/midia/avisos_de_repeticao.ts`.
16. A `engine/` não conhece nome de efeito nem de perfil: os dados vêm do catálogo da cena.

### Para o Neon conseguir usar
17. `npm run -s cli -- referencia efeitos --perfil=ensaio_vivo` lista cada efeito com `diz`, `frase`, o que pede e uma linha pronta para copiar. Perfil sem efeitos: mensagem clara.
18. O `REGRAS.md` traz a tabela "o que a fala diz → efeito", a regra de 1 vez por vídeo e a ordem de escolha: primeiro a ideia da fala, depois o efeito. Efeito que não diz o que a fala diz não entra.
19. Todo efeito que não pede coordenada funciona só com o nome. O padrão já fica bonito.
20. Nos exemplos, o tema é "ambição". Nada do vídeo de fé e razão entra no repositório.

### O efeito é o ponto alto (usuário, 2026-12-30)
**Porquê:** "a ideia não é que toda a transição seja desse jeito, mas que as mais importantes [...] tenha essas variações, para dar riqueza".
21. O `REGRAS.md` diz: a maior parte das cenas é simples, só com a pintura e a `camera`. O efeito marca a virada, a tese ou a conclusão. **Limite (usuário: "tem que ter menos momentos fortes [...] o vídeo real tem 10 minutos"):** até 3 momentos fortes em vídeo de até 2 minutos, e mais 1 a cada minuto e meio depois disso. Exemplos: 2 min = 3; 5 min = 5; 10 min = 8.
22. `validar` avisa quando o vídeo passa do limite do item 21 (conta: 3 + a parte inteira de (duração − 120 s) / 90 s) e quando 2 cenas seguidas têm momento forte. `chao_cai` seguido de `vivo_troca` com o mesmo `recorte` conta como 1 momento só, com a auréola junto. O número do limite fica em dado do perfil.
    - Este item troca o T48, item 34: o aviso de trecho sem gesto forte passa de 40 s para 150 s. O que segura o ritmo entre os momentos é a câmera no detalhe que a fala cita e a troca de cena (T48, item 31).
23. A ordem de escolha no `REGRAS.md`: marque primeiro os momentos mais importantes, dentro do limite da fala. Depois escolha um efeito diferente para cada um. As outras cenas ficam sem efeito.
24. A transição entre cenas continua `corte` ou `dissolve`. O efeito acontece dentro da cena.

## Fora desta task
Os efeitos da segunda leva entram na T50, pelo caminho do item 11.

## Prova
- Um quadro de teste do meio de cada efeito, em 16:9 e em 9:16, sem tela preta nem erro.
- Folha de 6 quadros por efeito, em `out/bastidores/t49/`, para o orquestrador comparar com a amostra.
- O `exemplo.mp4` do perfil não muda nesta task.
