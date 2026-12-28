# T27: site do projeto

**Objetivo:** uma página simples e bonita que mostra o projeto e os vídeos, dentro deste repositório, pronta para a Vercel.
**Porquê (usuário, 2026-12-28):** "que tal colocarmos uma landing page para por nor vercel, poderiamos colocar os videos lá, tudo nesse mesmo repo, monorepo, uma logo, um site simples e bonito".

## Onde cada peça vai
- `site/index.html`, `site/estilo.css` e `site/vercel.json`. HTML e CSS puros, sem framework, sem build e sem pacote novo.
- `site/logo.svg` (logo com nome), `site/marca.svg` (só o símbolo) e `site/og.jpg` (1200×630).
- `site/videos/<assunto>.mp4` e `site/videos/<assunto>.jpg` (capa).
- `site/fontes/`: cópias em WOFF2 de Gelasio e Inter, de `assets/fontes/` (OFL).
- Na Vercel, a pasta raiz do projeto é `site`.

## Visual
- As cores do `ensaio_escuro`: fundo `#0C0B0A`, texto `#F3EDE2`, dourado `#D4A857`, vermelho `#D4695A`. Títulos em Gelasio e texto em Inter.
- Ar de filme antigo e de papel: selo picotado, etiqueta, obra clássica. Pode usar `assets/papelaria/` e `assets/imagens/`, em versões leves.
- Limpo: um recurso por seção. Sem gradiente colorido, sem cartão de vidro, sem ícone genérico, sem emoji. "NÃO PODE TER CARA DE IA."
- Logo: a palavra "Cinova" com um símbolo próprio, ligado a filme e papel. Funciona em uma cor só e em 32 px.

## Comportamentos
1. A primeira tela diz o que é o projeto em uma frase, mostra um vídeo ou obra e tem dois links: ver os vídeos e abrir o GitHub (`https://github.com/Elliton-Luis/cinova`).
2. **Vídeos:** os 4 temas com voz sintética (navio de Teseu, tulipas, médico, noite escura), com capa, título e duração. O vídeo só baixa quando a pessoa aperta o play (`preload="none"`).
3. Versão para a web: 1280×720, H.264, até 12 MB cada, com `+faststart`.
4. **Como funciona:** 3 passos (grave ou escreva, o agente monta, você aprova).
5. **Comece agora:** os comandos de clonar e preparar, e a frase para o agente: "Leia o GUIA.md inteiro. Prepare o projeto, me entreviste, monte o meu perfil e faça o primeiro vídeo comigo." Um botão copia o texto.
6. Rodapé: código aberto, feito para uso local, crédito das obras com link para os créditos.
7. Funciona de 360 px a 1920 px, sem rolagem lateral. Funciona com teclado, com foco visível, texto alternativo e contraste AA. Respeita `prefers-reduced-motion`.
8. Todos os caminhos são relativos: a página abre também direto do arquivo. O script fica só no botão de copiar e, se preciso, no player.

## Nunca
- Nunca a voz do usuário, os prints dele ou dados pessoais. O vídeo da ganância não entra.
- Nunca fonte, script, imagem ou medição de outro site. A página não faz pedido a terceiros.
- Nunca número, depoimento ou promessa inventada.
- Nunca publicar: a publicação espera a ordem do usuário.

## Prova
Quadros da página em 360, 768 e 1440 px, o peso da primeira carga (até 1 MB sem o vídeo) e a lista de pedidos de rede.
