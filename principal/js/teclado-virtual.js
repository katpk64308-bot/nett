(() => {
  // Teclado próprio do jogo para TODOS os campos de texto/número (buscas, login, senha, sala, porta, troca, quantidades...).
  // O teclado nativo do celular nunca abre (campos ficam "readonly"; o teclado do jogo digita por código).
  // Layout baseado no teclado do celular (Samsung PT-BR): letras, símbolos 1/2 e símbolos 2/2.
  // Rápido: as camadas são montadas UMA vez; trocar de camada/Shift só muda classe/texto (nada é recriado).
  const ALVOS = 'textarea, input:not([type]), input[type="text"], input[type="search"], input[type="number"], input[type="tel"], input[type="email"], input[type="url"], input[type="password"]';
  const AUTO_MAIUSCULA = ["cNome", "nNome"];          // nomes de exibição: já começa com letra maiúscula

  // Segurar uma letra abre as variações com acento (como no teclado do celular).
  const ACENTOS = {
    a: "áàâãäåª", e: "éèêë", i: "íìîï", o: "óòôõöº", u: "úùûü", c: "ç", n: "ñ", y: "ýÿ", s: "ß$",
  };
  const LINHAS = {
    abc: [["q","w","e","r","t","y","u","i","o","p"], [".5","a","s","d","f","g","h","j","k","l",".5"], ["shift","z","x","c","v","b","n","m","bs"]],
    s1:  [["+","×","÷","=","/","_","<",">","[","]"], ["!","@","#","$","%","^","&","*","(",")"], ["pg2","-","'",'"',":",";",",","?","bs"]],
    s2:  [["`","~","\\","|","{","}","€","£","¥","₩"], ["°","•","○","●","□","■","♤","♡","◇","♧"], ["pg1","☆","▪","¤","«","»","¡","¿","bs"]],
  };

  const kb = document.createElement("div");
  kb.id = "tvk";
  kb.setAttribute("data-c", "abc");
  document.body.appendChild(kb);
  let campo = null, modo = "txt", camada = "abc", shift = false, caps = false, ultimoShift = 0;
  const letras = [];                                   // botões de letra (só o texto muda com Shift)
  let teclaOk = null, teclaEnter = null, popup = null;

  const travar = (i) => {
    if (i.getAttribute("inputmode") !== "none") i.setAttribute("inputmode", "none");
    if (!i.hasAttribute("readonly")) i.setAttribute("readonly", "");
    if (i.getAttribute("autocomplete") !== "off") i.setAttribute("autocomplete", "off");
  };

  // ---------- montagem (uma vez) ----------
  const el = (tag, cls, pai) => { const d = document.createElement(tag); if (cls) d.className = cls; if (pai) pai.appendChild(d); return d; };
  const botao = (pai, rotulo, acao, cls) => {
    const b = el("button", cls || "", pai);
    b.type = "button"; b.dataset.a = acao; b.textContent = rotulo; b.tabIndex = -1;
    return b;
  };
  const linhaBase = (pai, cb) => {                                 // 5ª linha, igual ao celular: troca | / | espaço | . | Ir
    const r = el("div", "tvr", pai);
    cb(r);
    botao(r, "/", "/");
    botao(r, "PT(BR)", " ", "esp");
    botao(r, ".", ".");
    teclaEnter = botao(r, "Ir", "ir", "w ok");
  };
  const montar = () => {
    // camada numérica (campos number/tel)
    const num = el("div", "cam num", kb);
    const rn = el("div", "tvr", num);
    "1234567890".split("").forEach((c) => botao(rn, c, c));
    botao(rn, "⌫", "bs", "w");
    botao(rn, "OK", "ok", "w ok");

    // camadas de texto
    ["abc", "s1", "s2"].forEach((nome) => {
      const cam = el("div", "cam " + nome, kb);
      const rNum = el("div", "tvr", cam);
      "1234567890".split("").forEach((c) => botao(rNum, c, c));
      LINHAS[nome].forEach((linha) => {
        const r = el("div", "tvr", cam);
        linha.forEach((k) => {
          if (k === ".5") { el("span", "sp", r); return; }
          if (k === "shift") { botao(r, "⇧", "shift", "w sh"); return; }
          if (k === "bs") { botao(r, "⌫", "bs", "w"); return; }
          if (k === "pg2") { botao(r, "1/2", "pg2", "w"); return; }
          if (k === "pg1") { botao(r, "2/2", "pg1", "w"); return; }
          const b = botao(r, k, k);
          if (nome === "abc" && /^[a-z]$/.test(k)) { b.dataset.l = k; letras.push(b); }
        });
      });
      linhaBase(cam, (r) => botao(r, nome === "abc" ? "!#1" : "ABC", nome === "abc" ? "pg1" : "abc", "w"));
    });
    // os botões "Ir" das 3 camadas são o mesmo papel: guardamos todos
    teclaEnter = kb.querySelectorAll('[data-a="ir"]');
    teclaOk = kb.querySelectorAll('[data-a="ok"]');
  };
  montar();

  // ---------- estado visual ----------
  const pintarLetras = () => {
    const up = shift || caps;
    letras.forEach((b) => { b.textContent = up ? b.dataset.l.toUpperCase() : b.dataset.l; });
    kb.querySelectorAll(".sh").forEach((b) => { b.classList.toggle("on", up); b.classList.toggle("caps", caps); b.textContent = caps ? "⇪" : "⇧"; });
  };
  const irParaCamada = (c) => { camada = c; kb.setAttribute("data-c", modo === "num" ? "num" : c); };

  // ---------- edição com cursor ----------
  const maxLen = () => (Number(campo.maxLength) > 0 ? Number(campo.maxLength) : 99999);
  const selecao = () => {
    try { const a = campo.selectionStart, b = campo.selectionEnd; if (a != null && b != null) return [a, b]; } catch (_) {}
    const n = String(campo.value).length; return [n, n];
  };
  const colocar = (v, p) => { campo.value = v; try { campo.setSelectionRange(p, p); } catch (_) {} };
  const disparar = () => campo && campo.dispatchEvent(new Event("input", { bubbles: true }));
  const inserir = (txt) => {
    if (!campo) return;
    const v = String(campo.value), [a, b] = selecao();
    if (v.length - (b - a) + txt.length > maxLen()) return;
    colocar(v.slice(0, a) + txt + v.slice(b), a + txt.length);
    disparar();
    if (shift) { shift = false; pintarLetras(); }     // maiúscula vale para 1 letra (⇪ = fixa)
  };
  const apagar = () => {
    if (!campo) return false;
    const v = String(campo.value), [a, b] = selecao();
    if (a !== b) { colocar(v.slice(0, a) + v.slice(b), a); disparar(); return true; }
    if (a <= 0) return false;
    const n = (a > 1 && /[\uDC00-\uDFFF]/.test(v[a - 1]) && /[\uD800-\uDBFF]/.test(v[a - 2])) ? 2 : 1;
    colocar(v.slice(0, a - n) + v.slice(a), a - n); disparar();
    return true;
  };

  // se o teclado ficar em cima do campo, rola a tela para o campo continuar visível
  const mostrarCampo = () => {
    setTimeout(() => {
      if (!campo) return;
      const r = campo.getBoundingClientRect(), h = kb.offsetHeight;
      if (modo === "num") { if (r.top < h + 12) campo.scrollIntoView({ block: "end" }); }
      else if (r.bottom > innerHeight - h - 8) campo.scrollIntoView({ block: "start" });
    }, 80);
  };
  const fechar = () => { fecharPopup(); kb.className = ""; campo = null; };
  const concluir = () => {
    if (!campo) return;
    campo.dispatchEvent(new Event("change", { bubbles: true }));
    campo.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    const c = campo; fechar(); c.blur();
  };

  // ---------- ações ----------
  const apertar = (a) => {
    if (!campo) return;
    switch (a) {
      case "shift": {
        const agora = Date.now();
        if (caps) { caps = false; shift = false; }
        else if (shift && agora - ultimoShift < 350) { caps = true; }       // toque duplo = CAPS fixo
        else shift = !shift;
        ultimoShift = agora; pintarLetras(); return;
      }
      case "pg1": irParaCamada("s1"); return;
      case "pg2": irParaCamada("s2"); return;
      case "abc": irParaCamada("abc"); return;
      case "bs": apagar(); return;
      case "ok": concluir(); return;
      case "ir": if (campo.tagName === "TEXTAREA") inserir("\n"); else concluir(); return;
      default: inserir((shift || caps) && /^[a-z]$/.test(a) ? a.toUpperCase() : a);   // ⇧/⇪ valem de verdade (antes só mudava o desenho da tecla)
    }
  };

  // ---------- variações com acento (segurar a letra) ----------
  function fecharPopup() { if (popup) { popup.remove(); popup = null; } }
  const abrirPopup = (b) => {
    const base = b.dataset.l; const lista = ACENTOS[base]; if (!lista) return false;
    const up = shift || caps;
    fecharPopup();
    popup = el("div", "tvpop", kb);
    [...lista].forEach((c) => botao(popup, up ? c.toUpperCase() : c, "pop:" + (up ? c.toUpperCase() : c)));
    const rk = b.getBoundingClientRect(), rb = kb.getBoundingClientRect();
    popup.style.left = Math.max(2, Math.min(rk.left - rb.left, rb.width - popup.offsetWidth - 2)) + "px";
    popup.style.bottom = (rb.bottom - rk.top + 4) + "px";
    return true;
  };

  // ---------- toques ----------
  let seg = null;                                        // tecla segurada: { b, t, repete, longo }
  const soltar = () => { if (seg) { clearTimeout(seg.t); clearInterval(seg.rep); seg = null; } };

  kb.addEventListener("pointerdown", (e) => {
    e.preventDefault();                                  // o campo não perde o foco e nada é redimensionado
    const b = e.target.closest("button");
    if (!b) { fecharPopup(); return; }
    const a = b.dataset.a;
    if (a.startsWith("pop:")) { inserir(a.slice(4)); fecharPopup(); return; }
    fecharPopup();
    if (a === "ok" || a === "ir") return;                // agem no "click" (o teclado some, o toque não cai no botão de trás)
    if (seg && seg.b && !seg.longo) apertar(seg.b.dataset.a);   // digitando rápido (dedos sobrepostos): não perde a letra anterior
    soltar();
    if (a === "bs") {                                    // segurar ⌫ apaga repetindo
      apagar();
      seg = { id: e.pointerId, t: setTimeout(() => { seg.rep = setInterval(() => { if (!apagar()) soltar(); }, 55); }, 380) };
      return;
    }
    if (b.dataset.l && ACENTOS[b.dataset.l]) {           // letra com acento: insere ao SOLTAR; segurando abre as variações
      seg = { id: e.pointerId, b, longo: false, t: setTimeout(() => { if (seg) seg.longo = abrirPopup(b); }, 380) };
      return;
    }
    apertar(a);
  });
  const fimToque = (e) => {
    if (!seg || (e && seg.id !== e.pointerId)) return;   // soltou outro dedo
    if (seg.b && !seg.longo) apertar(seg.b.dataset.a);
    soltar();
  };
  kb.addEventListener("pointerup", fimToque);
  kb.addEventListener("pointercancel", (e) => { if (seg && seg.id === e.pointerId) soltar(); });
  kb.addEventListener("click", (e) => {
    e.preventDefault(); e.stopPropagation();
    const b = e.target.closest("button");
    if (b && (b.dataset.a === "ok" || b.dataset.a === "ir")) apertar(b.dataset.a);
  });
  kb.addEventListener("mousedown", (e) => e.preventDefault());
  kb.addEventListener("contextmenu", (e) => e.preventDefault());

  // ---------- abrir / fechar ----------
  document.addEventListener("focusin", (e) => {
    const t = e.target;
    if (!t.matches || !t.matches(ALVOS) || kb.contains(t)) return;
    travar(t);                                            // sem teclado nativo
    campo = t;
    modo = (t.type === "number" || t.type === "tel") ? "num" : "txt";
    shift = AUTO_MAIUSCULA.includes(t.id) && !String(t.value || ""); caps = false;
    kb.className = "open " + modo;
    irParaCamada("abc");
    pintarLetras();
    const ir = t.tagName === "TEXTAREA" ? "↵" : "Ir";
    kb.querySelectorAll('[data-a="ir"]').forEach((b) => { b.textContent = ir; });
    mostrarCampo();
  });
  document.addEventListener("focusout", (e) => {
    if (e.target === campo) setTimeout(() => { if (document.activeElement !== campo) fechar(); }, 120);
  });

  // Marca os campos como "sem teclado nativo" assim que são criados — olhando só os nós NOVOS
  // (antes varria a página inteira a cada mudança de tela, o que deixava o jogo pesado).
  const marcarEm = (n) => {
    if (n.nodeType !== 1) return;
    if (n.matches && n.matches(ALVOS)) travar(n);
    if (n.querySelectorAll) n.querySelectorAll(ALVOS).forEach(travar);
  };
  let fila = [], tm = 0;
  new MutationObserver((muts) => {
    muts.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1 && n !== kb && !kb.contains(n)) fila.push(n); }));
    if (!tm && fila.length) tm = setTimeout(() => { tm = 0; const f = fila; fila = []; f.forEach(marcarEm); }, 120);
  }).observe(document.documentElement, { childList: true, subtree: true });
  // garante antes do foco: o 1º toque num campo já cai sem teclado nativo
  document.addEventListener("pointerdown", (e) => { const t = e.target; if (t && t.matches && t.matches(ALVOS)) travar(t); }, true);
  marcarEm(document.documentElement);
})();
