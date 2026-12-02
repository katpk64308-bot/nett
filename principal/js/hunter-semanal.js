import { getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, get, runTransaction } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// ===== Prêmio SEMANAL do Hunter =====
// Toda semana (domingo 23:59, horário de Brasília) o ranking zera. O 1º lugar da semana que acabou ganha:
//   • 16 Pokémon aleatórios (raro / lendário / mítico) → escolhe 4
//   • 15 itens aleatórios
//   • 5 MT aleatórias (💿 único lugar, junto com a loja dos treinadores, onde se ganha MT)
// A hora vem do servidor do Firebase (window.hunterRankSemana, definido em hunter-rank.js), nunca do relógio do aparelho.
// Dados no Firebase:
//   poknet/hunterSemanal/{semana}/{uid}  = { pontos, ultima, nome }            (escrito pelo hunter-rank.js)
//   poknet/hunterSemanalPremio/{semana}  = { vencedor, nome, pts, resgatado }  (criado 1x por transação; resgatado só vira true 1x)
if (getApps().length) {
  const db = getDatabase(getApp());
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safe = (f, p) => { try { return f(); } catch (_) { return p; } };
  const meuId = () => localStorage.getItem("presencaId") || "";
  const lerJSON = (k, p) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? p; } catch (_) { return p; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const CH_FEITAS = "hunterSemanalFeitas"; // semanas já resolvidas neste jogador
  const CH_OFERTA = "hunterSemanalOferta"; // os 16 Pokémon + 15 itens sorteados (ficam fixos até resgatar)

  const QTD_POKES = 16, ESCOLHAS = 4, QTD_ITENS = 15, QTD_MT = 5, SEMANAS_ATRAS = 8;
  const PESOS_RARIDADE = { raro: 55, lendario: 35, mitico: 10 };
  // [item, peso]. "pedra" = uma pedra de evolução aleatória
  const POOL_ITENS = [
    ["pocaoCura1", 10], ["pocaoCura2", 9], ["pocaoCura3", 8], ["pocaoCura4", 5], ["pocaoCura5", 3],
    ["xpPocao1", 9], ["xpPocao2", 6], ["xpPocao3", 3],
    ["pocaoDinheiro1", 8], ["pocaoDinheiro2", 5], ["pocaoDinheiro3", 2],
    ["pocaoEspinho", 4], ["forca3Turnos", 5], ["defesa3Turnos", 5],
    ["amuletoEvolucao", 6], ["pedra", 8], ["balaRara", 2], ["pontoUp", 2]
  ];

  const ponderado = (pares) => {
    let r = Math.random() * pares.reduce((t, p) => t + p[1], 0);
    for (const p of pares) { r -= p[1]; if (r < 0) return p[0]; }
    return pares[pares.length - 1][0];
  };
  const nomePoke = (id) => safe(() => pegarPokemon(id).replace(/-/g, " "), "?");
  const nomeItem = (k) => safe(() => (typeof NOMES_ITENS_CAIXA !== "undefined" && NOMES_ITENS_CAIXA[k]) || nomeItemEvolucao(k), k);

  function gerarOferta(semana) {
    const pokes = [], usados = new Set();
    // 1ª passada: só espécies que o jogador ainda pode receber; 2ª: completa até QTD_POKES com as que já tem 2 (aparecem bloqueadas)
    for (const aceitaCheio of [false, true]) {
      for (let t = 0; pokes.length < QTD_POKES && t < 3000; t++) {
        const esp = sortearPorRaridade({ [ponderado(Object.entries(PESOS_RARIDADE))]: 1 });
        const r = raridadePokemon(esp);
        if (!(r in PESOS_RARIDADE) || usados.has(esp) || esp === 493) continue;
        if (!aceitaCheio && copiasDe(esp) >= MAX_COPIAS) continue;
        usados.add(esp);
        pokes.push({ id: esp, r });
      }
    }
    const its = [];
    for (let i = 0; i < QTD_ITENS; i++) {
      const k = ponderado(POOL_ITENS);
      its.push(k === "pedra" ? CHAVES_PEDRAS[Math.floor(Math.random() * CHAVES_PEDRAS.length)] : k);
    }
    return { v: 2, semana, pokes, itens: its };
  }
  function ofertaDaSemana(semana) {
    const o = lerJSON(CH_OFERTA, null);
    if (o && o.semana === semana && o.v === 2 && Array.isArray(o.pokes) && o.pokes.length) return o;
    const n = gerarOferta(semana);
    gravar(CH_OFERTA, n);
    return n;
  }

  // ---------- estilo ----------
  const css = document.createElement("style");
  css.textContent = `
  .hsem{position:fixed;inset:0;z-index:520;display:none;align-items:center;justify-content:center;background:#000c;padding:8px}
  .hsem.open{display:flex}
  .hsem-box{width:min(560px,100%);max-height:96vh;overflow:auto;padding:14px 12px;border:3px solid #ffd54a;border-radius:16px;background:linear-gradient(145deg,#101b2d,#2a3a55);color:#fff;text-align:center}
  .hsem-box h2{margin:0 0 6px;color:#ffd54a;font-size:19px}
  .hsem-box h3{margin:12px 0 6px;color:#8edcff;font-size:14px}
  .hsem-sub{margin:0 0 10px;font-size:13px;line-height:1.4}
  .hsem-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
  .hsem-poke{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 4px;border:2px solid #ffffff30;border-radius:10px;background:#0b1424;color:#fff;font:inherit;cursor:pointer}
  .hsem-poke img{width:64px;height:64px;object-fit:contain;image-rendering:auto}
  .hsem-poke b{font-size:11px;text-transform:capitalize;line-height:1.1}
  .hsem-poke small{font-size:10px;font-weight:700}
  .hsem-poke.sel{border-color:#ffd54a;background:#3a3210;box-shadow:0 0 10px #ffd54a88}
  .hsem-poke.sel::after{content:"✔";position:absolute;top:2px;right:5px;color:#ffd54a;font-size:14px}
  .hsem-poke:disabled{opacity:.4;cursor:not-allowed}
  .hsem-itens{display:flex;flex-wrap:wrap;gap:4px;justify-content:center}
  .hsem-itens span{padding:3px 7px;border-radius:999px;background:#ffffff1c;font-size:11px}
  .hsem-acoes{display:flex;gap:8px;justify-content:center;margin-top:12px}
  .hsem-acoes button,.hsem-btn{padding:9px 14px;border:0;border-radius:10px;font:inherit;font-weight:800;cursor:pointer;background:#ffd54a;color:#241a00}
  .hsem-acoes button.sec{background:#ffffff26;color:#fff}
  .hsem-acoes button:disabled{opacity:.45;cursor:not-allowed}
  .hsem-msg{min-height:16px;margin-top:8px;font-size:12px;color:#ffb4b4}
  .hsem-res{text-align:left;font-size:13px;line-height:1.5;white-space:pre-wrap}
  .hsem-campeao{margin:6px 0;padding:8px 10px;border-radius:10px;background:#ffd54a22;font-size:13px}
  .hsem-btn{display:block;width:100%;margin:6px 0}
  `;
  document.head.appendChild(css);

  const modal = document.createElement("section");
  modal.id = "hunterSemanalModal";
  modal.className = "hsem";
  document.body.appendChild(modal);
  const fechar = () => modal.classList.remove("open");

  // ---------- entrega ----------
  function darPokemon(esp) {
    const raridade = raridadePokemon(esp);
    if (copiasDe(esp) >= MAX_COPIAS) return `${nomePoke(esp)} — você já tem ${MAX_COPIAS} cópias, não foi entregue`;
    const chave = chaveLivreParaCopia(esp);
    if (chave === null || chave === undefined) return `${nomePoke(esp)} — sem espaço para cópia`;
    const level = typeof sortearNivelCaixa === "function" ? sortearNivelCaixa(raridade) : Math.max(1, Math.floor(maiorLevelDoInventario() * 0.8));
    const vida = calcularVidaMaxima(chave, level), energia = energiaDoNivel(level);
    inventario.push(chave);
    if (typeof habilidadeInicial === "function") habilidadeInicial(chave);
    pokemonLevels[chave] = level;
    pokemonStats[chave] = { health: vida, maxHealth: vida, energy: energia, maxEnergy: energia, level, xp: 0 };
    safe(() => registrarCaptura(chave));
    return `${nomePoke(esp)} (${RARIDADES[raridade].nome}) - Nível ${level}`;
  }
  function entregar(oferta, escolhidas) {
    const linhasItens = {};
    oferta.itens.forEach((k) => { itens[k] = (itens[k] || 0) + 1; linhasItens[k] = (linhasItens[k] || 0) + 1; });
    const linhasPokes = escolhidas.map((i) => darPokemon(oferta.pokes[i].id));
    const mts = typeof window.mtDarRecompensa === "function" ? safe(() => window.mtDarRecompensa(QTD_MT), []) : [];
    safe(() => salvarInventario());
    safe(() => localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats)));
    safe(() => localStorage.setItem("pokemonLevels", JSON.stringify(pokemonLevels)));
    safe(() => atualizarInventario());
    return "⭐ Pokémon:\n" + linhasPokes.map((l) => "• " + l).join("\n") + "\n\n🎁 Itens:\n" + Object.entries(linhasItens).map(([k, n]) => `• ${nomeItem(k)}${n > 1 ? " x" + n : ""}`).join("\n") + (mts.length ? "\n\n💿 MT:\n" + Object.entries(mts.reduce((a, k) => (a[k] = (a[k] || 0) + 1, a), {})).map(([k, n]) => `• MT ${safe(() => window.mtNome(k), k)}${n > 1 ? " x" + n : ""}`).join("\n") : "");
  }

  // ---------- tela do prêmio ----------
  function abrirPremio(semana, pts) {
    const oferta = ofertaDaSemana(semana);
    const escolhidas = new Set();
    const livres = oferta.pokes.filter((p) => copiasDe(p.id) < MAX_COPIAS).length;
    const limite = Math.min(ESCOLHAS, livres);
    const cor = (r) => safe(() => RARIDADES[r].cor, "#fff");
    const rotulo = (r) => safe(() => RARIDADES[r].nome, r);
    modal.innerHTML = `<div class="hsem-box">
      <h2>🏆 CAMPEÃO DO HUNTER!</h2>
      <p class="hsem-sub">Você foi o <b>1º lugar da semana</b>${pts ? ` com <b>${pts}</b> pts` : ""}!<br>Escolha <b>${limite}</b> dos ${oferta.pokes.length} Pokémon. Você também recebe os ${oferta.itens.length} itens abaixo.</p>
      <div class="hsem-grid">${oferta.pokes.map((p, i) => {
        const cheio = copiasDe(p.id) >= MAX_COPIAS;
        return `<button type="button" class="hsem-poke" data-i="${i}" ${cheio ? "disabled" : ""}><img src="${esc(spritePng(p.id))}" alt=""><b>${esc(nomePoke(p.id))}</b><small style="color:${cor(p.r)}">${rotulo(p.r)}${cheio ? " · já tem 2" : ""}</small></button>`;
      }).join("")}</div>
      <h3>🎁 ${oferta.itens.length} itens aleatórios + 💿 ${QTD_MT} MT aleatórias</h3>
      <div class="hsem-itens">${Object.entries(oferta.itens.reduce((a, k) => (a[k] = (a[k] || 0) + 1, a), {})).map(([k, n]) => `<span>${esc(nomeItem(k))}${n > 1 ? " x" + n : ""}</span>`).join("")}</div>
      <div class="hsem-msg" id="hsemMsg"></div>
      <div class="hsem-acoes"><button type="button" id="hsemOk" disabled>RESGATAR (0/${limite})</button><button type="button" id="hsemDepois" class="sec">DEPOIS</button></div>
    </div>`;
    modal.classList.add("open");
    const ok = $("hsemOk"), msg = $("hsemMsg");
    const atualizar = () => { ok.textContent = `RESGATAR (${escolhidas.size}/${limite})`; ok.disabled = escolhidas.size !== limite || limite === 0; };
    modal.querySelectorAll(".hsem-poke").forEach((b) => b.addEventListener("click", () => {
      const i = Number(b.dataset.i);
      if (escolhidas.has(i)) { escolhidas.delete(i); b.classList.remove("sel"); }
      else if (escolhidas.size < limite) { escolhidas.add(i); b.classList.add("sel"); }
      atualizar();
    }));
    $("hsemDepois").addEventListener("click", fechar);
    ok.addEventListener("click", async () => {
      ok.disabled = true; msg.style.color = "#ffd54a"; msg.textContent = "Resgatando...";
      let resgatou = false;
      try {
        // só UMA vez por semana, mesmo com vários aparelhos/abas
        const r = await runTransaction(ref(db, `poknet/hunterSemanalPremio/${semana}/resgatado`), (cur) => (cur ? undefined : true));
        resgatou = r.committed;
      } catch (e) {
        msg.style.color = "#ffb4b4"; msg.textContent = "Sem conexão com o servidor. Tente de novo.";
        ok.disabled = false; return;
      }
      const feitas = lerJSON(CH_FEITAS, {}); feitas[semana] = 1; gravar(CH_FEITAS, feitas);
      try { localStorage.removeItem(CH_OFERTA); } catch (_) {}
      window.hunterSemanalPendente = null;
      if (!resgatou) {
        modal.innerHTML = `<div class="hsem-box"><h2>🏆 PRÊMIO JÁ RESGATADO</h2><p class="hsem-sub">O prêmio desta semana já foi resgatado.</p><div class="hsem-acoes"><button type="button" id="hsemFim">OK</button></div></div>`;
        $("hsemFim").addEventListener("click", fechar); return;
      }
      let texto = "";
      try { texto = entregar(oferta, [...escolhidas]); } catch (e) { console.error("hunter semanal (entrega):", e); texto = "Ocorreu um erro ao entregar parte do prêmio. Avise o administrador."; }
      modal.innerHTML = `<div class="hsem-box"><h2>🎉 PRÊMIO RESGATADO!</h2><div class="hsem-res">${esc(texto)}</div><div class="hsem-acoes"><button type="button" id="hsemFim">OK</button></div></div>`;
      $("hsemFim").addEventListener("click", fechar);
    });
  }

  // ---------- descobre se sou o campeão de alguma semana encerrada ----------
  // A tela do prêmio só abre depois da contagem do sorteio ("quem começa") da Raid: enquanto existir a caixa .raid-draw, espera.
  let esperandoSorteio = false;
  function abrirQuandoLivre(w, pts) {
    if (esperandoSorteio) return;
    esperandoSorteio = true;
    let livres = 0;
    const t = setInterval(() => {
      if (document.querySelector(".raid-draw")) { livres = 0; return; }
      if (++livres < 3) return; // ~2s sem sorteio na tela (a caixa some com atraso de animação)
      clearInterval(t); esperandoSorteio = false;
      if (window.hunterSemanalPendente === w && !modal.classList.contains("open")) abrirPremio(w, pts);
    }, 700);
  }
  let verificando = false, avisado = false;
  async function verificar() {
    if (verificando) return;
    const sem = window.hunterRankSemana?.(), id = meuId();
    if (sem === null || sem === undefined || !id || typeof window.hunterRankVencedor !== "function") return;
    verificando = true;
    try {
      const feitas = lerJSON(CH_FEITAS, {});
      for (let w = Math.max(0, sem - SEMANAS_ATRAS); w < sem; w++) {
        if (feitas[w]) continue;
        const refPremio = ref(db, `poknet/hunterSemanalPremio/${w}`);
        let p = (await get(refPremio)).val();
        if (!p) {
          const v = await window.hunterRankVencedor(w);
          if (!v) { feitas[w] = 1; gravar(CH_FEITAS, feitas); continue; } // ninguém pontuou nessa semana
          const r = await runTransaction(refPremio, (cur) => cur || { vencedor: v.id, nome: v.nome, pts: v.pts, resgatado: false });
          p = r.snapshot.val();
        }
        if (!p || p.vencedor !== id || p.resgatado) { feitas[w] = 1; gravar(CH_FEITAS, feitas); continue; }
        window.hunterSemanalPendente = w;
        window.hunterSemanalPts = p.pts;
        if (!avisado) { avisado = true; abrirQuandoLivre(w, p.pts); }
        return;
      }
      window.hunterSemanalPendente = null;
    } catch (e) {
      console.warn("hunter semanal: não foi possível verificar o prêmio (confira as regras do Firebase para poknet/hunterSemanalPremio):", e && e.message);
    } finally { verificando = false; }
  }
  setTimeout(verificar, 6000);
  setTimeout(verificar, 14000);
  setInterval(verificar, 60000);

  // ---------- bloco dentro do painel do Rank: campeão da semana passada + botão de resgate ----------
  window.hunterSemanalRenderizar = async (el) => {
    if (!el) return;
    const sem = window.hunterRankSemana?.();
    if (sem === null || sem === undefined) return;
    let html = "";
    try {
      const p = (await get(ref(db, `poknet/hunterSemanalPremio/${sem - 1}`))).val();
      if (p && p.nome) html += `<div class="hsem-campeao">👑 Campeão da semana passada: <b>${esc(p.nome)}</b> (${Number(p.pts) || 0} pts)</div>`;
    } catch (_) {}
    if (window.hunterSemanalPendente !== null && window.hunterSemanalPendente !== undefined) html += `<button type="button" id="hsemAbrir" class="hsem-btn">🎁 Resgatar prêmio da semana</button>`;
    el.innerHTML = html;
    el.querySelector("#hsemAbrir")?.addEventListener("click", () => {
      const painel = $("hunterRankPanel"); painel?.classList.remove("open");
      abrirPremio(window.hunterSemanalPendente, window.hunterSemanalPts);
    });
  };
}
