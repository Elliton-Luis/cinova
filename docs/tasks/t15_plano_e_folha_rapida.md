# T15: plano antes do render, folha rápida e começo forte (ideias 4, 9 e 10)

**Objetivo:** achar o erro antes do render longo.
**Porquê:** o render leva de 8 a 10 min num vídeo de 2 min. Uma linha do plano muda em segundos.

## Reaproveitar
`interpretarRoteiro`, `validarRoteiroContraPerfil`, `montarTimelineDoProjeto`, `servirPacote`, `montarFolhaContatoDeMiniaturas`, `calcularEntradaDosElementos`.

## Onde cada peça vai
- `engine/roteiro/plano.ts`: função pura que monta as linhas do plano.
- `engine/roteiro/comeco.ts`: avisos sobre o começo.
- `engine/render/folha_rapida.ts`: quadros soltos com `renderStill`.

## Comportamentos
1. `cli -- plano <roteiro.txt|id_projeto>` mostra uma tabela: tempo, cena, começo da fala (até 60 caracteres), imagem, texto grande e recurso. Não renderiza e não grava no projeto.
2. Com áudio alinhado, o tempo é o real. Sem áudio, é estimado, e a tabela diz `tempo estimado`.
3. Embaixo da tabela saem os avisos do `validar`, a duração total e as cenas fora de 5 a 14 s, se o perfil tem esses limites no `perfil.json` (`ritmo: { min_s, max_s }`, opcional). A engine não cita o perfil.
4. **Começo forte:** o aviso aparece se a primeira fala começa com saudação ou apresentação (`olá`, `oi`, `bem-vindo`, `neste vídeo`, `hoje eu vou`, `meu nome é`) ou se a primeira cena passa de 10 s. Só vale para projeto em `pt-br` e perfil com `avisa_comeco: true`.
5. `conferir <id> --folha` grava `intermediarios/folha_rapida.jpg` com até 9 quadros, num só navegador. Com mais de 9 cenas, escolhe a primeira, a última e as outras em intervalos iguais. `--cenas=a,b` escolhe à mão, até 9. Com mais de 9, é erro, sem gerar arquivo.
6. O quadro é o primeiro instante em que todos os elementos da cena terminaram de entrar. Os selos da cena também aparecem, mesmo que no vídeo já tenham saído nesse instante. Selo que não pode aparecer, porque divide o lugar com outro, sai no terminal com o nome da cena.
7. A folha não muda prévia, qualidade nem estado do projeto. Se ela busca uma imagem, grava no `manifesto.json` só o vínculo e a origem dela, para a prévia usar a mesma imagem. Ela não mostra a legenda nem o nome do canal, e a saída do comando diz isso.
8. Imagem que não carrega para a folha com o erro da T12.
9. Cena inexistente em `--cenas`: erro com o nome dela, sem gerar arquivo. `--cenas` sem valor também é erro: `Use --cenas=a,b`. Falha ao montar a folha é erro, e nunca uma folha com cenas a menos.

## Nunca
- Nunca a folha substitui o vídeo na aprovação.

## Medir
Tempo da folha de 9 quadros contra a prévia completa do mesmo projeto, com o PC livre. Meta: até 60 s.
