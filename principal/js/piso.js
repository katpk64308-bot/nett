(() => {
  const arena = document.querySelector(".arena");
  const pares = [
    [document.getElementById("enemySprite"), document.querySelector(".platform.enemy")],
    [document.getElementById("playerSprite"), document.querySelector(".platform.player")],
  ];
  if (!arena || pares.some(([s, p]) => !s || !p)) return;

  const IMG_W = 456, IMG_H = 256, ELIPSE_W = 360 / 456, CENTRO_Y = 132 / 256;

  const PES_NA_ELIPSE = 0;

  const MAX_FOLGA_BAIXO = 0.08;

  const medidas = new Map();
  const emMedicao = new Set();

  function medirBase(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      let fim = false;
      const terminar = (v) => { if (!fim) { fim = true; resolve(v); } };
      img.onerror = () => terminar(null);
      img.onload = () => {
        try {
          const w = img.naturalWidth, h = img.naturalHeight;
          if (!w || !h) return terminar(null);
          const canvas = document.createElement("canvas");
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          let maisBaixo = -1;
          const amostrar = () => {
            ctx.clearRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0);
            const dados = ctx.getImageData(0, 0, w, h).data;
            for (let y = h - 1; y > maisBaixo; y--) {
              let visiveis = 0;
              for (let x = 0; x < w; x++) if (dados[(y * w + x) * 4 + 3] > 40 && ++visiveis >= 2) break;
              if (visiveis >= 2) { maisBaixo = y; break; }
            }
          };
          amostrar();
          let n = 0;
          const rodada = () => {
            if (++n > 3 || fim) return terminar(maisBaixo < 0 ? null : (maisBaixo + 1) / h);
            try { amostrar(); } catch (e) { return terminar(maisBaixo < 0 ? null : (maisBaixo + 1) / h); }
            setTimeout(rodada, 250);
          };
          setTimeout(rodada, 250);
        } catch (e) {
          terminar(null);
        }
      };
      img.src = src;
    });
  }

  function garantirMedida(sprite) {
    const src = sprite.currentSrc || sprite.src;
    if (!src || medidas.has(src) || emMedicao.has(src)) return;
    emMedicao.add(src);
    medirBase(src).then((fracao) => {
      emMedicao.delete(src);
      medidas.set(src, fracao);
      atualizar();
    });
  }

  function fracaoBase(sprite) {
    const f = medidas.get(sprite.currentSrc || sprite.src);
    return typeof f === "number" && f > 0.05 && f <= 1 ? Math.max(f, 1 - MAX_FOLGA_BAIXO) : 1;
  }

  function alinhamentoY(sprite) {
    const partes = (getComputedStyle(sprite).objectPosition || "").trim().split(/\s+/);
    const v = partes[1] || "";
    if (v.endsWith("%")) { const n = parseFloat(v) / 100; if (isFinite(n)) return n; }
    if (v === "top") return 0;
    if (v === "bottom") return 1;
    return 0.5;
  }

  function posicionar(sprite, piso) {
    const bw = sprite.offsetWidth, bh = sprite.offsetHeight;
    if (!bw || !bh) return;
    let rw = bw;
    let rh = bh;
    const nw = sprite.naturalWidth, nh = sprite.naturalHeight;
    if (nw && nh) {
      const escala = Math.min(bw / nw, bh / nh);
      rw = nw * escala;
      rh = nh * escala;
    }
    const centroX = sprite.offsetLeft + bw / 2;
    const topoImagem = sprite.offsetTop + (bh - rh) * alinhamentoY(sprite);
    const pes = topoImagem + rh * fracaoBase(sprite);
    const largura = Math.max(rw * 1.5, bw * 1.1) / ELIPSE_W;
    const altura = largura * IMG_H / IMG_W;
    piso.style.setProperty("width", `${largura}px`, "important");
    piso.style.setProperty("height", `${altura}px`, "important");
    piso.style.setProperty("left", `${centroX - largura / 2}px`, "important");
    piso.style.setProperty("top", `${pes - altura * (CENTRO_Y + PES_NA_ELIPSE)}px`, "important");
  }

  function atualizar() {
    pares.forEach(([s, p]) => posicionar(s, p));
  }

  pares.forEach(([s]) => {
    s.addEventListener("load", () => { garantirMedida(s); atualizar(); });
    if (s.complete) garantirMedida(s);
  });
  window.addEventListener("resize", atualizar);
  window.addEventListener("orientationchange", () => setTimeout(atualizar, 200));
  if (window.ResizeObserver) new ResizeObserver(atualizar).observe(arena);
  atualizar();
})();
