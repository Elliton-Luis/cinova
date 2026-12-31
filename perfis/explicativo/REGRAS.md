# Formato: explicativo

Vídeo que explica um serviço ou um processo. O serviço é um mundo desenhado. A câmera viaja de estação em estação, e cada estação acende quando a câmera chega.

Molde de referência: `exemplos/explicativo/do_pedido_a_entrega.txt` (16:9, 40 s, 8 cenas).

## Três perguntas antes do roteiro
Responda antes de escrever. Se o cliente não respondeu, pergunte.

1. Quem assiste?
2. O que trava essa pessoa?
3. O que ela faz depois do vídeo?

- A primeira cena (`explica_pergunta`) mostra o que trava.
- A última cena (`explica_acao`) pede uma ação só.
- Escreva com as palavras de quem assiste. Exemplo ruim, para quem vai abrir empresa: "A equipe ajuda a escolher o enquadramento." Bom: "A gente escolhe com você o melhor imposto."

## Estrutura
1. `explica_pergunta`: a dúvida do público.
2. `explica_mapa` com `estado=apagado`: o caminho inteiro.
3. Uma `explica_etapa` por estação, na ordem, de 1 ao total.
4. `explica_mapa` com `estado=aceso`: o resumo. Comece logo depois da última etapa.
5. `explica_dado`: use só se o cliente entregar o número e a fonte.
6. `explica_acao`: o próximo passo. Use sempre como última cena.

## Regras
- Escreva a mesma lista `desenhos` em todas as cenas de mapa e de etapa.
- Use de 3 a 5 desenhos.
- Ponha `corte` entre as cenas. Do mapa apagado ao mapa aceso, o corte não aparece. A pergunta, o dado e a ação trocam o quadro no corte.
- Escreva título de até 40 caracteres e apoio de até 60.
- Use de 4 a 6 s em cada etapa. Deixe 5 s ou mais na ação.
- Não invente número, cliente ou resultado. Não use marca, aplicativo ou pessoa real.
- Marca fictícia leva `aviso="Empresa fictícia. Vídeo de demonstração."`.

## Desenhos
São 14: `pessoa`, `celular`, `documento`, `loja`, `predio`, `caminhao`, `dinheiro`, `calendario`, `ferramenta`, `caixa`, `consulta`, `mensagem`, `escudo`, `grafico`. Um nome desconhecido vira `caixa`.

| Assunto da etapa | Desenho |
|---|---|
| Atendimento, equipe, pessoa que recebe | `pessoa` |
| Pedido ou cadastro pela internet | `celular` |
| Contrato, formulário, conferência de dados | `documento` |
| Comércio, ponto de venda | `loja` |
| Escritório, órgão, sede | `predio` |
| Transporte, visita, deslocamento | `caminhao` |
| Pagamento, orçamento | `dinheiro` |
| Data, horário, prazo | `calendario` |
| Reparo, instalação, obra | `ferramenta` |
| Produto embalado, estoque | `caixa` |
| Consulta, exame, saúde | `consulta` |
| Aviso, lembrete, resposta | `mensagem` |
| Garantia, segurança, proteção | `escudo` |
| Resultado, acompanhamento, relatório | `grafico` |

## Tema do desenho
`tema_do_desenho` troca o que o pacote, o celular e a `pessoa` carregam. Escreva o mesmo valor em todas as cenas de pergunta, mapa, etapa e ação.

| Valor | Ramo |
|---|---|
| `entrega` (padrão) | Venda com entrega: pacote e carrinho. |
| `saude` | Clínica, exame, cuidado. |
| `servico` | Serviço sem produto. Um valor desconhecido também vira `servico`. |
| `documento` | Contabilidade, cartório, cadastro. |

## Exemplos de 3 ramos
Cada exemplo tem marca fictícia. Troque os textos pelos do cliente.

### Clínica
```txt
titulo: Da marcação à consulta
perfil: explicativo
formato: 16:9
idioma: pt-br
legendas: false
musica: arquivo="assets/musicas/espaco_reconforta_komiku_a8e4c0e110b6.mp3" volume=1.3

== pergunta explica_pergunta | corte 3.8s | tema_do_desenho=saude texto="Quer consulta e não sabe marcar? / Veja como." destaque="Veja como." desenho=celular
== mapa explica_mapa | corte 5.0s | tema_do_desenho=saude estado=apagado desenhos="celular;calendario;consulta" titulo="Da marcação à consulta"
== etapa_1 explica_etapa | corte 5.2s | tema_do_desenho=saude desenhos="celular;calendario;consulta" numero=1 titulo="Você escolhe o horário" texto="Marque pelo telefone ou pelo site."
== etapa_2 explica_etapa | corte 5.2s | tema_do_desenho=saude desenhos="celular;calendario;consulta" numero=2 titulo="A recepção confirma" texto="A equipe confere os seus dados."
== etapa_3 explica_etapa | corte 5.2s | tema_do_desenho=saude desenhos="celular;calendario;consulta" numero=3 titulo="Você é atendido" texto="Leve um documento com foto."
== mapa_aceso explica_mapa | corte 5.4s | tema_do_desenho=saude estado=aceso desenhos="celular;calendario;consulta" titulo="Marcar é simples."
== acao explica_acao | corte 5.0s | tema_do_desenho=saude marca="Clínica Exemplo" acao="Marque a sua consulta" aviso="Empresa fictícia. Vídeo de demonstração."
```

### Contabilidade
```txt
titulo: Abertura de empresa
perfil: explicativo
formato: 16:9
idioma: pt-br
legendas: false
musica: arquivo="assets/musicas/espaco_reconforta_komiku_a8e4c0e110b6.mp3" volume=1.3

== pergunta explica_pergunta | corte 3.8s | tema_do_desenho=documento texto="Quer abrir empresa e travou? / Veja o caminho." destaque="Veja o caminho." desenho=documento
== mapa explica_mapa | corte 5.0s | tema_do_desenho=documento estado=apagado desenhos="documento;predio;grafico" titulo="Do pedido ao registro"
== etapa_1 explica_etapa | corte 5.2s | tema_do_desenho=documento desenhos="documento;predio;grafico" numero=1 titulo="Você envia os dados" texto="Junte os documentos dos sócios."
== etapa_2 explica_etapa | corte 5.2s | tema_do_desenho=documento desenhos="documento;predio;grafico" numero=2 titulo="Nós damos entrada" texto="O pedido segue para os órgãos."
== etapa_3 explica_etapa | corte 5.2s | tema_do_desenho=documento desenhos="documento;predio;grafico" numero=3 titulo="Você acompanha as contas" texto="Receba um resumo de cada mês."
== mapa_aceso explica_mapa | corte 5.4s | tema_do_desenho=documento estado=aceso desenhos="documento;predio;grafico" titulo="Três etapas, um caminho."
== acao explica_acao | corte 5.0s | tema_do_desenho=documento marca="Contábil Exemplo" acao="Fale com a equipe" aviso="Empresa fictícia. Vídeo de demonstração."
```

### Manutenção
```txt
titulo: Manutenção do começo ao fim
perfil: explicativo
formato: 16:9
idioma: pt-br
legendas: false
musica: arquivo="assets/musicas/espaco_reconforta_komiku_a8e4c0e110b6.mp3" volume=1.3

== pergunta explica_pergunta | corte 3.8s | tema_do_desenho=servico texto="Quebrou e você não sabe quem chamar? / Veja." destaque="Veja." desenho=mensagem
== mapa explica_mapa | corte 5.0s | tema_do_desenho=servico estado=apagado desenhos="mensagem;ferramenta;escudo" titulo="Do chamado à entrega"
== etapa_1 explica_etapa | corte 5.2s | tema_do_desenho=servico desenhos="mensagem;ferramenta;escudo" numero=1 titulo="Você abre o chamado" texto="Descreva o problema e o local."
== etapa_2 explica_etapa | corte 5.2s | tema_do_desenho=servico desenhos="mensagem;ferramenta;escudo" numero=2 titulo="O técnico faz o reparo" texto="Ele confere a causa antes de agir."
== etapa_3 explica_etapa | corte 5.2s | tema_do_desenho=servico desenhos="mensagem;ferramenta;escudo" numero=3 titulo="Você confere o serviço" texto="Teste com o técnico ainda no local."
== mapa_aceso explica_mapa | corte 5.4s | tema_do_desenho=servico estado=aceso desenhos="mensagem;ferramenta;escudo" titulo="Do chamado ao teste."
== acao explica_acao | corte 5.0s | tema_do_desenho=servico marca="Manutenção Exemplo" acao="Peça uma visita" aviso="Empresa fictícia. Vídeo de demonstração."
```

## Cenas
| Cena | Obrigatório | Opcional |
|---|---|---|
| `explica_pergunta` | `texto` | `destaque`, `desenho` |
| `explica_mapa` | `desenhos` | `titulo`, `estado`, `rotulos` |
| `explica_etapa` | `desenhos`, `numero`, `titulo` | `texto` |
| `explica_dado` | `valor`, `rotulo` | `fonte` |
| `explica_acao` | `marca`, `acao` | `contato`, `aviso` |

## Cores e marca do cliente
O roteiro não tem campo de cor. Crie um perfil para o cliente.

1. Execute `npm run -s cli -- novo-perfil --id=<cliente> --base=explicativo`.
2. Mude `tema.destaque` (cor 1) e `tema.destaque_secundario` (cor 2) no `perfil.json` novo.
3. Escreva a marca em `explica_acao`.

Todos os desenhos e textos usam essas cores.

## Formato e voz
- Em 16:9, o caminho vai para a direita. Em 9:16, o caminho desce.
- O perfil funciona sem voz. Para narrar, escreva `narrador:` em cada cena.

## Música e som
- Use uma faixa leve CC0: `assets/musicas/espaco_reconforta_komiku_a8e4c0e110b6.mp3` (Komiku).
- Escreva `volume=1.3` em vídeo de 30 a 45 s. O piso é -20 LUFS, e este valor deixa folga.
- Confira o LUFS. Se ficar abaixo de -19, suba o `volume` em 0.2.
- O foley entra sozinho no momento de cada ação.

## Cara profissional
Antes do vídeo final, abra os quadros e responda. Um "não" pede correção. A regra vem de `docs/preferencias.md`.

1. É deste cliente? Tudo o que aparece existe no negócio dele.
2. Cada cena mostra algo novo? O mesmo desenho não se repete igual em cenas seguidas.
3. As cores são as do cliente, do primeiro ao último quadro?
4. A frase é de gente? Leia em voz alta. Corte a frase que serve para qualquer empresa.
5. Tudo se lê e respira? Nada cortado, coberto, na borda ou sumido no fundo. Nenhuma tela vazia por mais de 1 segundo.
6. A voz parece de gente? Voz de computador só entra em rascunho.
7. O final pede uma ação só, com a marca certa?

## Antes de entregar
1. Valide o roteiro.
2. Gere a prévia e olhe os quadros antes e depois de cada corte.
3. Mostre LUFS e True Peak. Diga que nenhuma pessoa assistiu nem ouviu o vídeo.
