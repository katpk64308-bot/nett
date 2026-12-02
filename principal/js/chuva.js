/* ===== EFEITO DE CHUVA =====
   Liga sozinho quando window.CLIMA === 1 (definido em extras.js). Só no solo (não no multiplayer).
   Para desligar: apague a linha de chuva.js no Jogar.html. */
(function () {
  const FRACO = window.matchMedia && matchMedia("(hover: none) and (pointer: coarse)").matches;
  const QTD_GOTAS = FRACO ? 35 : 110;   // celular: bem menos gotas
  const QTD_RESPINGOS = FRACO ? 5 : 14;
  const multi = () => !!document.querySelector(".game")?.classList.contains("multiplayer-active");
  let fx = null, ligado = false;

  function criar() {
    const arena = document.querySelector(".arena");
    if (!arena) return null;
    const el = document.createElement("div");
    el.className = "chuva-fx";
    el.setAttribute("aria-hidden", "true");
    const frag = document.createDocumentFragment();
    for (let i = 0; i < QTD_GOTAS; i++) {
      const g = document.createElement("i");
      const perto = Math.random() < 0.35; // gotas "da frente": maiores e mais rápidas
      g.style.left = (Math.random() * 110 - 5) + "%";
      g.style.animationDuration = (perto ? 0.45 + Math.random() * 0.2 : 0.7 + Math.random() * 0.5) + "s";
      g.style.animationDelay = (-Math.random() * 1.5) + "s";
      g.style.height = (perto ? 22 + Math.random() * 14 : 12 + Math.random() * 10) + "px";
      g.style.opacity = perto ? 0.7 : 0.4;
      frag.appendChild(g);
    }
    el.appendChild(frag);
    // respingos no chão
    for (let i = 0; i < QTD_RESPINGOS; i++) {
      const s = document.createElement("b");
      s.style.left = (Math.random() * 100) + "%";
      s.style.bottom = (4 + Math.random() * 38) + "%";
      s.style.animationDelay = (-Math.random() * 1.2) + "s";
      s.style.animationDuration = (0.7 + Math.random() * 0.6) + "s";
      el.appendChild(s);
    }
    arena.appendChild(el);
    return el;
  }

  function atualizar() {
    const deveLigar = window.CLIMA === 1 && !multi();
    if (deveLigar === ligado) return;
    ligado = deveLigar;
    if (!fx) fx = criar();
    if (!fx) { ligado = false; return; }
    fx.classList.toggle("ativa", ligado);
  }

  setInterval(atualizar, 300);
})();
