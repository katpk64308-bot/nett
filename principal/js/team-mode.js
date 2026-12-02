let teamMode = false;
let teamMembers = [];
let teamEnemies = [];
let teamEnemyIndex = 0;
let teamEnemyLevels = [];
let ultimoAtaqueRemoto = 0;
const TURNOS_RECARGA_TROCA = 5;
let teamSwapCd = 0;
const TEAM_SIZE = 5;
function htmlTipoIcones(id, comNome = false) {
  return tiposPokemon(id).map((tipo) => { const nome = NOMES_TIPOS_PT[tipo] || tipo; return `<span class="tipo-ico tipo-${tipo}" title="${nome}"><i class="tipo-emoji">${iconeTipo(tipo)}</i>${comNome ? `<b>${nome}</b>` : ""}</span>`; }).join("");
}
function preencherReservas(itens) {
  for (let n = 0; n < TEAM_SIZE - 1; n++) {
    const el = document.getElementById(`teamNext${n + 1}`);
    if (!el) continue;
    const it = itens[n];
    el.classList.toggle("empty", !it);
    el.classList.toggle("dead", !!(it && it.derrotado));
    if (!it) { el.innerHTML = ""; el.removeAttribute("title"); continue; }
    el.style.setProperty("--rar", typeof corRaridade === "function" ? corRaridade(it.id) : "#888");
    el.title = pegarPokemon(it.id).replace(/-/g, " ");
    el.innerHTML = `<span class="mini-types">${htmlTipoIcones(it.id)}</span><img class="mini-poke" src="${spritePng(it.k ?? it.id, undefined, it.rgb)}" alt="${el.title}">`;
  }
}
const teamHud = document.createElement("section");
teamHud.className = "team-hud";
teamHud.innerHTML = `<div class="team-active-card"><div><strong id="teamActiveName">Pokémon</strong><small id="teamActiveType">Tipo</small></div><b id="teamActiveLevel">LEVEL 1</b><label>VIDA <span id="teamActiveHealth">0/0</span></label><div class="team-meter life"><i id="teamActiveHealthBar"></i></div><label>ENERGIA <span id="teamActiveEnergy">0/0</span></label><div class="team-meter energy"><i id="teamActiveEnergyBar"></i></div></div><div class="team-next"><div id="teamNext1" class="team-mini"></div><div id="teamNext2" class="team-mini"></div><div id="teamNext3" class="team-mini"></div><div id="teamNext4" class="team-mini"></div></div><div class="team-roster"><div class="team-roster-head"><span id="teamRosterName">Pokémon</span><b id="teamRosterLevel">LEVEL 1</b></div><div class="team-roster-stats"><span id="teamRosterXp">XP: 0/100</span><span id="teamRosterEnergy">ENERGIA: 0/0</span><span id="teamRosterType">TIPO</span></div><div id="teamRosterGrid"></div></div></section>`;
document.querySelector(".game").appendChild(teamHud);
teamHud.querySelector(".team-active-card > div").insertAdjacentHTML("beforeend", '<small id="teamActiveInfo"></small>');
teamHud.querySelector(".team-roster").insertAdjacentHTML("beforeend", `<button id="teamCloseSelection" type="button">SAIR</button>`);
function htmlCartaoTroca(m) {
  const pct = (v, max) => Math.max(0, Math.min(100, max ? v / max * 100 : 0));
  const vida = pct(m.health, m.maxHealth), energia = pct(m.energy, m.maxEnergy);
  const classes = ["team-roster-pokemon", m.ativo ? "active" : "", m.health <= 0 ? "dead" : "", vida < 25 ? "low" : ""].filter(Boolean).join(" ");
  const vidaTxt = `${Math.max(0, m.health)}/${m.maxHealth}`;
  return `<button class="${classes}" ${m.attr} style="--rar:${corRaridade(m.id)}" title="${m.nome}"><span class="trp-top"><img class="trp-sprite" src="${spriteGif(m.k ?? m.id, false, undefined, m.rgb)}" alt="${m.nome}"><span class="trp-id"><strong class="trp-name">${m.nome}</strong><b class="trp-level">LEVEL ${m.level}</b></span></span><span class="trp-stat life"><span class="trp-label">VIDA<em>${vidaTxt}</em></span><span class="trp-track"><i style="width:${vida}%"></i></span></span><span class="trp-stat energy"><span class="trp-label">ENERGIA<em>${m.energy}/${m.maxEnergy}</em></span><span class="trp-track"><i style="width:${energia}%"></i></span></span><span class="trp-types">${htmlTiposPokemon(m.id)}</span></button>`;
}
function atualizarHudEquipe() {
  document.querySelector(".game")?.classList.toggle("team-solo", teamMode && !document.querySelector(".game").classList.contains("multiplayer-active"));
  if (document.querySelector(".game")?.classList.contains("multiplayer-active")) { window.mpHud?.(); return; }
  if (!teamMode || !playerId) return;
  const nome = (id) => pegarPokemon(id).replace(/-/g, " ");
  const tipos = (id) => textoTiposPokemon(id);
  document.getElementById("teamActiveName").textContent = nome(enemyId);
  document.getElementById("teamActiveType").innerHTML = htmlTipoIcones(enemyId, true);
  document.getElementById("teamActiveLevel").textContent = `LEVEL ${enemyLevel}`;
  document.getElementById("teamActiveHealth").textContent = `${enemyHealth}/${enemyMaxHealth}`;
  document.getElementById("teamActiveEnergy").textContent = `${enemyEnergy}/${enemyMaxEnergy}`;
  document.getElementById("teamActiveHealthBar").style.width = `${enemyMaxHealth ? enemyHealth / enemyMaxHealth * 100 : 0}%`;
  document.getElementById("teamActiveEnergyBar").style.width = `${enemyMaxEnergy ? enemyEnergy / enemyMaxEnergy * 100 : 0}%`;
  preencherReservas(teamEnemies.map((id, i) => ({ id, rgb: false, especie: especieDe(id), derrotado: i < teamEnemyIndex })).filter((_, i) => i !== teamEnemyIndex));
  const vivosJogador = teamMembers.filter((id) => id === playerId ? playerHealth > 0 : Number(pokemonStats[id]?.health ?? 1) > 0).length;
  const icones = typeof iconesEfeitos === "function" ? iconesEfeitos("enemy") : "";
  document.getElementById("enemyTrainerName").textContent = "Treinador";
  window.inimigoRadarCard?.(window.inimigoStatusAtual?.()?.pts || null);
  document.getElementById("teamActiveInfo").textContent = `Treinador • Vivos: ${(teamEnemies.length || TEAM_SIZE) - teamEnemyIndex}/${teamEnemies.length || TEAM_SIZE}` + icones;
  document.getElementById("enemyInfo").textContent = `Nível ${enemyLevel} • Vivos: ${(teamEnemies.length || TEAM_SIZE) - teamEnemyIndex}/${teamEnemies.length || TEAM_SIZE}` + icones;
  document.getElementById("playerInfo").textContent = `Nível ${playerLevel} • Vivos: ${vivosJogador}/${TEAM_SIZE}` + (typeof iconesEfeitos === "function" ? iconesEfeitos("player") : "");
  document.getElementById("teamRosterName").textContent = nome(playerId);
  document.getElementById("teamRosterLevel").textContent = `LEVEL ${playerLevel}`;
  document.getElementById("teamRosterXp").textContent = `XP: ${playerXp}/100` + (teamSwapCd > 0 ? ` • TROCA em ${teamSwapCd}` : "");
  document.getElementById("teamRosterEnergy").textContent = `ENERGIA: ${playerEnergy}/${playerMaxEnergy}`;
  document.getElementById("teamRosterType").innerHTML = htmlTiposPokemon(playerId);
  document.getElementById("teamRosterGrid").innerHTML = teamMembers.map((id) => { const s = pokemonStats[id] || {}; const level = Number(s.level || pokemonLevels[id] || 1); const max = Number(s.maxHealth || calcularVidaMaxima(id, level)); const health = id === playerId ? playerHealth : Number(s.health ?? max); const energyMax = Number(s.maxEnergy || 100); const energy = id === playerId ? playerEnergy : Number(s.energy ?? energyMax); return htmlCartaoTroca({ id, especie: especieDe(id), nome: nome(id), level, health, maxHealth: max, energy, maxEnergy: energyMax, ativo: id === playerId, attr: `data-id="${id}"` }); }).join("");
  document.querySelectorAll(".team-roster-pokemon").forEach((button) => button.onclick = () => {
    if (typeof attacking !== "undefined" && attacking) { document.getElementById("statusText").textContent = "Você só pode trocar de Pokémon na sua vez!"; return; }
    trocarPokemonEquipe(Number(button.dataset.id));
  });
}

function trocarPokemonEquipe(id, forcada = false) {
  if (!teamMode || id === playerId || !teamMembers.includes(id)) return;
  if (pokemonStats[id]?.health <= 0) {
    document.getElementById("statusText").textContent = "Esse Pokémon está derrotado.";
    return;
  }
  if (!forcada && teamSwapCd > 0) {
    document.getElementById("statusText").textContent = `Você só poderá trocar de Pokémon de novo em ${teamSwapCd} turno${teamSwapCd > 1 ? "s" : ""} (ou se o seu Pokémon for derrotado).`;
    return;
  }
  teamSwapCd = forcada ? 0 : TURNOS_RECARGA_TROCA;
  atualizarVida();
  const inimigo = { enemyLevel, enemyHealth, enemyMaxHealth, enemyEnergy, enemyMaxEnergy };
  playerId = id;
  playerLevel = Number(pokemonStats[id]?.level || pokemonLevels[id] || 1);
  playerStrength = calcularForcaNivel(id, playerLevel);
  prepararVida();
  playerHealth = playerMaxHealth;
  playerEnergy = playerMaxEnergy;
  ({ enemyLevel, enemyHealth, enemyMaxHealth, enemyEnergy, enemyMaxEnergy } = inimigo);
  mostrarPokemon(playerId, "player");
  atualizarVida();
  atualizarXp();
  document.querySelector(".team-roster").classList.remove("selecting");
  document.querySelector(".game").classList.remove("team-selecting");
  document.getElementById("statusText").textContent = `${pegarPokemon(id)} entrou na batalha!`;
}

function desistirEquipe() {
  if (!teamMode) return;
  mudarHonra(-15, "desistiu");
  atualizarVida();
  window.batalhaEpoca++;
  window.chanceTrocarCenario?.();
  const antigos = new Set(teamEnemies.map(especieDe));
  const novos = [];
  for (let tentativas = 0; novos.length < TEAM_SIZE && tentativas < 200; tentativas++) {
    const id = sortearInimigoEquipe();
    const especie = especieDe(id);
    if (antigos.has(especie) || novos.some((n) => especieDe(n) === especie)) continue;
    novos.push(id);
  }
  while (novos.length < TEAM_SIZE) novos.push(sortearInimigoEquipe());
  teamEnemies = novos;
  teamEnemyIndex = 0;
  teamEnemyLevels = [];
  enemyId = teamEnemies[0];
  prepararVida();
  if (typeof resetarEfeitosInimigo === "function") resetarEfeitosInimigo();
  teamEnemyLevels.push(enemyLevel);
  atualizarVida();
  mostrarPokemon(enemyId, "enemy");
  Promise.all(teamEnemies.map((id) => carregarTiposPokemon(id))).then(atualizarHudEquipe);
  atualizarHudEquipe();
  document.getElementById("statusText").textContent = "Você desistiu! Uma equipe inimiga completamente nova entrou na batalha.";
}

document.getElementById("menuExit").addEventListener("click", () => {
  if (!teamMode || document.querySelector(".game").classList.contains("multiplayer-active")) return;
  mudarHonra(-15, "desistiu");
  atualizarVida();
  teamMode = false;
  teamSwapCd = 0;
  teamMembers = [];
  teamEnemies = [];
  teamEnemyIndex = 0;
  teamEnemyLevels = [];
  teamHud.classList.remove("open");
  document.querySelector(".team-roster")?.classList.remove("selecting");
  document.querySelector(".game").classList.remove("team-selecting");
  document.getElementById("captureButton").disabled = false;
  document.getElementById("attackButton3").textContent = "TROCAR";
  atualizarHudEquipe();
  if (typeof atualizarInventario === "function") atualizarInventario();
  window.forcarInimigoNormal();
  document.getElementById("statusText").textContent = "Você saiu do modo equipe. Para jogar de novo, escolha a equipe outra vez.";
});

function encerrarModoEquipe() {
  teamMode = false;
  teamSwapCd = 0;
  atualizarHudEquipe();
  document.getElementById("captureButton").disabled = false;
  teamHud.classList.remove("open");
  document.getElementById("attackButton3").textContent = "TROCAR";
  document.querySelector(".game").classList.remove("team-selecting");
  document.getElementById("exitMenu").classList.add("open");
  document.getElementById("statusText").textContent = "Sua equipe foi derrotada. Escolha uma nova batalha.";
}

document.getElementById("attackButton3").addEventListener("click", () => {
  if (!teamMode) return;
  if (typeof attacking !== "undefined" && attacking) { document.getElementById("statusText").textContent = "Você só pode trocar de Pokémon na sua vez!"; return; }
  if (document.querySelector(".game").classList.contains("multiplayer-active") && document.getElementById("attackButton3").disabled) return;
  const cdTroca = document.querySelector(".game").classList.contains("multiplayer-active") ? Number(window.mpSwapCd?.() || 0) : teamSwapCd;
  if (cdTroca > 0 && !document.querySelector(".team-roster").classList.contains("selecting")) {
    document.getElementById("statusText").textContent = `Você só poderá trocar de Pokémon de novo em ${cdTroca} turno${cdTroca > 1 ? "s" : ""} (ou se o seu Pokémon for derrotado).`;
    return;
  }
  const aberto = document.querySelector(".team-roster").classList.toggle("selecting");
  document.querySelector(".game").classList.toggle("team-selecting", aberto);
});
document.getElementById("teamCloseSelection").addEventListener("click", () => {
  document.querySelector(".team-roster").classList.remove("selecting");
  document.querySelector(".game").classList.remove("team-selecting");
});

const teamButton = document.createElement("button");
teamButton.type = "button";
teamButton.id = "teamButton";
teamButton.textContent = "EQUIPE";
const jogarButton = document.querySelector("#exitMenu button:nth-of-type(2)");
if (jogarButton) jogarButton.insertAdjacentElement("afterend", teamButton);

const teamSetup = document.createElement("section");
teamSetup.className = "mp-modal";
teamSetup.innerHTML = `<div class="mp-box"><h2>Modo equipe</h2><p class="escolha-dica">Escolha ${TEAM_SIZE} Pokémon e confirme.</p><div id="teamChoices" class="mp-choices"></div><div class="escolha-barra"><div class="escolha-linha"><span class="escolha-slots"></span><p id="teamSelectedText" class="escolha-cont">0/${TEAM_SIZE} selecionados</p></div><div class="escolha-acoes"><button id="cancelTeamButton" type="button" class="escolha-voltar">Voltar</button><button id="startTeamButton" type="button" disabled>Confirmar e lutar</button></div></div></div>`;
document.body.appendChild(teamSetup);

function fecharEscolhaEquipe() {
  teamSetup.classList.remove("open");
  document.getElementById("exitMenu").classList.add("open");
}

teamButton.addEventListener("click", () => {
  if (inventario.length < TEAM_SIZE) { alert(`Você precisa de pelo menos ${TEAM_SIZE} Pokémon no inventário.`); return; }
  const choices = document.getElementById("teamChoices");
  choices.innerHTML = inventarioFavoritosPrimeiro().map((id) => `<button type="button" class="mp-choice" data-id="${id}"><img src="${spritePng(id)}" alt="${pegarPokemon(id)}" loading="lazy" decoding="async"><span>${pegarPokemon(id).replace(/-/g, " ")}</span><small class="inventory-types" data-tipos="${id}">${htmlTiposPokemon(id)}</small></button>`).join("");
  Promise.all(inventario.map((id) => carregarTiposPokemon(id))).then(() => choices.querySelectorAll("[data-tipos]").forEach((el) => el.innerHTML = htmlTiposPokemon(Number(el.dataset.tipos))));
  if (window.melhorarEscolha) window.melhorarEscolha(choices);
  teamMembers = [];
  document.getElementById("teamSelectedText").textContent = `0/${TEAM_SIZE} selecionados`;
  document.getElementById("startTeamButton").disabled = true;
  choices.querySelectorAll("button").forEach((button) => button.addEventListener("click", () => {
    const id = Number(button.dataset.id);
    if (teamMembers.includes(id)) {
      teamMembers = teamMembers.filter((item) => item !== id);
      button.classList.remove("selected");
    } else if (teamMembers.length < TEAM_SIZE) {
      teamMembers.push(id);
      button.classList.add("selected");
    }
    document.getElementById("teamSelectedText").textContent = `${teamMembers.length}/${TEAM_SIZE} selecionados`;
    document.getElementById("startTeamButton").disabled = teamMembers.length !== TEAM_SIZE;
  }));
  document.getElementById("exitMenu").classList.remove("open");
  teamSetup.classList.add("open");
});

document.getElementById("cancelTeamButton").addEventListener("click", fecharEscolhaEquipe);
document.getElementById("startTeamButton").addEventListener("click", () => {
  const bloqueado = teamMembers.find((id) => window.motivoIndisponivel?.(id));
  if (bloqueado) { alert(`${pegarPokemon(bloqueado).replace(/-/g, " ")} está ${window.motivoIndisponivel(bloqueado).toLowerCase()}. Escolha outro Pokémon.`); return; }
  teamMode = true;
  teamSwapCd = 0;
  document.getElementById("attackButton3").textContent = "TROCAR";
  teamHud.classList.add("open");
  document.getElementById("attackButton3").textContent = "TROCAR";
  document.querySelector(".inventory").classList.remove("open");
  document.getElementById("mainMenu").classList.remove("open");
  teamEnemyIndex = 0;
  window.sortearCenario?.();
  teamEnemies = Array.from({ length: TEAM_SIZE }, () => sortearInimigoEquipe());
  teamEnemyLevels = [];
  playerId = teamMembers[0];
  enemyId = teamEnemies[0];
  playerLevel = Number(pokemonStats[playerId]?.level || pokemonLevels[playerId] || 1);
  teamSetup.classList.remove("open");
  document.getElementById("exitMenu").classList.remove("open");
  prepararVida();
  if (typeof resetarEfeitosInimigo === "function") resetarEfeitosInimigo();
  teamEnemyLevels.push(enemyLevel);
  atualizarVida();
  mostrarPokemon(playerId, "player");
  mostrarPokemon(enemyId, "enemy");
  Promise.all([...teamMembers, ...teamEnemies].map((id) => carregarTiposPokemon(id))).then(atualizarHudEquipe);
  document.getElementById("captureButton").disabled = true;
  atualizarHudEquipe();
  document.getElementById("statusText").textContent = `Batalha em equipe iniciada! Derrote os ${TEAM_SIZE} Pokémon.`;
});

let RECOMPENSA_EQUIPE_BASE = 200;
let MULT_MOEDAS_EQUIPE = 2;
let MULT_MOEDAS_MULTIPLAYER = 4;
let DIAMANTES_EXTRA_EQUIPE = 3;
let DIAMANTES_EXTRA_MULTIPLAYER = 9;
let BONUS_DROP_EQUIPE = 0.15;
let BONUS_DROP_MULTIPLAYER = 0.25;
let CHANCE_BALA_RARA = 0.0015;
let CHANCE_PONTO = 0.0010;
let BONUS_BALA_EQUIPE = 0.0010;
let BONUS_BALA_MULTIPLAYER = 0.0025;
let CHANCE_DROP_POKEMON = 0.10;
function recompensaEquipe(somaJogador, somaInimigo) {
  const diferenca = Math.max(0, somaInimigo - somaJogador);
  return RECOMPENSA_EQUIPE_BASE + 20 * Math.floor(diferenca / 10);
}

function sortearItensEquipe(bonus = BONUS_DROP_EQUIPE, bonusBala = BONUS_BALA_EQUIPE) {
  const ganhos = [];
  const dm = bonusEvento("drop");
  const dar = (chave, nome) => { itens[chave] = (itens[chave] || 0) + 1; ganhos.push(nome); };
  [0.25, 0.20, 0.15, 0.10, 0.05].forEach((chance, i) => { if (Math.random() < (chance + bonus) * dm) dar(`pocaoCura${i + 1}`, `Poção de Cura ${i + 1}`); });
  if (Math.random() < (0.2 + bonus) * dm) dar("forca3Turnos", "Poção de Força");
  if (Math.random() < (0.2 + bonus) * dm) dar("defesa3Turnos", "Poção de Defesa");
  if (Math.random() < (0.15 + bonus) * dm) dar("xpPocao1", "Poção de XP 1");
  if (Math.random() < (0.10 + bonus) * dm) dar("xpPocao2", "Poção de XP 2");
  if (Math.random() < (0.05 + bonus) * dm) dar("xpPocao3", "Poção de XP 3");
  if (Math.random() < CHANCE_AMULETO_DROP * dm) dar("amuletoEvolucao", "Amuleto de Evolução");
  CHAVES_PEDRAS.forEach((k) => { if (Math.random() < CHANCE_PEDRA_DROP * dm) dar(k, PEDRAS[k].nome); });
  if (Math.random() < (CHANCE_BALA_RARA + bonusBala) * dm) dar("balaRara", "Bala Rara Suprema");
  if (Math.random() < (CHANCE_PONTO + bonusBala * (CHANCE_PONTO / CHANCE_BALA_RARA)) * dm) dar("pontoUp", "🥏 Ponto");
  salvarInventario();
  return ganhos;
}

function sortearPokemonDerrotado(candidatos) {
  if (Math.random() >= CHANCE_DROP_POKEMON) return null;
  const novos = candidatos.filter((c) => POKEMONS_POR_ID[c.id] && copiasDe(c.id) === 0);
  if (!novos.length) return null;
  const { id, level } = novos[Math.floor(Math.random() * novos.length)];
  const nivel = Math.max(1, Number(level) || 1);
  const vida = calcularVidaMaxima(id, nivel);
  const energia = energiaDoNivel(nivel);
  inventario.push(id);
  pokemonLevels[id] = nivel;
  pokemonStats[id] = { health: vida, maxHealth: vida, energy: energia, maxEnergy: energia, level: nivel, xp: 0 };
  salvarInventario();
  if (typeof registrarCaptura === "function") registrarCaptura(id);
  return id;
}

function concederRecompensasEquipe(status) {
  mudarHonra(5, "vitória");
  if (typeof registrarEvento === "function") registrarEvento("vitorias");
  atualizarVida();
  const ups = [];
  const nivelDe = (id) => Number(pokemonStats[id]?.level || pokemonLevels[id] || 1);
  const somaJogador = teamMembers.reduce((t, id) => t + nivelDe(id), 0);
  const somaInimigo = teamEnemyLevels.slice(0, TEAM_SIZE).reduce((t, n) => t + Number(n || 0), 0);
  const RECOMPENSA = Math.round(Math.max(MULT_MOEDAS_EQUIPE * recompensaEquipe(somaJogador, somaInimigo), pisoMoedasPorNivel(Math.max(0, ...teamEnemyLevels.slice(0, TEAM_SIZE).map(Number)))) * bonusEvento("moedas"));
  teamMembers.forEach((id) => {
    const s = pokemonStats[id] = pokemonStats[id] || {};
    const antes = Number(s.level || pokemonLevels[id] || 1);
    let level = darUmNivel(id);
    for (let x = Math.round(bonusEvento("xp")) - 1; x > 0; x--) level = darUmNivel(id);
    ups.push(`${pegarPokemon(id).replace(/-/g, " ")}: LV ${antes} → ${level}`);
  });
  moedas += RECOMPENSA;
  const ganhos = sortearItensEquipe();
  const mediaEquipe = teamMembers.length ? somaJogador / teamMembers.length : 1;
  const diamantes = teamEnemyLevels.slice(0, TEAM_SIZE).filter((n) => Number(n) >= mediaEquipe + 15).length + DIAMANTES_EXTRA_EQUIPE;
  if (diamantes) { itens.diamante = (itens.diamante || 0) + diamantes; salvarInventario(); ganhos.push(`💠 Diamante x${diamantes}`); }
  const pokemonGanho = sortearPokemonDerrotado(teamEnemies.map((id, i) => ({ id, level: teamEnemyLevels[i] })));
  if (pokemonGanho) ganhos.push(`Pokémon: ${pegarPokemon(pokemonGanho).replace(/-/g, " ")}!`);
  localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
  localStorage.setItem("pokemonLevels", JSON.stringify(pokemonLevels));
  localStorage.setItem("moedas", moedas);

  playerLevel = Number(pokemonStats[playerId].level);
  playerXp = Number(pokemonStats[playerId].xp);
  playerStrength = calcularForcaNivel(playerId, playerLevel);
  const inimigo = { enemyLevel, enemyHealth, enemyMaxHealth, enemyEnergy, enemyMaxEnergy };
  prepararVida();
  ({ enemyLevel, enemyHealth, enemyMaxHealth, enemyEnergy, enemyMaxEnergy } = inimigo);

  teamMode = false;
  teamHud.classList.remove("open");
  document.querySelector(".team-roster")?.classList.remove("selecting");
  document.querySelector(".game").classList.remove("team-selecting");
  document.getElementById("captureButton").disabled = false;
  document.getElementById("attackButton3").textContent = "TROCAR";
  atualizarVida();
  atualizarXp();
  if (typeof atualizarInventario === "function") atualizarInventario();
  status.textContent = `Você venceu a equipe! +1 level e +${fmtNum(RECOMPENSA)} moedas!`;

  const box = document.createElement("section");
  box.className = "mp-modal open";
  box.innerHTML = `<div class="mp-box"><h2>🏆 VITÓRIA!</h2><p><small>Soma dos níveis: sua equipe ${somaJogador} · inimigos ${somaInimigo}</small></p><p>Cada um dos seus ${TEAM_SIZE} Pokémon ganhou <b>+1 level e +3 pontos de UP</b> e você ganhou <b>+${fmtNum(RECOMPENSA)} moedas</b>!</p><p>${ups.join("<br>")}</p>${ganhos.length ? `<p>Itens encontrados:<br><b>${ganhos.join("<br>")}</b></p>` : "<p>Nenhum item dessa vez.</p>"}<button id="equipeResultOk" type="button">CONTINUAR</button></div>`;
  document.body.appendChild(box);
  box.querySelector("#equipeResultOk").onclick = () => { box.remove(); document.getElementById("changeButton").click(); };
}
