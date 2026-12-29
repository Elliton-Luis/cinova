# T39: a marca do canal nas thumbs

## Por quê
A pessoa quer um selo do mascote no canto de toda thumb, "nada muito grande", para quem vê reconhecer o canal. A marca fica num repositório privado dela, usado "como se ele fosse um plugin do cinova".

A pasta `canal/` já existe para isso no `GUIA.md`: é da pessoa e o Git a ignora. O plugin é o repositório privado baixado nela.

## O que muda
1. Se `<raiz dos dados>/canal/selo_da_thumb/` tem um ou mais `.png`, o comando `thumbs` põe um selo em cada thumb.
2. O selo tem 112 px de largura numa thumb de 1280×720, a 28 px das bordas, com sombra leve. Ele fica no alto à direita. Com `lado=direita`, em que o texto fica à direita, ele fica no alto à esquerda.
3. Com mais de um selo, o sistema escolhe a cor:
   a. A cor do selo é o matiz mais comum entre os pixels vivos dele (saturação de 35% ou mais e brilho de 20% ou mais).
   b. O sistema mede no canto da thumb a parte de pixels vivos com matiz a 25° ou menos da cor do selo.
   c. Os selos com 12% ou menos servem. Entre eles, a thumb N usa o de posição (N − 1) mod quantidade, em ordem de nome.
   d. Se nenhum serve, vale o de menor parte.
4. A opção `selo=nao` numa linha do `thumbs.txt` tira o selo daquela thumb. Outro valor é erro, com os valores aceitos.
5. A folha mostra as thumbs já com o selo.
6. Sem a pasta ou sem `.png`, a thumb sai igual à de hoje, byte a byte.
7. PNG estragado ou não quadrado: erro claro com o nome do arquivo, antes do render.
8. `GUIA.md` ganha uma seção curta: a pasta `canal/` pode ser um repositório privado (`git clone <endereço> canal`), o que ela aceita e como o selo funciona. `referencia thumbs` mostra `selo=nao`. O texto do `GUIA.md` que diz "fica só no computador dela" passa a dizer que o repositório público nunca a recebe.

## Precisões
- A escolha usa o canto da thumb já desenhada. A colagem vem depois do render, com o ffmpeg, e o JPEG final tem qualidade alta (`-q:v 2` ou melhor).
- A mesma entrada dá sempre a mesma saída.
- Um selo sem pixel vivo, como um branco, tem parte 0 e sempre serve.

## Nunca
- O nome, a cor ou a imagem de um canal real nunca entram na `engine/`, nos testes nem nos documentos do Cinova.
- O vídeo nunca muda.
- `canal/` nunca entra no Git do Cinova.

## Onde
Novo `engine/thumbs/selo_do_canal.ts`; `engine/thumbs/gerar_thumbs.ts`, `validar_thumbs.ts`, o catálogo de parâmetros das thumbs, `engine/caminhos.ts`, `GUIA.md` e `docs/guia_agente.md`.

## Prova
As 18 thumbs de `output/0*/` com os dois selos de `canal/selo_da_thumb/`: a cor escolhida em cada uma. Quando o canto tem as duas cores, vale a menor parte, e o selo continua visível.
