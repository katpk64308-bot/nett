(() => {
  const button = document.getElementById('mobileFullscreenButton');
  if (!button) return;

  const ehPC = () => Boolean(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches);
  const syncState = () => {
    const active = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    document.documentElement.classList.toggle('mobile-fullscreen', active);
    const texto = active && ehPC() ? 'Sair da tela cheia' : 'Ativar tela cheia';
    button.textContent = '⛶';
    button.setAttribute('aria-label', texto);
    button.title = texto;
    button.hidden = active && !ehPC(); // no PC o botão fica visível para poder sair
  };

  button.addEventListener('click', async () => {
    try {
      const root = document.documentElement;
      const isFullscreen = document.fullscreenElement || document.webkitFullscreenElement;
      if (isFullscreen && ehPC()) {
        const sair = document.exitFullscreen || document.webkitExitFullscreen;
        if (sair) await sair.call(document);
      } else if (!isFullscreen) {
        const request = root.requestFullscreen || root.webkitRequestFullscreen;
        if (request) await request.call(root);
      }
      try {
        if (!ehPC() && screen.orientation && screen.orientation.lock) {
          await screen.orientation.lock('landscape');
        }
      } catch (_) {
      }
    } catch (error) {
      console.info('Tela cheia não disponível neste navegador.', error);
    }
    syncState();
  });

  const lembrar = () => {
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) sessionStorage.setItem('queriaTelaCheia', '1');
    } catch (_) {}
  };
  const voltarTelaCheia = () => {
    try {
      if (ehPC() || sessionStorage.getItem('queriaTelaCheia') !== '1') return;
      sessionStorage.removeItem('queriaTelaCheia');
      if (document.fullscreenElement || document.webkitFullscreenElement) return;
      const root = document.documentElement;
      const request = root.requestFullscreen || root.webkitRequestFullscreen;
      if (request) { const r = request.call(root); if (r && r.catch) r.catch(() => {}); }
    } catch (_) {}
  };
  document.addEventListener('click', voltarTelaCheia, true);
  document.addEventListener('touchend', voltarTelaCheia, true);
  addEventListener('pagehide', lembrar);
  document.addEventListener('fullscreenchange', syncState);
  document.addEventListener('webkitfullscreenchange', syncState);
  syncState();
})();
