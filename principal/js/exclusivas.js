
const EXCLUSIVAS_NOVAS = {
  aprender: { nome: "Aprender", exclusivo: 151, soSolo: true, pontos: 99, energia: 10, cooldown: 0, fx: { especial: "aprender" },
    desc: "EXCLUSIVA DO MEW. Copia a habilidade dos 3 últimos Pokémon que ELE DERROTOU (menos Arceus e Ditto). Ao usar, abre uma aba para escolher qual das 3 usar (uma de cada vez)." },
  menteSuprema: { nome: "Mente Suprema", exclusivo: 150, pontos: 99, energia: 35, cooldown: 5, fx: { dano: 1.5, perfura: true, roubaEnergia: 10 },
    desc: "EXCLUSIVA DO MEWTWO. 1,5× o dano ignorando escudo, defesa e esquiva do inimigo, e rouba 10% da energia máxima dele (você fica com até 10% da sua)." },
  mundoReverso: { nome: "Mundo Reverso", exclusivo: 487, soSolo: true, pontos: 99, energia: 30, cooldown: 7, fx: { especial: "reverso" },
    desc: "EXCLUSIVA DO GIRATINA. Por 4 turnos as vantagens de tipo se invertem para os dois lados: o que era super eficaz vira pouco eficaz e vice-versa; imunidade vira super eficaz." },
  renascer: { nome: "Renascer", exclusivo: 250, soSolo: true, pontos: 99, energia: 40, cooldown: 8, fx: { especial: "renascer" },
    desc: "EXCLUSIVA DO HO-OH. Preparação: só funciona se você USAR a habilidade antes de morrer. Fica armada por 2 ataques do inimigo; se ele for derrotado nesse tempo, renasce com 50% da vida (1 vez)." },
  soneca: { nome: "Soneca", exclusivo: 143, soSolo: true, pontos: 99, energia: 5, cooldown: 8, fx: { curar: 0.6, def: { p: 50, t: 3 }, especial: "soneca" },
    desc: "EXCLUSIVA DO SNORLAX. Recupera 60% da vida e recebe 50% menos dano nos próximos 3 golpes, mas gasta TODA a energia que sobrar." },
  mudarForma: { nome: "Mudar Forma", exclusivo: 386, soSolo: true, pontos: 99, energia: 20, cooldown: 3, fx: { especial: "deoxys" },
    desc: "EXCLUSIVA DO DEOXYS. Alterna entre forma de ATAQUE (+60% de dano nos próximos 4 ataques) e forma de DEFESA (-50% de dano recebido nos próximos 4 golpes). Dura 5 turnos." },
  adaptarTipo: { nome: "Adaptar Tipo", exclusivo: 133, soSolo: true, pontos: 99, energia: 25, cooldown: 7, fx: { especial: "tipoAdapt" },
    desc: "EXCLUSIVA DO EEVEE. Escolha um tipo: por 5 turnos todos os seus golpes são super eficazes contra Pokémon desse tipo e você não leva dano super eficaz (no máximo neutro)." },
  trovaoCadeia: { nome: "Trovão em Cadeia", exclusivo: 25, soSolo: true, pontos: 99, energia: 30, cooldown: 5, fx: { dano: 0.6, hits: 3, especial: "cadeia" },
    desc: "EXCLUSIVA DO PIKACHU. 3 choques seguidos de 60% do dano cada. Cada choque tem 20% de chance de paralisar: o inimigo perde o próximo turno." },
  canhaoCasco: { nome: "Canhão de Casco", exclusivo: 9, soSolo: true, pontos: 99, energia: 35, cooldown: 5, fx: { dano: 2.2, perfura: true, especial: "canhao" },
    desc: "EXCLUSIVA DO BLASTOISE. 2,2× o dano ignorando escudo, defesa e esquiva do inimigo. O recuo deixa o Blastoise sem atacar no turno seguinte." },
  parasita: { nome: "Parasita", exclusivo: 3, soSolo: true, pontos: 99, energia: 25, cooldown: 5, fx: { dotPct: { p: 5, t: 4 }, especial: "parasita" },
    desc: "EXCLUSIVA DO VENUSAUR. Planta uma semente: o inimigo perde 5% da vida máxima dele por turno durante 4 turnos, e o Venusaur recupera exatamente o mesmo valor." },
  pesadelo: { nome: "Pesadelo", exclusivo: 94, soSolo: true, pontos: 99, energia: 30, cooldown: 6, fx: { errar: { p: 50, t: 3 }, especial: "pesadelo" },
    desc: "EXCLUSIVA DO GENGAR. O inimigo erra 50% dos ataques nos próximos 3 ataques dele. Em troca, o Gengar leva 35% a mais de dano nos próximos 3 golpes." },
  descidaDragao: { nome: "Descida Dragão", exclusivo: 384, soSolo: true, pontos: 99, energia: 40, cooldown: 8, fx: { atk: { p: 100, t: 3 }, especial: "descida" },
    desc: "EXCLUSIVA DO RAYQUAZA. Por 3 ataques o dano dele é DOBRADO, e por 3 turnos ele fica imune a golpes de Voador, Gelo e Dragão." },
  pararTempo: { nome: "Parar o Tempo", exclusivo: 483, soSolo: true, pontos: 99, energia: 70, cooldown: 8, fx: { especial: "parar" },
    desc: "EXCLUSIVA DO DIALGA. O inimigo perde os próximos 2 turnos. Custa 70 de energia." },
  dobrarEspaco: { nome: "Dobrar o Espaço", exclusivo: 484, soSolo: true, pontos: 99, energia: 30, cooldown: 5, fx: { dano: 1, espinho: { p: 50, t: 1 } },
    desc: "EXCLUSIVA DO PALKIA. Acerta o inimigo com 1× o dano e dobra o espaço: no próximo golpe que receber, devolve 50% do dano para quem atacou." },
  aerojato: { nome: "Aerojato", exclusivo: 249, soSolo: true, pontos: 99, energia: 30, cooldown: 6, fx: { curar: 0.3, esq: { p: 60, t: 3 } },
    desc: "EXCLUSIVA DO LUGIA. Recupera 30% da vida e ganha 60% de esquiva nos próximos 3 ataques recebidos." },
  chuvaTorrencial: { nome: "Chuva Torrencial", exclusivo: 382, soSolo: true, pontos: 99, energia: 35, cooldown: 7, fx: { atk: { p: 50, t: 4 }, especial: "chuva" },
    desc: "EXCLUSIVA DO KYOGRE. Chama a chuva por 4 turnos: +50% de dano nos próximos 4 ataques e golpes de FOGO causam 50% menos dano nele." },
  solEscaldante: { nome: "Sol Escaldante", exclusivo: 383, soSolo: true, pontos: 99, energia: 35, cooldown: 7, fx: { atk: { p: 50, t: 4 }, especial: "sol" },
    desc: "EXCLUSIVA DO GROUDON. Abre o sol forte por 4 turnos: +50% de dano nos próximos 4 ataques e golpes de ÁGUA causam 50% menos dano nele." },
  aura: { nome: "Aura", exclusivo: 448, soSolo: true, pontos: 99, energia: 25, cooldown: 4, fx: { dano: 1.5, vinganca: 1 },
    desc: "EXCLUSIVA DO LUCARIO. 1,5× o dano, que cresce até +100% conforme a vida dele baixa (com a vida quase no fim, chega a quase 3×)." },
  cantoMortal: { nome: "Canto Mortal", exclusivo: 131, soSolo: true, pontos: 99, energia: 12, cooldown: 8,
    fx: { fraco: { p: 20, t: 3 }, drenaEnergiaPct: 20, atk: { p: 20, t: 3 }, regen: { p: 5, t: 3 } },
    desc: "EXCLUSIVA DA LAPRAS. O canto enfraquece o inimigo: ele causa 20% menos dano nos próximos 3 ataques e perde 20% da energia que tem. A Lapras ganha +20% de dano nos próximos 3 ataques e regenera 5% da vida máxima por turno durante 3 turnos. Custa 90 de energia." },
  disfarce: { nome: "Disfarce", exclusivo: 778, soSolo: true, pontos: 99, energia: 15, cooldown: 8, fx: { especial: "disfarce" },
    desc: "EXCLUSIVA DO MIMIKYU. O disfarce já vem armado no começo de toda batalha: o 1º golpe recebido causa 0 de dano. Usar a habilidade arma o disfarce de novo depois que ele quebrar." },
  guardaMaravilha: { nome: "Guarda Maravilha", exclusivo: 292, soSolo: true, pontos: 99, energia: 25, cooldown: 7, fx: { especial: "guarda" },
    desc: "EXCLUSIVA DO SHEDINJA. Por 4 turnos só leva dano de golpes SUPER EFICAZES: qualquer outro golpe causa 0 de dano." },
  eloDestino: { nome: "Elo do Destino", exclusivo: 202, soSolo: true, pontos: 99, energia: 30, cooldown: 8, fx: { especial: "elo" },
    desc: "EXCLUSIVA DO WOBBUFFET. Preparação: fica armada por 2 ataques do inimigo. Se o Wobbuffet for derrotado nesse tempo, leva o inimigo junto (ele também é derrotado)." },
  preguica: { nome: "Preguiça", exclusivo: 289, soSolo: true, pontos: 99, energia: 25, cooldown: 8, fx: { especial: "preguica" },
    desc: "EXCLUSIVA DO SLAKING. Por 6 turnos o dano dele é TRIPLICADO, mas ele só ataca em turnos alternados: depois de cada ataque, o turno seguinte é perdido de preguiça." },
  trocaPostura: { nome: "Troca de Postura", exclusivo: 681, soSolo: true, pontos: 99, energia: 20, cooldown: 3, fx: { especial: "postura" },
    desc: "EXCLUSIVA DO AEGISLASH. Alterna entre a postura de ESPADA (+60% de dano nos próximos 4 ataques) e a de ESCUDO (-50% de dano recebido nos próximos 4 golpes). Dura 5 turnos." },
  ilusao: { nome: "Ilusão", exclusivo: 571, soSolo: true, pontos: 99, energia: 15, cooldown: 6, fx: { especial: "ilusao" },
    desc: "EXCLUSIVA DO ZOROARK. O inimigo ataca uma cópia falsa e ERRA o primeiro ataque. A ilusão já vem pronta no começo da batalha; usar a habilidade cria outra para o próximo ataque do inimigo." },
  protean: { nome: "Protean", exclusivo: 658, soSolo: true, pontos: 99, energia: 25, cooldown: 6, fx: { especial: "protean" },
    desc: "EXCLUSIVA DO GRENINJA. Por 5 turnos muda para o tipo que for SUPER EFICAZ contra o inimigo e ganha +20% de dano." }
};
Object.assign(HABILIDADES, EXCLUSIVAS_NOVAS);
(function reajustarEnergiaHabilidades() {
  if (window.__energiaHabReajustada) return; window.__energiaHabReajustada = true;
  Object.values(HABILIDADES).forEach((h) => {
    if (!h || !Number.isFinite(h.energia) || h.energia <= 0) return;
    const devolve = h.fx && (h.fx.energia || h.fx.roubaEnergia);
    h.energia += (h.energia >= 15 && !devolve) ? 20 : 10;
  });
})();
Object.assign(EXCLUSIVAS_ESPECIE, { 151: "aprender", 150: "menteSuprema", 487: "mundoReverso", 250: "renascer", 143: "soneca", 386: "mudarForma", 133: "adaptarTipo", 25: "trovaoCadeia", 9: "canhaoCasco", 3: "parasita", 94: "pesadelo", 384: "descidaDragao", 483: "pararTempo", 484: "dobrarEspaco", 249: "aerojato", 382: "chuvaTorrencial", 383: "solEscaldante", 448: "aura", 131: "cantoMortal", 778: "disfarce", 292: "guardaMaravilha", 202: "eloDestino", 289: "preguica", 681: "trocaPostura", 571: "ilusao", 658: "protean" });
const CHAVES_TURNOS = ["transforma", "deoxys", "reverso", "renascer", "tipoAdapt", "descida", "chuva", "sol", "postura", "guarda", "elo", "preguica", "protean"];

const efx = () => (typeof fxJogador !== "undefined" && fxJogador[playerId]) || null;
const emSolo = () => !document.querySelector(".game")?.classList.contains("multiplayer-active");

function exclusivasMenu(titulo, subtitulo, itens) {
  let modal = document.getElementById("exclusivasModal");
  if (!modal) { modal = document.createElement("section"); modal.id = "exclusivasModal"; modal.className = "mp-modal"; document.body.appendChild(modal); }
  modal.innerHTML = `<div class="mp-box"><h2>${titulo}</h2><p><small>${subtitulo}</small></p>${itens.map((x, i) => `<div class="skill-row ex-row">${x.html}<button data-i="${i}" ${x.desativado ? "disabled" : ""}>${x.botao || "ESCOLHER"}</button></div>`).join("")}<button id="exFechar">CANCELAR</button></div>`;
  modal.classList.add("open");
  modal.querySelector("#exFechar").onclick = () => modal.classList.remove("open");
  modal.querySelectorAll("button[data-i]").forEach((b) => b.onclick = () => { modal.classList.remove("open"); itens[Number(b.dataset.i)].aoEscolher(); });
}
function exclusivasPodeUsar(h, k) {
  const st = document.getElementById("statusText");
  if (attacking || playerHealth <= 0 || enemyHealth <= 0) return false;
  if (tempoRecuperacao(playerId) > 0) { st.textContent = "Este Pokémon não pode lutar agora."; return false; }
  const cdH = cooldownHab(playerId, k);
  if (cdH > 0) { st.textContent = `${h.nome} disponível em ${cdH} turno${cdH > 1 ? "s" : ""}.`; return false; }
  if (playerEnergy < h.energia) { st.textContent = `Energia insuficiente para ${h.nome}! (${h.energia})`; return false; }
  return true;
}
function exclusivasEscolha(k) {
  if (k === "transforma") { dittoAbrirEscolha(); return true; }
  if (k === "aprender") { mewAbrirEscolha(); return true; }
  if (k === "adaptarTipo") { eeveeAbrirEscolha(); return true; }
  return false;
}
window.exclusivasEscolha = exclusivasEscolha;

const DITTO_ESPECIE = 132, DITTO_MAX_HISTORICO = 10;
const dittoHistorico = JSON.parse(localStorage.getItem("dittoHistorico") || "{}");
let exEncontro = 0;
let dittoJaRegistrado = -1;
let exAssinatura = "";
function salvarDittoHistorico() { localStorage.setItem("dittoHistorico", JSON.stringify(dittoHistorico)); }

function dittoTransformacao(id) {
  try {
    if (id === undefined || especieDe(id) !== DITTO_ESPECIE) return null;
    const n = Number(id);
    const t = n === Number(playerId) ? (efx() && efx().transforma) : n === Number(enemyId) ? (efeitosInimigo.fx && efeitosInimigo.fx.transforma) : null;
    return t && t.t > 0 && t.id ? t : null;
  } catch (e) { return null; }
}
const NAO_COPIAVEL = ["aprender", "transforma", "adaptarTipo"];
function dittoFormaId(id) { const t = dittoTransformacao(id); return t ? t.id : id; }
function dittoHabilidadeCopiada(id) { const t = dittoTransformacao(id); return t && t.hab && HABILIDADES[t.hab] ? t.hab : null; }

function dittoRegistrarAtaque() {
  try {
    if (especieDe(playerId) !== DITTO_ESPECIE || dittoJaRegistrado === exEncontro) return;
    const alvo = especieDe(enemyId);
    if (!alvo || alvo === DITTO_ESPECIE) return;
    dittoJaRegistrado = exEncontro;
    const hab = NAO_COPIAVEL.includes(habilidadeInimigo) ? null : (habilidadeInimigo || null);
    const lista = dittoHistorico[playerId] = (dittoHistorico[playerId] || []).filter((x) => !(x.id === alvo && x.hab === hab));
    lista.unshift({ id: alvo, hab });
    if (lista.length > DITTO_MAX_HISTORICO) lista.length = DITTO_MAX_HISTORICO;
    salvarDittoHistorico();
  } catch (e) {}
}
let dittoEscolhaPendente = null;
function dittoAbrirEscolha() {
  const h = HABILIDADES.transforma;
  if (!exclusivasPodeUsar(h, "transforma")) return;
  const lista = dittoHistorico[playerId] || [];
  if (!lista.length) { document.getElementById("statusText").textContent = "Ditto ainda não enfrentou ninguém! Dê pelo menos 1 ataque em um Pokémon para poder copiá-lo."; return; }
  lista.forEach((x) => carregarTiposPokemon(x.id));
  exclusivasMenu("🧬 TRASFORMA", `Escolha em quem virar por 6 turnos (copia forma e habilidade; o level continua o do Ditto). Custa ${h.energia} de energia.`, lista.map((x) => ({
    html: `<img src="${baseUrl}${x.id}.gif" alt="" width="56" height="56" style="object-fit:contain;float:left;margin-right:10px"><strong>${pegarPokemon(x.id).replace(/-/g, " ")}</strong> <span>${htmlTiposPokemon(x.id)}</span><small>Habilidade: ${x.hab && HABILIDADES[x.hab] ? HABILIDADES[x.hab].nome : "sem habilidade"}</small>`,
    botao: "VIRAR ESTE", aoEscolher: () => { dittoEscolhaPendente = x; usarHabilidadeSolo("transforma"); }
  })));
}
function dittoAplicarTransformacao(turnos) {
  const e = dittoEscolhaPendente; dittoEscolhaPendente = null;
  if (!e) return `${pegarPokemon(playerId)} tentou usar Trasforma, mas não escolheu ninguém!`;
  const antes = pegarPokemon(playerId);
  const srcAntes = document.getElementById("playerSprite")?.src;
  fxDoJogador().transforma = { p: 0, t: turnos, id: e.id, hab: e.hab };
  exclusivasSincronizar(true);
  if (typeof animarTransformacaoBatalha === "function") animarTransformacaoBatalha(srcAntes);
  return `🧬 ${antes} usou Trasforma e virou ${pegarPokemon(e.id).replace(/-/g, " ")} por 6 turnos!` + (e.hab && HABILIDADES[e.hab] ? ` Agora o ATAQUE 2 é ${HABILIDADES[e.hab].nome}.` : "");
}

const mewAprendidas = JSON.parse(localStorage.getItem("mewAprendidas") || "{}");
let mewJaRegistrado = -1;
function exclusivasVitoria() {
  try {
    if (especieDe(playerId) !== 151 || mewJaRegistrado === exEncontro) return;
    mewJaRegistrado = exEncontro;
    const de = especieDe(enemyId), k = habilidadeInimigo;
    if (de === 493 || de === DITTO_ESPECIE || !k || !HABILIDADES[k] || NAO_COPIAVEL.includes(k) || k === "adaptar") return;
    const lista = mewAprendidas[playerId] = (mewAprendidas[playerId] || []).filter((x) => x.hab !== k);
    lista.unshift({ hab: k, de });
    if (lista.length > 3) lista.length = 3;
    localStorage.setItem("mewAprendidas", JSON.stringify(mewAprendidas));
  } catch (e) {}
}
window.exclusivasVitoria = exclusivasVitoria;
function mewAbrirEscolha() {
  const st = document.getElementById("statusText");
  if (attacking || playerHealth <= 0 || enemyHealth <= 0) return;
  const lista = mewAprendidas[playerId] || [];
  if (!lista.length) { st.textContent = "Mew ainda não derrotou ninguém! Vença um Pokémon para aprender a habilidade dele."; return; }
  const cd = cooldownHab(playerId, "aprender");
  exclusivasMenu("🔮 APRENDER", "Habilidades copiadas dos 3 últimos Pokémon que você derrotou. Escolha UMA para usar agora." + (cd > 0 ? ` (recarga: ${cd} turno${cd > 1 ? "s" : ""})` : ""), lista.map((x) => {
    const h = HABILIDADES[x.hab];
    return { html: `<strong>${h.nome}</strong> <small>(de ${pegarPokemon(x.de).replace(/-/g, " ")})</small><small>${h.desc}</small><small>Energia: ${h.energia} · Recarga: ${h.cooldown} turnos</small>`,
      botao: "USAR", desativado: cd > 0 || playerEnergy < h.energia, aoEscolher: () => usarHabilidadeSolo(x.hab, "aprender") };
  }));
}

let eeveeTipoPendente = null;
function eeveeAbrirEscolha() {
  const h = HABILIDADES.adaptarTipo;
  if (!exclusivasPodeUsar(h, "adaptarTipo")) return;
  const doInimigo = tiposPokemon(enemyId);
  exclusivasMenu("🌈 ADAPTAR TIPO", `Por 5 turnos seus golpes são super eficazes contra o tipo escolhido e você não leva dano super eficaz. ⭐ = tipo do inimigo atual. Custa ${h.energia} de energia.`,
    Object.keys(NOMES_TIPOS_PT).map((t) => ({ html: `${iconeTipo(t)} <strong>${NOMES_TIPOS_PT[t]}</strong> ${doInimigo.includes(t) ? "⭐" : ""}`, botao: "ESCOLHER", aoEscolher: () => { eeveeTipoPendente = t; usarHabilidadeSolo("adaptarTipo"); } })));
}

function exclusivaEfeito(h, lado = "player") {
  const inim = lado === "enemy";
  const f = inim ? efeitosInimigo.fx : fxDoJogador(), nome = pegarPokemon(inim ? enemyId : playerId).replace(/-/g, " ");
  const visual = () => { if (inim) mostrarPokemonAgora(enemyId, "enemy"); else exclusivasSincronizar(true); };
  switch (h.fx.especial || (h.fx.transforma && "transforma")) {
    case "soneca": if (inim) enemyEnergy = 0; else playerEnergy = 0; return `😴 ${nome} dormiu e gastou toda a energia!`;
    case "reverso": f.reverso = { p: 0, t: 5 }; return "🔄 MUNDO REVERSO! Por 4 turnos as vantagens de tipo estão invertidas!";
    case "renascer": f.renascer = { p: 0, t: 3 }; return inim ? `🪽 ${nome} preparou Renascer! Se cair nos próximos 2 turnos dele, volta com 50% da vida.` : "🪽 Renascer armado! Se cair nos próximos 2 ataques do inimigo, volta com 50% da vida.";
    case "deoxys": {
      const modo = f.deoxys && f.deoxys.t > 0 && f.deoxys.modo === "atk" ? "def" : "atk";
      delete f.atk; delete f.def;
      f.deoxys = { p: 0, t: 6, modo };
      if (modo === "atk") f.atk = { p: 60, t: 4 }; else f.def = { p: 50, t: 4 };
      visual();
      return modo === "atk" ? "🧪 Forma de ATAQUE! +60% de dano nos próximos 4 ataques." : "🧪 Forma de DEFESA! -50% de dano recebido nos próximos 4 golpes.";
    }
    case "disfarce": f.disfarce = { t: 1 }; return `🎭 ${nome} armou o Disfarce! O próximo golpe recebido causa 0 de dano.`;
    case "guarda": f.guarda = { p: 0, t: 5 }; return `✨ Guarda Maravilha! ${nome} só leva dano de golpes super eficazes por 4 turnos.`;
    case "elo": f.elo = { p: 0, t: 3 }; return inim ? `🔗 ${nome} preparou o Elo do Destino! Se cair nos próximos 2 turnos dele, leva o seu Pokémon junto.` : "🔗 Elo do Destino armado! Se cair nos próximos 2 ataques do inimigo, ele cai junto.";
    case "preguica": { f.preguica = { p: 0, t: 7, descansa: false, mod: 1 }; return `😴 ${nome} entrou no modo Preguiça! Dano ×3 por 6 turnos, mas só ataca em turnos alternados.`; }
    case "postura": {
      const modo = f.postura && f.postura.t > 0 && f.postura.modo === "atk" ? "def" : "atk";
      delete f.atk; delete f.def;
      f.postura = { p: 0, t: 6, modo };
      if (modo === "atk") f.atk = { p: 60, t: 4 }; else f.def = { p: 50, t: 4 };
      visual();
      return modo === "atk" ? "⚔️ Postura de ESPADA! +60% de dano nos próximos 4 ataques." : "🛡️ Postura de ESCUDO! -50% de dano recebido nos próximos 4 golpes.";
    }
    case "ilusao": {
      const alvo = inim ? fxDoJogador() : efeitosInimigo.fx;
      alvo.errar = { p: 100, t: 1 };
      return `🪞 ${nome} criou uma ilusão! ${pegarPokemon(inim ? playerId : enemyId).replace(/-/g, " ")} vai atacar a cópia falsa e errar o próximo ataque.`;
    }
    case "protean": {
      const t = proteanMelhorTipo(inim ? tiposPokemon(playerId) : tiposPokemon(enemyId));
      f.protean = { p: 0, t: 6, tipo: t };
      visual();
      return `🔷 Protean! ${nome} virou o tipo ${NOMES_TIPOS_PT[t]}: golpes super eficazes e +20% de dano por 5 turnos.`;
    }
    case "tipoAdapt": {
      let t = eeveeTipoPendente; eeveeTipoPendente = null;
      if (inim) { const alvo = tiposPokemon(playerId); t = alvo[Math.floor(Math.random() * alvo.length)]; }
      if (!t) return "Nenhum tipo escolhido!";
      f.tipoAdapt = { p: 0, t: 6, tipo: t };
      return `🌈 ${inim ? nome + " vai acertar em cheio" : "Seus golpes são super eficazes contra"} o tipo ${NOMES_TIPOS_PT[t]} por 5 turnos! ${inim ? "" : "E você não leva dano super eficaz!"}`;
    }
    case "cadeia": {
      if (![0, 1, 2].some(() => Math.random() < 0.2)) return "";
      if (inim) { fxDoJogador().errar = { p: 100, t: 1 }; return `⚡ ${pegarPokemon(playerId).replace(/-/g, " ")} ficou paralisado e vai errar o próximo ataque!`; }
      efeitosInimigo.atordoado = Math.max(efeitosInimigo.atordoado || 0, 1);
      return `⚡ ${pegarPokemon(enemyId).replace(/-/g, " ")} ficou paralisado e perde o próximo turno!`;
    }
    case "canhao": {
      if (inim) efeitosInimigo.atordoado = Math.max(efeitosInimigo.atordoado || 0, 1); else fxDoJogador().errar = { p: 100, t: 1 };
      return `💥 O recuo do canhão deixa ${nome} sem atacar no próximo turno!`;
    }
    case "parasita": {
      const turnos = inim ? dotJogador.turnos : efeitosInimigo.dotTurnos, d = inim ? dotJogador.dano : efeitosInimigo.dotDano;
      if (turnos !== 4 || !(d > 0)) return "";
      f.regen = { p: d / (inim ? enemyMaxHealth : playerMaxHealth) * 100, t: 4 };
      return `🌱 Semente plantada! ${nome} recupera ${d} de vida por turno durante 4 turnos.`;
    }
    case "pesadelo": {
      f.vuln = { p: 35, t: 3 };
      return `😈 ${nome} fica vulnerável: leva +35% de dano nos próximos 3 golpes!`;
    }
    case "descida": {
      f.descida = { p: 0, t: 4 };
      return `🐉 ${nome} desceu como um dragão! Dano dobrado por 3 ataques e imune a Voador, Gelo e Dragão por 3 turnos.`;
    }
    case "parar": {
      if (inim) { fxDoJogador().errar = { p: 100, t: 2 }; return `⏳ O tempo parou! ${pegarPokemon(playerId).replace(/-/g, " ")} vai errar os próximos 2 ataques!`; }
      efeitosInimigo.atordoado = Math.max(efeitosInimigo.atordoado || 0, 2);
      return `⏳ O tempo parou! ${pegarPokemon(enemyId).replace(/-/g, " ")} perde os próximos 2 turnos!`;
    }
    case "chuva": f.chuva = { p: 0, t: 5 }; return `🌧️ Chuva Torrencial! ${nome} causa +50% de dano por 4 ataques e golpes de Fogo causam metade do dano nele.`;
    case "sol": f.sol = { p: 0, t: 5 }; return `☀️ Sol Escaldante! ${nome} causa +50% de dano por 4 ataques e golpes de Água causam metade do dano nele.`;
    case "transforma": {
      if (!inim) return "";
      const alvo = dittoFormaId(playerId), hab = habilidadeEquipada(playerId);
      f.transforma = { p: 0, t: h.fx.transforma, id: especieDe(alvo), hab: hab && !NAO_COPIAVEL.includes(hab) && hab !== "adaptar" ? hab : null };
      mostrarPokemonAgora(enemyId, "enemy");
      return `🧬 ${nome} virou ${pegarPokemon(f.transforma.id).replace(/-/g, " ")} por 6 turnos!`;
    }
  }
  return "";
}
function exclusivaEfeitoInimigo(h) { return exclusivaEfeito(h, "enemy"); }
window.exclusivaEfeitoInimigo = exclusivaEfeitoInimigo;
function habilidadeInimigoAtual() {
  let k = habilidadeInimigo;
  const t = dittoTransformacao(enemyId);
  if (t && t.hab && HABILIDADES[t.hab]) k = t.hab;
  if (k && HABILIDADES[k] && HABILIDADES[k].fx && HABILIDADES[k].fx.especial === "aprender") k = sortearHabilidade();
  return k && HABILIDADES[k];
}
window.habilidadeInimigoAtual = habilidadeInimigoAtual;
function exclusivaDefesaTipo(f, m, tipo) {
  if (!f || !tipo) return m;
  if (f.descida && f.descida.t > 0 && ["flying", "ice", "dragon"].includes(tipo)) return 0;
  if (f.chuva && f.chuva.t > 0 && tipo === "fire") return m * 0.5;
  if (f.sol && f.sol.t > 0 && tipo === "water") return m * 0.5;
  return m;
}
window.exclusivaDefesaTipoInimigo = (m, tipo) => exclusivaDefesaTipo(efeitosInimigo && efeitosInimigo.fx, m, tipo);
window.exclusivaMultInimigo = function (m, tipoGolpe) {
  if (emSolo()) m = exclusivaDefesaTipo(efx(), m, tipoGolpe);
  const ta = efeitosInimigo.fx && efeitosInimigo.fx.tipoAdapt;
  if (ta && ta.t > 0 && tiposPokemon(playerId).includes(ta.tipo)) m = Math.max(m, 2);
  const meu = efx() && efx().tipoAdapt;
  if (meu && meu.t > 0 && m > 1 && emSolo()) m = 1;
  return m;
};

// ===== Passivas de início de batalha: Mimikyu (Disfarce) e Zoroark (Ilusão) =====
function exclusivasInicioJogador(f) {
  try {
    if (!emSolo()) return;
    const esp = especieDe(playerId);
    if (esp === 778) f.disfarce = { t: 1 };
    if (esp === 571 && efeitosInimigo && efeitosInimigo.fx) efeitosInimigo.fx.errar = { p: 100, t: 1 };
  } catch (e) {}
}
function exclusivasInicioInimigo() {
  try {
    if (!emSolo()) return;
    const esp = especieDe(enemyId), f = efeitosInimigo.fx;
    if (esp === 778) f.disfarce = { t: 1 };
    if (esp === 571) fxDoJogador().errar = { p: 100, t: 1 };
  } catch (e) {}
}

// ===== Protean (Greninja): muda para o tipo mais eficaz contra o alvo =====
function proteanMelhorTipo(tiposAlvo) {
  let melhor = "normal", nota = -Infinity;
  Object.keys(NOMES_TIPOS_PT).forEach((t) => {
    const ataque = window.multiplicadorTipo(t, tiposAlvo);
    const recebido = Math.max(0, ...tiposAlvo.map((ta) => window.multiplicadorTipo(ta, [t])));
    const n = ataque * 10 - recebido; // prioriza o que é mais eficaz; desempata pelo que sofre menos dano
    if (n > nota) { nota = n; melhor = t; }
  });
  return melhor;
}
function proteanTipoDe(id) {
  try {
    if (!emSolo()) return null;
    const n = Number(id), p = efx(), e = efeitosInimigo && efeitosInimigo.fx;
    if (p && p.protean && p.protean.t > 0 && n === Number(playerId)) return p.protean.tipo;
    if (e && e.protean && e.protean.t > 0 && n === Number(enemyId)) return e.protean.tipo;
  } catch (x) {}
  return null;
}
(function () {
  const tp = window.tiposPokemon;
  window.tiposPokemon = function (id, ...r) { const t = proteanTipoDe(id); return t ? [t] : tp.call(this, id, ...r); };
})();

// ===== Elo do Destino (Wobbuffet): se cair com o elo armado, leva o inimigo junto =====
function exclusivasElo(status) { // Wobbuffet do jogador caiu
  const f = efx();
  if (!f || !f.elo || f.elo.t <= 0 || !emSolo() || enemyHealth <= 0) return false;
  delete f.elo;
  enemyHealth = 0;
  status.textContent = `🔗 ${pegarPokemon(playerId).replace(/-/g, " ")} usou o Elo do Destino e levou ${pegarPokemon(enemyId).replace(/-/g, " ")} junto!`;
  avisoEfeito = status.textContent;
  return true;
}
window.exclusivasElo = exclusivasElo;
function exclusivasEloInimigo(status) { // Wobbuffet inimigo caiu
  const f = efeitosInimigo.fx;
  if (!f || !f.elo || f.elo.t <= 0 || enemyHealth > 0 || !emSolo() || playerHealth <= 0) return false;
  delete f.elo;
  playerHealth = 0;
  status.textContent = `🔗 ${pegarPokemon(enemyId).replace(/-/g, " ")} usou o Elo do Destino e levou ${pegarPokemon(playerId).replace(/-/g, " ")} junto!`;
  avisoEfeito = status.textContent;
  return true;
}
window.exclusivasEloInimigo = exclusivasEloInimigo;

function exclusivasRenascer(status) {
  const f = efx();
  if (!f || !f.renascer || f.renascer.t <= 0 || !emSolo()) return false;
  delete f.renascer;
  dotJogador = { dano: 0, turnos: 0 };
  playerHealth = Math.max(1, Math.ceil(playerMaxHealth * 0.5));
  status.textContent = `🪽 ${pegarPokemon(playerId).replace(/-/g, " ")} renasceu das cinzas com ${playerHealth} de vida!`;
  avisoEfeito = status.textContent;
  return true;
}
window.exclusivasRenascer = exclusivasRenascer;
function exclusivasRenascerInimigo(status) {
  const f = efeitosInimigo.fx;
  if (!f || !f.renascer || f.renascer.t <= 0 || enemyHealth > 0 || !emSolo()) return false;
  delete f.renascer;
  enemyHealth = Math.max(1, Math.ceil(enemyMaxHealth * 0.5));
  status.textContent = `🪽 ${pegarPokemon(enemyId).replace(/-/g, " ")} renasceu das cinzas com ${enemyHealth} de vida!`;
  avisoEfeito = status.textContent;
  return true;
}
window.exclusivasRenascerInimigo = exclusivasRenascerInimigo;

(function () {
  const orig = window.multiplicadorTipo;
  window.multiplicadorTipo = function (ataque, defensor) {
    const m = orig.call(this, ataque, defensor);
    let rev = false; try { rev = emSolo() && !!((efx() && efx().reverso && efx().reverso.t > 0) || (efeitosInimigo.fx && efeitosInimigo.fx.reverso && efeitosInimigo.fx.reverso.t > 0)); } catch (e) {}
    return rev ? (m === 0 ? 2 : 1 / m) : m;
  };
})();

function exclusivaSprite(lado = "player") {
  const mega = typeof megaSprite === "function" ? megaSprite(lado) : null; if (mega) return mega;
  const inim = lado === "enemy", f = inim ? efeitosInimigo.fx : efx(); if (!f) return null;
  const esp = especieDe(inim ? enemyId : playerId);
  if (f.deoxys && f.deoxys.t > 0 && esp === 386) return f.deoxys.modo === "atk" ? 10001 : 10002;
  if (f.postura && f.postura.t > 0 && esp === 681 && f.postura.modo === "atk") return 10026; // Aegislash na forma Espada (Blade)
  return null;
}

function exclusivaTick(f) {
  let acabou = false;
  CHAVES_TURNOS.forEach((k) => { if (f[k]) { f[k].t--; if (f[k].t <= 0) { delete f[k]; acabou = true; } } });
  if (!acabou) return;
  if (f === efeitosInimigo.fx) mostrarPokemonAgora(enemyId, "enemy");
  else exclusivasSincronizar(false);
}
function exclusivasNovoInimigo() { exEncontro++; exclusivasInicioInimigo(); exclusivasSincronizar(); }
window.dittoRestaurar = () => exclusivasSincronizar(false);

function exclusivasSincronizar(animar) {
  try {
    const forma = dittoFormaId(playerId) === playerId ? 0 : dittoFormaId(playerId);
    const assinatura = forma + "|" + (exclusivaSprite() || "") + "|" + (proteanTipoDe(playerId) || "");
    if (assinatura === exAssinatura && !animar) return;
    exAssinatura = assinatura;
    const t = dittoTransformacao(playerId);
    if (t) carregarTiposPokemon(t.id).then(() => { mostrarPokemonAgora(playerId, "player"); atualizarVida(); });
    mostrarPokemonAgora(playerId, "player");
    playerStrength = calcularForcaNivel(playerId, playerLevel);
    const img = document.getElementById("playerSprite");
    if (img && animar !== undefined) { img.classList.remove("transformando"); void img.offsetWidth; img.classList.add("transformando"); setTimeout(() => img.classList.remove("transformando"), 900); }
    if (typeof atualizarBotaoSlot2 === "function") atualizarBotaoSlot2();
    atualizarVida();
  } catch (e) {}
}

(function () {
  const mapeia = (nome) => { const o = window[nome]; if (typeof o !== "function") return; window[nome] = function (id, ...r) { return o.call(this, dittoFormaId(id), ...r); }; };
  ["tiposPokemon", "pegarPokemon", "raridadePokemon", "htmlRaridade", "corRaridade", "defesaEspecial", "aplicarDefesaEspecial", "avisoDefesaEspecial"].forEach(mapeia);
  const calc = window.calcularForcaNivel;
  window.calcularForcaNivel = function (numero, level) {
    const f = dittoFormaId(numero);
    if (f === numero) return calc.call(this, numero, level);
    return pegarForcaBase(f) + ((level - 1) * 15) + Number(pokemonStats[numero]?.forcaBonus || 0);
  };
})();
if (typeof escalarEnergiaHabilidades === "function") escalarEnergiaHabilidades();

// Habilidades fortes demais para o que custavam: custo final de energia (valor já escalado)
const ENERGIA_AJUSTADA = {
  adaptar: 240,        // Arceus: era 140
  mudarForma: 220,     // Deoxys: era 160
  trocaPostura: 220,   // Aegislash (mesma ideia do Deoxys)
  menteSuprema: 220,   // Mewtwo: era 180
  aura: 220,           // Lucario: era 180
  cantoMortal: 140,    // Lapras: era 90
  mordidaVital: 180,   // era 140
  golpeForte: 65,      // era 45 (1,8× de dano com recarga de 2)
  investida: 80,       // era 60
  concentracao: 75,    // era 50
  muralha: 90,         // era 60
  intimidar: 80,       // era 60
  furia: 80,           // era 60
  golpeInaugural: 80   // era 60
};
(function aumentarEnergiaPoderosas() {
  if (window.__energiaPoderosasAjustada) return; window.__energiaPoderosasAjustada = true;
  Object.keys(ENERGIA_AJUSTADA).forEach((k) => {
    const h = HABILIDADES[k]; if (!h) return;
    h.energia = ENERGIA_AJUSTADA[k];
    if (typeof h.desc === "string") h.desc = h.desc.replace(/Custa \d+ de energia/g, `Custa ${h.energia} de energia`);
  });
})();

// Suportes que valem para a equipe toda (solo em modo equipe) ou para o parceiro (raid/dupla): custam 20% a mais de energia
(function suporteEquipeCustaMais() {
  if (window.__suporteEquipeCusto) return; window.__suporteEquipeCusto = true;
  if (typeof suporteCompartilha !== "function") return;
  Object.keys(HABILIDADES).forEach((k) => {
    const h = HABILIDADES[k];
    if (!h || h.exclusivo || !Number.isFinite(h.energia) || h.energia <= 0 || !suporteCompartilha(h)) return;
    h.energia = Math.ceil(h.energia * 1.2);
    if (typeof h.desc === "string") h.desc += " (Afeta a equipe/parceiro: custa 20% a mais de energia.)";
  });
})();
