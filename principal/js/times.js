(() => {
  "use strict";

  const CHAVE = "timesSalvos";
  const VAGAS = 4;

  const tamanho = () => { try { return Number(TEAM_SIZE) || 5; } catch (_) { return 5; } };
  const invAtual = () => { try { return (inventario || []).map(Number); } catch (_) { return []; } };
  const nomeDe = (id) => { try { return pegarPokemon(id).replace(/-/g, " "); } catch (_) { return "#" + id; } };
  const spriteDe = (id) => {
    try { return spritePng(id); } catch (_) {}
    try { return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${especieDe(id)}.png`; } catch (_) { return ""; }
  };

  function ler() {
    let lista = [];
    try { lista = JSON.parse(localStorage.getItem(CHAVE) || "[]"); } catch (_) {}
    if (!Array.isArray(lista)) lista = [];
    const saida = [];
    for (let i = 0; i < VAGAS; i++) {
      const t = lista[i];
      saida.push(t && Array.isArray(t.ids) && t.ids.length ? { ids: t.ids.map(Number).filter((n) => Number.isFinite(n)) } : null);
    }
    return saida;
  }
  function gravar(lista) { try { localStorage.setItem(CHAVE, JSON.stringify(lista)); } catch (_) {} }

  function montarBarra(grid) {
    const pai = grid.parentElement;
    if (!pai) return;
    pai.querySelectorAll(":scope > .times-bar").forEach((el) => el.remove());

    let ordem = [];
    if (grid._timesOuvinte) grid.removeEventListener("click", grid._timesOuvinte);
    grid._timesOuvinte = (ev) => {
      const b = ev.target.closest?.(".mp-choice[data-id]");
      if (!b) return;
      const id = Number(b.dataset.id);
      ordem = ordem.filter((x) => x !== id);
      if (b.classList.contains("selected")) ordem.push(id);
    };
    grid.addEventListener("click", grid._timesOuvinte);
    const selecionados = () => {
      const marcados = [...grid.querySelectorAll(".mp-choice.selected[data-id]")].map((b) => Number(b.dataset.id));
      return ordem.filter((id) => marcados.includes(id)).concat(marcados.filter((id) => !ordem.includes(id)));
    };

    const barra = document.createElement("div");
    barra.className = "times-bar";
    const msg = document.createElement("div");
    msg.className = "times-msg";
    const aviso = (t) => { msg.textContent = t || ""; };

    function aplicar(time) {
      grid.querySelectorAll(".mp-choice.selected[data-id]").forEach((b) => b.click());
      const faltando = [];
      time.ids.forEach((id) => {
        const b = (grid._card ? grid._card(id) : null) || grid.querySelector(`.mp-choice[data-id="${id}"]`);
        if (!b) { faltando.push(`${nomeDe(id)} (não está mais no inventário)`); return; }
        if (b.disabled) { faltando.push(`${nomeDe(id)} (${window.motivoIndisponivel?.(id)?.toLowerCase() || "indisponível"})`); return; }
        b.click();
      });
      const feitos = selecionados().length;
      if (faltando.length) aviso(`⚠️ Time carregado ${feitos}/${tamanho()}. Faltou: ${faltando.join(", ")}. Escolha outro(s) para completar.`);
      else aviso(`✅ Time carregado (${feitos}/${tamanho()}).`);
    }

    function salvarEm(i) {
      const atual = selecionados();
      if (atual.length !== tamanho()) { aviso(`Escolha ${tamanho()} Pokémon primeiro (${atual.length}/${tamanho()}) e toque em salvar.`); return; }
      const gravarTime = () => {
        const lista = ler();
        lista[i] = { ids: atual };
        gravar(lista);
        desenhar();
        aviso(`💾 TIME ${i + 1} salvo!`);
      };
      if (ler()[i]) { jogoConfirmar(`Substituir o TIME ${i + 1} pela seleção atual?`).then((ok) => { if (ok) gravarTime(); }); return; }
      gravarTime();
    }

    function apagar(i) {
      jogoConfirmar(`Apagar o TIME ${i + 1}?`).then((ok) => {
        if (!ok) return;
        const lista = ler();
        lista[i] = null;
        gravar(lista);
        desenhar();
        aviso(`🗑️ TIME ${i + 1} apagado.`);
      });
    }

    function desenhar() {
      const lista = ler();
      const inv = invAtual();
      barra.innerHTML = `<div class="times-title">Times salvos</div><div class="times-slots"></div>`;
      const slots = barra.querySelector(".times-slots");
      lista.forEach((time, i) => {
        const el = document.createElement("div");
        el.className = "times-slot" + (time ? "" : " vazio");
        if (time) {
          const faltam = time.ids.filter((id) => !inv.includes(id)).length;
          const usar = document.createElement("button");
          usar.type = "button";
          usar.className = "times-use";
          usar.innerHTML = `<b>Time ${i + 1}${faltam ? ` ⚠️` : ""}</b><span class="times-sprites">${time.ids.map((id) => `<img src="${spriteDe(id)}" alt="${nomeDe(id)}" loading="lazy">`).join("")}</span>`;
          usar.title = time.ids.map(nomeDe).join(", ");
          usar.addEventListener("click", () => aplicar(time));
          const salvar = document.createElement("button");
          salvar.type = "button"; salvar.className = "times-mini"; salvar.textContent = "Salvar"; salvar.setAttribute("aria-label", `Salvar a seleção atual no time ${i + 1}`); salvar.title = "Salvar a seleção atual neste time";
          salvar.addEventListener("click", () => salvarEm(i));
          const lixo = document.createElement("button");
          lixo.type = "button"; lixo.className = "times-mini"; lixo.textContent = "Apagar"; lixo.setAttribute("aria-label", `Apagar o time ${i + 1}`); lixo.title = "Apagar este time";
          lixo.addEventListener("click", () => apagar(i));
          el.append(usar, salvar, lixo);
        } else {
          const novo = document.createElement("button");
          novo.type = "button";
          novo.className = "times-use";
          novo.innerHTML = `<b>Time ${i + 1}</b><small>Salvar seleção</small>`;
          novo.addEventListener("click", () => salvarEm(i));
          el.append(novo);
        }
        slots.appendChild(el);
      });
      barra.appendChild(msg);
    }

    desenhar();
    const filtro = grid.previousElementSibling;
    (filtro && filtro.classList.contains("filter-bar") ? filtro : grid).insertAdjacentElement("beforebegin", barra);
  }

  const original = window.melhorarEscolha;
  if (typeof original !== "function") { console.warn("times salvos: melhorarEscolha não encontrado"); return; }
  window.melhorarEscolha = function (grid, ...resto) {
    const r = original.call(this, grid, ...resto);
    try { montarBarra(grid); } catch (e) { console.error("times salvos:", e); }
    return r;
  };

  window.timesSalvos = { ler, gravar, VAGAS };
})();
