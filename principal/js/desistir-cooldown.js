// ===== Cooldown de 0,3 s no botão DESISTIR =====
// O botão só funciona depois de 0,3 s de um inimigo novo aparecer (ou de o painel do treinador abrir).
// Evita desistir sem querer com um toque duplo/atrasado. Para mudar o tempo, altere ESPERA_MS.
(function () {
  const ESPERA_MS = 300;
  let ate = 0;                       // momento (ms) em que o botão libera
  let timer = null;

  const alvos = () => [document.getElementById("giveUpButton"), document.getElementById("tnBtnB")].filter(Boolean);
  const ehDesistir = (el) => el && (el.id === "giveUpButton" || (el.id === "tnBtnB" && /desistir/i.test(el.textContent || "")));
  const atualizarVisual = () => {
    const espera = Date.now() < ate;
    alvos().forEach((b) => { b.classList.toggle("desistir-espera", espera); if (espera) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled"); });
  };

  window.desistirCooldown = function () {
    ate = Date.now() + ESPERA_MS;
    atualizarVisual();
    clearTimeout(timer);
    timer = setTimeout(atualizarVisual, ESPERA_MS + 30);
  };

  const css = document.createElement("style");
  css.textContent = ".desistir-espera{opacity:.45 !important;filter:grayscale(.5)}";
  document.head.appendChild(css);

  // Barra o clique antes de qualquer outro tratador (fase de captura).
  document.addEventListener("click", (e) => {
    const b = e.target && e.target.closest ? e.target.closest("#giveUpButton, #tnBtnB") : null;
    if (!b || !ehDesistir(b) || Date.now() >= ate) return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);

  // Inimigo novo no campo -> reinicia a espera.
  let ultimo = null;
  const mp = window.mostrarPokemon;
  if (typeof mp === "function") {
    window.mostrarPokemon = function (id, lado) {
      if (lado === "enemy" && String(id) !== String(ultimo)) { ultimo = id; window.desistirCooldown(); }
      return mp.apply(this, arguments);
    };
  }
  const nn = window.novoInimigoNormal;
  if (typeof nn === "function") {
    window.novoInimigoNormal = function () { ultimo = null; window.desistirCooldown(); return nn.apply(this, arguments); };
  }
  window.desistirCooldown();         // ao carregar a página
})();
