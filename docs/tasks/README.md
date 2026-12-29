# Tasks

Cada task tem um contrato (`t0N_<assunto>.md`) e, no fim, uma explicação (`t0N_<assunto>_explicacao.md`).

## Decisões do usuário (2026-12-25)

| Decisão | Palavras do usuário | Alternativa descartada |
|---|---|---|
| A Cabine é sempre local, de uso pessoal e de código aberto. Não terá login. | "A cabine sempre será local, não um site mesmo, uso pessoal e opensource" | Autenticação |
| O projeto funciona no Windows e no Linux com seleção automática. | "fazer funcionar no windows e no linux sem dor de cabeça? tipo autoseleção" | Configuração manual por sistema |
| O render usa JPEG 100 na prévia e no final. | "se não [for visível], vamos no JPEG mesmo" | PNG no final |
| O idioma padrão é `pt-br`, e qualquer idioma é aceito. | "idioma padrão pt-br, mas nada deve impedir o ingles ou quaquer idioma" | Só `pt-br` e `en-us` |
| O trabalho acontece direto na `main`. | "não precisa da branch, esse projeto é direto na main" | Branch por task |
| O trabalho pesado fica no agente. A Cabine serve para acompanhar, ver, editar e citar. | "a ideia é a pessoa abrir o agente no projeto e usar o web para acompanhar ver e editar ou citar algo, por exemplo por arquivos na pasta [...] o bruto é no agente" | Criar o vídeo pela Cabine |
| Visual novo e README simples. | "mude também o visual, deixando mais moderno e simples"; "atualize o README, deixe bem simples" | Manter o visual atual |
| O vídeo final não tem grão e tem teto de 8 Mbps. | "preciso que ele seja o menor possivel sem compressões na qualidade visual"; "pode desligar o grão e usar teto de 8mbps" | 11 Mbps fixos com grão. No projeto `videos/`, o usuário já não viu diferença a 8 Mbps (2026-12-18) |
| Cada modelo mostra um vídeo de exemplo de 10 s na Cabine. | "descrição não vale de nada, faça um video de 10s [...] mostrando cada genero claramente" | Só nome e descrição |
| A legenda é escolha do usuário em cada vídeo. O agente pergunta antes de escrever o roteiro. | "a legeneda é escolha do user né?" (2026-12-26) | Legenda sempre ligada |
| O projeto entrega o vídeo pronto para publicar: vídeo, thumb, título e descrição. | "a ideia é ter o video pronto ao fim, thumbs, titulo, descrição, tudo" (2026-12-27) | Só o vídeo |
| Cada parte fica separada na aplicação. | "lembre da separação da aplicação, lembre das boas praticas" (2026-12-27) | Tudo dentro do render |
| Nunca usar imagem gerada por IA. IA só para melhorar a qualidade de uma imagem real. | "nunca use imagens de IA, no maximo use IA para aumentar a qualidade ou algo assim, a ideia é sempre pinturas, cartas, componentes que tragam o ar de intelecutal" (2026-12-27) | Gerar imagem por IA |
| Thumb simples: uma foto, uma frase e outra frase que nega a primeira. | "thumbs simples, uma foto uma frase alguma outra frase negando algo que atraia cliques" (2026-12-27) | Thumb com muitos elementos |
| Vídeo falado dinâmico: ideias de 5 a 14 s, texto junto com a fala, câmera parada e recursos variados. | "agora ficou incrivel" (2026-12-27), sobre a terceira versão | Uma cena por frase ("ficou corrido"); câmera lenta e pouco texto ("muito lento") |
| O perfil `ensaio_escuro` segue o visual do teste do Gemini, com correções e com legenda. | "Eu prefiro o Gemini com correções" (2026-12-27) | Manter o visual da terceira versão; vídeo sem legenda |
| O texto grande é uma síntese útil, nunca cópia da fala. Palavra estrangeira ou difícil traz o significado. | "o texto grande sempre deve ser uma sintese útil, algo que facilita aprender" (2026-12-27) | Tirar a legenda para evitar a repetição |
| Frase marcante da fala aparece inteira no texto grande. | "frases marcantes eu prefiro que fiquem no texto grande [...] é boa demais para essa sintese simplista" (2026-12-27) | Síntese em todas as cenas |
| Thumb: rosto que encara, ligado ao tema, com uma frase curta que se nega ("Isso é ~~ciência~~ fé."). | "a thumb 1 é a melhor, comunica mt bem mesmo pequena" (2026-12-27) | Corvo como foto principal ("desconexa"); tom de piada, por enquanto; pintura escura com texto embaixo |
| O Claude desenvolve o projeto; o Gemini só cria os vídeos, com os comandos e as regras prontas. | "vc quem faz o projeto, o gemini só cria o video" (2026-12-27) | Os dois mudarem o código |
| Título que provoca e fala direto com a pessoa, e completa a thumb sem repetir a frase dela. | "gostei desse novo titulo, essa é a ideia" (2026-12-27), sobre "Você não entende a ciência. Você só acredita nela." | Título que só faz sentido para quem viu o vídeo ("O nome disso é fé") |
| Moldes: sequências prontas de 2 a 4 cenas. Fixa a identidade (cores, letras, molduras, legenda); o agente escolhe obras, ordem, lado, transição e ritmo; uma cena por vídeo é livre. | "esse risco de todo video ficar igual mata, vamos dar essa liberdade, gostei da forma que você separou" (2026-12-27) | Estrutura única para todos os vídeos |
| A reflexão pessoal é um trecho dentro do vídeo de filosofia, com clima mais íntimo. O vídeo nunca mostra o lugar real nem dado que revele onde o autor vive. | "seria a reflexão dentro desse novo video de filosofia, não videos diferentes"; "iria me expor, onde eu vivo" (2026-12-27) | Perfil separado; foto real do lugar |
| Clima do trecho pessoal: 1 ou 2 pinturas de paisagem que voltam com outra luz; texto em itálico, só com palavras da fala; sem rótulo, moldura nem barra; corte seco e silêncio na perda. | "gostei das imagens, essa é a ideia" (2026-12-27), sobre `out/bastidores/clima_pessoal/clima.jpg` | Síntese ou moral escrita na tela |
| O acervo livre (imagens, músicas e `assets/indice.json`) vai para o Git, um item por vez, com `git add -f`. | "pode incluir as imagens, o índice e as músicas também" (2026-12-27) | Cada clone buscar tudo de novo |
| **Meta principal:** qualquer IA simples chega ao mesmo nível, em mais rodadas se preciso, sem gastar tokens com imagens. O que a IA experiente sabe vira instrução, medida ou ficha no repositório. | "qualquer IA minimamente inteligente consegue fazer o video no mesmo nivel que você [...] sem gastar todos os tokens do mundo lendo imagens" (2026-12-28) | Depender de a IA olhar muitas imagens |
| Qualquer agente (Claude, Gemini) deve produzir o vídeo a partir do clone. | "n vou usar o claude mas o gemini" (2026-12-27) | Passos que só existem na conversa |

Medida que apoia o JPEG: quadro JPEG 100 contra PNG tem PSNR médio de 50 dB. A codificação final sozinha tem 38 dB.

## Ordem

1. `t01_multiplataforma.md`
2. `t02_video_correto.md`
3. `t03_desempenho.md`
4. `t04_protecao_da_cabine.md`
5. `t05_idiomas.md`
6. `t07_cabine_de_acompanhamento.md`
7. `t08_videos_dos_modelos.md`
8. `t09_varias_chaves_nvidia.md`
9. `t10_perfil_ensaio_escuro.md`
10. `t11_estilo_dinamico.md`
11. `t12_visual_editorial.md`
12. `t06_documentacao.md` (por último, porque descreve o resultado)

## Próximas

Pedido do usuário, 2026-12-27: "separe as ideias"; "prepare todas, pense em tudo". Os contratos estão prontos. O código de cada task espera a ordem do usuário.

| Ordem | Contrato | Ideias | Depende de | Tamanho |
|---|---|---|---|---|
| feita | `t24_som_do_ensaio.md` | música audível e efeitos | nada | médio |
| feita | `t26_selos_e_logos.md` | selos de print e logo automático | T24 | médio |
| feita | `t28_thumbs_e_perfil_proprio.md` | thumbs pelo sistema e perfil próprio | T26 | médio |
| feita | `t31_ritmo_do_texto.md` | texto que importa entra cedo e fica | nada | médio |
| feita | `t32_roteiro_igual_a_fala.md` | avisar quando o roteiro muda a fala | nada | pequeno |
| feita | `t33_filme_antigo.md` | ar de filme antigo no perfil, com poucos defeitos | T31 | médio |
| feita | `t30_alinhamento_de_fala_longa.md` | alinhar fala longa sem travar | nada | pequeno |
| feita | `t27_site.md` | site do projeto | nada | pequeno |
| feita | `t34_exemplos_das_thumbs.md` | exemplos de thumb com outros assuntos | T28 | pequeno |
| feita | `t35_som_do_projetor.md` | som do projetor e chiado de filme em alguns momentos | T33 | médio |
| feita | `t36_testes_no_github.md` | testes do GitHub nos dois sistemas | T26 | pequeno |
| feita | `t37_sem_sucesso_falso.md` | comando que para no meio avisa, e a thumb tenta de novo | T28 | pequeno |
| feita | `t38_som_do_filme_raro.md` | som do projetor só no começo, no fim e em até 2 trocas | T35 | pequeno |
| pronta | `t39_marca_do_canal.md` | selo do canal nas thumbs, lido da pasta `canal/` | T28 | pequeno |
| depois da T29 | `t25_transicoes_e_sons.md` | transições novas e ritmo dos sons | T24 | grande |
| 1 | `t13_instrucoes_por_estilo.md` | instruções por estilo | nada | pequeno |
| feita | `t14_catalogo_e_memoria.md` | catálogo e memória de uso | nada | médio |
| feita | `t15_plano_e_folha_rapida.md` | plano, folha rápida e começo forte | nada | médio |
| 3,5 | `t29_piloto_e_revisor.md` | piloto e revisor em texto: qualquer IA chega ao mesmo nível | T14, T15, T26 e T28 | grande |
| 4 | `t16_fontes_dos_fatos.md` | conferência de fatos | nada | pequeno |
| 5 | `t17_cena_pessoal_e_som.md` | cena pessoal, silêncio e sons | parada: o usuário vai pensar em outro jeito para a cena | médio |
| 6 | `t18_moldes.md` | sequências prontas | T14 e T17 | médio |
| 7 | Refazer o vídeo de teste e medir tempo e tokens | "refaça o video ao fim de tudo" | T13 a T18 | sem código |
| 8 | `t19_audio_bruto.md` | áudio bruto | escolha do serviço de transcrição | grande |
| 9 | `t20_pacote_de_publicacao.md` | pacote e legenda em inglês | T14 e T16 | médio |
| 10 | Publicar um vídeo real | decisão do usuário | T20 | sem código |
| 11 | `t21_cortes_verticais.md` | cortes verticais | T19 | médio |
| 12 | `t22_gravador.md` | gravador com "errei" | T19 | grande |
| 13 | `t23_numeros_do_canal.md` | números do YouTube | vídeo publicado | médio |

Cada task termina com revisão, explicação e um commit próprio, com o OK do usuário.
