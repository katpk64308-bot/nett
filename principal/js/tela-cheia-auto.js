/* Sempre que o jogo NÃO estiver em tela cheia e o jogador clicar/tocar em qualquer lugar da página,
   entra em tela cheia (o navegador só permite isso a partir de um clique/toque do jogador).
   Obs.: o iPhone (Safari) não tem API de tela cheia — lá não há o que fazer. */
(function () {
  // No computador (mouse) NÃO força tela cheia: o jogador usa o botão ⛶ ou F11 se quiser.
  if (window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const cheia = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  let pedindo = false;
  function entrar() {
    if (cheia() || pedindo) return;
    const raiz = document.documentElement, pedir = raiz.requestFullscreen || raiz.webkitRequestFullscreen;
    if (!pedir) return;
    pedindo = true;
    const fim = () => { pedindo = false; };
    try {
      const r = pedir.call(raiz);
      if (r && r.then) r.then(() => { try { screen.orientation?.lock?.("landscape")?.catch?.(() => {}); } catch (_) {} }).catch(() => {}).finally(fim); else setTimeout(fim, 300);
    } catch (_) { fim(); }
  }
  ["click", "touchend", "pointerup"].forEach((ev) => document.addEventListener(ev, entrar, true));
})();
