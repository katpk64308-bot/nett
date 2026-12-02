(function () {
  const css = document.createElement("style");
  css.textContent = `
  .jd-fundo { position: fixed; inset: 0; z-index: 2147483000; display: flex; align-items: center; justify-content: center; padding: 12px; background: rgba(2, 6, 14, .72); }
  .jd-caixa { box-sizing: border-box; width: min(420px, 100%); max-height: 92vh; overflow-y: auto; padding: 14px 16px 12px; border: 2px solid #79d9ff88; border-radius: 16px; background: linear-gradient(#16233d, #0d1628); color: #eaf2ff; box-shadow: 0 10px 40px #000c; font-family: inherit; }
  .jd-texto { margin: 0 0 12px; font-size: 15px; line-height: 1.4; font-weight: 700; white-space: pre-line; overflow-wrap: anywhere; }
  .jd-botoes { display: flex; justify-content: flex-end; gap: 8px; }
  .jd-botoes button { min-width: 92px; min-height: 40px; padding: 8px 16px; border: 0; border-radius: 10px; font-size: 14px; font-weight: 900; color: #fff; cursor: pointer; box-shadow: 0 3px 0 #0006; }
  .jd-ok { background: linear-gradient(#3b82f6, #2563eb); }
  .jd-cancelar { background: linear-gradient(#4b5563, #374151); }
  .jd-botoes button:active { transform: translateY(2px); box-shadow: 0 1px 0 #0006; }`;
  document.head.appendChild(css);

  const fila = [];
  let aberto = false;
  const raiz = () => { const f = document.fullscreenElement || document.webkitFullscreenElement; return f && f !== document.documentElement && f !== document.body ? f : document.body; };

  function proximo() {
    if (aberto || !fila.length) return;
    aberto = true;
    const { texto, confirmar, fim } = fila.shift();
    const fundo = document.createElement("div");
    fundo.className = "jd-fundo";
    fundo.setAttribute("role", "alertdialog");
    fundo.setAttribute("aria-modal", "true");
    const caixa = document.createElement("div");
    caixa.className = "jd-caixa";
    const p = document.createElement("p");
    p.className = "jd-texto";
    p.textContent = texto;
    const botoes = document.createElement("div");
    botoes.className = "jd-botoes";
    const fechar = (resp) => { document.removeEventListener("keydown", tecla, true); fundo.remove(); aberto = false; try { fim(resp); } finally { proximo(); } };
    const tecla = (e) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fechar(false); }
      else if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); fechar(true); }
    };
    if (confirmar) {
      const c = document.createElement("button");
      c.type = "button"; c.className = "jd-cancelar"; c.textContent = "Cancelar";
      c.addEventListener("click", () => fechar(false));
      botoes.appendChild(c);
    }
    const ok = document.createElement("button");
    ok.type = "button"; ok.className = "jd-ok"; ok.textContent = "OK";
    ok.addEventListener("click", () => fechar(true));
    botoes.appendChild(ok);
    caixa.append(p, botoes);
    fundo.appendChild(caixa);
    raiz().appendChild(fundo);
    document.addEventListener("keydown", tecla, true);
    ok.focus({ preventScroll: true });
  }

  function mostrar(texto, confirmar) {
    return new Promise((resolve) => {
      const iniciar = () => { fila.push({ texto: String(texto ?? ""), confirmar, fim: resolve }); proximo(); };
      if (document.body) iniciar(); else document.addEventListener("DOMContentLoaded", iniciar, { once: true });
    });
  }

  window.jogoAviso = (texto) => mostrar(texto, false);
  window.jogoConfirmar = (texto) => mostrar(texto, true);
  window.alert = (texto) => { mostrar(texto, false); };
  window.confirm = (texto) => { console.warn("confirm() síncrono foi desativado (tira o jogo da tela cheia). Use jogoConfirmar().", texto); return false; };
})();
