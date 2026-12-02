/* Aplica a matiz aleatória dos shinies e o efeito RGB 🌈.
 * Os sprites vêm com um "fragmento" no fim da URL (ver sufixoMatiz em pokemons.js):
 *   #m=graus        → shiny com matiz fixa      → filter: hue-rotate(graus)  (funciona nos GIFs animados também)
 *   #rgb            → Pokémon RGB               → a cor troca sem parar (animação CSS abaixo)
 *   #m=graus&rgb    → RGB que também é shiny    → igual ao anterior; no "modo normal" volta à matiz do shiny
 * Também vale <img data-rgb="1"> (usado no multiplayer para o Pokémon do adversário).
 * "Modo normal": o ADM escolhe eventos em que todo RGB para de trocar de cor. admin-sync.js liga a classe
 * "rgb-pausado" no <html> enquanto um desses eventos está aberto.
 * Quando a mesma <img> passa a mostrar outro Pokémon (sem fragmento), tudo é removido. */
(function () {
  const RE = /#m=(\d{1,3})\b/;
  const RE_RGB = /#(?:m=\d{1,3})?&?rgb\b/;

  const css = document.createElement("style");
  css.textContent = `
@keyframes rgbCiclo {
  0%   { filter: hue-rotate(0deg)   saturate(1.7) brightness(1.08); }
  100% { filter: hue-rotate(360deg) saturate(1.7) brightness(1.08); }
}
img.rgb-poke { animation: rgbCiclo 3.2s linear infinite; }
/* Ataque / dano: o "animation" deles substituía o rgbCiclo e, ao terminar, a cor reiniciava do zero.
   Rodando os dois juntos (mesmo nome rgbCiclo na lista), o ciclo de cores segue sem reiniciar. */
img.rgb-poke.attacking { animation: playerAttack .55s ease-in-out, rgbCiclo 3.2s linear infinite; }
img.rgb-poke.hit { animation: enemyHit .45s ease-in-out, rgbCiclo 3.2s linear infinite; }
img.rgb-poke.duo-partner.duo-ataca { animation: duoAtaca .75s ease-in-out, rgbCiclo 3.2s linear infinite; }
img.rgb-poke.duo-partner.duo-hit { animation: duoTrem .45s, rgbCiclo 3.2s linear infinite; }
.arena img.rgb-poke.rp-ataca { animation: rpAtaca .75s ease-in-out, rgbCiclo 3.2s linear infinite; }
.arena img.rgb-poke.rp-hit { animation: rpHit .45s ease-in-out, rgbCiclo 3.2s linear infinite; }
html.rgb-pausado img.rgb-poke { animation: none !important; filter: hue-rotate(var(--mz, 0deg)) !important; }
@media (prefers-reduced-motion: reduce) { img.rgb-poke { animation-duration: 9s; } }`;
  document.head.appendChild(css);

  function tirarMatiz(img) {
    img.style.removeProperty("filter");
    img.style.removeProperty("-webkit-filter");
    delete img.dataset.matiz;
  }
  function aplicar(img) {
    const src = img.getAttribute("src") || "";
    const m = RE.exec(src);
    const rgb = RE_RGB.test(src) || img.dataset.rgb === "1";

    if (rgb) {
      // o filtro fixo sairia por cima da animação: no RGB só guardamos a matiz para o modo normal
      tirarMatiz(img);
      img.classList.add("rgb-poke");
      if (m) img.style.setProperty("--mz", m[1] + "deg"); else img.style.removeProperty("--mz");
      return;
    }
    if (img.classList.contains("rgb-poke")) { img.classList.remove("rgb-poke"); img.style.removeProperty("--mz"); }

    if (m) {
      img.style.setProperty("filter", "hue-rotate(" + m[1] + "deg)", "important");
      img.style.setProperty("-webkit-filter", "hue-rotate(" + m[1] + "deg)", "important");
      img.dataset.matiz = m[1];
    } else if (img.dataset.matiz) {
      tirarMatiz(img);
    }
  }
  function varrer(no) {
    if (no.nodeType !== 1) return;
    if (no.tagName === "IMG") aplicar(no);
    else if (no.querySelectorAll) no.querySelectorAll("img").forEach(aplicar);
  }
  new MutationObserver((lista) => {
    for (const mu of lista) {
      if (mu.type === "attributes") aplicar(mu.target);
      else mu.addedNodes.forEach(varrer);
    }
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["src", "data-rgb"] });
  document.addEventListener("DOMContentLoaded", () => varrer(document.body));
})();
