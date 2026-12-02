(() => {
  const tela = document.getElementById("typeChart");
  const botaoAbrir = document.getElementById("typeChartButton");
  if (!tela || !botaoAbrir) return;

  const ORDEM = Object.keys(NOMES_TIPOS_PT);
  let indice = 0;

  const el = (id) => document.getElementById(id);

  function chip(tipo, imune) {
    return `<span class="tipo-badge tipo-${tipo}${imune ? " imune" : ""}" title="${imune ? "Imune: sem efeito" : NOMES_TIPOS_PT[tipo]}">${iconeTipo(tipo)} <b>${NOMES_TIPOS_PT[tipo]}</b></span>`;
  }

  function preencher(idLista, tipos, imunes = []) {
    el(idLista).innerHTML = tipos.length
      ? tipos.map((t) => chip(t, imunes.includes(t))).join("")
      : '<em class="tc-vazio">Nenhum</em>';
  }

  function mostrar() {
    const tipo = ORDEM[indice];
    const grande = el("typeChartMain");
    grande.className = `tc-main tipo-${tipo}`;
    grande.innerHTML = iconeTipo(tipo);
    grande.setAttribute("aria-label", NOMES_TIPOS_PT[tipo]);

    const vantagem = ORDEM.filter((t) => VANTAGENS_TIPO[tipo]?.includes(t));
    const imunes = ORDEM.filter((t) => IMUNIDADES_TIPO[tipo]?.includes(t));
    const desvantagem = ORDEM.filter((t) => RESISTENCIAS_TIPO[tipo]?.includes(t) || imunes.includes(t));
    const neutro = ORDEM.filter((t) => !vantagem.includes(t) && !desvantagem.includes(t));

    preencher("typeChartAdvantage", vantagem);
    preencher("typeChartNeutral", neutro);
    preencher("typeChartDisadvantage", desvantagem, imunes);
    el("typeChartCounter").textContent = `${indice + 1} / ${ORDEM.length}`;
  }

  const bloqueada = () => { try { return Boolean(teamMode || emMultiplayer()); } catch (_) { return false; } };

  function abrir() {
    const trancada = bloqueada();
    tela.classList.toggle("tc-bloqueada", trancada);
    el("typeChartLock").hidden = !trancada;
    if (trancada) {
      tela.classList.add("open");
      tela.setAttribute("aria-hidden", "false");
      return;
    }
    try {
      const inicial = tiposPokemon(playerId)[0];
      const pos = ORDEM.indexOf(inicial);
      if (pos >= 0) indice = pos;
    } catch (_) {  }
    mostrar();
    tela.classList.add("open");
    tela.setAttribute("aria-hidden", "false");
  }

  function fechar() {
    tela.classList.remove("open");
    tela.setAttribute("aria-hidden", "true");
  }

  function mover(passo) {
    if (tela.classList.contains("tc-bloqueada")) return;
    indice = (indice + passo + ORDEM.length) % ORDEM.length;
    mostrar();
  }

  botaoAbrir.addEventListener("click", abrir);
  el("closeTypeChart").addEventListener("click", fechar);
  el("openPokenet").addEventListener("click", () => window.abrirPokenet && window.abrirPokenet());
  el("typeChartPrev").addEventListener("click", () => mover(-1));
  el("typeChartNext").addEventListener("click", () => mover(1));
  document.addEventListener("keydown", (e) => {
    if (!tela.classList.contains("open")) return;
    if (e.key === "Escape") fechar();
    else if (e.key === "ArrowRight") mover(1);
    else if (e.key === "ArrowLeft") mover(-1);
  });
})();
