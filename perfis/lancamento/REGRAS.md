# Formato: lancamento

Vídeo de lançamento ou demonstração de um aplicativo, site ou sistema. A tela do produto é montada em código, o cursor faz a ação e o aviso chega.

Molde de referência: `exemplos/lancamento/agenda_do_dia.txt` (9:16, 25 s, 5 cenas).

## Três perguntas antes do roteiro
Responda antes de escrever. Se o cliente não respondeu, pergunte.

1. Quem assiste?
2. O que trava essa pessoa?
3. O que ela faz depois do vídeo?

- A primeira cena (`lanca_gancho`) mostra o que trava.
- A última cena (`lanca_final`) pede uma ação só.
- Escreva com as palavras de quem assiste. Exemplo ruim, para quem tem um salão: "Otimize a gestão de agendamentos." Bom: "Pare de anotar horário no papel."

## Estrutura
1. `lanca_gancho`: a dor, em 2 a 5 palavras. Separe as 2 frases com " / ".
2. `lanca_tela`: o produto se monta, com a lista do cliente.
3. `lanca_acao`: 1 ação, em close. O cursor digita e aperta.
4. `lanca_resultado`: o item novo entra na lista e o aviso chega.
5. `lanca_final`: a marca e a chamada. Deixe 4 s ou mais.

## Regras
- Escreva o mesmo `produto` e os mesmos `itens` nas cenas de tela e de resultado.
- Use de 2 a 5 itens, cada um `texto|detalhe`. Um horário no começo do texto vira coluna própria.
- Escreva título de até 40 caracteres e `digitado` de até 24.
- Ponha `corte` entre as cenas.
- Não invente número, cliente ou resultado. Não use marca, aplicativo ou pessoa real.
- Produto fictício leva `aviso="Produto fictício. Vídeo de demonstração."`.
- A interface é uma lista com formulário. Se o produto tem outra tela, este formato não mostra essa tela.
- Os rótulos "Hoje", "Lista" e "Ajustes" são fixos.
- Escreva o mesmo `topo` e o mesmo `botao_da_tela` nas cenas de tela e de resultado.

## Cenas
| Cena | Obrigatório | Opcional |
|---|---|---|
| `lanca_gancho` | `texto` | `destaque`, `itens` |
| `lanca_tela` | `produto`, `titulo` | `itens`, `topo`, `botao_da_tela` |
| `lanca_acao` | `titulo`, `campo`, `digitado` | `botao`, `titulo_do_formulario` |
| `lanca_resultado` | `titulo` | `itens`, `novo`, `aviso_na_tela`, `produto`, `topo`, `botao_da_tela` |
| `lanca_final` | `marca`, `chamada` | `apoio`, `aviso` |

No gancho, `itens` troca os cartões que atravessam a tela. Sem `itens`, passam avisos genéricos.

## Faixa do topo
A tela mostra os dias da semana. Se o produto do cliente não tem agenda, troque a faixa.

| `topo` | O que aparece |
|---|---|
| `semana` (padrão) | Os dias de segunda a sexta. Use só em agenda. |
| `"Abertos;Na cozinha;Prontos"` | De 2 a 4 abas, com a primeira ativa. Acima de 4, ficam as 4 primeiras. |
| `nenhum` | Sem faixa. A lista sobe. |

Com 6 itens na lista (5 mais o `novo`), o celular não mostra a faixa. Em 16:9, só as abas aparecem.

`botao_da_tela` troca "Adicionar". `titulo_do_formulario` troca "Novo".

## Cores do cliente
O roteiro não tem campo de cor. Crie um perfil para o cliente.

1. Execute `npm run -s cli -- novo-perfil --id=<cliente> --base=lancamento`.
2. Mude `tema.destaque` (cor 1) e `tema.destaque_secundario` (cor 2) no `perfil.json` novo.

## Música e ritmo
- Use `assets/musicas/roda_de_kart_komiku_4df6451cab2c.mp3` (Komiku, CC0). Ela tem 130 batidas por minuto.
- Os cortes do molde caem na batida: 3,667 s, 5,533 s, 6,0 s, 5,067 s e 4,633 s.
- Escreva o `volume`.
- O foley entra sozinho no momento de cada ação.

## Antes de entregar
1. Valide o roteiro.
2. Gere a prévia e olhe os quadros antes e depois de cada corte.
3. Abra os quadros e responda à lista "Cara profissional em todo vídeo" de `docs/preferencias.md`. Um "não" pede correção. Faça isso antes do vídeo final.
4. Mostre LUFS e True Peak. Diga que nenhuma pessoa assistiu nem ouviu o vídeo.
