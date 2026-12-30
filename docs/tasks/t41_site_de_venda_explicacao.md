# Explicação da T41: site de venda

A página inicial passa a mostrar os vídeos que o estúdio faz para clientes.

## Antes e agora
- **Antes:** `index.html` falava do programa: GitHub, comandos de instalação e agente de IA. Um cliente não entendia o que podia comprar.
- **Agora:** `index.html` mostra 8 estilos de vídeo, para quem eles servem e como o trabalho acontece. O texto do programa foi para `projeto.html`.

## O que mudou

### 1. A vitrine (`site/index.html`)
```html
<ul class="deitados">
  <li>
    <video controls playsinline preload="none" poster="videos/obra-deitado.jpg" src="videos/obra-deitado.mp4" aria-label="Vídeo: Obra em etapas"></video>
    <h4>Obra em etapas</h4>
    <p>Mostra a obra antes de ela começar.</p>
    <span class="etiqueta">0:39</span>
  </li>
```
`preload="none"` impede o download do vídeo antes do play. Só a capa (`poster`) entra na primeira carga, de cerca de 876 KB.

### 2. O alinhamento (`site/estilo.css`)
```css
.deitados { grid-template-columns: repeat(2, minmax(0, 1fr)); } /* 2 colunas iguais */
.em-pe { grid-template-columns: repeat(4, minmax(0, 1fr)); }    /* 4 colunas iguais */
.vitrine li { display: grid; grid-row: span 4; grid-template-rows: subgrid; } /* vídeo, título, apoio e duração usam as linhas da lista */
```
O `subgrid` põe títulos, apoios e durações na mesma altura, mesmo quando um apoio ocupa duas linhas. Um navegador sem `subgrid` mostra tudo, mas pode perder esse alinhamento.

### 3. O player (`site/player.js`)
O código que estava dentro de `index.html` virou um arquivo, porque `projeto.html` também o usa.
```js
video.addEventListener('play', () => {
  capa.remove();                 // tira o botão desenhado
  video.controls = true;         // mostra os controles do navegador
  videos.forEach((outro) => outro !== video && outro.pause()); // só um vídeo toca por vez
});
```
Sem JavaScript, o vídeo continua com os controles do navegador.

### 4. O link em redes sociais
`og:image` e `og:url` têm o endereço completo do site, porque as redes não leem caminho relativo.

## Escolhas
- O aviso "Nenhum foi encomendado por cliente" fica visível, para a página não sugerir clientes que não existem.
- Os três modelos de 10 s vêm de `perfis/<id>/exemplo.mp4`.
- A página saiu sem contato. Nenhum botão leva a lugar vazio.

## Sobra algo solto? Abre brecha?
- As capas foram comprimidas à mão. Uma capa nova precisa ficar leve para a primeira carga não passar de 1 MB.
- Obra e Lançamento terão uma versão corrigida. Os arquivos trocam no mesmo caminho.
- A página não faz pedido a outro site e não recebe dado de ninguém.

## O que foi provado
Medidas: rolagem lateral zero de 360 a 1920 px, sobras laterais iguais, referências locais sem falha e durações conferidas com `ffprobe`. Sem prova: teste em celular real e medida de contraste com ferramenta.

## Segundo envio: vídeo em destaque e Obra corrigida

### 1. A seção "Por que vídeo" (`site/index.html`)
```html
<li><strong>+14,5%</strong><p>de vendas, em média, nos produtos que ganharam vídeo em uma loja dos EUA.</p>
<a href="https://doi.org/10.1287/mnsc.2014.2086">Kumar e Tan, Management Science, 2015</a></li>
```
Cada número tem a frase que diz de quem ele é e o link da fonte. A frase final diz que nenhum vídeo garante a venda, para o número não virar promessa.

### 2. Os arquivos
- `videos/prova-em-pe.mp4`: vídeo novo, de 50 s, em 720×1280, com 4 MB. Ele só baixa quando a pessoa toca no play.
- `videos/obra-deitado.mp4` e a capa: a versão corrigida troca a primeira, no mesmo caminho.
- `videos/lancamento-em-pe.jpg`: capa mais leve.
- `creditos.html`: as 6 pinturas, a música e a voz sintética.

### O que foi provado
A primeira carga ficou em 957 KB, perto do limite de 1 MB: a próxima capa exige tirar peso de outra. Rolagem lateral zero em 360, 768 e 1440 px. Os números foram lidos nas notícias da pesquisa e no artigo. A pesquisa original da Opinion Box não foi aberta.

## Terceiro envio: demonstrações com cliente
```html
<video controls playsinline preload="none" poster="videos/contador-deitado.jpg" src="videos/contador-deitado.mp4" aria-label="Vídeo: Explicativo"></video>
<p>Para o contador que explica a mesma coisa todo dia.</p>
```
O `src` e o `poster` apontam para o vídeo novo. O apoio diz para quem o vídeo serve, e não o que o estúdio faz.

- **Explicativo:** sai a loja genérica e entra um escritório de contabilidade fictício.
- **Lançamento:** sai a agenda e entra um sistema de pedidos para restaurante fictício.
- **Obra em etapas:** a casa fica, com apoio novo.
- **Anúncio:** não muda neste envio.

Os 4 arquivos antigos saíram do site. Os testes locais dos perfis `explicativo` e `lancamento`, ainda fora do Git, citam esses nomes e pedem ajuste antes do envio dos perfis.

## Quarto envio: academia e casa nova
```html
<video controls playsinline preload="none" poster="videos/academia-em-pe.jpg" src="videos/academia-em-pe.mp4" aria-label="Vídeo: Anúncio"></video>
<p>Para a academia que quer mais gente do bairro.</p>
```
O `src` e o `poster` apontam para o anúncio da Academia Vila Forte, uma empresa fictícia. Ele troca o anúncio da Cinova, que falava do próprio estúdio.

- **Obra em etapas:** o vídeo mantém o nome `obra-deitado.mp4`. O final tem mais espaço entre os textos.
- **Saiu do site:** `anuncio-cinova-em-pe.mp4` e `anuncio-cinova-em-pe.jpg`.
