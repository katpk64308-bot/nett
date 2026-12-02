/* ===== MODO ESTRATÉGIA (teste) =====
   1) INTENÇÃO: o inimigo mostra o que vai fazer no próximo turno.
   2) VELOCIDADE: quem é mais rápido age primeiro; golpes de prioridade furam a fila.
   Só vale no solo/raid solo (duelo e raid em dupla ficam como estavam).
   COMO DESLIGAR: troque as flags abaixo por false, ou apague a linha do <script> estrategia.js no Jogar.html. */
window.ESTRATEGIA = { intencao: true, velocidade: true };
(function () {
  const multi = () => !!document.querySelector(".game")?.classList.contains("multiplayer-active");

  // ---------- VELOCIDADE (valor estimado por tipo + variação fixa por espécie; troque por tabela real quando quiser) ----------
  const VEL_TIPO = { normal: 70, electric: 95, flying: 90, psychic: 85, ghost: 85, dark: 80, fighting: 75, fire: 75, dragon: 75, bug: 70, ice: 70, poison: 70, ground: 65, water: 65, fairy: 65, grass: 65, steel: 55, rock: 50 };
  const VEL_ESP = { 25: 90, 26: 110, 94: 110, 65: 120, 135: 130, 101: 150, 143: 30, 79: 15, 80: 30, 213: 5, 291: 160, 386: 150, 150: 130, 151: 100, 149: 80, 6: 100, 9: 78, 3: 80, 130: 81, 68: 55, 76: 45, 74: 20, 129: 80, 132: 48, 133: 55, 123: 105, 142: 130, 212: 65, 248: 61, 373: 100, 445: 102, 448: 90, 658: 122, 724: 70 };
  function velocidadeDe(id) {
    const esp = especieDe(id);
    if (window.VEL_REAL && window.VEL_REAL[esp]) return Math.round(window.VEL_REAL[esp] * (window.multVelTerreno ? window.multVelTerreno(id) : 1));
    if (VEL_ESP[esp] !== undefined) return VEL_ESP[esp];
    const t = tiposPokemon(id) || ["normal"];
    const base = t.reduce((s, x) => s + (VEL_TIPO[x] || 70), 0) / t.length;
    return Math.round(base + ((esp * 37) % 31) - 15);
  }
  window.velocidadeDe = velocidadeDe;
  const PRIO_RE = /^(Ataque Rápido|Aqua Jato|Soco Rápido|Extremo Veloz|Golpe Surpresa|Bala de Gelo|Soco de Vácuo|Sombra Veloz|Perseguição)/;
  const prioDe = (k) => (k && HABILIDADES[k] && PRIO_RE.test(HABILIDADES[k].nome) ? 1 : 0);
  window.prioridadeDe = prioDe;

  // ---------- INTENÇÃO DO INIMIGO ----------
  const cache = {};
  function chave(n) { return enemyId + "|" + (window.batalhaEpoca || 0) + "|" + n; }
  function sortear(n) {
    const k = chave(n);
    if (cache[k]) return cache[k];
    const it = { usa: false, key: null };
    const pode = n >= 3 && cdInimigo <= 1 && !(efeitosInimigo && efeitosInimigo.atordoado > 0) && enemyEnergy >= 5;
    if (pode && Math.random() < CHANCE_HABILIDADE_INIMIGO) {
      const l = (window.golpesInimigoLista ? golpesInimigoLista() : window.golpesBaseDe ? golpesBaseDe(enemyId) : []).filter((x) => HABILIDADES[x] && HABILIDADES[x].energia <= enemyEnergy);
      if (l.length) {
        const at = l.filter((x) => HABILIDADES[x].fx && (HABILIDADES[x].fx.dano || HABILIDADES[x].fx.fixoForca));
        const lista = at.length && Math.random() < 0.65 ? at : l;
        it.usa = true; it.key = lista[Math.floor(Math.random() * lista.length)];
      }
    }
    cache[k] = it; return it;
  }
  // usado em tentarHabilidadeInimigo (battle.js): decide se usa golpe neste turno
  window.intencaoDecide = function () {
    if (!window.ESTRATEGIA.intencao) return Math.random() < CHANCE_HABILIDADE_INIMIGO;
    return sortear(window.turnosInimigoLuta || 0).usa;
  };
  const escOrig = window.golpesEscolherInimigo;
  window.golpesEscolherInimigo = function () {
    if (window.ESTRATEGIA.intencao && typeof enemyId !== "undefined") {
      const it = cache[chave(window.turnosInimigoLuta || 0)];
      if (it && it.usa && it.key && HABILIDADES[it.key] && HABILIDADES[it.key].energia <= enemyEnergy) { habilidadeInimigo = it.key; return; }
    }
    if (escOrig) escOrig();
  };

  // ---------- AVISO NA TELA (2 pílulas pequenas: o que o inimigo vai fazer | quem age primeiro) ----------
  let box = null, pI = null, pV = null;
  const CORES = { super: "#ef4444", dano: "#f59e0b", resist: "#60a5fa", basico: "#9ca3af", suporte: "#a78bfa", parado: "#6b7280" };
  function pilula() {
    const p = document.createElement("div");
    p.style.cssText = "background:rgba(10,15,30,.78);color:#fff;border-radius:999px;padding:2px 9px;font:600 11px/1.5 system-ui,sans-serif;white-space:nowrap;border-left:4px solid #9ca3af;box-shadow:0 1px 4px rgba(0,0,0,.4)";
    return p;
  }
  function criarBox() {
    const arena = document.querySelector(".arena"); if (!arena) return null;
    box = document.createElement("div"); box.id = "estrategiaAviso";
    box.style.cssText = "position:absolute;top:6px;left:50%;transform:translateX(-50%);z-index:30;pointer-events:none;display:none;gap:6px;align-items:center;justify-content:center;max-width:70%";
    pI = pilula(); pV = pilula(); box.append(pI, pV); arena.appendChild(box); return box;
  }
  function intencao() {
    if (efeitosInimigo && efeitosInimigo.atordoado > 0) return { t: "💤 Perde o turno", c: CORES.parado };
    if (enemyEnergy < 5) return { t: "🔋 Sem energia", c: CORES.parado };
    const it = sortear((window.turnosInimigoLuta || 0) + 1);
    if (!it.usa) return { t: "⚔️ Ataque comum", c: CORES.basico };
    const h = HABILIDADES[it.key], pr = prioDe(it.key) ? " ⚡" : "";
    if (h.fx && (h.fx.dano || h.fx.fixoForca)) {
      const m = h.tipo && typeof multiplicadorTipo === "function" ? multiplicadorTipo(h.tipo, tiposPokemon(playerId)) : 1;
      if (m === 0) return { t: "🚫 " + h.nome + pr, c: CORES.resist };
      if (m > 1) return { t: "💥 " + h.nome + pr, c: CORES.super };
      if (m < 1) return { t: "🛡️ " + h.nome + pr, c: CORES.resist };
      return { t: "⚠️ " + h.nome + pr, c: CORES.dano };
    }
    return { t: "✨ " + h.nome + pr, c: CORES.suporte };
  }
  function velocidade() {
    const vj = velocidadeDe(playerId), ve = velocidadeDe(enemyId);
    return vj >= ve ? { t: "⚡ Você 1º · " + vj + "×" + ve, c: "#22c55e" } : { t: "⏩ Inimigo 1º · " + ve + "×" + vj, c: "#f97316" };
  }
  setInterval(() => {
    if (!box) criarBox();
    if (!box) return;
    const on = (window.ESTRATEGIA.intencao || window.ESTRATEGIA.velocidade) && !multi() && typeof enemyHealth !== "undefined" && enemyHealth > 0 && playerHealth > 0;
    if (!on) { box.style.display = "none"; return; }
    box.style.display = "flex";
    box.classList.toggle("com-raid", !!document.querySelector(".raid-badge.open"));
    if (window.ESTRATEGIA.intencao) { const i = intencao(); if (pI.textContent !== i.t) pI.textContent = i.t; pI.style.borderLeftColor = i.c; pI.style.display = ""; } else pI.style.display = "none";
    if (window.ESTRATEGIA.velocidade) { const v = velocidade(); if (pV.textContent !== v.t) pV.textContent = v.t; pV.style.borderLeftColor = v.c; pV.style.display = ""; } else pV.style.display = "none";
  }, 300);

  // ---------- ORDEM DE AÇÃO ----------
  const rteOrig = resolverTurnoInimigo;
  resolverTurnoInimigo = function (status) {
    if (window.__inimigoJaAgiu) {
      window.__inimigoJaAgiu = false;
      if (tratarVitoria(status)) return;
      atualizarVida(); return;
    }
    return rteOrig(status);
  };
  const BOTOES = { attackButton: -1, attackButton2: 0, skillButton2: 1, skillButton3: 2, skillButton4: 3 };
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("#attackButton,#attackButton2,#skillButton2,#skillButton3,#skillButton4");
    if (!b || window.__velPassou || !window.ESTRATEGIA.velocidade || multi()) return;
    if (b.disabled || attacking || playerHealth <= 0 || enemyHealth <= 0) return;
    if (typeof tempoRecuperacao === "function" && tempoRecuperacao(playerId) > 0) return;
    const slot = BOTOES[b.id];
    let key = null, custo = ENERGIA_ATAQUE_COMUM;
    if (slot >= 0) {
      key = habilidadesEquipadas(playerId)[slot];
      if (!key || !HABILIDADES[key]) return;
      if (window.exclusivasEscolha && HABILIDADES[key].fx && HABILIDADES[key].fx.especial) return;
      if (cooldownHab(playerId, key) > 0) return;
      custo = HABILIDADES[key].energia;
    }
    if (playerEnergy < custo) return; // o próprio jogo vai recusar, sem gastar turno
    const it = cache[chave((window.turnosInimigoLuta || 0) + 1)];
    const pe = it && it.usa ? prioDe(it.key) : 0, pj = prioDe(key);
    const inimigoPrimeiro = pe > pj || (pe === pj && velocidadeDe(enemyId) > velocidadeDe(playerId));
    if (!inimigoPrimeiro) return;
    e.stopImmediatePropagation(); e.preventDefault();
    attacking = true;
    const status = document.getElementById("statusText");
    status.textContent = "⏩ " + pegarPokemon(enemyId).replace(/-/g, " ") + " é mais rápido e age primeiro!";
    setTimeout(() => {
      rteOrig(status);
      setTimeout(() => {
        attacking = false;
        if (playerHealth > 0 && enemyHealth > 0) {
          window.__velPassou = true; window.__inimigoJaAgiu = true;
          setTimeout(() => { window.__inimigoJaAgiu = false; }, 9000);
          b.click();
          window.__velPassou = false;
        }
      }, 1500);
    }, 700);
  }, true);
})();
