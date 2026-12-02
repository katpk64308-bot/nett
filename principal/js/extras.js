/* ===== EXTRAS (teste): DEFENDER, CLIMA/TERRENO ===== 
   Só vale no solo. Para desligar: apague as linhas de extras.js e velocidade-real.js no Jogar.html. */
(function () {
  const multi = () => !!document.querySelector(".game")?.classList.contains("multiplayer-active");
  const tipos = (id) => { try { return tiposPokemon(id) || []; } catch (_) { return []; } };

  // ---------- CLIMA ----------
  // 0 = limpo, 1 = chuva, 2 = sol. Sorteado a cada troca de cenário (tropical favorece chuva/sol).
  window.CLIMA = 0;
  const NOMES = ["", "🌧️ Chuva", "☀️ Sol forte"];
  let cenAnt = null;
  function sortearClima(cen) {
    const trop = cen >= 7, gelo = cen >= 4 && cen <= 6;
    const r = Math.random();
    if (gelo) return r < 0.15 ? 1 : 0;
    if (trop) return r < 0.3 ? 1 : r < 0.6 ? 2 : 0;
    return r < 0.2 ? 1 : r < 0.4 ? 2 : 0;
  }
  const ehGelo = () => { const c = window.cenarioAtual ? cenarioAtual() : 1; return c >= 4 && c <= 6; };
  // terreno de gelo: tipo gelo ganha +30% de velocidade, voador/ voo leve +0; os demais -10%
  window.multVelTerreno = (id) => {
    if (!ehGelo()) return 1;
    const t = tipos(id);
    return t.includes("ice") ? 1.3 : t.includes("flying") ? 1 : 0.9;
  };
  function multClima(id) {
    const t = tipos(id);
    if (window.CLIMA === 1) return t.includes("water") ? 1.25 : t.includes("fire") ? 0.75 : 1;
    if (window.CLIMA === 2) return t.includes("fire") ? 1.25 : t.includes("water") ? 0.75 : 1;
    return 1;
  }

  // ---------- SORTEIO DO CLIMA (sem pílula na tela) ----------
  setInterval(() => {
    if (!window.cenarioAtual) return;
    const c = cenarioAtual();
    if (c !== cenAnt) { cenAnt = c; window.CLIMA = sortearClima(c); }
  }, 400);

  // ---------- DANO: clima + escorregão no gelo ----------
  const fxJ = fxJogadorAtaca, fxI = fxInimigoAtaca;
  fxJogadorAtaca = function (d, m) {
    if (multi()) return fxJ(d, m);
    let extra = "";
    d = Math.floor(d * multClima(playerId));
    if (ehGelo() && !tipos(playerId).includes("ice") && !tipos(playerId).includes("flying") && Math.random() < 0.1) { d = Math.floor(d / 2); extra = " 🧊 Escorregou no gelo!"; }
    const r = fxJ(d, m); r.texto += extra; return r;
  };
  fxInimigoAtaca = function (d, m) {
    if (multi()) return fxI(d, m);
    let extra = "";
    d = Math.floor(d * multClima(enemyId));
    if (ehGelo() && !tipos(enemyId).includes("ice") && !tipos(enemyId).includes("flying") && Math.random() < 0.1) { d = Math.floor(d / 2); extra = " 🧊 O inimigo escorregou!"; }
    const r = fxI(d, m); r.texto += extra; return r;
  };

  // ---------- DEFENDER / DESCANSAR ----------
  let defendendo = false;
  const fdOrig = fatorDefesa;
  fatorDefesa = function () { const f = fdOrig(); if (defendendo) return f * 0.4; return f; };
  const rteOrig2 = resolverTurnoInimigo;
  resolverTurnoInimigo = function (status) { try { return rteOrig2(status); } finally { defendendo = false; } };

  const row = document.querySelector(".action-row");
  const ref = document.getElementById("attackButton2");
  if (row && ref) {
    const b = document.createElement("button");
    b.id = "defendButton"; b.type = "button"; b.textContent = "🛡️ DEFENDER";
    b.title = "Recupera energia e reduz o dano do próximo golpe do inimigo";
    row.insertBefore(b, ref.nextSibling);
    b.addEventListener("click", () => {
      if (multi()) return;
      const status = document.getElementById("statusText");
      if (attacking || playerHealth <= 0 || enemyHealth <= 0) return;
      if (typeof tempoRecuperacao === "function" && tempoRecuperacao(playerId) > 0) { status.textContent = "Este Pokémon não pode lutar agora."; return; }
      attacking = true;
      const epoca = window.batalhaEpoca;
      const ganho = Math.min(playerMaxEnergy - playerEnergy, Math.max(10, Math.floor(playerMaxEnergy * 0.25)));
      playerEnergy += ganho;
      defendendo = true;
      if (typeof passarCooldownsHab === "function") passarCooldownsHab(playerId);
      atualizarVida();
      status.textContent = `🛡️ ${pegarPokemon(playerId)} se defendeu e recuperou ${ganho} de energia! (dano recebido -60%)`;
      setTimeout(() => {
        if (epoca !== window.batalhaEpoca) { defendendo = false; return; }
        resolverTurnoInimigo(status);
        setTimeout(() => { if (epoca === window.batalhaEpoca) attacking = false; }, 1200);
      }, 1300);
    });
  }
})();
