/* ===== CONTROLE (setas/WASD + 6 botões) =====
 * Setas ou WASD = mover o foco entre os botões da tela
 * J = aceitar (clica no botão focado)     K = voltar (fecha painel / cancela)
 * Telas de escolha (raid/duelo/equipe) no PC: Enter ou I = confirmar · O ou Backspace = voltar
 * Só na batalha: U = especial (Mega ou Minun/Plusle)  I = trocar
 *                O = capturar (vira ITENS em raid/equipe/duelo ou quando captura está bloqueada)
 *                L = defender
 * Para remapear no Viperama, altere só o objeto TECLAS abaixo. */
(() => {
  const TECLAS = {
    cima: ["ArrowUp", "w"], baixo: ["ArrowDown", "s"],
    esq: ["ArrowLeft", "a"], dir: ["ArrowRight", "d"],
    ok: ["j"], voltar: ["k"],
    especial: ["u"], trocar: ["i"], capturar: ["o"], defender: ["l"],
  };
  const SEL = 'button, a[href], input, select, textarea, [role="button"], [onclick], [tabindex]:not([tabindex="-1"]), .item-entry, .inventory-pokemon, .inventory-card, .pd-cell, .honra-bola, .mp-choice, [data-ball], [data-id], [data-k]';
  const FECHAR = 'button[id^="close"], button[aria-label*="Fechar"], button[aria-label="Voltar"], .close, [data-close]';
  const css = document.createElement("style");
  css.textContent = `.pad-foco{outline:3px solid #ffd54a !important;outline-offset:1px;position:relative;z-index:2}
.controls .pad-foco,.action-row .pad-foco,.nameplate .pad-foco{outline-width:2px !important;outline-offset:-2px !important}`;
  document.head.appendChild(css);

  let foco = null;
  const acao = (k) => Object.keys(TECLAS).find((n) => TECLAS[n].includes(k.length === 1 ? k.toLowerCase() : k));

  // Cache de UMA passada (uma tecla apertada): evita repetir getComputedStyle nos mesmos ancestrais para cada botão.
  // Só vale enquanto memo existe (dentro de lista()); fora disso as funções calculam direto, como antes.
  let memo = null;
  const comMemo = (fn) => { const antes = memo; memo = antes || { esc: new Map(), sp: new Map(), cur: new Map() }; try { return fn(); } finally { memo = antes; } };
  function escondido(el) {
    if (memo) {
      const m = memo.esc;
      const v = (n) => {
        if (!n || n.nodeType !== 1) return false;
        if (m.has(n)) return m.get(n);
        const s = getComputedStyle(n);
        const r = s.display === "none" || s.visibility === "hidden" || parseFloat(s.opacity) < 0.05 || v(n.parentElement);
        m.set(n, r); return r;
      };
      return v(el);
    }
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.display === "none" || s.visibility === "hidden" || parseFloat(s.opacity) < 0.05) return true;
    }
    return false;
  }
  const rolavel = (n) => {
    const s = getComputedStyle(n);
    return /(auto|scroll)/.test(s.overflowY + s.overflowX) && (n.scrollHeight > n.clientHeight + 2 || n.scrollWidth > n.clientWidth + 2);
  };
  function scrollPai(el) {
    if (memo) {
      const m = memo.sp;
      const v = (n) => {
        if (!n) return null;
        if (m.has(n)) return m.get(n);
        const r = rolavel(n) ? n : v(n.parentElement);
        m.set(n, r); return r;
      };
      return v(el.parentElement);
    }
    for (let n = el.parentElement; n; n = n.parentElement) if (rolavel(n)) return n;
    return null;
  }
  // visível e não coberto por outro painel
  function valido(el) {
    if (!el.isConnected || el.disabled || el.getAttribute("aria-disabled") === "true") return false;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4 || escondido(el)) return false;
    const sp = scrollPai(el);
    let x = r.left + r.width / 2, y = r.top + r.height / 2;
    let L = 0, T = 0, R = innerWidth, B = innerHeight;
    if (sp) { const c = sp.getBoundingClientRect(); L = Math.max(L, c.left); T = Math.max(T, c.top); R = Math.min(R, c.right); B = Math.min(B, c.bottom); }
    if (R - L < 4 || B - T < 4) return false;
    x = Math.min(Math.max(x, L + 2), R - 2); y = Math.min(Math.max(y, T + 2), B - 2);
    const hit = document.elementFromPoint(x, y);
    if (!hit) return false;
    return el === hit || el.contains(hit) || hit.contains(el) || !!(sp && sp.contains(hit));
  }
  function candidatos() {
    return comMemo(() => {
    const base = new Set(document.querySelectorAll(SEL));
    // itens clicáveis sem botão (cards, linhas de lista...) => cursor:pointer, só os mais externos
    document.querySelectorAll(".game-menu.open *, .item-inventory.open *, .inventory.open *, .pokemon-details.open *, .mp-modal.open *, .regions-panel.open *, .pokedex.open *, .pokenet.open *, .type-chart.open *").forEach((e) => {
      if (base.has(e) || e.children.length > 12) return;
      const cursor = (n) => { const m = memo && memo.cur; if (m && m.has(n)) return m.get(n); const c = getComputedStyle(n).cursor; if (m) m.set(n, c); return c; };
      if (cursor(e) !== "pointer") return;
      const pai = e.parentElement;
      if (pai && cursor(pai) === "pointer") return;
      base.add(e);
    });
    return [...base];
    });
  }
  const kbEl = () => document.getElementById("tvk");
  const kbAberto = () => { const k = kbEl(); return !!k && k.classList.contains("open"); };
  const lista = () => comMemo(() => (kbAberto()
    ? [...kbEl().querySelectorAll("button")].filter(valido)
    : candidatos().filter((e) => e.type !== "hidden" && valido(e))));
  // o teclado do jogo digita por eventos de toque (pointerdown/up): simulamos o toque numa tecla
  const toque = (tipo, el) => el.dispatchEvent(new PointerEvent(tipo, { bubbles: true, cancelable: true, pointerId: 7, pointerType: "touch", isPrimary: true }));
  let segurando = null;
  const teclaKb = (sel) => [...kbEl().querySelectorAll(sel)].find(valido);
  const tocar = (el) => { toque("pointerdown", el); toque("pointerup", el); el.click(); };
  const centro = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

  function por(el) {
    if (foco) foco.classList.remove("pad-foco");
    foco = el;
    if (!el) return;
    el.classList.add("pad-foco");
    rolarAte(el);
  }

  // Rola todos os painéis que contêm o item até ele ficar inteiro à vista (com folga),
  // sem deixar a barra fixa de baixo (selecionados/confirmar) cobrir o item.
  function rolarAte(el) {
    const M = 36;
    const ancestrais = [];
    for (let n = el.parentElement; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (/(auto|scroll)/.test(s.overflowY + s.overflowX) && (n.scrollHeight > n.clientHeight + 2 || n.scrollWidth > n.clientWidth + 2)) ancestrais.push(n);
    }
    for (const sp of ancestrais) {
      const c = sp.getBoundingClientRect(), r = el.getBoundingClientRect();
      let topo = Math.max(c.top, 0) + M, base = Math.min(c.bottom, innerHeight) - M;
      const esq = Math.max(c.left, 0) + M, dir = Math.min(c.right, innerWidth) - M;
      // barras fixas/grudadas dentro do painel (ex.: contador de selecionados) cobrem a parte de baixo
      sp.querySelectorAll(".escolha-barra, .raid-escolha-barra, .escolha-acoes").forEach((b) => {
        if (b.contains(el)) return;
        const ps = getComputedStyle(b).position;
        if (ps !== "sticky" && ps !== "fixed") return;
        const br = b.getBoundingClientRect();
        if (br.height > 0 && br.top > (topo + base) / 2) base = Math.min(base, br.top - 12);
      });
      if (r.bottom > base) sp.scrollTop += r.bottom - base;
      const r2 = el.getBoundingClientRect();
      if (r2.top < topo || r2.height > base - topo) sp.scrollTop -= topo - r2.top;
      if (r2.right > dir) sp.scrollLeft += r2.right - dir;
      if (r2.left < esq) sp.scrollLeft -= esq - r2.left;
    }
    try { el.scrollIntoView({ block: "nearest", inline: "nearest" }); } catch (_) {}
  }

  function mover(dir) {
    const todos = lista();
    if (!todos.length) return;
    if (!foco || !todos.includes(foco)) {
      // primeiro foco: o botão mais perto do centro da tela
      const cx = innerWidth / 2, cy = innerHeight / 2;
      todos.sort((a, b) => { const A = centro(a), B = centro(b); return Math.hypot(A.x - cx, A.y - cy) - Math.hypot(B.x - cx, B.y - cy); });
      por(todos[0]); return;
    }
    const c = centro(foco), rf = foco.getBoundingClientRect();
    const horiz = dir === "dir" || dir === "esq";
    let melhor = null, nota = Infinity, melhorR = null, notaR = Infinity;
    for (const el of todos) {
      if (el === foco || foco.contains(el) || el.contains(foco)) continue;
      const p = centro(el), r = el.getBoundingClientRect();
      const dx = p.x - c.x, dy = p.y - c.y;
      let along, perp;
      if (dir === "dir") { along = dx; perp = Math.abs(dy); }
      else if (dir === "esq") { along = -dx; perp = Math.abs(dy); }
      else if (dir === "baixo") { along = dy; perp = Math.abs(dx); }
      else { along = -dy; perp = Math.abs(dx); }
      if (along <= 2) continue;
      // mesma linha (setas esq/dir) ou mesma coluna (cima/baixo): sobreposição no eixo perpendicular
      const ov = horiz ? Math.min(r.bottom, rf.bottom) - Math.max(r.top, rf.top) : Math.min(r.right, rf.right) - Math.max(r.left, rf.left);
      const ref = horiz ? Math.min(r.height, rf.height) : Math.min(r.width, rf.width);
      if (ov > ref * 0.35) { const n = along + perp * 0.3; if (n < notaR) { notaR = n; melhorR = el; } }
      const n = along + perp * 2.2;
      if (n < nota) { nota = n; melhor = el; }
    }
    if (melhorR) melhor = melhorR;
    if (melhor) { por(melhor); return; }
    // nada mais naquela direção: continua rolando o painel (mostra títulos/textos sem botão)
    if (dir === "cima" || dir === "baixo") rolarPainel(foco, dir === "cima" ? -1 : 1);
  }

  function rolarPainel(el, sentido) {
    for (let n = el.parentElement; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (!/(auto|scroll)/.test(s.overflowY) || n.scrollHeight <= n.clientHeight + 2) continue;
      const antes = n.scrollTop;
      n.scrollTop = sentido < 0 ? 0 : antes + Math.max(120, n.clientHeight * 0.6);
      if (n.scrollTop !== antes) return;   // já rolou neste painel; senão tenta o de fora
    }
    window.scrollBy(0, sentido * 160);
  }

  function clicar(el) {
    if (!el) return;
    if (/^(input|textarea)$/i.test(el.tagName) && !/^(button|checkbox|radio|submit)$/i.test(el.type || "")) { el.focus(); return; }
    el.click();
    setTimeout(() => { if (foco && !valido(foco)) por(null); }, 120);
  }

  function voltar() {
    const dlg = document.querySelector(".jd-fundo");
    if (dlg) { (dlg.querySelector(".jd-cancelar") || dlg.querySelector(".jd-ok"))?.click(); return; }
    const alvos = [...document.querySelectorAll(FECHAR)].filter(valido);
    let b = alvos[alvos.length - 1];
    if (!b) {
      b = [...document.querySelectorAll("button")].filter(valido)
        .find((x) => /^\s*(×|✕|x|voltar|cancelar|n[aã]o|fechar|sair)\b/i.test(x.textContent) && !x.closest(".controls"));
    }
    if (b) { b.click(); setTimeout(() => { if (foco && !valido(foco)) por(null); }, 120); return; }
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  }

  // atalhos de batalha: só funcionam se o botão está visível e livre na tela
  const btn = (id) => { const b = document.getElementById(id); return b && valido(b) ? b : null; };
  function batalha(nome) {
    let b = null;
    if (nome === "especial") b = btn("megaButton") || btn("duoButton");
    else if (nome === "trocar") b = btn("changeButton") || btn("attackButton3");
    else if (nome === "defender") b = btn("defendButton");
    else if (nome === "capturar") {
      // Captura fica no painel Honra (🌐). Se a captura está bloqueada (raid/equipe/duelo/treinador) => abre ITENS
      const cap = document.getElementById("captureButton");
      const jogo = document.querySelector(".game");
      let bloq = !!(cap && cap.disabled) || !!jogo?.classList.contains("multiplayer-active");
      try { if (window.treinadorNormal?.semCaptura?.()) bloq = true; } catch (_) {}
      if (!bloq) b = btn("honraButton");
      if (!b) b = btn("potionButton");
      if (!b && bloq) { document.getElementById("menuItems")?.click(); return; } // abre o inventário de itens
    }
    if (b) b.click();
  }

  // ---- Telas de escolha de Pokémon (RAID, DUELO/sala multiplayer, MODO EQUIPE) — só no PC ----
  // Os botões Voltar / Confirmar ficam escondidos no PC (style.css). Teclas:
  //   Enter ou I = confirmar / iniciar     O ou Backspace (⌫) = voltar
  const ehPC = () => { try { return matchMedia("(hover: hover) and (pointer: fine)").matches; } catch (_) { return false; } };
  function telaEscolha() {
    const l = [...document.querySelectorAll(".mp-modal.open")].filter((m) => m.querySelector(".escolha-acoes") && !escondido(m));
    return l.length ? l[l.length - 1] : null;
  }

  // segurar uma seta repete a tecla dezenas de vezes por segundo: no máximo um movimento a cada 90 ms
  let ultimoMov = 0;
  const podeMover = (e) => { const t = performance.now(); if (e.repeat && t - ultimoMov < 90) return false; ultimoMov = t; return true; };
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const t = e.target;
    const digitando = t && /^(input|textarea|select)$/i.test(t.tagName) && !/^(button|checkbox|radio|range)$/i.test(t.type || "");
    const nome = acao(e.key);
    // telas de largada têm prioridade sobre tudo (o teclado pode abrir por trás delas): "toque para começar" e "Pular"
    if (nome) {
      const ini = document.getElementById("audioStart"), pular = document.getElementById("pk-bg");
      const alvo = ini || (nome === "ok" ? pular : null);
      if (alvo) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) alvo.click(); return; }
    }
    if (kbAberto()) {                     // teclado do jogo aberto: o controle conduz o teclado
      if (!nome) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (["cima", "baixo", "esq", "dir"].includes(nome)) { if (podeMover(e)) mover(nome); return; }
      if (nome === "trocar") { const b = teclaKb('[data-a="bs"]'); if (b) tocar(b); return; }       // I = apagar
      if (e.repeat) return;
      if (nome === "especial") { const b = teclaKb('[data-a="shift"]'); if (b) tocar(b); return; }  // U = maiúscula
      if (nome === "voltar") { try { document.activeElement.blur(); } catch (_) {} return; }          // K = fechar teclado
      if (nome === "ok") {
        if (!foco || !valido(foco)) { mover("baixo"); return; }
        segurando = foco; toque("pointerdown", foco);      // segurar J numa letra abre os acentos
      }
      return;
    }
    // Tela de escolha (raid / duelo / equipe) no PC: Enter, I = confirmar · O, ⌫ = voltar
    if (ehPC() && !document.querySelector(".jd-fundo")) {
      const tela = telaEscolha();
      if (tela) {
        const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        const confirmar = k === "Enter" || (k === "i" && !digitando);
        const voltarTela = !digitando && (k === "o" || k === "Backspace");
        if (confirmar || voltarTela) {
          e.preventDefault(); e.stopImmediatePropagation();
          if (e.repeat) return;
          const botoes = [...tela.querySelectorAll(".escolha-acoes button")];
          const b = confirmar ? botoes.find((x) => !x.classList.contains("escolha-voltar")) : botoes.find((x) => x.classList.contains("escolha-voltar"));
          if (b && !b.disabled) b.click();
          return;
        }
      }
    }
    if (!nome) return;
    if (digitando) return;                // campo de texto sem o teclado do jogo: letras seguem normais
    if (document.querySelector(".jd-fundo") && (nome === "ok" || nome === "voltar")) { // diálogo: deixa o foco normal
      e.preventDefault(); e.stopImmediatePropagation();
      const d = document.querySelector(".jd-fundo");
      if (!e.repeat) (nome === "ok" ? d.querySelector(".jd-ok") : (d.querySelector(".jd-cancelar") || d.querySelector(".jd-ok")))?.click();
      return;
    }
    e.preventDefault();
    if (["cima", "baixo", "esq", "dir"].includes(nome)) { if (podeMover(e)) mover(nome); }
    else if (e.repeat) return;
    else if (nome === "ok") { if (!foco || !valido(foco)) mover("baixo"); else clicar(foco); }
    else if (nome === "voltar") voltar();
    else batalha(nome);
  }, true);

  document.addEventListener("keyup", (e) => {
    if (acao(e.key) !== "ok" || !segurando) return;
    const b = segurando; segurando = null;
    e.preventDefault();
    toque("pointerup", b); if (b.isConnected) b.click();
  }, true);

  // mouse/toque também move o foco, pra não ficar desencontrado (ignora os toques simulados)
  document.addEventListener("pointerdown", (e) => { if (e.isTrusted && foco) por(null); }, true);

  // teclado do jogo abriu => foco na tecla do meio; fechou => foco volta pro campo
  const ligarKb = () => {
  const kb0 = kbEl();
  if (kb0) {
    let campoAntes = null, aberto0 = false;
    new MutationObserver(() => {
      const ab = kb0.classList.contains("open");
      if (ab === aberto0) return;
      aberto0 = ab;
      if (ab) {
        campoAntes = document.activeElement;
        let tent = 0;
        const escolher = () => {
          const ks = [...kb0.querySelectorAll("button")].filter(valido);
          if (!ks.length) { if (++tent < 8) setTimeout(escolher, 100); return; }
          const r = kb0.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          ks.sort((a, b) => { const A = centro(a), B = centro(b); return Math.hypot(A.x - cx, A.y - cy) - Math.hypot(B.x - cx, B.y - cy); });
          por(ks[0]);
        };
        setTimeout(escolher, 120);
      } else {
        segurando = null;
        setTimeout(() => { if (campoAntes && campoAntes.isConnected && valido(campoAntes)) por(campoAntes); else por(null); }, 150);
      }
    }).observe(kb0, { attributes: true, attributeFilter: ["class"] });
  }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ligarKb); else ligarKb();
})();
