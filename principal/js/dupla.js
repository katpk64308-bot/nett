
const DUPLA_ESPECIES = { 311: 312, 312: 311 };
let duo = null;
const duoEmMp = () => !!document.querySelector(".game")?.classList.contains("multiplayer-active");
const duoNome = (id) => String(pegarPokemon(id)).replace(/-/g, " ");
const duoNomeG = (id) => duoNome(id) + (typeof simboloGenero === "function" ? simboloGenero(id) : "");

function duoStatsDe(k) {
  const s = pokemonStats[k] || {};
  const level = Number(s.level || (typeof pokemonLevels !== "undefined" && pokemonLevels[k]) || 1);
  const maxH = Number(s.maxHealth) > 0 ? Number(s.maxHealth) : calcularVidaMaxima(k, level) + Number(s.healthBonus || 0);
  const maxE = Number(s.maxEnergy) > 0 ? Number(s.maxEnergy) : energiaDoNivel(level);
  const health = Number.isFinite(Number(s.health)) && s.health !== undefined ? Math.min(Number(s.health), maxH) : maxH;
  const energy = Number.isFinite(Number(s.energy)) && s.energy !== undefined ? Math.min(Number(s.energy), maxE) : maxE;
  return { level, maxH, maxE, health, energy };
}

function duoTemOposto() {
  const esp = DUPLA_ESPECIES[especieDe(playerId)];
  if (!esp) return false;
  const fonte = (typeof teamMode !== "undefined" && teamMode) ? teamMembers : inventario;
  return fonte.some((k) => k !== playerId && especieDe(k) === esp);
}

function duoEmRecuperacao(k) {
  try { return JSON.parse(localStorage.getItem("pokemonEmRecuperacao") || "[]").map(Number).includes(Number(k)); } catch (_) { return false; }
}
function duoCandidatos() {
  const esp = DUPLA_ESPECIES[especieDe(playerId)];
  if (!esp) return [];
  const fonte = (typeof teamMode !== "undefined" && teamMode) ? teamMembers : inventario;
  return fonte.filter((k) => k !== playerId && especieDe(k) === esp && duoStatsDe(k).health > 0 && !duoEmRecuperacao(k));
}
function duoEscolherParceiro(candidatos) {
  if (!candidatos.length) return Promise.resolve(null);
  if (candidatos.length === 1) return Promise.resolve(candidatos[0]);
  return new Promise((resolve) => {
    document.getElementById('duoPickModal')?.remove();
    const modal = document.createElement('div');
    modal.id = 'duoPickModal';
    modal.innerHTML = `
      <div class="duo-pick-backdrop"></div>
      <section class="duo-pick-panel" role="dialog" aria-modal="true" aria-labelledby="duoPickTitle">
        <button class="duo-pick-close" type="button" aria-label="Fechar">×</button>
        <h2 id="duoPickTitle">🪬 Escolha seu parceiro</h2>
        <p>Selecione qual Pokémon você quer chamar para a dupla.</p>
        <div class="duo-pick-grid"></div>
      </section>`;
    const style = document.createElement('style');
    style.textContent = `
      #duoPickModal{position:fixed;inset:0;z-index:999999;display:flex;align-items:center;justify-content:center;padding:16px;font-family:inherit}
      #duoPickModal .duo-pick-backdrop{position:absolute;inset:0;background:rgba(3,7,18,.82);backdrop-filter:blur(5px)}
      #duoPickModal .duo-pick-panel{position:relative;width:min(760px,100%);max-height:88vh;overflow:auto;background:#151c2e;color:#f4f6ff;border:1px solid #39445e;border-radius:22px;padding:22px;box-shadow:0 24px 80px #0009}
      #duoPickModal h2{margin:0 38px 8px 0;font-size:1.4rem}#duoPickModal p{margin:0 0 18px;color:#aeb9d2}
      #duoPickModal .duo-pick-close{position:absolute;right:14px;top:12px;border:0;border-radius:12px;width:38px;height:38px;background:#28324a;color:white;font-size:28px;cursor:pointer}
      #duoPickModal .duo-pick-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:12px}
      #duoPickModal .duo-pick-card{background:#202a40;color:#f4f6ff;border:1px solid #39445e;border-radius:16px;padding:14px 10px;cursor:pointer;text-align:center;transition:transform .15s,border-color .15s}
      #duoPickModal .duo-pick-card:hover,#duoPickModal .duo-pick-card:focus{transform:translateY(-3px);border-color:#818cf8;outline:2px solid #818cf8}
      #duoPickModal .duo-pick-card img{display:block;width:96px;height:96px;object-fit:contain;margin:0 auto 8px;image-rendering:pixelated}
      #duoPickModal .duo-pick-name{font-weight:800;text-transform:capitalize;margin-bottom:6px}#duoPickModal .duo-pick-stats{font-size:.88rem;color:#b7c2dc;line-height:1.5}
      #duoPickModal .duo-pick-shiny{display:inline-block;background:#6b4eff;color:white;border-radius:999px;padding:3px 8px;font-size:.75rem;margin-bottom:6px}
      @media(max-width:420px){#duoPickModal{padding:8px}#duoPickModal .duo-pick-panel{padding:16px;border-radius:17px}#duoPickModal .duo-pick-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#duoPickModal .duo-pick-card{padding:10px 6px}#duoPickModal .duo-pick-card img{width:78px;height:78px}}
    `;
    modal.appendChild(style);
    const grid = modal.querySelector('.duo-pick-grid');
    const finish = (value) => { modal.remove(); resolve(value); };
    modal.querySelector('.duo-pick-close').addEventListener('click', () => finish(null));
    modal.querySelector('.duo-pick-backdrop').addEventListener('click', () => finish(null));
    candidatos.forEach((k) => {
      const st = duoStatsDe(k);
      const esp = especieDe(k);
      const shiny = typeof ehShiny === 'function' && ehShiny(k);
      const nome = duoNome(k);
      const card = document.createElement('button');
      card.type = 'button'; card.className = 'duo-pick-card';
      const img = document.createElement('img');
      img.alt = nome;
      img.src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/${shiny ? 'shiny/' : ''}${pastaFemea(k)}${esp}.gif`;
      img.onerror = () => { img.onerror = null; img.src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${shiny ? 'shiny/' : ''}${esp}.png`; };
      const name = document.createElement('div'); name.className = 'duo-pick-name'; name.textContent = shiny ? `✨ ${nome}` : nome;
      const badge = document.createElement('div'); if (shiny) { badge.className = 'duo-pick-shiny'; badge.textContent = '✨ SHINY'; }
      const stats = document.createElement('div'); stats.className = 'duo-pick-stats'; stats.textContent = `Nv. ${st.level} · HP ${st.health}/${st.maxH}`;
      card.append(img); if (shiny) card.append(badge); card.append(name, stats);
      card.addEventListener('click', () => finish(k));
      grid.appendChild(card);
    });
    document.body.appendChild(modal);
    modal.querySelector('.duo-pick-card')?.focus();
  });
}

function duoDividir(total, a, b) {
  total = Math.max(0, Math.min(Math.round(Number(total) || 0), a + b));
  if (total === 0) return [0, 0];
  let x = Math.round(total * a / (a + b));
  if (total >= 2) x = Math.min(total - 1, Math.max(1, x));
  let y = total - x;
  if (x > a) { x = a; y = total - a; }
  if (y > b) { y = b; x = total - b; }
  return [x, y];
}

function duoGuardar() {
  if (!duo) return;
  const [hp, hq] = duoDividir(playerHealth, duo.hp, duo.hq), [ep, eq] = duoDividir(playerEnergy, duo.ep, duo.eq);
  pokemonStats[duo.p] = { ...(pokemonStats[duo.p] || {}), health: hp, maxHealth: duo.hp, energy: ep, maxEnergy: duo.ep };
  const sq = pokemonStats[duo.q] || {};
  pokemonStats[duo.q] = { level: duoStatsDe(duo.q).level, xp: 0, ...sq, health: hq, maxHealth: duo.hq, energy: eq, maxEnergy: duo.eq };
  localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
}

function duoAplicar(q, lider) {
  const Q = duoStatsDe(q);
  duo = { p: playerId, q, hp: playerMaxHealth, hq: Q.maxH, ep: playerMaxEnergy, eq: Q.maxE, lider: playerId };
  playerMaxHealth += Q.maxH; playerHealth += Q.health;
  playerMaxEnergy += Q.maxE; playerEnergy += Q.energy;
  fxDoJogador().dupla = { p: 0, t: 99999 };
  duoDefinirLider(lider === undefined || lider === null ? playerId : lider);
}

function duoDefinirLider(k) {
  if (!duo) return;
  const trocou = duo.lider !== k;
  duo.lider = k;
  const outro = k === duo.p ? duo.q : duo.p;
  const lvl = k === duo.p ? playerLevel : duoStatsDe(k).level;
  playerStrength = calcularForcaNivel(k, lvl);
  const ps = document.getElementById("playerSprite");
  if (ps && (trocou || k !== duo.p)) {
    const esp = especieDe(k);
    ps.onerror = () => { ps.onerror = null; ps.src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/back/${ehShiny(k) ? "shiny/" : ""}${esp}.png`; };
    ps.src = spriteGif(k, true);
    ps.alt = "Sprite de " + duoNome(k);
  }
  duoSprite(outro);
  duoNomes();
}
function duoNomes() {
  if (!duo) return;
  const outro = duo.lider === duo.p ? duo.q : duo.p;
  [duo.lider, outro].forEach((i) => { if (generoDe(i) === null) carregarGenero(i).then(() => duoNomes()); });
  const t = `${duoNomeG(duo.lider)} + ${duoNomeG(outro)}`;
  const a = document.getElementById("playerName"), b = document.getElementById("panelPlayerName");
  if (a) a.textContent = t; if (b) b.textContent = t;
}

function duoLimpar() {
  if (duo && fxJogador[duo.p]) delete fxJogador[duo.p].dupla;
  duo = null;
  duoSprite(null);
}
function duoEncerrar() {
  if (!duo) return;
  const d = duo;
  duoGuardar();
  duo = null;
  if (fxJogador[d.p]) delete fxJogador[d.p].dupla;
  if (playerId === d.p) {
    const [hp] = duoDividir(playerHealth, d.hp, d.hq), [ep] = duoDividir(playerEnergy, d.ep, d.eq);
    playerMaxHealth = d.hp; playerHealth = hp; playerMaxEnergy = d.ep; playerEnergy = ep;
    playerStrength = calcularForcaNivel(playerId, playerLevel);
    if (d.lider !== d.p) mostrarPokemonAgora(playerId, "player");
    else { const n = document.getElementById("playerName"); if (n) n.innerHTML = nomeBatalhaHtml(playerId); }
  }
  duoSprite(null);
  if (typeof atualizarHudEquipe === "function") atualizarHudEquipe();
}

function duoPosicionar() {
  const img = document.getElementById("duoSprite"), ps = document.getElementById("playerSprite");
  if (!img || !ps) return;
  const w = ps.offsetWidth || 120;
  img.style.width = img.style.height = Math.round(w * 0.7) + "px";
  img.style.left = Math.round(ps.offsetLeft + w * 0.55) + "px";
  img.style.top = Math.round(ps.offsetTop + (ps.offsetHeight || w) * 0.28) + "px";
  img.style.right = img.style.bottom = "auto";
}
function duoSprite(pokemonId) {
  let img = document.getElementById("duoSprite");
  if (pokemonId == null) { if (img) img.remove(); return; }
  const esp = especieDe(pokemonId);
  const shiny = typeof ehShiny === "function" && ehShiny(pokemonId);
  const arena = document.querySelector(".arena");
  if (!arena || !document.getElementById("playerSprite")) return;
  if (!img) {
    img = document.createElement("img");
    img.id = "duoSprite"; img.className = "pokemon duo-partner"; img.alt = ""; img.draggable = false;
    arena.appendChild(img);
  }
  if (img.dataset.esp !== String(esp) || img.dataset.shiny !== String(shiny)) {
    img.dataset.esp = String(esp); img.dataset.shiny = String(shiny);
    img.classList.toggle("duo-shiny", !!shiny);
    img.classList.remove("duo-entra", "duo-ataca");
    if (shiny) { img.classList.add("duo-entra"); setTimeout(() => img.classList.remove("duo-entra"), 1000); }
    const prefix = shiny ? "shiny/" : "";
    const png = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/";
    // gif de costas -> png de costas -> png de frente (nunca fica sem sprite)
    img.onerror = () => { img.onerror = () => { img.onerror = null; img.src = `${png}${prefix}${esp}.png`; }; img.src = `${png}back/${prefix}${esp}.png`; };
    img.addEventListener("load", duoPosicionar);
    img.src = `${baseUrl}back/${shiny ? "shiny/" : ""}${pastaFemea(pokemonId)}${esp}.gif`;
  }
  duoPosicionar();
  setTimeout(duoPosicionar, 350); // reposiciona depois que o sprite principal termina de trocar/animar
}
window.duoSprite = duoSprite;

// Segundo Pokémon (Plusle/Minun) de OUTRO jogador: o adversário no duelo e o parceiro na raid
function duoPosicionarOutro(img) {
  const al = document.getElementById(img.dataset.ancora);
  if (!al) return;
  const w = al.offsetWidth || 120, esq = img.dataset.lado === "esq", lado = Math.round(w * 0.7);
  const arenaW = (al.offsetParent && al.offsetParent.clientWidth) || 0;
  let left = al.offsetLeft + (esq ? -w * 0.25 : w * 0.55);
  if (arenaW) left = Math.max(0, Math.min(left, arenaW - lado - 2));
  img.style.width = img.style.height = lado + "px";
  img.style.left = Math.round(left) + "px";
  img.style.top = Math.round(al.offsetTop + (al.offsetHeight || w) * 0.28) + "px";
  img.style.right = img.style.bottom = "auto";
}
function duoSpriteOutro(chave, ancoraId, pokemonId, lado = "esq") {
  const idImg = "duoSprite_" + chave;
  let img = document.getElementById(idImg);
  if (pokemonId == null) { if (img) img.remove(); return; }
  const arena = document.querySelector(".arena");
  if (!arena || !document.getElementById(ancoraId)) return;
  const esp = especieDe(pokemonId), shiny = typeof ehShiny === "function" && ehShiny(pokemonId);
  const novo = !img;
  if (!img) {
    img = document.createElement("img");
    img.id = idImg; img.className = "pokemon duo-partner duo-outro"; img.alt = ""; img.draggable = false;
    arena.appendChild(img);
  }
  img.dataset.ancora = ancoraId; img.dataset.lado = lado; img.dataset.shiny = String(shiny);
  img.classList.toggle("duo-shiny", !!shiny);
  if (img.dataset.esp !== String(esp)) {
    img.dataset.esp = String(esp);
    const prefix = shiny ? "shiny/" : "";
    img.onerror = () => { img.onerror = null; img.src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${prefix}${esp}.png`; };
    img.src = `${baseUrl}${prefix}${pastaFemea(pokemonId)}${esp}.gif`;
    img.addEventListener("load", () => duoPosicionarOutro(img), { once: true });
  }
  img.style.display = "";
  duoPosicionarOutro(img);
  [120, 400, 900].forEach((ms) => setTimeout(() => { if (img.isConnected) duoPosicionarOutro(img); }, ms));
  if (novo) setTimeout(() => duoFaiscas(img, 8), 150);
}
function duoAnimarOutro(chave, classe, alvoEl) {
  const img = document.getElementById("duoSprite_" + chave);
  if (!img) return;
  if (classe === "duo-ataca" && alvoEl) {
    const a = img.getBoundingClientRect(), b = alvoEl.getBoundingClientRect();
    img.style.setProperty("--dx", Math.round((b.left + b.width / 2 - (a.left + a.width / 2)) * 0.55) + "px");
    img.style.setProperty("--dy", Math.round((b.top + b.height / 2 - (a.top + a.height / 2)) * 0.55) + "px");
    setTimeout(() => duoFaiscas(alvoEl, 7), 300);
  }
  img.classList.remove("duo-ataca", "duo-entra", "duo-hit"); void img.offsetWidth; img.classList.add(classe);
  setTimeout(() => img.classList.remove(classe), classe === "duo-ataca" ? 750 : 450);
}
window.duoSpriteOutro = duoSpriteOutro;
window.duoAnimarOutro = duoAnimarOutro;
window.duoPosicionarOutros = () => document.querySelectorAll(".duo-outro").forEach(duoPosicionarOutro);
window.addEventListener("resize", () => window.duoPosicionarOutros());
(function () {
  const es = document.getElementById("enemySprite");
  if (!es || typeof MutationObserver === "undefined") return;
  new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.attributeName !== "class") continue;
      const old = m.oldValue || "";
      if (es.classList.contains("attacking") && !/\battacking\b/.test(old)) duoAnimarOutro("inimigo", "duo-ataca", document.getElementById("playerSprite"));
      if (es.classList.contains("hit") && !/\bhit\b/.test(old)) duoAnimarOutro("inimigo", "duo-hit");
    }
  }).observe(es, { attributes: true, attributeOldValue: true, attributeFilter: ["class"] });
})();
window.addEventListener("resize", () => { if (document.getElementById("duoSprite")) duoPosicionar(); });

function duoFaiscas(el, n = 8) {
  const arena = document.querySelector(".arena");
  if (!arena || !el) return;
  const cx = el.offsetLeft + el.offsetWidth / 2, cy = el.offsetTop + el.offsetHeight / 2;
  for (let i = 0; i < n; i++) {
    const f = document.createElement("span");
    const ang = Math.random() * Math.PI * 2, dist = 40 + Math.random() * 55;
    f.className = "duo-faisca"; f.textContent = "⚡";
    f.style.left = cx + "px"; f.style.top = cy + "px";
    f.style.setProperty("--fx", Math.round(Math.cos(ang) * dist) + "px");
    f.style.setProperty("--fy", Math.round(Math.sin(ang) * dist) + "px");
    arena.appendChild(f);
    setTimeout(() => f.remove(), 900);
  }
}
function duoEntrada() {
  const arena = document.querySelector(".arena"), img = document.getElementById("duoSprite"), ps = document.getElementById("playerSprite");
  const parceiroShiny = !!(img && img.dataset.shiny === "true");
  if (parceiroShiny) {
    if (arena) { const fl = document.createElement("div"); fl.className = "duo-flash"; arena.appendChild(fl); setTimeout(() => fl.remove(), 600); }
    if (ps) { ps.classList.remove("duo-pulso"); void ps.offsetWidth; ps.classList.add("duo-pulso"); setTimeout(() => ps.classList.remove("duo-pulso"), 900); }
    setTimeout(() => { duoFaiscas(img, 12); duoFaiscas(ps, 6); }, 450);
  } else {
    if (img) img.classList.remove("duo-entra", "duo-flash", "duo-pulso", "duo-shiny", "shiny", "sparkle");
    if (ps) ps.classList.remove("duo-pulso");
  }
}
function duoAtaca() {
  const img = document.getElementById("duoSprite"), en = document.getElementById("enemySprite");
  if (!img || !en) return;
  const a = img.getBoundingClientRect(), b = en.getBoundingClientRect();
  img.style.setProperty("--dx", Math.round((b.left + b.width / 2 - (a.left + a.width / 2)) * 0.55) + "px");
  img.style.setProperty("--dy", Math.round((b.top + b.height / 2 - (a.top + a.height / 2)) * 0.55) + "px");
  img.classList.remove("duo-ataca", "duo-entra", "duo-hit"); void img.offsetWidth; img.classList.add("duo-ataca");
  setTimeout(() => duoFaiscas(en, 7), 300);
  setTimeout(() => img.classList.remove("duo-ataca"), 750);
}
function duoLevaDano() {
  const img = document.getElementById("duoSprite");
  if (!img) return;
  img.classList.remove("duo-ataca", "duo-entra", "duo-hit"); void img.offsetWidth; img.classList.add("duo-hit");
  setTimeout(() => img.classList.remove("duo-hit"), 450);
}
(function () {
  const ps = document.getElementById("playerSprite");
  if (!ps || typeof MutationObserver === "undefined") return;
  new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.attributeName !== "class") continue;
      const old = m.oldValue || "";
      if (ps.classList.contains("attacking") && !/\battacking\b/.test(old)) duoAtaca();
      if (ps.classList.contains("hit") && !/\bhit\b/.test(old)) duoLevaDano();
    }
  }).observe(ps, { attributes: true, attributeOldValue: true, attributeFilter: ["class"] });
})();

function duoAtualizarBotao() {
  const b = document.getElementById("duoButton");
  if (!b || duoEmMp()) return;
  const pode = !!DUPLA_ESPECIES[especieDe(playerId)] && duoTemOposto();
  b.style.display = pode ? "block" : "none";
  b.disabled = !!duo;
  b.classList.toggle("duo-ativa", !!duo);
  b.title = duo ? "Dupla ativa!" : "Chamar o oposto (Minun ↔ Plusle) para lutar junto";
}

function duoBotao() {
  if (duoEmMp()) { window.mpAttack?.("dupla"); return; }
  const status = document.getElementById("statusText");
  const alvoEsp = DUPLA_ESPECIES[especieDe(playerId)];
  if (!alvoEsp) return;
  if (attacking || playerHealth <= 0 || enemyHealth <= 0) return;
  if (duo) { status.textContent = "Os dois já estão lutando juntos!"; return; }
  const candidatos = duoCandidatos();
  if (!candidatos.length) {
    const nome = duoNome(alvoEsp), equipe = typeof teamMode !== "undefined" && teamMode;
    status.textContent = !duoTemOposto()
      ? (equipe ? `${nome} precisa estar na sua equipe para ser chamado!` : `Você precisa ter ${nome} para chamar a dupla!`)
      : (((typeof teamMode !== "undefined" && teamMode) ? teamMembers : inventario).some((k) => k !== playerId && especieDe(k) === alvoEsp && duoStatsDe(k).health > 0 && duoEmRecuperacao(k))
        ? `${nome} está na aba Recuperar e não pode ser chamado agora!`
        : `${nome} está sem vida e não pode ser chamado agora!`);
    return;
  }
  duoEscolherParceiro(candidatos).then((q) => {
    if (q === null) return;
    duoChamar(q, playerId);
  });
}

async function duoChamar(q, lider) {
  const status = document.getElementById("statusText");
  if (attacking || playerHealth <= 0 || enemyHealth <= 0 || duo) return;
  attacking = true;
  const attackButton = document.getElementById("attackButton");
  attackButton.disabled = true;
  const nomeP = duoNome(playerId), nomeQ = duoNome(q);
  duoAplicar(q, lider);
  duoEntrada();
  atualizarVida();
  status.textContent = `🪬 ${nomeP} chamou ${nomeQ}! Juntos: 2,5× de dano (1,5× se o inimigo resiste), 2× de defesa (mas 1,5× de dano em golpes super eficazes), vida e energia somadas! Aguarde a resposta do inimigo...`;

  setTimeout(() => resolverTurnoInimigo(status), TEMPO_CONTRA_ATAQUE);
  setTimeout(() => {
    attackButton.disabled = playerHealth <= 0 || enemyHealth <= 0;
    attacking = false;
    if (enemyHealth > 0) status.textContent = "🪬 Dupla formada! Você pode atacar." + (avisoEfeito ? " " + avisoEfeito : "");
    atualizarVida();
  }, TEMPO_FIM_TURNO);
}
document.getElementById("duoButton")?.addEventListener("click", duoBotao);

function duoSubirJunto(q, nivelAntes, status) {
  const n = Number(pokemonStats[playerId]?.level || playerLevel) - nivelAntes;
  const sq = pokemonStats[q] = pokemonStats[q] || {};
  const antes = Number(sq.level || (typeof pokemonLevels !== "undefined" && pokemonLevels[q]) || 1);
  let nivel = antes;
  for (let i = 0; i < n; i++) nivel = darUmNivel(q);
  sq.xp = Number(pokemonStats[playerId]?.xp ?? playerXp ?? 0);
  localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
  localStorage.setItem("pokemonLevels", JSON.stringify(pokemonLevels));
  if (n > 0 && status) status.textContent += ` 🪬 ${duoNome(q)} subiu junto: LV ${antes} → ${nivel}!`;
}

(function () {
  const embrulha = (nome, fn) => { const o = window[nome]; if (typeof o !== "function") return; window[nome] = function (...a) { return fn.call(this, o, ...a); }; };

  embrulha("atualizarVida", function (o, ...a) {
    const r = o.apply(this, a);
    try {
      if (duoEmMp()) { if (duo) duoLimpar(); }
      else {
        if (duo) { duoGuardar(); duoPosicionar(); duoNomes(); if (typeof atualizarHudEquipe === "function") atualizarHudEquipe(); }
        if (!duo) duoSprite(null);
        duoAtualizarBotao();
      }
    } catch (e) {}
    return r;
  });
  embrulha("atualizarInventario", function (o, ...a) { const r = o.apply(this, a); try { duoAtualizarBotao(); } catch (e) {} return r; });
  embrulha("prepararVida", function (o, ...a) { try { duoEncerrar(); } catch (e) {} return o.apply(this, a); });
  embrulha("resetarEfeitosInimigo", function (o, ...a) { try { duoEncerrar(); } catch (e) {} return o.apply(this, a); });
  embrulha("tratarVitoria", function (o, status) {
    let junto = null;
    try {
      const renasce = efeitosInimigo.fx && efeitosInimigo.fx.renascer && efeitosInimigo.fx.renascer.t > 0;
      if (duo && enemyHealth <= 0 && !renasce) {
        const solo = !(typeof teamMode !== "undefined" && teamMode) && !duoEmMp();
        if (solo) junto = { q: duo.q, nivel: playerLevel };
        duoEncerrar();
      }
    } catch (e) {}
    const r = o.call(this, status);
    try { if (junto) duoSubirJunto(junto.q, junto.nivel, status); } catch (e) {}
    return r;
  });
  embrulha("verificarJogadorDerrotado", function (o, status) {
    try { if (duo && playerHealth <= 0) duoEncerrar(); } catch (e) {}
    return o.call(this, status);
  });
})();
duoAtualizarBotao();
