const videos = document.querySelectorAll('video');
for (const video of videos) {
  const capa = document.createElement('button');
  capa.type = 'button';
  capa.className = 'tocar';
  capa.setAttribute('aria-label', video.getAttribute('aria-label').replace('Vídeo', 'Assistir'));
  const player = document.createElement('div');
  player.className = 'player';
  video.replaceWith(player);
  player.append(video, capa);
  video.controls = false;
  capa.addEventListener('click', () => video.play());
  video.addEventListener('play', () => {
    capa.remove();
    video.controls = true;
    video.focus();
    videos.forEach((outro) => outro !== video && outro.pause());
  });
}
