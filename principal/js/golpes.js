// ===== SISTEMA DE 4 GOLPES (estilo jogos oficiais) =====
// Cada Pokémon tem 4 golpes: os 3 PRIMEIROS são fixos pela espécie e o 4º VARIA (ver golpesComQuarto abaixo):
// o Pokémon do jogador sorteia o 4º uma vez e guarda; o inimigo sorteia um novo a cada encontro. Golpe exclusivo (Ditto/Arceus) não varia.
// (tipo, poder, custo de energia, cooldown e efeitos)
// As habilidades antigas (slots Ataque/Controle/Suporte, loja, UP) continuam no código e nos dados salvos,
// mas ficam DESLIGADAS. Para religar: mude GOLPES_ATIVOS para false.
const GOLPES_ATIVOS = true;
const GOLPES_SLOTS = 4;
const GOLPE_PREFIXO = "g_";
const GOLPES_NOMES_FX = {
  fraco: (v) => `inimigo -${v.p}% de dano (${v.t} ataques)`, vuln: (v) => `inimigo +${v.p}% de dano recebido (${v.t} golpes)`,
  errar: (v) => `inimigo erra ${v.p}% (${v.t} ataques)`, dotPct: (v) => `${v.p}% da vida máx. por ${v.t} turnos`,
  atk: (v) => `+${v.p}% de dano (${v.t} ataques)`, def: (v) => `-${v.p}% de dano recebido (${v.t} golpes)`,
  esq: (v) => `+${v.p}% de esquiva (${v.t} ataques)`, regen: (v) => `regenera ${v.p}%/turno por ${v.t} turnos`,
  espinho: (v) => `devolve ${v.p}% do dano (${v.t} golpes)`, crit: (v) => (typeof v === "object" ? `${v.p}% de crítico (${v.t} ataques)` : `${Math.round(v * 100)}% de crítico`),
  cansaco: (v) => `inimigo perde ${v.p}% de energia (${v.t} ataques)`, selo: (v) => `sela a cura do inimigo (${v.t - 1} turnos)`,
  dor: (v) => `inimigo perde ${v.p}% da vida ao atacar (${v.t}x)`, sobrevive: (v) => `sobrevive a um golpe fatal (${v.t - 1} turnos)`,
  curaTardia: (v) => `cura ${v.p}% em ${v.t - 1} turnos`
};
const GOLPES_NOMES_SIMPLES = {
  drena: (v) => `cura ${Math.round(v * 100)}% do dano`, recuo: (v) => `recuo de ${Math.round(v * 100)}%`, curar: (v) => `recupera ${Math.round(v * 100)}% da vida`,
  energia: (v) => `+${v}% de energia`, escudo: (v) => `escudo de ${Math.round(v * 100)}% da vida`, ignoraResist: () => "ignora resistência", perfura: () => "ignora escudo/defesa",
  roleta: () => "pouco preciso (dano varia)", custoVida: (v) => `paga ${Math.round(v * 100)}% da vida`, pctAtual: (v) => `tira ${Math.round(v * 100)}% da vida atual`,
  fixoForca: (v) => `dano fixo (${Math.round(v * 100)}% da força)`, vinganca: () => "mais forte com pouca vida", forcaVital: () => "mais forte com muita vida",
  exec: (v) => `×${v.mult} se o inimigo < ${Math.round(v.abaixo * 100)}% de vida`, cheia: (v) => `×${v.mult} se o inimigo ≥ ${Math.round(v.acima * 100)}% de vida`,
  gigante: () => "mais forte contra alvos maiores", dissipa: () => "remove bônus do inimigo", rouba: () => "rouba bônus do inimigo", purifica: () => "remove seus efeitos negativos",
  drenaEnergiaPct: (v) => `inimigo perde ${v}% da energia`
};
function golpeDescricao(h) {
  const f = h.fx, p = [];
  if (f.dano) p.push(f.hits ? `${f.hits} golpes de ${f.dano.toFixed(2).replace(".", ",")}× o dano` : `${f.dano.toFixed(2).replace(".", ",")}× o dano`);
  Object.keys(f).forEach((k) => {
    if (k === "dano" || k === "hits") return;
    if (GOLPES_NOMES_FX[k]) p.push(GOLPES_NOMES_FX[k](f[k])); else if (GOLPES_NOMES_SIMPLES[k]) p.push(GOLPES_NOMES_SIMPLES[k](f[k]));
  });
  if (h.atordoar) p.push(`inimigo perde ${h.atordoar} turno${h.atordoar > 1 ? "s" : ""}`);
  return (p.join(" · ") || "Golpe de status") + ".";
}
// Golpes de CONTATO baratos (corpo a corpo, sem recarga): custo de energia +35% pra não ficarem de graça.
// Para ajustar: mude GOLPES_CONTATO_AUMENTO (1.35 = +35%) ou adicione/remova ids da lista.
const GOLPES_CONTATO_AUMENTO = 1.35;
const GOLPES_CONTATO_BARATOS = ["investida", "arranhao", "ataqueRapido", "aquaJato", "chicoteCipo", "chuteBaixo", "golpeKarate", "velocidade", "ferraoVeneno", "garraVeneno", "bicada", "picada", "lambida", "terrorSombrio", "garraMetal", "bala", "beijoDoce", "emboscada", "rasteira"];
(function montarGolpes() {
  const arredonda = (n) => Math.max(5, Math.round(n / 5) * 5);
  GOLPES_LINHAS.forEach((l) => {
    const [id, nome, tipo, poder, extra, op] = l, x = Object.assign({}, extra || {}), o = op || {};
    const h = { nome, tipo, golpe: true, pontos: poder, categoria: poder > 0 ? "golpe" : "status" };
    if (x.atordoar) { h.atordoar = x.atordoar; delete x.atordoar; }
    const fx = {};
    if (poder > 0) fx.dano = Math.round((poder / 65) * 100) / 100;
    Object.assign(fx, x);
    const mult = poder > 0 ? fx.dano * (fx.hits || 1) : 0;
    h.energia = o.e !== undefined ? o.e : poder > 0 ? arredonda(10 + 18 * mult) : 20;
    h.cooldown = o.cd !== undefined ? o.cd : poder > 0 ? (poder * (fx.hits || 1) <= 50 ? 0 : poder * (fx.hits || 1) <= 75 ? 1 : poder * (fx.hits || 1) <= 95 ? 2 : poder * (fx.hits || 1) <= 120 ? 3 : 4) : 3;
    if (poder > 0 && GOLPES_CONTATO_BARATOS.includes(id)) h.energia = Math.round(h.energia * GOLPES_CONTATO_AUMENTO);
    h.fx = fx; h.desc = ""; h.desc = golpeDescricao(h);
    HABILIDADES[GOLPE_PREFIXO + id] = h;
  });
})();
const GOLPES_BASE = {};
Object.keys(HABILIDADES).forEach((k) => { if (k.startsWith(GOLPE_PREFIXO)) { GOLPES_BASE[k] = { e: HABILIDADES[k].energia, d: HABILIDADES[k].desc }; HABILIDADES[k]._energiaBase = HABILIDADES[k].energia; } });
// o sistema antigo (raridade ×1,5–5 e +20% de suporte) roda depois deste arquivo: devolve o custo/descrição originais dos golpes
function golpesRestaurarEnergia() { for (const k in GOLPES_BASE) { const h = HABILIDADES[k]; if (!h) continue; h.energia = GOLPES_BASE[k].e; h.desc = GOLPES_BASE[k].d; h._energiaBase = GOLPES_BASE[k].e; } }
window.golpesRestaurarEnergia = golpesRestaurarEnergia;
window.addEventListener("load", golpesRestaurarEnergia);
setTimeout(golpesRestaurarEnergia, 0);
const GOLPES_POOL = (() => {
  const p = {};
  GOLPES_LINHAS.forEach((l) => {
    const [id, , tipo, poder] = l;
    (p[tipo] = p[tipo] || { a: [[], [], [], []], s: [] });
    if (poder > 0) { const hits = (l[4] && l[4].hits) || 1, t = poder * hits <= 55 ? 0 : poder * hits <= 85 ? 1 : poder * hits <= 110 ? 2 : 3; p[tipo].a[t].push(id); } else p[tipo].s.push(id);
  });
  return p;
})();

// ---- Movesets curados (4 golpes oficiais) das espécies mais conhecidas ----
const GOLPES_CURADOS = {
  1: ["investida", "chicoteCipo", "parasita", "rosnado"], 2: ["chicoteCipo", "folhaNavalha", "parasita", "endurecer"], 3: ["bombaSemente", "bombaLodo", "raioSolar", "sintese"],
  4: ["arranhao", "brasa", "rosnado", "fogoFatuo"], 5: ["arranhao", "rodaFogo", "garraDragao", "fogoFatuo"], 6: ["lancaChamas", "garraDragao", "golpeAereo", "danca4"],
  7: ["investida", "pistolaAgua", "endurecer", "bolhas"], 8: ["mordida", "pulsoAgua", "endurecer", "cascata"], 9: ["hidrobomba", "raioGelado", "cabecaFerro", "protecao"],
  12: ["confusao", "zumbido", "somSono", "dancaBorboleta"], 18: ["aeroJato", "ataqueRapido", "rajadaVento", "danca3"],
  25: ["choqueImpacto", "ataqueRapido", "raio", "voltTackle"], 26: ["raio", "trovao", "bolaEnergia", "carga"],
  38: ["lancaChamas", "psiquico", "fogoFatuo", "diaEnsolarado"], 59: ["lancaChamas", "colisaoFlamejante", "mordida", "danca2"],
  65: ["psiquico", "bolaSombria", "onda", "menteCalma"], 68: ["golpeCruzado", "terremoto", "socoDinamico", "bulkUp"],
  76: ["terremoto", "lancaPedra2", "colisaoDupla", "endurecer"], 80: ["surfar", "psiquico", "raioGelado", "amnesia"],
  94: ["bolaSombria", "bombaLodo", "onda", "hipnose"], 103: ["bombaSemente", "psiquico", "raioSolar", "somSono"],
  112: ["terremoto", "cabecadaPedra", "cabecaFerro", "endurecer"], 115: ["colisaoDupla", "mordida", "socoDinamico", "posePoder"],
  121: ["hidrobomba", "psiquico", "raioGelado", "recuperar"], 123: ["tesouraX", "golpeAereo", "cortar", "agilidade"], 127: ["megacorno", "tesouraX", "terremoto", "danca2"],
  128: ["colisaoDupla", "terremoto", "estrondo", "danca2"], 130: ["cascata", "mordida", "terremoto", "danca4"], 131: ["hidrobomba", "raioGelado", "psiquico", "canto"],
  132: ["investida", "ataqueRapido", "colisaoDupla", "descansar"], 133: ["investida", "ataqueRapido", "mordida", "rosnado"],
  134: ["surfar", "raioGelado", "bolaEnergia", "banhoAgua"], 135: ["trovao", "bolaSombria", "bolaEnergia", "agilidade"], 136: ["lancaChamas", "pulsoNoite", "ataqueRapido", "danca2"],
  142: ["lancaPedra2", "aeroJato", "mordida", "danca3"], 143: ["colisaoDupla", "estrondo", "terremoto", "descansar"], 144: ["raioGelado", "aeroJato", "nevasca", "pouso"],
  145: ["trovao", "aeroJato", "pulsoEletrico", "pouso"], 146: ["lancaChamas", "aeroJato", "ondaCalor", "pouso"], 149: ["investidaDragao", "terremoto", "socoFogo", "danca4"],
  150: ["psiquico", "bolaSombria", "onda", "menteCalma"], 151: ["psiquico", "bolaSombria", "lancaChamas", "danca2"],
  196: ["psiquico", "bolaSombria", "forcaLunar", "reflexo"], 197: ["pulsoNoite", "ataqueSujo", "sopraCura", "provocar"],
  242: ["vozEncantada", "bolaEnergia", "sopraCura", "desejo"], 248: ["lancaPedra2", "crueldade", "terremoto", "danca2"],
  249: ["aeroAtaque", "psicoRajada", "surfar", "pouso"], 250: ["fogoSagrado", "aeroAtaque", "terremoto", "pouso"], 282: ["psiquico", "brilhoLunar", "bolaSombria", "menteCalma"],
  382: ["hidrobomba", "nevasca", "trovao", "chuvaDanca"], 383: ["terremoto", "erupcao", "lancaPedra2", "diaEnsolarado"], 384: ["cometaDraconico", "aeroAtaque", "terremoto", "danca4"],
  445: ["garraDragao", "terremoto", "presaFogo", "danca4"], 448: ["peitoAberto", "socoMeteoro", "terremoto", "danca2"], 470: ["lamina2", "cabecaFerro", "sintese", "danca2"],
  471: ["raioGelado", "nevasca", "bolaSombria", "congelar"], 483: ["cometaDraconico", "canhaoFlash", "trovao", "defesaFerro"], 484: ["hidrobomba", "cometaDraconico", "poderAncestral", "meditar"],
  487: ["golpeFantasma2", "investidaDragao", "terremoto", "pesadelo"], 493: ["gigaImpacto", "hiperfeixe", "terremoto", "danca2"], 658: ["aquaJato", "pulsoNoite", "raioGelado", "ataqueSujo"],
  700: ["vozEncantada", "brilhoLunar", "psiquico", "desejo"], 778: ["garraSombria", "brincar", "golpeFantasma2", "danca2"]
};
const GOLPES_COBERTURA = ["fighting", "ground", "ice", "electric", "rock", "dark", "psychic", "fairy", "flying", "steel", "dragon", "poison", "fire", "water", "grass", "ghost", "bug"];
const GOLPES_CACHE = {};
function golpesSemente(n) { let t = (n * 2654435761) >>> 0; return () => { t = (t + 0x6D2B79F5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
function golpesGerar(esp) {
  const tipos = (typeof TIPOS_POKEMON !== "undefined" && TIPOS_POKEMON[esp]) || ["normal"];
  const rnd = golpesSemente(esp * 7919 + 17);
  const forca = (typeof pegarForcaBase === "function" && pegarForcaBase(esp)) || 70;
  let tier = forca < 55 ? 0 : forca < 80 ? 1 : forca < 105 ? 2 : 3;
  if (typeof LENDARIOS !== "undefined" && (LENDARIOS.includes(esp) || (typeof MITICOS !== "undefined" && MITICOS.includes(esp)))) tier = Math.min(3, tier + 1);
  const usados = new Set();
  const dano = (tipo, t) => {
    const pool = GOLPES_POOL[tipo] || GOLPES_POOL.normal;
    for (const tt of [t, t - 1, t + 1, t - 2, t + 2, 0, 1, 2, 3]) {
      if (tt < 0 || tt > 3) continue;
      const c = pool.a[tt].filter((x) => !usados.has(x));
      if (c.length) { const k = c[Math.floor(rnd() * c.length)]; usados.add(k); return k; }
    }
    return null;
  };
  const util = (tipo) => {
    const lista = (GOLPES_UTIL_TIPO[tipo] || []).concat(GOLPES_UTIL_TIPO.normal).filter((x) => !usados.has(x));
    const pref = (GOLPES_UTIL_TIPO[tipo] || []).filter((x) => !usados.has(x));
    const c = pref.length && rnd() < 0.75 ? pref : lista;
    const k = c[Math.floor(rnd() * c.length)]; usados.add(k); return k;
  };
  const m = [];
  m.push(dano(tipos[0], tier));
  m.push(tipos[1] ? dano(tipos[1], tier) : dano(tipos[0], Math.max(0, tier - 1)));
  const cob = GOLPES_COBERTURA.filter((t) => !tipos.includes(t));
  m.push(dano(cob[Math.floor(rnd() * cob.length)], Math.max(0, tier - (tipos[1] ? 1 : 0))));
  m.push(util(tipos[Math.floor(rnd() * tipos.length)]));
  return m.filter(Boolean);
}
function golpesBaseDe(id) {
  const esp = especieDe(id);
  if (GOLPES_CACHE[esp]) return GOLPES_CACHE[esp];
  const tiposProntos = typeof TIPOS_POKEMON !== "undefined" && !!TIPOS_POKEMON[esp];
  let lista = (GOLPES_CURADOS[esp] || golpesGerar(esp)).slice();
  const sig = typeof EXCLUSIVAS_ESPECIE !== "undefined" ? EXCLUSIVAS_ESPECIE[esp] : null;
  const chaves = lista.map((k) => GOLPE_PREFIXO + k);
  if (sig && HABILIDADES[sig]) chaves[3] = sig; // golpe exclusivo da espécie (Ditto, Arceus, Pikachu, Mew...) ocupa o 4º slot
  while (chaves.length < GOLPES_SLOTS) chaves.push(GOLPE_PREFIXO + "investida");
  const r = chaves.filter((k) => HABILIDADES[k]).slice(0, GOLPES_SLOTS);
  if (tiposProntos || GOLPES_CURADOS[esp]) GOLPES_CACHE[esp] = r;
  return r;
}
window.golpesBaseDe = golpesBaseDe;

// ---- 4º golpe variável ----
// Mantém o "papel" do 4º golpe da espécie: se era de status, sorteia outro de status (tipos da espécie + gerais);
// se era de ataque, sorteia outro ataque do mesmo degrau de poder (tipos da espécie). O original também continua possível.
function golpesPoolQuarto(id, base) {
  const esp = especieDe(id), orig = base[3], h = HABILIDADES[orig];
  const sig = typeof EXCLUSIVAS_ESPECIE !== "undefined" ? EXCLUSIVAS_ESPECIE[esp] : null;
  if (!orig || (sig && orig === sig)) return null; // exclusivo da espécie: fixo
  const usados = new Set(base.slice(0, 3));
  const tipos = (typeof TIPOS_POKEMON !== "undefined" && TIPOS_POKEMON[esp]) || ["normal"];
  let ids = [];
  if (h && h.golpe && h.pontos > 0) {
    const pw = h.pontos * ((h.fx && h.fx.hits) || 1), t = pw <= 55 ? 0 : pw <= 85 ? 1 : pw <= 110 ? 2 : 3;
    tipos.forEach((tp) => { ids = ids.concat((GOLPES_POOL[tp] && GOLPES_POOL[tp].a[t]) || []); });
  } else {
    tipos.forEach((tp) => { ids = ids.concat(GOLPES_UTIL_TIPO[tp] || []); });
    ids = ids.concat(GOLPES_UTIL_TIPO.normal || []);
  }
  const pool = [...new Set(ids.map((k) => GOLPE_PREFIXO + k))].filter((k) => HABILIDADES[k] && !usados.has(k));
  if (!pool.includes(orig)) pool.push(orig);
  return pool;
}
function golpesSortearQuarto(id, base) {
  const pool = golpesPoolQuarto(id, base);
  return pool && pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
}
function golpesComQuarto(base, quarto) {
  const l = base.slice();
  if (quarto && HABILIDADES[quarto] && l.length >= 4 && !l.slice(0, 3).includes(quarto)) l[3] = quarto;
  return l;
}
// Pokémon do jogador: o 4º é sorteado na 1ª vez e fica salvo (guarda a espécie junto, porque a chave pode ser reaproveitada ou o Pokémon evoluir)
const GOLPE4_CHAVE = "golpe4Pokemon";
let _golpe4Mapa = null; // cópia em memória (evita ler o localStorage a cada atualização dos botões)
function golpe4Individual(id, base) {
  try {
    if (!Array.isArray(inventario) || !inventario.some((k) => Number(k) === Number(id))) return null; // só Pokémon do inventário guardam
    const esp = especieDe(id), pool = golpesPoolQuarto(id, base);
    if (!pool) return null;
    if (!_golpe4Mapa) { try { _golpe4Mapa = JSON.parse(localStorage.getItem(GOLPE4_CHAVE) || "{}") || {}; } catch (_) { _golpe4Mapa = {}; } }
    const s = _golpe4Mapa[id];
    if (s && s.e === esp && pool.includes(s.k)) return s.k;
    const k = pool[Math.floor(Math.random() * pool.length)];
    _golpe4Mapa[id] = { e: esp, k };
    try { localStorage.setItem(GOLPE4_CHAVE, JSON.stringify(_golpe4Mapa)); } catch (_) {}
    return k;
  } catch (_) { return null; }
}
// Inimigo: o 4º é sorteado a cada encontro (sorteioHabilidadeInimigo zera o sorteio quando aparece um inimigo novo)
let _golpe4Inimigo = null; // { id, k }
window.golpesInimigoLista = function () {
  const base = golpesBaseDe(enemyId);
  if (!_golpe4Inimigo || _golpe4Inimigo.id !== enemyId) _golpe4Inimigo = { id: enemyId, k: golpesSortearQuarto(enemyId, base) };
  return golpesComQuarto(base, _golpe4Inimigo.k);
};
// golpes do Pokémon do jogador: se ele aprendeu algo com MT (mt.js), vale a lista salva; senão os 3 fixos da espécie + o 4º sorteado dele
function golpesDe(id) {
  const salvos = typeof window.mtGolpesSalvos === "function" ? window.mtGolpesSalvos(id) : null;
  if (salvos) return salvos.slice();
  const base = golpesBaseDe(id);
  return golpesComQuarto(base, golpe4Individual(id, base));
}
window.golpesDe = golpesDe;

// ---- Ganchos: troca o sistema antigo de slots pelo de golpes ----
const _golpesOrig = { habilidadesEquipadas, habilidadeInicial, sorteioHabilidadeInimigo, abrirHabilidades, atualizarBotaoSlot2, cliqueSlotHabilidade, mpSlotsHabilidade, garantirAdaptarArceus, completarTresHabilidades };
habilidadesEquipadas = function (id = playerId) {
  if (!GOLPES_ATIVOS) return _golpesOrig.habilidadesEquipadas(id);
  const multi = !!document.querySelector(".game")?.classList.contains("multiplayer-active");
  const copiada = typeof dittoHabilidadeCopiada === "function" ? dittoHabilidadeCopiada(id) : null;
  const l = golpesDe(id).slice();
  while (l.length < GOLPES_SLOTS) l.push(null);
  const r = l.map((k, i) => { if (i === 0 && copiada) k = copiada; if (!k || !HABILIDADES[k]) return null; return k; });
  return multi ? golpesSubstituirSoSolo(id, r) : r;
};
// Golpes "soSolo" (exclusivos da espécie, ex.: Descida Dragão do Rayquaza) não funcionam em raid/duelo.
// Em vez de o slot sumir, entra um golpe comum no lugar (o 4º original da espécie ou um golpe do tipo dela).
function golpesSubstituirSoSolo(id, lista) {
  const esp = especieDe(id), usados = new Set(lista.filter((k) => k && HABILIDADES[k] && !HABILIDADES[k].soSolo));
  const orig = (GOLPES_CURADOS[esp] || golpesGerar(esp) || []).map((k) => GOLPE_PREFIXO + k);
  const tipos = (typeof TIPOS_POKEMON !== "undefined" && TIPOS_POKEMON[esp]) || ["normal"];
  let extra = [];
  tipos.forEach((tp) => { extra = extra.concat(((GOLPES_POOL[tp] && GOLPES_POOL[tp].a) || []).flat().map((k) => GOLPE_PREFIXO + k)); });
  const cand = [...orig, ...extra, GOLPE_PREFIXO + "investida"].filter((k) => HABILIDADES[k] && !HABILIDADES[k].soSolo);
  return lista.map((k) => {
    if (!k || !HABILIDADES[k]) return k || null;
    if (!HABILIDADES[k].soSolo) return k;
    const novo = cand.find((c) => !usados.has(c));
    if (novo) usados.add(novo);
    return novo || null;
  });
}
mpSlotsHabilidade = function (id) {
  if (!GOLPES_ATIVOS) return _golpesOrig.mpSlotsHabilidade(id);
  const copiada = typeof dittoHabilidadeCopiada === "function" ? dittoHabilidadeCopiada(id) : null;
  const l = golpesDe(id).slice();
  while (l.length < GOLPES_SLOTS) l.push(null);
  const r = l.map((k, i) => { if (i === 0 && copiada) k = copiada; return k && HABILIDADES[k] ? k : null; });
  return golpesSubstituirSoSolo(id, r).map((k) => k || "");
};
habilidadeInicial = function (chave, forcada) { return GOLPES_ATIVOS ? null : _golpesOrig.habilidadeInicial(chave, forcada); };
garantirAdaptarArceus = function () { if (!GOLPES_ATIVOS) _golpesOrig.garantirAdaptarArceus(); };
completarTresHabilidades = function () { if (!GOLPES_ATIVOS) _golpesOrig.completarTresHabilidades(); };
// Inimigo: escolhe um dos 4 golpes da espécie dele (que ele consiga pagar) a cada vez que tenta usar um
window.golpesEscolherInimigo = function () {
  if (!GOLPES_ATIVOS || typeof enemyId === "undefined") return;
  const l = window.golpesInimigoLista().filter((k) => HABILIDADES[k] && HABILIDADES[k].energia <= enemyEnergy);
  if (!l.length) { habilidadeInimigo = null; return; }
  const ataques = l.filter((k) => HABILIDADES[k].fx && (HABILIDADES[k].fx.dano || HABILIDADES[k].fx.fixoForca));
  const lista = ataques.length && Math.random() < 0.65 ? ataques : l;
  habilidadeInimigo = lista[Math.floor(Math.random() * lista.length)];
};
sorteioHabilidadeInimigo = function () {
  if (!GOLPES_ATIVOS) return _golpesOrig.sorteioHabilidadeInimigo();
  _golpe4Inimigo = null; // inimigo novo: sorteia o 4º golpe de novo
  const l = typeof enemyId !== "undefined" ? window.golpesInimigoLista() : [];
  return l.length ? l[Math.floor(Math.random() * l.length)] : null;
};

// ---- Botões dos 4 golpes ----
(function criarBotao4() {
  const b3 = document.getElementById("skillButton3");
  if (!b3 || document.getElementById("skillButton4")) return;
  const b4 = b3.cloneNode(false);
  b4.id = "skillButton4"; b4.title = "Golpe 4"; b4.style.display = "none"; b4.textContent = "GOLPE 4";
  b3.after(b4);
  b4.addEventListener("click", () => cliqueSlotHabilidade(3));
})();
function golpeRotulo(k) { const h = HABILIDADES[k]; const s = typeof SIMBOLOS_TIPOS !== "undefined" && h.tipo ? (SIMBOLOS_TIPOS[h.tipo] || "") + " " : ""; return s + h.nome.toUpperCase(); }
function golpeDica(k) { const h = HABILIDADES[k]; return `${h.nome}${h.tipo && typeof NOMES_TIPOS_PT !== "undefined" ? " (" + NOMES_TIPOS_PT[h.tipo] + ")" : ""} — ${h.energia} de energia, recarga ${h.cooldown}. ${h.desc}`; }
atualizarBotaoSlot2 = function () {
  if (!GOLPES_ATIVOS) return _golpesOrig.atualizarBotaoSlot2();
  const b = document.getElementById("attackButton2");
  if (!b || document.querySelector(".game")?.classList.contains("multiplayer-active")) return;
  const eq = habilidadesEquipadas();
  if (eq[0]) { b.textContent = golpeRotulo(eq[0]); b.title = golpeDica(eq[0]); } else b.textContent = "ATAQUE 2";
  [1, 2, 3].forEach((i) => {
    const bt = document.getElementById("skillButton" + (i + 1));
    if (!bt) return;
    const k = eq[i];
    bt.style.display = k ? "" : "none";
    if (!k) return;
    bt.disabled = false; bt.textContent = golpeRotulo(k); bt.title = golpeDica(k);
    const pronto = playerEnergy >= HABILIDADES[k].energia && cooldownHab(playerId, k) <= 0 && playerHealth > 0 && enemyHealth > 0;
    bt.classList.toggle("heavy-ready", pronto); bt.classList.toggle("heavy-unready", !pronto);
  });
};
cliqueSlotHabilidade = function (i) {
  if (!GOLPES_ATIVOS) return _golpesOrig.cliqueSlotHabilidade(i);
  if (document.querySelector(".game")?.classList.contains("multiplayer-active")) {
    const mm = window.mpMonAtual?.();
    const k = mm && typeof mpSkillsDe === "function" ? mpSkillsDe(mm)[i] : habilidadeNoSlot(playerId, i);
    if (k) window.mpAttack?.("skill", k, i);
    return;
  }
  const k = habilidadeNoSlot(playerId, i);
  if (!k) return;
  if (window.exclusivasEscolha?.(k)) return;
  usarHabilidadeSolo(k);
};
window.mpSlotsExtraUI = function (mm, liberado) {
  const lista = typeof mpSkillsDe === "function" ? mpSkillsDe(mm) : [mm.skill || "", "", "", ""];
  [1, 2, 3].forEach((i) => {
    const bt = document.getElementById("skillButton" + (i + 1));
    if (!bt) return;
    const k = lista[i], h = k && HABILIDADES[k] && !HABILIDADES[k].soSolo ? HABILIDADES[k] : null;
    bt.style.display = h ? "" : "none";
    if (!h) return;
    bt.textContent = GOLPES_ATIVOS && h.golpe ? golpeRotulo(k) : h.nome.toUpperCase();
    bt.disabled = !liberado;
    const pronto = !!liberado && mm.energy >= h.energia && Number(mm[MP_CD_CAMPOS[i]] || 0) <= 0;
    bt.classList.toggle("heavy-ready", pronto); bt.classList.toggle("heavy-unready", !pronto);
  });
};

// ---- Tela "HABILIDADES" vira "GOLPES" (só leitura, bonita) ----
const GOLPES_COR_TIPO = { normal: "#A8A878", fire: "#F08030", water: "#6890F0", electric: "#F8D030", grass: "#78C850", ice: "#98D8D8", fighting: "#C03028", poison: "#A040A0", ground: "#E0C068", flying: "#A890F0", psychic: "#F85888", bug: "#A8B820", rock: "#B8A038", ghost: "#705898", dragon: "#7038F8", dark: "#705848", steel: "#B8B8D0", fairy: "#EE99AC" };
function golpeCartaHtml(k) {
  const h = HABILIDADES[k], gol = !!h.golpe, cor = (h.tipo && GOLPES_COR_TIPO[h.tipo]) || "#ffd54a";
  const tipoNome = h.tipo && typeof NOMES_TIPOS_PT !== "undefined" ? NOMES_TIPOS_PT[h.tipo] : "";
  const icone = h.tipo && typeof iconeTipo === "function" ? iconeTipo(h.tipo) : "";
  const cat = !gol ? "⭐ Exclusivo" : h.pontos > 0 ? "⚔️ Ataque" : "✨ Status";
  const chips = String(h.desc || "").replace(/\.$/, "").split(" · ").filter(Boolean).map((c) => `<span class="gp-chip">${c}</span>`).join("");
  const poder = gol && h.pontos > 0 ? `<div class="gp-stat"><b>${h.pontos}</b><small>Poder</small></div>` : `<div class="gp-stat"><b>—</b><small>Poder</small></div>`;
  return `<div class="gp-card${gol ? "" : " gp-exclusivo"}" style="--c:${cor}"><div class="gp-head">${icone}<span class="gp-nome">${h.nome}</span>${tipoNome ? `<span class="gp-tag">${tipoNome}</span>` : ""}<span class="gp-tag">${cat}</span></div>`
    + `<div class="gp-stats">${poder}<div class="gp-stat"><b>${h.energia}</b><small>⚡ Energia</small></div><div class="gp-stat"><b>${h.cooldown}</b><small>⏳ Recarga</small></div></div><div class="gp-chips">${chips}</div></div>`;
}
abrirHabilidades = function (id) {
  if (!GOLPES_ATIVOS) return _golpesOrig.abrirHabilidades(id);
  let modal = document.getElementById("skillsModal");
  if (!modal) { modal = document.createElement("section"); modal.id = "skillsModal"; modal.className = "mp-modal"; document.body.appendChild(modal); }
  const mega = typeof megaCardsDetalhes === "function" ? megaCardsDetalhes(id) : "";
  const megaTxt = typeof megaTextoDetalhes === "function" ? megaTextoDetalhes(id) : "";
  modal.innerHTML = `<div class="mp-box gp-box"><h2 class="gp-titulo">⚔️ Golpes de ${pegarPokemon(id).replace(/-/g, " ")}</h2><p class="gp-sub">4 golpes (da espécie ou aprendidos com MT 💿) · o ataque normal serve de reserva</p>`
    + golpesDe(id).map(golpeCartaHtml).join("")
    + (mega ? `<div class="gp-mega"><h3>⚡ MEGA / 🦖 G-MAX</h3><div class="mega-wrap">${mega}</div>${megaTxt ? `<p class="gp-sub">${megaTxt}</p>` : ""}</div>` : "")
    + `<button type="button" id="skillsClose" class="mp-btn">Fechar</button></div>`;
  modal.style.display = "flex";
  document.getElementById("skillsClose").onclick = () => { modal.style.display = "none"; };
};
const _btnHab = document.getElementById("skillsButton");
if (_btnHab && GOLPES_ATIVOS) _btnHab.textContent = "⚔️ GOLPES";
