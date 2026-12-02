function animarEvolucao(antigo, novo, opc = {}) {
  return new Promise((resolve) => {
    const sprite = (id) => spriteGif(id);
    const fallback = (id) => spritePng(id);
    const nomeA = opc.nomeA || String(pegarPokemon(antigo)).replace(/-/g, " "), nomeB = opc.nomeB || String(pegarPokemon(novo)).replace(/-/g, " ");
    const reduzir = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    const ov = document.createElement("div");
    ov.className = "evo-overlay" + (opc.rapido ? " evo-rapido" : "");
    ov.innerHTML = `<div class="evo-rays"></div>
      <div class="evo-stage"><img class="evo-img evo-a" alt="${nomeA}"><img class="evo-img evo-b" alt="${nomeB}"></div>
      <p class="evo-text"></p><small class="evo-skip">Toque para pular</small><div class="evo-flash"></div>`;
    document.body.appendChild(ov);
    const imgA = ov.querySelector(".evo-a"), imgB = ov.querySelector(".evo-b"), texto = ov.querySelector(".evo-text");
    [[imgA, antigo, opc.srcA, opc.fallbackA], [imgB, novo, opc.srcB, opc.fallbackB]].forEach(([img, id, src, fb]) => { img.onerror = () => { img.onerror = null; img.src = fb || fallback(id); }; img.src = src || sprite(id); });
    texto.textContent = opc.inicio || `O quê? ${nomeA} está evoluindo!`;

    let pular = false, terminou = false, fase = "anim";
    const esperar = (ms) => new Promise((r) => { if (pular) return r(); const t0 = Date.now(); const iv = setInterval(() => { if (pular || Date.now() - t0 >= ms) { clearInterval(iv); r(); } }, 30); });
    const fim = () => {
      if (terminou) return; terminou = true;
      ov.classList.add("saindo");
      setTimeout(() => { ov.remove(); resolve(); }, opc.rapido ? 150 : 350);
    };
    ov.addEventListener("click", () => { if (fase === "reveal") fim(); else pular = true; });

    (async () => {
      try {
        requestAnimationFrame(() => ov.classList.add("show"));
        await esperar(reduzir ? 300 : (opc.rapido ? 500 : 1100));
        ov.classList.add("brilhando");
        imgA.classList.add("evo-sil"); imgB.classList.add("evo-sil");
        let mostrarNovo = false;
        const passos = reduzir ? [200, 200] : (opc.rapido ? [260, 220, 180, 150, 120, 100, 85, 70, 70, 70] : [420, 360, 310, 260, 220, 180, 150, 120, 100, 85, 70, 70, 70]);
        for (const ms of passos) {
          if (pular) break;
          mostrarNovo = !mostrarNovo;
          imgB.style.opacity = mostrarNovo ? 1 : 0;
          imgA.style.opacity = mostrarNovo ? 0 : 1;
          await esperar(ms);
        }
        ov.classList.add("explodindo");
        await esperar(reduzir ? 100 : (opc.rapido ? 350 : 450));
        imgA.style.opacity = 0; imgB.style.opacity = 1;
        imgA.classList.remove("evo-sil"); imgB.classList.remove("evo-sil");
        imgB.classList.add("evo-revela");
        ov.classList.remove("brilhando", "explodindo");
        ov.classList.add("revelado");
        texto.textContent = opc.fim || `${nomeA} evoluiu para ${nomeB}! 🎉`;
        ov.querySelector(".evo-skip").textContent = "Toque para continuar";
        fase = "reveal"; pular = false;
        await esperar(reduzir ? 800 : (opc.rapido ? 1300 : 2600));
        fim();
      } catch (e) { console.error(e); fim(); }
    })();
  });
}


function animarTransformacaoBatalha(srcAntes, alvo) {
  return new Promise((resolve) => {
    try {
      const real = alvo && alvo.nodeType === 1 ? alvo : document.getElementById(alvo === "enemy" ? "enemySprite" : "playerSprite");
      if (!real || !srcAntes) return resolve();
      const r = real.getBoundingClientRect();
      if (!r.width || !r.height) return resolve();
      if (typeof window.__batEvoLimpar === "function") window.__batEvoLimpar();
      const reduzir = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2, tam = Math.max(r.width, r.height);
      const mkImg = (src) => { const i = document.createElement("img"); i.className = "bat-evo"; i.alt = ""; i.draggable = false; i.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; if (src) i.src = src; return i; };
      const mkDiv = (cls, d) => { const e = document.createElement("div"); e.className = cls; e.style.cssText = `left:${cx - d / 2}px;top:${cy - d / 2}px;width:${d}px;height:${d}px`; return e; };
      const raios = mkDiv("bat-evo-raios", tam * 3.2), luz = mkDiv("bat-evo-luz", tam * 1.6);
      const imgA = mkImg(srcAntes), imgB = mkImg(null);
      imgB.style.opacity = 0;
      imgA.onerror = () => { imgA.style.visibility = "hidden"; };
      document.body.append(raios, luz, imgA, imgB);
      real.style.visibility = "hidden";

      let fim = false;
      const limpar = () => {
        if (fim) return; fim = true;
        window.__batEvoLimpar = null;
        [raios, imgA, imgB].forEach((e) => e.remove());
        real.style.visibility = "";
        real.classList.remove("bat-revela"); void real.offsetWidth; real.classList.add("bat-revela");
        setTimeout(() => real.classList.remove("bat-revela"), 700);
        setTimeout(() => luz.remove(), 500);
        resolve();
      };
      window.__batEvoLimpar = limpar;
      setTimeout(limpar, 7000);

      const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));
      // espera o sprite NOVO (o real) terminar de carregar; se o gif falhar, o próprio sprite troca para o png e usamos o que ele mostrar
      const aguardarNovo = async () => {
        const t0 = Date.now();
        while (!fim && Date.now() - t0 < 1800) {
          if (real.complete && real.naturalWidth > 0 && real.currentSrc && real.currentSrc !== srcAntes) return true;
          await esperar(40);
        }
        return real.complete && real.naturalWidth > 0;
      };
      (async () => {
        raios.classList.add("on");
        const pronto = await aguardarNovo();
        if (fim) return;
        if (!pronto || !real.currentSrc || real.currentSrc === srcAntes) return limpar(); // nada novo para mostrar: só revela o sprite real
        imgB.src = real.currentSrc;
        await esperar(reduzir ? 100 : 250);
        if (fim) return;
        imgA.classList.add("bat-sil", "bat-evo-pulso"); imgB.classList.add("bat-sil", "bat-evo-pulso");
        let novo = false;
        for (const ms of (reduzir ? [150, 150] : [240, 200, 170, 140, 115, 95, 80, 70, 70, 70])) {
          if (fim) return;
          novo = !novo; imgB.style.opacity = novo ? 1 : 0; imgA.style.opacity = novo ? 0 : 1;
          await esperar(ms);
        }
        if (fim) return;
        imgA.style.opacity = 0; imgB.style.opacity = 1; imgA.classList.remove("bat-sil"); imgB.classList.remove("bat-sil");
        luz.classList.add("explode");
        await esperar(reduzir ? 80 : 230);
        limpar();
      })();
    } catch (e) { console.error(e); resolve(); }
  });
}
window.animarTransformacaoBatalha = animarTransformacaoBatalha;
