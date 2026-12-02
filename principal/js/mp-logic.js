
const MP_CD_CAMPOS = ["cd", "cd1", "cd2", "cd3"];
function mpSkillsDe(m) {
  const l = (m && m.skills) || [m && m.skill || "", "", "", ""];
  const vistos = new Set();
  return [0, 1, 2, 3].map((i) => { const k = l[i] || ""; if (!k || vistos.has(k)) return ""; vistos.add(k); return k; });
}
function mpPassarCds(m, exceto) { MP_CD_CAMPOS.forEach((c) => { if (c !== exceto && Number(m[c]) > 0) m[c] = Number(m[c]) - 1; }); }

function mpAdaptado(m) { return !!(m && m.fx && m.fx.adaptar && m.fx.adaptar.t > 0); }
function mpTipos(m) { if (mpAdaptado(m)) return ["???"]; const t = m && m.fx && m.fx.transforma; return tiposPokemon(t && Number(t.t) > 0 && t.id && especieDe(m.id) === 132 ? Number(t.id) : m.id); }

const MP_DUPLA = { 311: 312, 312: 311 };
function mpDuoDividir(total, a, b) {
  total = Math.max(0, Math.min(Math.round(Number(total) || 0), a + b));
  if (total === 0) return [0, 0];
  let x = Math.round(total * a / (a + b));
  if (total >= 2) x = Math.min(total - 1, Math.max(1, x));
  let y = total - x;
  if (x > a) { x = a; y = total - a; }
  if (y > b) { y = b; x = total - b; }
  return [x, y];
}
function mpDuoDesfazer(P, att) {
  const d = att.duo, q = d && P.mons[d.q];
  if (att.fx) delete att.fx.dupla;
  if (!d || !q) { att.duo = null; return; }
  const [h1, h2] = mpDuoDividir(att.health, d.hp, d.hq), [e1, e2] = mpDuoDividir(att.energy, d.ep, d.eq);
  att.maxHealth = d.hp; att.maxEnergy = d.ep; att.health = h1; att.energy = e1;
  q.health = h2; q.energy = e2; q.merged = false;
  att.duo = null;
}

const mpMegaAtiva = (m) => !!(m && m.mega && Number(m.mega.t) > 0);
// Formas de transformação de uma espécie no multiplayer: Megas primeiro, G-Max depois (o índice 'f' da ação/estado aponta para esta lista)
const mpMegaLista = (id) => { try { return [...(MEGA_FORMAS[id] || []), ...(typeof GMAX_FORMAS !== "undefined" ? (GMAX_FORMAS[id] || []) : [])]; } catch (e) { return []; } };
// Só usa Mega/G-Max quem foi liberado: mgOk = {m,g} é gravado ao montar o Pokémon do jogador. Sem mgOk (inimigos) nada muda.
const mpMegaPermitida = (m, f) => { if (!m || !m.mgOk) return true; if (!f) return !!(m.mgOk.m || m.mgOk.g); return (typeof ehFormaGmax === "function" && ehFormaGmax(f.id)) ? !!m.mgOk.g : !!m.mgOk.m; };
const mpMegaEhGmax = (f) => { try { return !!(f && typeof ehFormaGmax === "function" && ehFormaGmax(f.id)); } catch (e) { return false; } };
const mpMegaDuracao = (f) => (mpMegaEhGmax(f) && typeof GMAX_CONFIG !== "undefined") ? GMAX_CONFIG.turnos : MEGA_CONFIG.turnos;
function mpMegaLimpar(m, zerarCarga) {
  if (!m) return;
  m.mega = null;
  if (zerarCarga) m.megaC = 0;
  if (m.fx) delete m.fx.megaEvo;
}
function mpMegaPos(sala) {
  try {
    const todos = [...Object.values(sala?.players || {}).flatMap((P) => P.mons || []), ...(sala?.enemy ? sala.enemy.mons || [] : [])];
    todos.forEach((m) => { if (m && Number(m.health) <= 0 && (m.mega || m.megaC)) mpMegaLimpar(m, mpMegaAtiva(m)); });
  } catch (e) {}
  return sala;
}

function mpOutroJogador(cur, me) {
  return Object.keys(cur?.players || {}).find((k) => k !== me) || null;
}

function mpMonVivos(player) {
  return (player.mons || []).filter((m) => Number(m.health) > 0).length;
}

const mpAgora = () => (typeof window !== "undefined" && typeof window.mpAgora === "function") ? window.mpAgora() : Date.now();
const MP_ITENS = ["potion", "buff", "xp", "evolve"];
// Estouro de tempo: quem demorou perde a vez
function mpTimeout(cur, a) {
  const t = Number(cur?.rules?.timer);
  if (!cur || !cur.match || cur.match.status !== "playing" || !(t > 0)) return;
  if (Number(a.seq) !== Number(cur.match.seq || 0) || a.turn !== cur.match.turn) return;
  const dl = Number(cur.match.deadline || 0);
  if (!dl || mpAgora() + 1500 < dl) return;
  const quem = cur.match.turn, opp = mpOutroJogador(cur, quem);
  if (!opp) return;
  const P = cur.players[quem], O = cur.players[opp];
  const att = P && P.mons && P.mons[P.active], def = O && O.mons && O.mons[O.active];
  if (!att || !def) return;
  const seq = Number(cur.match.seq || 0) + 1;
  // Alguém ainda não escolheu o Pokémon (início ou depois de uma derrota): o tempo acabou, entra o primeiro vivo
  const pend = Object.keys(cur.players).filter((k) => cur.players[k] && cur.players[k].escolher && Array.isArray(cur.players[k].mons));
  if (pend.length) {
    let lastE = null;
    pend.forEach((k) => {
      const Q = cur.players[k], i = Q.mons.findIndex((m) => Number(m.health) > 0);
      const velho = Q.mons[Q.active];
      if (i >= 0) { Q.active = i; lastE = lastE || { seq, by: k, kind: "escolha", from: velho ? velho.id : Q.mons[i].id, to: Q.mons[i].id, auto: true, dmg: 0, mult: 1, dodged: false, fainted: false }; }
      Q.escolher = false; Q.swapCd = 0;
    });
    cur.match.seq = seq;
    if (lastE) cur.match.last = lastE;
    cur.match.deadline = mpAgora() + t * 1000;
    return cur;
  }
  cur.match.seq = seq;
  cur.match.last = { seq, by: quem, kind: "timeout", from: att.id, to: def.id, dmg: 0, mult: 1, dodged: false, fainted: false };
  cur.match.turn = opp;
  cur.match.deadline = mpAgora() + t * 1000;
  return cur;
}
function mpApplyAction(cur, me, a) {
  if (a && a.kind === "timeout") return mpTimeout(cur, a);
  if (a && a.kind === "escolha") return mpEscolher(cur, me, a);
  if (cur && cur.rules && cur.rules.potions === false && a && MP_ITENS.includes(a.kind)) return;
  const turnoAntes = cur && cur.match && cur.match.turn;
  const r = mpApplyActionBase(cur, me, a);
  if (r) {
    mpMegaPos(r);
    const t = Number(r.rules && r.rules.timer);
    if (t > 0 && r.match && r.match.status === "playing" && (r.match.turn !== turnoAntes || (r.match.last && r.match.last.skipped))) r.match.deadline = mpAgora() + t * 1000;
  }
  return r;
}
// Escolha do Pokémon que entra (início da partida e depois de uma derrota). Não depende de ser a sua vez e não gasta a vez.
function mpEscolher(cur, me, a) {
  if (!cur || !cur.match || cur.match.status !== "playing") return;
  const P = cur.players && cur.players[me];
  if (!P || !P.escolher || !Array.isArray(P.mons)) return;
  const idx = Number(a.idx), alvo = P.mons[idx];
  if (!Number.isInteger(idx) || !alvo || Number(alvo.health) <= 0) return;
  const velho = P.mons[P.active];
  const seq = Number(cur.match.seq || 0) + 1;
  P.active = idx; P.escolher = false; P.swapCd = 0;
  cur.match.seq = seq;
  cur.match.last = { seq, by: me, kind: "escolha", from: velho ? velho.id : alvo.id, to: alvo.id, dmg: 0, mult: 1, dodged: false, fainted: false };
  return cur;
}
function mpApplyActionBase(cur, me, a) {
  if (!cur || !cur.match || cur.match.status !== "playing" || cur.match.turn !== me) return;
  const opp = mpOutroJogador(cur, me);
  const P = cur.players?.[me];
  const O = opp && cur.players[opp];
  if (!P || !O || !Array.isArray(P.mons) || !Array.isArray(O.mons)) return;
  const att = P.mons[P.active];
  const def = O.mons[O.active];
  if (!att || !def || att.health <= 0) return;
  if (P.escolher || O.escolher) return;   // alguém ainda precisa escolher o Pokémon que entra
  const seq = Number(cur.match.seq || 0) + 1;

  function passarVez(last) {
    if (Number(P.swapCd || 0) > 0) P.swapCd = Number(P.swapCd) - 1;
    if (mpMegaAtiva(att)) {
      att.mega.t = Number(att.mega.t) - 1;
      if (att.mega.t <= 0) { mpMegaLimpar(att, true); last.megaFim = true; }
      else if (att.fx && att.fx.megaEvo) att.fx.megaEvo.turnos = att.mega.t;
    }
    if (typeof fxTickRegen === "function") { const c = fxTickRegen(att); if (c > 0) last.regen = c; }
    const alvo = O.mons[O.active];
    if (alvo && alvo.health > 0 && alvo.dot && Number(alvo.dot.t) > 0) {
      const d = Math.min(Number(alvo.dot.d), alvo.health);
      alvo.health -= d;
      alvo.dot.t = Number(alvo.dot.t) - 1;
      if (alvo.dot.t <= 0) alvo.dot = null;
      last.dotDmg = d; last.dotId = alvo.id;
      if (alvo.health <= 0) {
        last.dotFainted = true;
        const next = O.mons.findIndex((m) => m.health > 0);
        if (next === -1) {
          cur.match.status = "finished"; cur.match.winner = me; cur.match.reason = "ko";
          return cur;
        }
        if (O.cpu) O.active = next; else O.escolher = true;   // jogador escolhe quem entra; o chefe da Raid entra sozinho
        O.swapCd = 0;
      }
    }
    if (Number(O.stun || 0) > 0) {
      O.stun = Number(O.stun) - 1;
      if (O.stun <= 0) O.stun = null;
      last.skipped = true;
      return cur;
    }
    cur.match.turn = opp;
    return cur;
  }

  if (a.kind === "dupla") {
    const par = MP_DUPLA[att.id];
    if (!par || (att.fx && att.fx.dupla && att.fx.dupla.t > 0)) return;
    const qi = P.mons.findIndex((m, i) => i !== P.active && m.id === par && m.health > 0 && !m.merged);
    if (qi === -1) return;
    const q = P.mons[qi];
    att.duo = { q: qi, hp: att.maxHealth, hq: q.maxHealth, ep: att.maxEnergy, eq: q.maxEnergy };
    att.maxHealth += q.maxHealth; att.health += q.health;
    att.maxEnergy += q.maxEnergy; att.energy += q.energy;
    q.merged = true; q.health = 0; q.energy = 0;
    att.fx = att.fx || {};
    att.fx.dupla = { p: 0, t: 99999 };
    const lastD = { seq, by: me, kind: "dupla", from: att.id, to: q.id, dmg: 0, mult: 1, dodged: false, fainted: false };
    cur.match.seq = seq;
    cur.match.last = lastD;
    return passarVez(lastD);
  }

  if (a.kind === "mega") {
    if (typeof MEGA_FORMAS === "undefined" || typeof MEGA_CONFIG === "undefined") return;
    const formas = mpMegaLista(att.id);
    if (!formas.length || mpMegaAtiva(att) || att.duo || !mpMegaPermitida(att)) return;
    if (Number(att.megaC || 0) < MEGA_CONFIG.ataquesNecessarios || Number(att.energy) < MEGA_CONFIG.energia) return;
    const f = Math.max(0, Math.min(formas.length - 1, Math.floor(Number(a.f) || 0)));
    if (!mpMegaPermitida(att, formas[f])) return;
    att.energy -= MEGA_CONFIG.energia;
    if (Number(att.maxHealth) > 0) att.health = Math.min(att.maxHealth, Number(att.health) + Math.ceil(att.maxHealth * (MEGA_CONFIG.curaAoEvoluir || 0) / 100));
    att.mega = { t: mpMegaDuracao(formas[f]), f };
    att.fx = att.fx || {};
    att.fx.megaEvo = { p: 0, t: 99999, turnos: att.mega.t };
    cur.match.seq = seq;
    cur.match.last = { seq, by: me, kind: "mega", from: att.id, to: att.id, form: formas[f].id, gmax: mpMegaEhGmax(formas[f]), turnos: att.mega.t, dmg: 0, mult: 1, dodged: false, fainted: false };
    return cur;
  }

  if (a.kind === "swap") {
    const idx = Number(a.idx);
    const ehParceiro = !!(att.duo && idx === att.duo.q);
    if (!Number.isInteger(idx) || idx === P.active || !P.mons[idx] || (P.mons[idx].health <= 0 && !ehParceiro)) return;
    if (Number(P.swapCd || 0) > 0) return;
    if (att.duo) mpDuoDesfazer(P, att);
    P.active = idx;
    P.swapCd = 5;
    cur.match.seq = seq;
    cur.match.last = { seq, by: me, kind: "swap", to: P.mons[idx].id, from: att.id, dmg: 0, mult: 1, dodged: false, fainted: false };
    return cur;
  }

  if (a.kind === "potion") {
    const idx = Number(a.idx), nivel = Number(a.nivel);
    const alvo = P.mons[idx];
    if (!Number.isInteger(idx) || !alvo || alvo.health <= 0 || alvo.health >= alvo.maxHealth) return;
    if (!Number.isInteger(nivel) || nivel < 1 || nivel > 5) return;
    const cura = Math.min(alvo.maxHealth - alvo.health, Math.ceil(alvo.maxHealth * nivel * 20 / 100));
    alvo.health += cura;
    const lastP = { seq, by: me, kind: "potion", from: att.id, to: alvo.id, heal: cura, nivel, dmg: 0, mult: 1, dodged: false, fainted: false };
    cur.match.seq = seq;
    cur.match.last = lastP;
    return passarVez(lastP);
  }

  if (a.kind === "buff") {
    const idx = Number(a.idx), alvo = P.mons[idx];
    if (!Number.isInteger(idx) || !alvo || alvo.health <= 0) return;
    if (a.buff === "forca") alvo.bF = 3; else if (a.buff === "defesa") alvo.bD = 3; else return;
    const lastB = { seq, by: me, kind: "buff", buff: a.buff, from: att.id, to: alvo.id, dmg: 0, mult: 1, dodged: false, fainted: false };
    cur.match.seq = seq;
    cur.match.last = lastB;
    return passarVez(lastB);
  }

  if (a.kind === "xp") {
    const idx = Number(a.idx), nivelP = Number(a.nivel), alvo = P.mons[idx];
    if (!Number.isInteger(idx) || !alvo || alvo.health <= 0) return;
    if (!Number.isInteger(nivelP) || nivelP < 1 || nivelP > 3) return;
    const max = typeof NIVEL_MAXIMO !== "undefined" ? NIVEL_MAXIMO : 2500;
    const antes = Number(alvo.level);
    if (antes >= max) return;
    const ganho = [50, 100, 200][nivelP - 1];
    let lvl = antes, xp = Number(alvo.xp || 0) + ganho;
    while (xp >= 100 && lvl < max) { xp -= 100; lvl++; }
    xp = Math.min(xp, 100);
    if (lvl > antes) {
      if (typeof calcularVidaMaxima === "function") alvo.maxHealth += calcularVidaMaxima(alvo.id, lvl) - calcularVidaMaxima(alvo.id, antes);
      alvo.maxEnergy += energiaGanhaAoSubir(alvo.maxEnergy, alvo.energiaBonus, lvl - antes);
      alvo.strength += 15 * (lvl - antes);
      alvo.health = alvo.maxHealth; alvo.energy = alvo.maxEnergy;
    }
    alvo.level = lvl; alvo.xp = xp;
    const lastX = { seq, by: me, kind: "xp", from: att.id, to: alvo.id, ganho, lvl, subiu: lvl > antes, dmg: 0, mult: 1, dodged: false, fainted: false };
    cur.match.seq = seq;
    cur.match.last = lastX;
    return passarVez(lastX);
  }

  if (a.kind === "evolve") return;

  const H = typeof HABILIDADES !== "undefined" ? HABILIDADES : null;
  let dmg, cost, mult, tipo, hab = null, fxHab = null;
  if (a.kind === "heavy") {
    if (att.skill) return;
    if (att.energy < ENERGIA_ATAQUE_PESADO || Number(att.cd || 0) > 0) return;
    cost = ENERGIA_ATAQUE_PESADO;
    tipo = "normal";
    mult = (mpAdaptado(att) ? 2 : multiplicadorTipo("normal", mpTipos(def)));
    const maxH = 50 + (att.level - 1) * 30;
    dmg = Math.floor((10 + Math.floor(a.r * (maxH - 9))) * mult);
    mpPassarCds(att, "cd");
    att.cd = 5;
  } else if (a.kind === "skill") {
    hab = H && H[a.skill];
    const slot = Math.max(0, Math.min(3, Math.floor(Number(a.slot) || 0))), campoCd = MP_CD_CAMPOS[slot];
    if (!hab || mpSkillsDe(att)[slot] !== a.skill) return;
    if (att.energy < hab.energia || Number(att[campoCd] || 0) > 0) return;
    cost = hab.energia;
    mpPassarCds(att, campoCd);
    att[campoCd] = hab.cooldown;
    if (hab.dot) {
      tipo = (hab.golpe && hab.tipo) || a.tipo || "normal";
      mult = (mpAdaptado(att) ? 2 : multiplicadorTipo(tipo, mpTipos(def)));
      dmg = Math.floor((1 + Math.floor(a.r * att.strength)) * mult);
    } else if (hab.fx && typeof fxUsarHabilidade === "function") {
      tipo = (hab.golpe && hab.tipo) || a.tipo || "normal";
      mult = (mpAdaptado(att) ? 2 : multiplicadorTipo(tipo, mpTipos(def)));
      fxHab = hab; dmg = 0;
    } else { tipo = "normal"; mult = 1; dmg = 0; }
  } else if (a.kind === "normal") {
    cost = att.energy >= ENERGIA_ATAQUE_COMUM ? ENERGIA_ATAQUE_COMUM : 0;
    tipo = a.tipo || "normal";
    mult = (mpAdaptado(att) ? 2 : multiplicadorTipo(tipo, mpTipos(def)));
    dmg = Math.floor((1 + Math.floor(a.r * att.strength)) * mult);
    if (cost === 0 && dmg > 0) dmg = Math.max(1, Math.floor(dmg / 4));
    mpPassarCds(att, null);
  } else return;

  if (Number(att.bF) > 0) { att.bF = Number(att.bF) - 1; if (dmg > 0) dmg = Math.floor(dmg * 1.5); }
  let sd = 0;
  if (dmg > 0 && typeof aplicarDefesaEspecial === "function") { const n = aplicarDefesaEspecial(def.id, dmg, mult); if (n < dmg) sd = defesaEspecial(def.id); dmg = n; }
  if (dmg > 0 && Number(def.defChefe) > 0) dmg = Math.max(1, Math.floor(dmg * (1 - Number(def.defChefe))));
  att.energy = Math.max(0, att.energy - cost);

  let fxRes = null, fxNote = "";
  if (fxHab) {
    fxRes = fxUsarHabilidade(fxHab, att, def, {
      roll: () => 1 + Math.floor(Math.random() * Number(att.strength)), forca: Number(att.strength),
      mult, defId: def.id, mp: true, esquivou: Number(a.r2) < Math.max(0, Number(def.evasion || 0) - Number(att.luck || 0))
    });
    if (typeof fxSuporteEquipe === "function" && fxSuporteEquipe(fxHab, att, P.mons)) fxRes.texto = (fxRes.texto + " 🤝 A equipe também recebeu o bônus!").trim();
  } else if (dmg > 0 && typeof fxAtaque === "function") {
    const r = fxAtaque(att, def, dmg, { mult });
    dmg = r.dmg;
    if (r.imune) fxNote += " 🌀 ADAPTAR: imune, sem dano!"; else if (r.errou) fxNote += " O ataque errou!"; else if (r.esquivou) fxNote += " Esquivou!";
    if (r.absorvido) fxNote += ` 🔰 Escudo absorveu ${r.absorvido}.`;
    if (r.nota) fxNote += r.nota;
    if (r.refletido) { const x = Math.min(r.refletido, Math.max(0, att.health - 1)); att.health -= x; if (x) fxNote += ` 🌵 Espinhos devolveram ${x}!`; }
  }

  let dodged = false, reflected = false;
  if (hab && hab.refletir) att.reflect = true;
  if (hab && hab.atordoar && !mpAdaptado(def)) O.stun = Number(O.stun || 0) + hab.atordoar;

  if (dmg > 0 && def.reflect) {
    reflected = true;
    def.reflect = null;
    att.health = Math.max(0, att.health - dmg);
  } else {
    dodged = dmg > 0 && Number(a.r2) < Math.max(0, Number(def.evasion || 0) - Number(att.luck || 0));
    if (dodged) dmg = 0;
    if (dmg > 0 && Number(def.bD) > 0) { def.bD = Number(def.bD) - 1; dmg = Math.max(1, Math.floor(dmg * 0.5)); }
    def.health = Math.max(0, def.health - dmg);
    if (hab && hab.dot && !dodged && !mpAdaptado(def)) def.dot = { d: hab.dot.dano, t: hab.dot.turnos };
  }

  if (typeof MEGA_CONFIG !== "undefined" && typeof MEGA_FORMAS !== "undefined" && mpMegaLista(att.id).length && mpMegaPermitida(att) && !mpMegaAtiva(att) && (fxRes ? Number(fxRes.dano) : dmg) > 0) {
    const pts = multPorDano(mult, fxRes ? Number(fxRes.dano) : dmg, def.maxHealth) > 1 ? MEGA_CONFIG.pontosSuper : MEGA_CONFIG.pontosNormal;
    att.megaC = Math.min(MEGA_CONFIG.ataquesNecessarios, Number(att.megaC || 0) + pts);
  }
  const last = { seq, by: me, kind: a.kind, tipo, from: att.id, to: def.id, dmg, mult: multPorDano(mult, fxRes ? Number(fxRes.dano) : dmg, def.maxHealth), sd, dodged, reflected, fainted: def.health <= 0 && !reflected, weak: a.kind === "normal" && cost === 0 };
  if (hab) { last.skill = a.skill; last.dotOn = !!(hab.dot && !dodged && !reflected); }
  if (fxRes) {
    last.dmg = fxRes.dano; last.fxTxt = fxRes.texto;
    if (fxRes.dano === 0) last.mult = 1;
    if (fxRes.dot && def.health > 0 && !mpAdaptado(def)) { def.dot = { d: fxRes.dot.d, t: fxRes.dot.t }; }
  }
  if (fxNote) last.fxNote = fxNote;
  // ⚡ SUPER MG (multiplayer e Raid dupla): ataque super eficaz que acerta durante a Mega/G-Max pode dar turnos extras.
  // O sorteio (a.r3) vem na própria ação, então os dois jogadores veem o mesmo resultado.
  if (typeof MEGA_CONFIG !== "undefined" && mpMegaAtiva(att) && !dodged && !reflected && Number(last.dmg) > 0 && Number(last.mult) > 1 && Number.isFinite(Number(a.r3)) && Number(a.r3) < MEGA_CONFIG.chanceSuperMG) {
    const extra = MEGA_CONFIG.turnosSuperMG;
    att.mega.t = Number(att.mega.t) + extra;
    if (att.fx && att.fx.megaEvo) att.fx.megaEvo.turnos = att.mega.t;
    last.superMG = extra; last.megaTurnos = att.mega.t;
  }
  cur.match.seq = seq;
  cur.match.last = last;

  if (reflected && att.health <= 0) {
    last.attFainted = true;
    const nextP = P.mons.findIndex((m) => m.health > 0);
    if (nextP === -1) {
      cur.match.status = "finished"; cur.match.winner = opp; cur.match.reason = "ko";
      return cur;
    }
    if (P.cpu) P.active = nextP; else P.escolher = true;
    P.swapCd = 0;
  }

  if (def.health <= 0) {
    const next = O.mons.findIndex((m) => m.health > 0);
    if (next === -1) {
      cur.match.status = "finished";
      cur.match.winner = me;
      cur.match.reason = "ko";
      return cur;
    }
    if (O.cpu) O.active = next; else O.escolher = true;
    O.swapCd = 0;
  }

  return passarVez(last);
}

if (typeof module !== "undefined") module.exports = { mpApplyAction, mpMonVivos };
