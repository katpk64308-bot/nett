(function () {
  const TIPOS = ["normal","fire","water","electric","grass","ice","fighting","poison","ground","flying","psychic","bug","rock","ghost","dragon","dark","steel","fairy"];

  function atualizarPulso() {
    if (!document.querySelector(".inventory.open")) return;   // painel fechado: nada para atualizar
    document.querySelectorAll("#inventoryList .inventory-pokemon").forEach((card) => {
      let pontos = 0;
      try { pontos = pontosDe(Number(card.dataset.id)); } catch (_) {}
      card.classList.toggle("pontos-up", pontos > 0);
    });
  }

  const ORDENS = [
    { id: "padrao", rotulo: "Padrão" },
    { id: "nivelDesc", rotulo: "Maior nível" },
    { id: "nivelAsc", rotulo: "Menor nível" }
  ];
  let ordemAtual = "padrao";
  try { const salva = localStorage.getItem("ordemPokemon"); if (ORDENS.some((o) => o.id === salva)) ordemAtual = salva; } catch (_) {}
  const rotuloOrdem = () => (ORDENS.find((o) => o.id === ordemAtual) || ORDENS[0]).rotulo;

  const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const _cacheBusca = new Map();
  function textoBusca(id) {
    let t = _cacheBusca.get(id);
    if (t === undefined) { t = _textoBusca(id); _cacheBusca.set(id, t); }
    return t;
  }
  function _textoBusca(id) {
    let nome = "", num = "", shiny = false;
    try { nome = pegarPokemon(id).replace(/-/g, " "); } catch (_) {}
    try { num = String(especieDe(id)); } catch (_) {}
    try { shiny = ehShiny(id); } catch (_) {}
    return norm(`${nome} #${num} ${num}${shiny ? " shiny" : ""}`);
  }

  function criarFiltro(lista, seletor) {
    let busca = "";
    let soShiny = false;
    const tipos = new Set(), raridades = new Set(), regioes = new Set();
    const REGS = Array.isArray(window.REGIOES_JOGO) ? window.REGIOES_JOGO : [];
    const regiaoDe = (id) => { const e = especieDe(id); const r = REGS.find((x) => x.ids.includes(e)); return r ? r.n : 0; };
    const nomes = typeof NOMES_TIPOS_PT !== "undefined" ? NOMES_TIPOS_PT : {};

    const barra = document.createElement("div");
    barra.className = "filter-bar";
    barra.innerHTML = `
      <div class="filter-top">
        <label class="filter-search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
          <input type="search" class="filter-input" placeholder="Buscar Pokémon pelo nome" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Buscar Pokémon pelo nome">
          <button type="button" class="filter-input-x" aria-label="Limpar busca" hidden>✕</button>
        </label>
        <div class="filter-actions">
          <button type="button" class="filter-toggle">Filtros</button>
          <button type="button" class="filter-sort" title="Mudar a ordem da lista">↕ ${rotuloOrdem()}</button>
          <button type="button" class="filter-collapse" title="Esconde todos os Pokémon da lista (os já escolhidos continuam escolhidos)">Ocultar lista</button>
          <button type="button" class="filter-sortear" title="Sorteia os Pontos de UP de todos os Pokémon que ainda têm onde gastar">🎲 Sortear pontos</button>
        </div>
        <span class="filter-info"></span>
      </div>
      <div class="filter-panel">
        <h4>Tipo <small>(pode escolher vários)</small></h4>
        <div class="filter-chips">${TIPOS.map((t) => `<button type="button" class="filter-chip tipo-badge tipo-${t}" data-tipo="${t}">${iconeTipo(t)} ${nomes[t] || t}</button>`).join("")}</div>
        <h4>Raridade <small>(combina com os outros filtros)</small></h4>
        <div class="filter-chips">${Object.keys(RARIDADES).map((r) => `<button type="button" class="filter-chip filter-rar" data-rar="${r}" style="--rar:${RARIDADES[r].cor}">${RARIDADES[r].icone} ${RARIDADES[r].nome}</button>`).join("")}</div>
        <h4>Especial</h4>
        <div class="filter-chips"><button type="button" class="filter-chip filter-shiny" data-shiny="1">✨ Shiny</button></div>
        ${REGS.length ? `<h4>Região <small>(pode escolher várias)</small></h4>
        <div class="filter-chips">${REGS.map((r) => `<button type="button" class="filter-chip filter-reg" data-reg="${r.n}">${r.rom} · ${r.nome}</button>`).join("")}</div>` : ""}
        <button type="button" class="filter-clear">LIMPAR FILTROS</button>
      </div>`;
    lista.parentNode.insertBefore(barra, lista);
    lista.classList.remove("lista-recolhida");
    const botaoRecolher = barra.querySelector(".filter-collapse");
    barra.querySelector(".filter-sortear").addEventListener("click", () => { if (typeof sortearPontosTodos === "function") sortearPontosTodos(); });
    function recolher(recolhida) {
      lista.classList.toggle("lista-recolhida", recolhida);
      botaoRecolher.textContent = recolhida ? "Mostrar lista" : "Ocultar lista";
      botaoRecolher.classList.toggle("ativo", recolhida);
      if (recolhida) barra.querySelector(".filter-panel").classList.remove("open");
    }

    const ehInv = lista.id === "inventoryList";
    const ativo = () => busca !== "" || soShiny || tipos.size > 0 || raridades.size > 0 || regioes.size > 0;
    const passa = (id) =>
      (!busca || busca.split(" ").every((t) => textoBusca(id).includes(t))) &&
      (!raridades.size || raridades.has(raridadePokemon(id))) &&
      (!soShiny || ehShiny(id)) &&
      (!regioes.size || regioes.has(regiaoDe(id))) &&
      (!tipos.size || tiposPokemon(id).some((t) => tipos.has(t)));

    // ----- Grades de escolha (multiplayer / raid / equipe) -----
    // Todos os cards ficam guardados em memória (lista._todos) e só uma página + os já escolhidos ficam no DOM.
    // Com milhares de botões no DOM, cada toque em filtro recalculava estilo/layout de todos e travava o celular.
    const PAGINA_GRADE = 150;
    let limiteGrade = PAGINA_GRADE;
    const forcados = new Set();   // cards que outro script precisa ter na tela (ex.: carregar um time salvo)
    if (!ehInv) {
      lista._todos = [...lista.querySelectorAll(seletor)];
      lista._todos.forEach((c, i) => { c.dataset.ordemOriginal = i; });
      lista._card = (id) => { const c = lista._todos.find((x) => Number(x.dataset.id) === Number(id)); if (c && !c.isConnected) { forcados.add(c); aplicar(); } return c || null; };
    }
    const botaoMais = document.createElement("button");
    botaoMais.type = "button"; botaoMais.className = "filter-clear"; botaoMais.hidden = true;
    botaoMais.style.cssText = "display:block;margin:10px auto;width:min(320px,90%)";
    if (!ehInv) lista.insertAdjacentElement("afterend", botaoMais);
    botaoMais.addEventListener("click", () => { limiteGrade += PAGINA_GRADE; aplicar(); });

    function aplicar() {
      if (ehInv) return;
      const todos = lista._todos || [];
      const idDe = (c) => Number(c.dataset.id);
      let ordenados = todos;
      if (ordemAtual !== "padrao") {
        const k = new Map();
        todos.forEach((c) => { const id = idDe(c); let nv = 1, f = 0; try { nv = Number(nivelDoPokemon(id)) || 1; } catch (_) {} try { f = ehFavorito(id) ? 1 : 0; } catch (_) {} k.set(c, [f, nv, Number(c.dataset.ordemOriginal)]); });
        const dir = ordemAtual === "nivelDesc" ? -1 : 1;
        ordenados = [...todos].sort((a, b) => { const x = k.get(a), y = k.get(b); return (y[0] - x[0]) || dir * (x[1] - y[1]) || (x[2] - y[2]); });
      }
      const semFiltro = !ativo();
      const passando = semFiltro ? ordenados : ordenados.filter((c) => passa(idDe(c)));
      const mostrar = new Set(passando.slice(0, limiteGrade));
      todos.forEach((c) => { if (c.classList.contains("selected")) mostrar.add(c); });   // escolhidos nunca saem da tela
      forcados.forEach((c) => mostrar.add(c));
      const naTela = ordenados.filter((c) => mostrar.has(c));
      const atuais = lista.children;
      let igual = atuais.length === naTela.length;
      for (let i = 0; igual && i < naTela.length; i++) if (atuais[i] !== naTela[i]) igual = false;
      if (!igual) {
        lista.replaceChildren(...naTela);
        naTela.forEach((c) => { const t = c.querySelector("[data-tipos]"); if (t && !t.dataset.ok) { t.innerHTML = htmlTiposPokemon(Number(t.dataset.tipos)); t.dataset.ok = "1"; } });
      }
      const resto = passando.length - passando.slice(0, limiteGrade).length;
      botaoMais.hidden = resto <= 0;
      botaoMais.textContent = `MOSTRAR MAIS (${resto} restantes)`;
      const info = barra.querySelector(".filter-info");
      info.textContent = passando.length === 0 && !semFiltro ? "Nenhum Pokémon encontrado. Mude a busca ou limpe os filtros." : semFiltro ? `${todos.length} Pokémon` : `${passando.length} de ${todos.length} Pokémon`;
      info.classList.toggle("vazio", !semFiltro && passando.length === 0);
      const botaoOrdem = barra.querySelector(".filter-sort");
      botaoOrdem.textContent = `↕ ${rotuloOrdem()}`;
      botaoOrdem.classList.toggle("ativo", ordemAtual !== "padrao");
      const n = tipos.size + raridades.size + regioes.size + (soShiny ? 1 : 0);
      const botao = barra.querySelector(".filter-toggle");
      botao.textContent = n ? `Filtros (${n})` : "Filtros";
      botao.classList.toggle("ativo", n > 0);
    }

    // ----- Inventário: filtra/ordena os IDs (dados), sem tocar em milhares de elementos do DOM -----
    const _regCache = new Map();
    const regiaoRapida = (id) => { const e = especieDe(id); let r = _regCache.get(e); if (r === undefined) { r = regiaoDe(id); _regCache.set(e, r); } return r; };
    function filtrarIds(ids) {
      const passaId = (id) =>
        (!busca || busca.split(" ").every((t) => textoBusca(id).includes(t))) &&
        (!raridades.size || raridades.has(raridadePokemon(id))) &&
        (!soShiny || ehShiny(id)) &&
        (!regioes.size || regioes.has(regiaoRapida(id))) &&
        (!tipos.size || tiposPokemon(id).some((t) => tipos.has(t)));
      const lista2 = ativo() ? ids.filter(passaId) : ids.slice();
      if (ordemAtual === "padrao") return lista2;
      const k = new Map();
      lista2.forEach((id) => { let nv = 1; try { nv = Number(nivelDoPokemon(id)) || 1; } catch (_) {} let f = 0, n = 0; try { f = ehFavorito(id) ? 1 : 0; } catch (_) {} try { n = ehNovo(id) ? 1 : 0; } catch (_) {} k.set(id, [f, n, nv]); });
      const dir = ordemAtual === "nivelDesc" ? -1 : 1;
      return lista2.sort((a, b) => { const x = k.get(a), y = k.get(b); return (y[0] - x[0]) || (y[1] - x[1]) || dir * (x[2] - y[2]); });
    }
    function mudou() {   // qualquer mudança de busca/filtro/ordem: volta à 1ª página e redesenha só ela
      window.__invLimite = 0;
      atualizarInventario();
      if (tipos.size) {
        const faltam = [...new Set(inventario.map((x) => especieDe(x)))].filter((e) => !TIPOS_POKEMON[e]);
        if (faltam.length) Promise.all(faltam.map((e) => carregarTiposPokemon(e))).then(() => atualizarInventario());
      }
    }
    function depois() {   // atualiza textos/botões depois de cada desenho
      const inf = window.__invInfo || { total: 0, filtrados: 0, mostrados: 0 };
      const info = barra.querySelector(".filter-info");
      info.textContent = ativo() ? (inf.filtrados === 0 ? "Nenhum Pokémon encontrado. Mude a busca ou limpe os filtros." : `${inf.filtrados} de ${inf.total} Pokémon`) : `${inf.total} Pokémon`;
      info.classList.toggle("vazio", ativo() && inf.filtrados === 0);
      const botaoOrdem = barra.querySelector(".filter-sort");
      botaoOrdem.textContent = `↕ ${rotuloOrdem()}`;
      botaoOrdem.classList.toggle("ativo", ordemAtual !== "padrao");
      const n = tipos.size + raridades.size + regioes.size + (soShiny ? 1 : 0);
      const botao = barra.querySelector(".filter-toggle");
      botao.textContent = n ? `Filtros (${n})` : "Filtros";
      botao.classList.toggle("ativo", n > 0);
      atualizarPulso();
    }
    if (ehInv) window.__invFiltrar = filtrarIds;
    const rodar = () => { limiteGrade = PAGINA_GRADE; return ehInv ? mudou() : aplicar(); };
    const rodarTipos = () => { limiteGrade = PAGINA_GRADE; return ehInv ? mudou() : aplicarComTipos(); };

    function aplicarComTipos() {
      aplicar();
      if (!tipos.size) return;
      const ids = (lista._todos || [...lista.querySelectorAll(seletor)]).map((c) => Number(c.dataset.id));
      Promise.all(ids.map((id) => carregarTiposPokemon(id))).then(aplicar);
    }

    const campo = barra.querySelector(".filter-input");
    const botaoX = barra.querySelector(".filter-input-x");
    campo.addEventListener("input", () => {
      busca = norm(campo.value).replace(/\s+/g, " ");
      botaoX.hidden = campo.value === "";
      if (lista.classList.contains("lista-recolhida")) recolher(false);
      rodar();
    });
    campo.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); campo.blur(); } });
    botaoX.addEventListener("click", () => { campo.value = ""; campo.dispatchEvent(new Event("input")); campo.focus(); });

    barra.querySelector(".filter-sort").addEventListener("click", () => {
      const i = ORDENS.findIndex((o) => o.id === ordemAtual);
      ordemAtual = ORDENS[(i + 1) % ORDENS.length].id;
      try { localStorage.setItem("ordemPokemon", ordemAtual); } catch (_) {}
      recolher(false);
      rodar();
    });
    barra.querySelector(".filter-toggle").addEventListener("click", () => barra.querySelector(".filter-panel").classList.toggle("open"));
    botaoRecolher.addEventListener("click", () => recolher(!lista.classList.contains("lista-recolhida")));
    barra.querySelectorAll("[data-tipo]").forEach((b) => b.addEventListener("click", () => {
      const t = b.dataset.tipo;
      if (tipos.has(t)) tipos.delete(t); else tipos.add(t);
      recolher(false);
      b.classList.toggle("on", tipos.has(t));
      rodarTipos();
    }));
    barra.querySelectorAll("[data-rar]").forEach((b) => b.addEventListener("click", () => {
      const r = b.dataset.rar;
      if (raridades.has(r)) raridades.delete(r); else raridades.add(r);
      recolher(false);
      b.classList.toggle("on", raridades.has(r));
      rodar();
    }));
    barra.querySelectorAll("[data-shiny]").forEach((b) => b.addEventListener("click", () => {
      soShiny = !soShiny;
      recolher(false);
      b.classList.toggle("on", soShiny);
      rodar();
    }));
    barra.querySelectorAll("[data-reg]").forEach((b) => b.addEventListener("click", () => {
      const r = Number(b.dataset.reg);
      if (regioes.has(r)) regioes.delete(r); else regioes.add(r);
      recolher(false);
      b.classList.toggle("on", regioes.has(r));
      rodar();
    }));
    barra.querySelector(".filter-clear").addEventListener("click", () => {
      tipos.clear(); raridades.clear(); regioes.clear(); soShiny = false;
      busca = ""; campo.value = ""; botaoX.hidden = true;
      recolher(false);
      barra.querySelectorAll(".on").forEach((b) => b.classList.remove("on"));
      rodar();
    });
    return { barra, aplicar: aplicarComTipos, depois };
  }

  let filtroInventario = null;
  function montarInventario() {
    const lista = document.getElementById("inventoryList");
    if (lista && !filtroInventario) filtroInventario = criarFiltro(lista, ".inventory-pokemon");
  }
  const original = window.atualizarInventario;
  window.atualizarInventario = function (...args) {
    montarInventario();   // o filtro precisa existir ANTES do desenho (ele decide quais Pokémon e em que ordem)
    const r = original.apply(this, args);
    if (r === "pulado") return r;   // painel fechado: nada foi desenhado
    if (filtroInventario) filtroInventario.depois();
    return r;
  };

  window.motivoIndisponivel = function (id) {
    const s = pokemonStats[id] || {};
    const emCampo = id === playerId && !document.querySelector(".game")?.classList.contains("multiplayer-active");
    const vida = emCampo ? Number(playerHealth) : Number(s.health ?? 1);
    const energia = emCampo ? Number(playerEnergy) : Number(s.energy ?? 1);
    if (vida <= 0) return "SEM VIDA";
    if (energia <= 0) return "SEM ENERGIA";
    return "";
  };

  function metaCompacta(id) {
    let r = null, shiny = false;
    try { r = RARIDADES[raridadePokemon(id)]; } catch (_) {}
    try { shiny = ehShiny(id); } catch (_) {}
    return `${r ? `<em class="cm-rar" style="color:${r.cor}">${r.icone} ${r.nome}</em>` : ""}<span class="cm-linha"><b class="inventory-level">LV ${nivelDoPokemon(id)}</b>${shiny ? '<i class="cm-shiny" title="Shiny">✨ 2x</i>' : ""}</span>`;
  }

  // Bandeja com os escolhidos (na ordem em que foram marcados) + número nos cards
  function montarBandeja(grid) {
    const barra = grid.closest(".mp-box")?.querySelector(".escolha-barra");
    const bandeja = barra?.querySelector(".escolha-slots");
    if (!bandeja) return;
    let total = 5;
    try { total = Number(TEAM_SIZE) || 5; } catch (_) {}
    let ordem = [];
    const nomeDe = (id) => { try { return pegarPokemon(id).replace(/-/g, " "); } catch (_) { return "#" + id; } };
    const pintar = () => {
      const marcados = [...grid.querySelectorAll(".mp-choice.selected[data-id]")].map((c) => Number(c.dataset.id));
      ordem = ordem.filter((id) => marcados.includes(id)).concat(marcados.filter((id) => !ordem.includes(id)));
      grid.querySelectorAll(".mp-choice[data-id]").forEach((c) => {
        const i = ordem.indexOf(Number(c.dataset.id));
        if (i >= 0) c.dataset.ordem = i + 1; else delete c.dataset.ordem;
      });
      bandeja.innerHTML = Array.from({ length: total }, (_, i) => {
        const id = ordem[i];
        return id === undefined
          ? '<span class="escolha-slot"></span>'
          : `<button type="button" class="escolha-slot cheio" data-id="${id}" aria-label="Tirar ${nomeDe(id)}"><img src="${spritePng(id)}" alt=""></button>`;
      }).join("");
    };
    bandeja.onclick = (ev) => {
      const b = ev.target.closest("[data-id]");
      if (b) grid.querySelector(`.mp-choice[data-id="${b.dataset.id}"]`)?.click();
    };
    if (grid._bandejaOuvinte) grid.removeEventListener("click", grid._bandejaOuvinte);
    grid._bandejaOuvinte = () => setTimeout(pintar, 0);
    grid.addEventListener("click", grid._bandejaOuvinte);
    pintar();
  }

  window.melhorarEscolha = function (grid) {
    const anterior = grid.previousElementSibling;
    if (anterior && anterior.classList.contains("filter-bar")) anterior.remove();
    const maisAntigo = grid.nextElementSibling; if (maisAntigo && maisAntigo.classList.contains("filter-clear") && maisAntigo.style.width) maisAntigo.remove();
    // Com milhares de cards: bloqueio (sem vida/energia) vale para todos na hora (é barato);
    // cor de raridade + linha de nível/raridade entram nos primeiros cards na hora e nos demais em lotes, em segundo plano.
    const cards = [...grid.querySelectorAll(".mp-choice[data-id]")];
    const enfeitar = (card) => {
      const id = Number(card.dataset.id);
      card.style.setProperty("--rar", corRaridade(id));
      if (card.querySelector(".choice-meta")) return;
      const meta = document.createElement("small");
      meta.className = "choice-meta";
      meta.innerHTML = metaCompacta(id);
      const tiposEl = card.querySelector(".inventory-types");
      if (tiposEl) tiposEl.insertAdjacentElement("afterend", meta); else card.appendChild(meta);
    };
    cards.forEach((card) => {
      const motivo = window.motivoIndisponivel(Number(card.dataset.id));
      if (motivo && !card.querySelector(".choice-bloqueio")) {
        card.disabled = true;
        card.classList.add("indisponivel");
        card.insertAdjacentHTML("beforeend", `<small class="choice-bloqueio">${motivo}</small>`);
      }
    });
    const INICIAL = 150, LOTE = 400;
    cards.slice(0, INICIAL).forEach(enfeitar);
    if (cards.length > INICIAL) {
      const token = (grid._tokenEnfeitar = (grid._tokenEnfeitar || 0) + 1);
      let pos = INICIAL;
      const proximo = () => {
        if (token !== grid._tokenEnfeitar || !grid.isConnected) return;
        cards.slice(pos, pos + LOTE).forEach(enfeitar);
        pos += LOTE;
        if (pos < cards.length) setTimeout(proximo, 30);
      };
      setTimeout(proximo, 30);
    }
    const filtro = criarFiltro(grid, ".mp-choice[data-id]");
    queueMicrotask(() => filtro.aplicar());   // depois que o código que chamou terminar de ligar os cliques em TODOS os botões
    montarBandeja(grid);
  };

  montarInventario();
  setInterval(atualizarPulso, 3000);
  try { window.atualizarInventario(); } catch (_) {}
})();
