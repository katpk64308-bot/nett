function abrirDetalhes(id) {
      pokemonSelecionado = id;
      const dados = pokemonStats[id] || {
        health: id === playerId ? playerHealth : 100,
        maxHealth: id === playerId ? playerMaxHealth : 100,
        energy: id === playerId ? playerEnergy : ENERGIA_INICIAL,
        maxEnergy: id === playerId ? playerMaxEnergy : ENERGIA_INICIAL,
        level: id === playerId ? playerLevel : 1
      };
      const forca = id === playerId ? playerStrength : calcularForcaNivel(id, Number(dados.level || 1));
      atualizarNomeDetalhes();
      document.getElementById("detailsTypes").innerHTML = htmlTiposPokemon(id);
      carregarTiposPokemon(id).then(() => { document.getElementById("detailsTypes").innerHTML = htmlTiposPokemon(id); });
      document.getElementById("detailsLevel").textContent = `LEVEL ${dados.level}`;
      document.getElementById("detailsStats").innerHTML = `Vida: ${dados.health}/${dados.maxHealth}<br>Energia: ${dados.energy}/${dados.maxEnergy}<br>XP: ${id === playerId ? playerXp : (dados.xp || 0)}/100<br>Level: ${dados.level}`;
      document.getElementById("detailsStats").innerHTML += `<br>📍 Região: ${typeof textoRegiao === "function" ? textoRegiao(id) : "—"}`;
      const elMega = document.getElementById("detailsMega");
      if (elMega) { elMega.textContent = typeof megaTextoDetalhes === "function" ? megaTextoDetalhes(id) : ""; elMega.classList.toggle("tem-mega", /✔/.test(elMega.textContent)); }
      const elMegaCard = document.getElementById("detailsMegaCard");
      window.megaVerReset?.();
      if (elMegaCard) elMegaCard.innerHTML = typeof megaCardsDetalhes === "function" ? megaCardsDetalhes(id) : "";
      document.getElementById("detailsStats").innerHTML += `<br>${textoRecuperacao(id)}`;
      document.getElementById("detailsStats").innerHTML += `<br>🛡️ Defesa especial: ${formatarDefesa(defesaEspecial(id))}${defesaEspecial(id) > 0 ? " (só contra golpes sem vantagem de tipo)" : ""}`;
      document.getElementById("detailsStats").innerHTML += `<br><span id="detailsEvolucao">🔮 Evolução: consultando…</span>`;
      textoEvolucaoDetalhes(id).then((t) => { const el = document.getElementById("detailsEvolucao"); if (el && pokemonSelecionado === id) el.innerHTML = t; });
      { const rec = document.getElementById("detailsRecovery"), tx = textoRecuperacao(id); rec.textContent = tx === "Pronto para usar" ? "" : tx; rec.style.display = tx === "Pronto para usar" ? "none" : ""; }
      document.getElementById("equipButton").disabled = dados.health <= 0 || tempoRecuperacao(id) > 0;
      document.getElementById("equipButton").textContent = dados.health <= 0 ? "INDISPONIVEL" : "EQUIPAR";
      document.getElementById("detailsForca").textContent = `1-${forca}`;
      document.getElementById("detailsEnergia").textContent = dados.maxEnergy;
      document.getElementById("detailsVida").textContent = dados.maxHealth;
      document.getElementById("detailsEsquiva").textContent = `${(id === playerId ? playerEvasion : Number(evasaoPokemon[id] || 0)).toFixed(1).replace(".", ",")}%`;
      document.getElementById("detailsPoints").textContent = pontosDe(id);
      document.getElementById("pokemonDetails").classList.add("open");
      if (typeof atualizarBotaoFavorito === "function") atualizarBotaoFavorito(id);
    }

    function gastarPontoUp(id, n = 1) {
      n = Math.max(1, Math.floor(n) || 1);
      if (!id || pontosDe(id) < n) return null;
      const nivel = Number(pokemonStats[id]?.level || pokemonLevels[id] || 1);
      const s = pokemonStats[id] = pokemonStats[id] || {};
      if (!Number.isFinite(Number(s.maxHealth))) { s.maxHealth = calcularVidaMaxima(id, nivel) + Number(s.healthBonus || 0); }
      if (!Number.isFinite(Number(s.health))) s.health = s.maxHealth;
      if (!Number.isFinite(Number(s.maxEnergy)) || Number(s.maxEnergy) <= 0) s.maxEnergy = energiaDoNivel(nivel);
      if (!Number.isFinite(Number(s.energy))) s.energy = s.maxEnergy;
      s.level = Number(s.level || nivel);
      pokemonPoints[id] = pontosDe(id) - n;
      salvarPontos();
      return s;
    }
    function salvarStatsUp() { localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats)); }

    // Quantos pontos cada clique em um status gasta: escolhido uma vez no seletor do painel ("max" = todos).
    function qtdPontosEscolhida() {
      let v = null; try { v = localStorage.getItem("pontosPorClique"); } catch (_) {}
      if (v === "max") return Infinity;
      return Math.max(1, Math.floor(Number(v)) || 1);
    }
    // Limite de pontos colocados MANUALMENTE em cada status (os pontos automáticos de nível não contam).
    const LIMITE_STAT = { vida: 10000, forca: 10000, energia: 500, esquiva: 400, sorte: 400 };
    const limiteDe = (stat) => LIMITE_STAT[stat] || 10000;
    const LIMITE_MANUAL = 10000;
    function manualUsado(id, stat) {
      const s = pokemonStats[id] || {};
      if (s.manual && Number.isFinite(Number(s.manual[stat]))) return Number(s.manual[stat]);
      // Pokémon antigo (sem contador): estima pelo que já foi investido
      if (stat === "forca") return Math.round(Number(s.forcaBonus || 0) / 5);
      if (stat === "vida") return Math.round(Number(s.healthBonus || 0) / 10);
      if (stat === "energia") return Math.round(Number(s.energiaBonus || 0) / 25);
      if (stat === "esquiva") return Math.round(Number(evasaoPokemon[id] || 0) * 10);
      return 0;
    }
    function pedirQuantidadePontos(id, maxUsar, cfg, aplicar) {
      const stat = cfg.stat;
      const restante = stat ? limiteDe(stat) - manualUsado(id, stat) : Infinity;
      if (id && stat && restante <= 0) {
        const t = document.getElementById("statusText");
        const msg = `${cfg.nome} já chegou ao limite de ${limiteDe(stat)} pontos.`;
        if (t) t.textContent = msg; else alert(msg);
        return;
      }
      const max = Math.floor(Math.min(pontosDe(id), maxUsar, restante));
      if (!id || max <= 0) return;
      const q = Math.min(max, qtdPontosEscolhida());
      if (stat) {
        const s = pokemonStats[id] = pokemonStats[id] || {};
        const m = s.manual = s.manual || {};
        m[stat] = manualUsado(id, stat) + q;
      }
      aplicar(q);
    }
    (function criarSeletorPontos() {
      const lista = document.querySelector(".upgrade-list");
      if (!lista || document.getElementById("qtdPontosBox")) return;
      const box = document.createElement("div");
      box.id = "qtdPontosBox"; box.className = "qtd-pontos";
      box.innerHTML = '<span>Pontos por clique:</span><button type="button" class="qp" data-q="menos">−</button><input id="qtdPontosInput" type="number" min="1" inputmode="none" value="1"><button type="button" class="qp" data-q="mais">+</button><button type="button" class="qp" data-q="max">MÁX</button>';
      lista.appendChild(box);
      const inp = box.querySelector("#qtdPontosInput"), bMax = box.querySelector('[data-q="max"]');
      const salvar = (v) => { try { localStorage.setItem("pontosPorClique", String(v)); } catch (_) {} };
      const mostrar = () => {
        const q = qtdPontosEscolhida();
        bMax.classList.toggle("ativo", q === Infinity);
        if (q !== Infinity) inp.value = q;
      };
      const definir = (n) => { n = Math.max(1, Math.floor(Number(n)) || 1); salvar(n); mostrar(); };
      const atual = () => { const q = qtdPontosEscolhida(); return q === Infinity ? Math.max(1, pontosDe(pokemonSelecionado) || 1) : q; };
      inp.addEventListener("change", () => definir(inp.value));
      inp.addEventListener("input", () => { if (inp.value !== "") definir(inp.value); });
      box.querySelector('[data-q="menos"]').addEventListener("click", () => definir(atual() - 1));
      box.querySelector('[data-q="mais"]').addEventListener("click", () => definir(atual() + 1));
      bMax.addEventListener("click", () => { if (qtdPontosEscolhida() === Infinity) definir(1); else { salvar("max"); mostrar(); } });
      mostrar();
    })();

    document.querySelector('[data-stat="forca"]').addEventListener("click", () => {
      const id = pokemonSelecionado;
      const nivel = Number(pokemonStats[id]?.level || pokemonLevels[id] || 1);
      const forcaAtual = id === playerId ? playerStrength : calcularForcaNivel(id, nivel);
      pedirQuantidadePontos(id, Infinity, { stat: "forca", nome: "Força", porPonto: "+5 de força", antes: forcaAtual, depois: (q) => forcaAtual + 5 * q }, (q) => {
        const s = gastarPontoUp(id, q);
        if (!s) return;
        s.forcaBonus = Number(s.forcaBonus || 0) + 5 * q;
        if (id === playerId) playerStrength += 5 * q;
        salvarStatsUp();
        abrirDetalhes(id);
      });
    });

    // cada ponto de vida vale 10,2 (2% melhor que o ponto de dano); arredondado sobre o total gasto
    function ganhoVida(id, q, apos) { return Math.round(10.2 * apos) - Math.round(10.2 * (apos - q)); }

    document.querySelector('[data-stat="vida"]').addEventListener("click", () => {
      const id = pokemonSelecionado;
      const vidaAtual = id === playerId ? playerMaxHealth : Number(pokemonStats[id]?.maxHealth || 0);
      pedirQuantidadePontos(id, Infinity, { stat: "vida", nome: "Vida", porPonto: "+10,2 de vida (2% mais que o dano)", antes: vidaAtual, depois: (q) => vidaAtual + ganhoVida(id, q, manualUsado(id, "vida") + q) }, (q) => {
        const s = gastarPontoUp(id, q);
        if (!s) return;
        const ganho = ganhoVida(id, q, manualUsado(id, "vida"));
        if (id === playerId) {
          playerHealthBonus += ganho;
          playerMaxHealth += ganho;
          playerHealth += ganho;
          atualizarVida();
        } else {
          s.healthBonus = Number(s.healthBonus || 0) + ganho;
          s.maxHealth = Number(s.maxHealth) + ganho;
          s.health = Number(s.health) + ganho;
        }
        salvarStatsUp();
        abrirDetalhes(id);
      });
    });

    const evasionUpgradeButton = document.querySelectorAll(".upgrade-list button")[3];
    evasionUpgradeButton.innerHTML = 'ESQUIVA (<span id="detailsEsquiva">0,0%</span>) <b>+</b>';
    evasionUpgradeButton.addEventListener("click", () => {
      const id = pokemonSelecionado;
      const atual = id === playerId ? playerEvasion : Number(evasaoPokemon[id] || 0);
      if (!id || pontosDe(id) <= 0 || atual >= 40) return;
      const passos = Math.max(0, Math.round((40 - atual) * 10));
      const fmt = (v) => v.toFixed(1).replace(".", ",") + "%";
      const novaDe = (q) => Math.min(40, Math.round((atual + 0.1 * q) * 10) / 10);
      pedirQuantidadePontos(id, passos, { stat: "esquiva", nome: "Esquiva", porPonto: "+0,1% de esquiva (máx. 40%)", antes: fmt(atual), depois: (q) => fmt(novaDe(q)) }, (q) => {
        const s = gastarPontoUp(id, q);
        if (!s) return;
        const nova = novaDe(q);
        if (id === playerId) playerEvasion = nova;
        evasaoPokemon[id] = nova;
        localStorage.setItem("evasaoPokemon", JSON.stringify(evasaoPokemon));
        salvarStatsUp();
        abrirDetalhes(id);
      });
    });

    const energyUpgradeButton = document.querySelectorAll(".upgrade-list button")[1];
    energyUpgradeButton.innerHTML = 'ENERGIA (<span id="detailsEnergia">50</span>) <b>+</b>';
    energyUpgradeButton.addEventListener("click", () => {
      const id = pokemonSelecionado;
      const energiaAtual = id === playerId ? playerMaxEnergy : Number(pokemonStats[id]?.maxEnergy || 0);
      pedirQuantidadePontos(id, Infinity, { stat: "energia", nome: "Energia", porPonto: "+25 de energia", antes: energiaAtual, depois: (q) => energiaAtual + 25 * q }, (q) => {
        const s = gastarPontoUp(id, q);
        if (!s) return;
        const ganho = 25 * q;
        s.energiaBonus = Number(s.energiaBonus || 0) + ganho;
        if (id === playerId) {
          playerMaxEnergy += ganho;
          playerEnergy += ganho;
          atualizarVida();
        } else {
          s.maxEnergy = Number(s.maxEnergy) + ganho;
          s.energy = Number(s.energy) + ganho;
        }
        salvarStatsUp();
        abrirDetalhes(id);
      });
    });

// ===== SORTEAR PONTOS: distribui os Pontos de UP livres de todos os Pokémon que ainda têm onde gastar =====
// Mesmas regras do gasto manual (limites por status, +5 dano, +10,2 vida, +25 energia, +0,1 esquiva/sorte).
// Cada ponto cai ao acaso (chances iguais) entre os status que ainda não chegaram no limite.
function sortearPontosDe(id) {
  const ordem = ["vida", "forca", "energia", "esquiva", "sorte"];
  const gastaveis = Math.floor(pontosDe(id));
  if (gastaveis <= 0) return 0;
  const usado = {}, sobra = {};
  ordem.forEach((k) => {
    let u = manualUsado(id, k);
    if (k === "sorte") u = Math.max(u, Math.round(Number((pokemonStats[id] || {}).sorte || 0) * 10));
    usado[k] = u; sobra[k] = Math.max(0, LIMITE_STAT[k] - u);
  });
  const q = { vida: 0, forca: 0, energia: 0, esquiva: 0, sorte: 0 };
  let livres = ordem.filter((k) => sobra[k] > 0), restam = gastaveis;
  while (restam > 0 && livres.length) {
    const k = livres[Math.floor(Math.random() * livres.length)];
    q[k]++; sobra[k]--; restam--;
    if (sobra[k] <= 0) livres = livres.filter((x) => x !== k);
  }
  let total = 0;
  ordem.forEach((k) => {
    const n = q[k]; if (n <= 0) return;
    const s = gastarPontoUp(id, n); if (!s) return;
    total += n;
    s.manual = s.manual || {};
    s.manual[k] = usado[k] + n;
    if (k === "forca") {
      s.forcaBonus = Number(s.forcaBonus || 0) + 5 * n;
      if (id === playerId) playerStrength += 5 * n;
    } else if (k === "vida") {
      const apos = usado[k] + n;
      const ganho = Math.round(10.2 * apos) - Math.round(10.2 * (apos - n));
      if (id === playerId) { playerHealthBonus += ganho; playerMaxHealth += ganho; playerHealth += ganho; }
      else { s.healthBonus = Number(s.healthBonus || 0) + ganho; s.maxHealth = Number(s.maxHealth) + ganho; s.health = Number(s.health) + ganho; }
    } else if (k === "energia") {
      const ganho = 25 * n;
      s.energiaBonus = Number(s.energiaBonus || 0) + ganho;
      if (id === playerId) { playerMaxEnergy += ganho; playerEnergy += ganho; }
      else { s.maxEnergy = Number(s.maxEnergy) + ganho; s.energy = Number(s.energy) + ganho; }
    } else if (k === "esquiva") {
      const atual = id === playerId ? playerEvasion : Number(evasaoPokemon[id] || 0);
      const nova = Math.min(40, Math.round((atual + 0.1 * n) * 10) / 10);
      if (id === playerId) playerEvasion = nova;
      evasaoPokemon[id] = nova;
    } else if (k === "sorte") {
      const atual = Number(s.sorte || 0);
      s.sorte = Math.min(40, Math.round((atual + 0.1 * n) * 10) / 10);
    }
  });
  return total;
}
async function sortearPontosTodos() {
  const lista = [...new Set(inventario)].filter((id) => Math.floor(pontosDe(id)) > 0);
  if (!lista.length) { alert("Nenhum Pokémon tem pontos de UP para gastar."); return; }
  const soma = lista.reduce((t, id) => t + Math.floor(pontosDe(id)), 0);
  const ok = await (typeof window.jogoConfirmar === "function" ? window.jogoConfirmar(`Sortear ${soma} ponto(s) de UP de ${lista.length} Pokémon entre os status que ainda não chegaram no limite?\n\nIsso não pode ser desfeito.`) : Promise.resolve(false));
  if (!ok) return;
  let gastos = 0, pokes = 0, viraramItem = 0;
  lista.forEach((id) => {
    const g = sortearPontosDe(id);
    if (g > 0) { gastos += g; pokes++; }
    if (typeof window.converterPontosMaxados === "function") viraramItem += window.converterPontosMaxados(id) || 0;
  });
  salvarStatsUp();
  try { localStorage.setItem("evasaoPokemon", JSON.stringify(evasaoPokemon)); } catch (_) {}
  try { atualizarVida(); } catch (_) {}
  try { atualizarInventario(); } catch (_) {}
  alert(`🎲 ${gastos} ponto(s) sorteados em ${pokes} Pokémon.` + (viraramItem ? `\n🥏 ${viraramItem} ponto(s) de quem já estava no máximo viraram item.` : ""));
}
window.sortearPontosTodos = sortearPontosTodos;

async function textoEvolucaoDetalhes(id) {
  const tem = (k) => Number((typeof itens !== "undefined" && itens[k]) || 0);
  const itensNec = [];
  try {
    if (typeof proximaEvolucao === "function" && await proximaEvolucao(id)) itensNec.push("amuletoEvolucao");
    if (typeof pedrasDaEspecie === "function") pedrasDaEspecie(id).forEach((k) => itensNec.push(k));
  } catch (e) {  }
  if (!itensNec.length) return "🔮 Evolução: não tem próxima evolução";
  return `🔮 Para evoluir: ${itensNec.map((k) => `${nomeItemEvolucao(k)} (você tem ${tem(k)})`).join(" ou ")} · só no modo solo`;
}


/* ===== ABA STATUS (pentágono por Pokémon) ===== */
(function criarAbaStatus() {
  const lista = document.querySelector(".upgrade-list");
  if (!lista || document.getElementById("statusPanel")) return;
  const velhos = Array.from(lista.querySelectorAll(":scope > button:not(#skillsButton)")); // HABILIDADES continua visível
  velhos.forEach((b) => b.classList.add("up-oculto"));
  const abrir = document.createElement("button");
  abrir.type = "button"; abrir.id = "openStatus"; abrir.className = "open-status";
  abrir.innerHTML = '<svg class="os-mini" viewBox="0 0 100 100" aria-hidden="true"></svg><div class="os-txt"><strong>📊 STATUS</strong><em>Toque para ver e distribuir os pontos</em></div><div class="os-seta">›</div>';
  lista.appendChild(abrir);

  const NS = "http://www.w3.org/2000/svg";
  const painel = document.createElement("section");
  painel.id = "statusPanel"; painel.className = "status-panel";
  painel.innerHTML = `
    <button id="closeStatus" type="button" aria-label="Fechar">×</button>
    <header class="status-topo">
      <h2 id="statusNome">Status</h2>
      <div class="status-pontos">Pontos de UP <span id="statusPontos">0</span></div>
    </header>
    <div class="status-corpo">
      <div class="status-radar"><svg id="statusPenta" viewBox="0 0 300 262" xmlns="${NS}"></svg></div>
      <div class="status-baixo">
        <div id="statusQtdSlot"></div>
        <div class="status-botoes">
          <button type="button" data-st="vida"><i>❤️</i><span class="sb-nome">Vida</span><span class="sb-val"></span><b>+</b></button>
          <button type="button" data-st="forca"><i>⚔️</i><span class="sb-nome">Dano</span><span class="sb-val"></span><b>+</b></button>
          <button type="button" data-st="energia"><i>⚡</i><span class="sb-nome">Energia</span><span class="sb-val"></span><b>+</b></button>
          <button type="button" data-st="esquiva"><i>🧠</i><span class="sb-nome">Q.I</span><span class="sb-val"></span><b>+</b></button>
          <button type="button" data-st="sorte"><i>🍀</i><span class="sb-nome">Sorte</span><span class="sb-val"></span><b>+</b></button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(painel);
  painel.querySelector("#statusQtdSlot").appendChild(document.getElementById("qtdPontosBox"));

  const POR_PONTO = { vida: "+10,2 vida", forca: "+5 dano", energia: "+25 energia", esquiva: "+0,1% esquiva", sorte: "+0,1 sorte" };
  const COR = { vida: "#45d477", forca: "#ff9f43", energia: "#39b9ff", esquiva: "#be7cff", sorte: "#ffd54a" };
  const ORDEM = [["vida", "Vida"], ["forca", "Dano"], ["energia", "Energia"], ["esquiva", "Q.I"], ["sorte", "Sorte"]];
  const fmtSorte = (v) => Number(v || 0).toFixed(1).replace(".", ",");

  window.sorteDe = (id) => Number((pokemonStats[id] || {}).sorte || 0);

  // Pokémon com TODOS os status no máximo: os Pontos de UP que sobraram viram o item "Ponto de UP" (🥏) na mochila.
  function converterPontosMaxados(id) {
    try {
      if (!id) return 0;
      const pts = Math.floor(pontosDe(id));
      if (pts <= 0) return 0;
      const cheio = Object.keys(LIMITE_STAT).every((k) => {
        let u = manualUsado(id, k);
        if (k === "sorte") u = Math.max(u, Math.round(Number((pokemonStats[id] || {}).sorte || 0) * 10));
        return u >= LIMITE_STAT[k];
      });
      if (!cheio) return 0;
      itens.pontoUp = (Number(itens.pontoUp) || 0) + pts;
      pokemonPoints[id] = 0;
      salvarPontos();
      localStorage.setItem("itensJogador", JSON.stringify(itens));
      const t = document.getElementById("statusText");
      if (t) t.textContent = `🥏 Status no máximo! ${pts} Ponto(s) de UP viraram item na mochila.`;
      return pts;
    } catch (_) { return 0; }
  }
  window.converterPontosMaxados = converterPontosMaxados;

  function desenhar() {
    const id = pokemonSelecionado; if (!id) return;
    converterPontosMaxados(id);
    const svg = document.getElementById("statusPenta");
    const cx = 150, cy = 128, R = 88;
    const ang = (i) => (-90 + i * 72) * Math.PI / 180;
    const xy = (i, r) => [cx + r * Math.cos(ang(i)), cy + r * Math.sin(ang(i))];
    const pt = (i, r) => xy(i, r).map((v) => v.toFixed(1)).join(",");
    const usados = ORDEM.map(([k]) => manualUsado(id, k));
    // cada ponta vai até o MÁXIMO do próprio status
    const MAXPTS = LIMITE_STAT;
    const raios = usados.map((u, i) => R * Math.max(0.05, Math.min(1, u / MAXPTS[ORDEM[i][0]])));
    let h = `<defs>
      <linearGradient id="spFill" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3ee08f" stop-opacity=".55"/><stop offset="1" stop-color="#1b8f6a" stop-opacity=".25"/></linearGradient>
      <radialGradient id="spBg" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#1c3050" stop-opacity=".55"/><stop offset="1" stop-color="#0b1220" stop-opacity="0"/></radialGradient>
      <filter id="spGlow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>`;
    h += `<circle cx="${cx}" cy="${cy}" r="${R + 16}" fill="url(#spBg)"/>`;
    [0.2, 0.4, 0.6, 0.8, 1].forEach((k, n) => { h += `<polygon points="${[0,1,2,3,4].map((i) => pt(i, R * k)).join(" ")}" fill="${n === 4 ? "#0d1626aa" : "none"}" stroke="${n === 4 ? "#6f8cb8" : "#34496b"}" stroke-width="${n === 4 ? 1.6 : 1}" stroke-dasharray="${n === 4 ? "" : "3 4"}"/>`; });
    [0,1,2,3,4].forEach((i) => { const [x, y] = xy(i, R); h += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#34496b" stroke-width="1"/>`; });
    h += `<polygon points="${raios.map((r, i) => pt(i, r)).join(" ")}" fill="url(#spFill)" stroke="#2fe08f" stroke-width="3" stroke-linejoin="round" filter="url(#spGlow)"/>`;
    raios.forEach((r, i) => { const [x, y] = xy(i, r); h += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.3" fill="${COR[ORDEM[i][0]]}" stroke="#fff" stroke-width="0.4"/>`; });
    ORDEM.forEach(([k, nome], i) => {
      const [x, y] = xy(i, R + 13);
      const lado = Math.cos(ang(i));
      const anc = Math.abs(lado) < 0.2 ? "middle" : (lado > 0 ? "start" : "end");
      const dx = anc === "start" ? 4 : anc === "end" ? -4 : 0;
      const dy = i === 0 ? -16 : (i >= 3 ? 12 : 0);
      const extra = k === "esquiva" ? ` · ${(id === playerId ? playerEvasion : Number(evasaoPokemon[id] || 0)).toFixed(1).replace(".", ",")}%` : k === "sorte" ? ` · ${fmtSorte(sorteDe(id))}%` : "";
      h += `<text x="${(x + dx).toFixed(1)}" y="${(y + dy).toFixed(1)}" text-anchor="${anc}" font-size="13" font-weight="800" fill="${COR[k]}">${nome}</text>`;
      h += `<text x="${(x + dx).toFixed(1)}" y="${(y + dy + 14).toFixed(1)}" text-anchor="${anc}" font-size="11" fill="#dbe7ff">${usados[i]} pts${extra}</text>`;
    });
    svg.innerHTML = h;
    document.getElementById("statusNome").textContent = (document.getElementById("detailsName")?.textContent || "Status") + " · STATUS";
    document.getElementById("statusPontos").textContent = pontosDe(id);
    painel.querySelectorAll(".status-botoes button").forEach((b) => {
      const k = b.dataset.st, u = k === "sorte" ? Math.round(sorteDe(id) * 10) : usados[ORDEM.findIndex((o) => o[0] === k)];
      b.querySelector(".sb-val").textContent = `${u}/${MAXPTS[k]}`;
      b.style.setProperty("--p", Math.min(100, (u / MAXPTS[k]) * 100) + "%");
    });
  }
  window.statusDesenhar = desenhar;

  abrir.addEventListener("click", () => { painel.classList.add("open"); desenhar(); });
  painel.querySelector("#closeStatus").addEventListener("click", () => painel.classList.remove("open"));

  // reaproveita a lógica dos botões antigos (limites, quantidade, salvamento)
  const antigo = { forca: velhos[0], energia: velhos[1], vida: velhos[2], esquiva: velhos[3] };
  const antesAbrir = window.abrirDetalhes;
  painel.querySelectorAll(".status-botoes button").forEach((b) => b.addEventListener("click", () => {
    const k = b.dataset.st;
    if (k === "sorte") return gastarSorte();
    antigo[k]?.click();
  }));

  function gastarSorte() {
    const id = pokemonSelecionado;
    if (!id || pontosDe(id) <= 0) return;
    const atual = sorteDe(id);
    if (atual >= 40) return;
    const passos = Math.max(0, Math.round((40 - atual) * 10));
    const novaDe = (q) => Math.min(40, Math.round((atual + 0.1 * q) * 10) / 10);
    pedirQuantidadePontos(id, passos, { stat: "sorte", nome: "Sorte", porPonto: POR_PONTO.sorte + " (máx. 40)", antes: fmtSorte(atual), depois: (q) => fmtSorte(novaDe(q)) }, (q) => {
      const s = gastarPontoUp(id, q); if (!s) return;
      s.sorte = novaDe(q);
      salvarStatsUp();
      abrirDetalhes(id);
    });
  }

  // redesenha sempre que os detalhes são reabertos (depois de gastar pontos)
  const orig = abrirDetalhes;
  function mini(id) {
    const svg = abrir.querySelector(".os-mini"); if (!svg || !id) return;
    const c = 50, R = 40, a = (i) => (-90 + i * 72) * Math.PI / 180;
    const P = (i, r) => (c + r * Math.cos(a(i))).toFixed(1) + "," + (c + r * Math.sin(a(i))).toFixed(1);
    const rs = ORDEM.map(([k], i) => R * Math.max(0.06, Math.min(1, manualUsado(id, k) / LIMITE_STAT[k])));
    let h = [0.5, 1].map((k) => `<polygon points="${[0,1,2,3,4].map((i) => P(i, R * k)).join(" ")}" fill="none" stroke="#4e668c" stroke-width="1"/>`).join("");
    h += `<polygon points="${rs.map((r, i) => P(i, r)).join(" ")}" fill="#2fe08f55" stroke="#2fe08f" stroke-width="2.2" stroke-linejoin="round"/>`;
    h += rs.map((r, i) => { const [x, y] = P(i, r).split(","); return `<circle cx="${x}" cy="${y}" r="0.8" fill="${COR[ORDEM[i][0]]}"/>`; }).join("");
    svg.innerHTML = h;
  }
  abrirDetalhes = function (id) { orig(id); mini(id); if (painel.classList.contains("open")) desenhar(); };
})();
