
const MEGA_CONFIG = {
  ataquesNecessarios: 10,
  pontosNormal: 1,
  pontosSuper: 2,
  turnos: 25,
  energia: 350,
  curaAoEvoluir: 15,
  chanceSuperMG: 5,
  turnosSuperMG: 5,
  danoExtra: 50,
  defesaExtra: 35,
  defesaShinyVsMega: 10,
  defesaMegaVsMega: 15,
  danoNormalVsMega: 50
};

const MEGA_FORMAS = {
  3:   [{ id: 10033 }],
  6:   [{ id: 10034, rotulo: "X" }, { id: 10035, rotulo: "Y" }],
  9:   [{ id: 10036 }],
  15:  [{ id: 10090 }],
  18:  [{ id: 10073 }],
  65:  [{ id: 10037 }],
  80:  [{ id: 10071 }],
  94:  [{ id: 10038 }],
  115: [{ id: 10039 }],
  127: [{ id: 10040 }],
  130: [{ id: 10041 }],
  142: [{ id: 10042 }],
  150: [{ id: 10043, rotulo: "X" }, { id: 10044, rotulo: "Y" }],
  181: [{ id: 10045 }],
  208: [{ id: 10072 }],
  212: [{ id: 10046 }],
  214: [{ id: 10047 }],
  229: [{ id: 10048 }],
  248: [{ id: 10049 }],
  254: [{ id: 10065 }],
  257: [{ id: 10050 }],
  260: [{ id: 10064 }],
  282: [{ id: 10051 }],
  302: [{ id: 10066 }],
  303: [{ id: 10052 }],
  306: [{ id: 10053 }],
  308: [{ id: 10054 }],
  310: [{ id: 10055 }],
  319: [{ id: 10070 }],
  323: [{ id: 10087 }],
  334: [{ id: 10067 }],
  354: [{ id: 10056 }],
  359: [{ id: 10057 }],
  362: [{ id: 10074 }],
  373: [{ id: 10089 }],
  376: [{ id: 10076 }],
  380: [{ id: 10062 }],
  381: [{ id: 10063 }],
  384: [{ id: 10079 }],
  428: [{ id: 10088 }],
  445: [{ id: 10058 }],
  448: [{ id: 10059 }],
  460: [{ id: 10060 }],
  531: [{ id: 10069 }],
  719: [{ id: 10075 }]
};

const MEGA_EFEITOS = {
  10033: [["regen",3],["espinhos",15],["resistSuper",20],["curaInicial",15],["sangra",2,3],["energiaTurno",2]],
  10034: [["crescente",3,30],["sangra",3,3],["crit",20,1.6],["furia",25],["golpeN",4,70],["vampiro",6],["espinhos",8]],
  10035: [["brasa",3],["sobrecarga",30],["exec",30,35],["expor",25,20],["eco",25,40],["energiaTurno",3],["esquivaBaixa",15]],
  10036: [["teto",30],["escudo",20],["golpeN",3,60],["reembolso",4],["regen",2],["guardaCheia",15],["resistSuper",15]],
  10090: [["eco",35,50],["paralisa",12],["abertura",80],["esquiva",15],["sangra",3,2],["crit",18,1.5]],
  10073: [["esquiva",18],["esquivaBaixa",20],["cdMenos",3],["enfraquece",25,20],["crit",15,1.5],["reembolso",3]],
  10037: [["reembolso",6],["drenaEn",6],["expor",30,25],["cdMenos",2],["crit",15,1.8],["escudo",15],["paralisa",12]],
  10071: [["guardaCheia",15],["regen",2],["teto",25],["contra",30,40],["escudo",18],["purificar"]],
  10038: [["esquiva",25],["paralisa",15],["sangra",2,4],["abertura",60],["contra",20,40],["drenaEn",5]],
  10039: [["eco",40,40],["vampiro",10],["sobrevive",25],["energiaTurno",3],["furia",25],["reativo",3]],
  10040: [["crit",30,1.7],["golpeN",2,35],["furia",30],["exec",25,30],["abertura",60],["vampiro",5]],
  10041: [["enfraquece",40,25],["gigante",25],["purificar"],["reativo",4],["furia",28],["esquivaBaixa",12]],
  10042: [["abertura",100],["exec",25,30],["cdMenos",4],["esquivaBaixa",22],["crit",20,1.6],["esquiva",12]],
  10043: [["crit",25,2.0],["furia",40],["espinhos",10],["vampiro",8],["exec",25,40],["sobrecarga",25],["abertura",80],["resistSuper",20]],
  10044: [["energiaTurno",4],["drenaEn",8],["sobrecarga",35],["expor",35,30],["reembolso",8],["crit",20,1.8],["escudo",20],["esquiva",15]],
  10045: [["paralisa",20],["resistSuper",15],["eco",25,35],["energiaTurno",2],["sobrecarga",18],["drenaEn",4]],
  10072: [["teto",20],["espinhos",25],["guardaCheia",20],["purificar"],["resistSuper",25],["contra",20,40]],
  10046: [["golpeN",3,70],["sangra",2,5],["vampiro",5],["esquiva",12],["crit",20,1.6],["reativo",3]],
  10047: [["furia",45],["sobrevive",20],["gigante",20],["reativo",3],["golpeN",3,60],["vampiro",7]],
  10048: [["sangra",4,3],["brasa",2],["enfraquece",30,20],["exec",20,25],["furia",22],["esquivaBaixa",15]],
  10049: [["contra",25,50],["resistSuper",15],["guardaCheia",20],["curaInicial",10],["vampiro",4],["teto",25],["furia",20]],
  10065: [["esquiva",22],["crescente",3,25],["eco",25,60],["regen",2],["crit",15,1.5],["cdMenos",4]],
  10050: [["crit",25,1.7],["exec",30,40],["ultimoFolego",25],["abertura",50],["furia",30],["brasa",2],["crescente",2,20]],
  10064: [["teto",30],["escudo",15],["regen",3],["contra",20,40],["purificar"],["resistSuper",20],["guardaCheia",15]],
  10051: [["escudo",25],["ultimoFolego",30],["expor",20,25],["reembolso",5],["resistSuper",18],["cdMenos",6]],
  10066: [["espinhos",20],["drenaEn",5],["sobrevive",35],["esquivaBaixa",15],["enfraquece",25,15],["contra",20,40]],
  10052: [["golpeN",4,90],["vampiro",12],["reativo",5],["escudo",12],["guardaCheia",15],["espinhos",10]],
  10053: [["teto",18],["resistSuper",25],["espinhos",8],["curaInicial",12],["escudo",15],["guardaCheia",18]],
  10054: [["crescente",4,32],["furia",20],["esquiva",14],["cdMenos",5],["crit",18,1.6],["esquivaBaixa",15]],
  10055: [["abertura",70],["paralisa",18],["sobrecarga",20],["drenaEn",3],["crit",15,1.5],["esquiva",12]],
  10070: [["vampiro",15],["exec",35,40],["sangra",4,2],["gigante",15],["abertura",60],["crit",22,1.6]],
  10087: [["brasa",2],["espinhos",18],["sobrevive",15],["regen",1],["teto",28],["contra",20,40]],
  10067: [["ultimoFolego",20],["escudo",18],["enfraquece",20,15],["energiaTurno",2],["esquivaBaixa",12],["regen",3]],
  10056: [["sangra",3,4],["contra",25,60],["expor",15,15],["curaInicial",6],["drenaEn",4],["paralisa",12]],
  10057: [["crit",35,1.6],["exec",25,35],["esquiva",10],["drenaEn",4],["abertura",60],["esquivaBaixa",15]],
  10074: [["paralisa",22],["enfraquece",30,30],["teto",28],["reativo",2],["resistSuper",18],["esquivaBaixa",14]],
  10089: [["furia",30],["crescente",2,24],["golpeN",5,100],["eco",20,30],["crit",20,1.7],["vampiro",8],["resistSuper",15]],
  10076: [["sobrecarga",25],["guardaCheia",15],["teto",22],["crit",12,1.5],["cdMenos",6],["resistSuper",20],["exec",20,30]],
  10062: [["escudo",22],["resistSuper",25],["esquiva",20],["energiaTurno",1],["regen",2],["esquivaBaixa",18],["purificar"]],
  10063: [["crit",20,1.8],["expor",20,20],["abertura",40],["curaInicial",5],["sobrecarga",25],["energiaTurno",3],["esquiva",15]],
  10079: [["crescente",3,36],["resistSuper",20],["gigante",30],["regen",2],["sobrevive",30],["crit",25,1.8],["furia",30],["exec",25,40]],
  10088: [["eco",35,45],["esquivaBaixa",25],["ultimoFolego",18],["enfraquece",15,10],["crit",20,1.6],["esquiva",15]],
  10058: [["crit",22,1.7],["sangra",3,3],["sobrecarga",15],["cdMenos",8],["exec",25,35],["vampiro",8],["golpeN",4,80]],
  10059: [["crescente",4,40],["ultimoFolego",30],["reembolso",3],["espinhos",12],["crit",20,1.6],["furia",25],["abertura",60]],
  10060: [["guardaCheia",18],["paralisa",14],["regen",2],["expor",25,20],["teto",25],["enfraquece",25,15]],
  10069: [["regen",4],["curaInicial",20],["energiaTurno",3],["purificar"],["escudo",10],["esquivaBaixa",15],["ultimoFolego",25]],
  10075: [["espinhos",14],["sobrevive",20],["resistSuper",20],["esquiva",12],["escudo",15],["guardaCheia",15],["reativo",4]],
};

const MEGA_FX = {
  crit: (c, m) => `🎯 Crítico: ${c}% de chance de causar ×${m} de dano`,
  exec: (a, p) => `🗡️ Execução: +${p}% de dano se o inimigo estiver com menos de ${a}% de vida`,
  furia: (p) => `😡 Fúria: +${p}% de dano com menos de 50% de vida`,
  crescente: (p, mx) => `📈 Crescente: +${p}% de dano a cada turno de Mega (até +${mx}%)`,
  abertura: (p) => `⚔️ Abertura: o 1º ataque da Mega causa +${p}% de dano`,
  sobrecarga: (p) => `🔋 Sobrecarga: +${p}% de dano com 70%+ de energia`,
  golpeN: (n, p) => `💥 Golpe Final: todo ${n}º ataque causa +${p}% de dano`,
  gigante: (p) => `🦣 Caçador de Gigantes: +${p}% de dano se o inimigo tem mais de 75% de vida`,
  eco: (c, p) => `🔁 Eco: ${c}% de chance de acertar de novo com ${p}% do dano`,
  vampiro: (p) => `🧛 Vampirismo: cura ${p}% do dano causado`,
  reembolso: (p) => `♻️ Reembolso: cada ataque devolve ${p}% da energia máxima`,
  enfraquece: (c, p) => `📉 Enfraquecer: ${c}% de chance de o inimigo causar -${p}% de dano por 2 ataques`,
  expor: (c, p) => `🎯 Expor: ${c}% de chance de o inimigo receber +${p}% de dano por 2 golpes`,
  paralisa: (c) => `⚡ Paralisia: ${c}% de chance de o inimigo perder o próximo turno`,
  sangra: (p, t) => `🩸 Sangramento: cada ataque faz o inimigo perder ${p}% da vida máx. por ${t} turnos`,
  drenaEn: (p) => `🪫 Dreno: cada ataque tira ${p}% da energia máxima do inimigo`,
  esquiva: (p) => `💨 Esquiva: +${p}% de chance de esquivar`,
  esquivaBaixa: (p) => `🌫️ Sombra: +${p}% de esquiva com menos de 50% de vida`,
  teto: (p) => `🧱 Casca Dura: nenhum golpe tira mais de ${p}% da sua vida máxima`,
  espinhos: (p) => `🌵 Espinhos: devolve ${p}% do dano recebido`,
  contra: (c, p) => `↩️ Contra-ataque: ${c}% de chance de devolver ${p}% do dano recebido`,
  sobrevive: (p) => `🪽 Resistir: sobrevive 1x a um golpe fatal com 1 de vida e recupera ${p}% depois`,
  resistSuper: (p) => `🛡️ Blindagem: -${p}% de dano de golpes super eficazes`,
  guardaCheia: (p) => `🏰 Guarda Alta: -${p}% de dano recebido com mais de 70% de vida`,
  escudo: (p) => `🔰 Escudo: ao evoluir ganha escudo de ${p}% da vida máxima`,
  curaInicial: (p) => `💚 Vigor: ao evoluir recupera ${p}% da vida máxima`,
  regen: (p) => `🌿 Regeneração: +${p}% da vida máxima por turno`,
  energiaTurno: (p) => `⚡ Fluxo: +${p}% da energia máxima por turno`,
  brasa: (p) => `🔥 Brasa: o inimigo perde ${p}% da vida máx. por turno (nunca o derrota)`,
  cdMenos: (n) => `⏩ Ritmo: a recarga do ataque 2 cai 1 turno extra a cada ${n} turnos`,
  ultimoFolego: (p) => `❤️‍🔥 Último Fôlego: abaixo de 30% de vida recupera ${p}% (1x)`,
  purificar: () => `✨ Purificar: remove sangramento/veneno de você a cada turno`,
  reativo: (p) => `🔌 Reativo: ao ser atingido ganha ${p}% da energia máxima`
};
// ===== GIGANTAMAX (mesma estrutura da Mega; botão único: se tiver mega e gmax, escolhe no menu) =====
const GMAX_CONFIG = { turnos: 15, danoMinPct: 0.15 };
const GMAX_FORMAS = {
  3: [{ id: 10195 }], 6: [{ id: 10196 }], 9: [{ id: 10197 }], 12: [{ id: 10198 }], 25: [{ id: 10199 }], 52: [{ id: 10200 }],
  68: [{ id: 10201 }], 94: [{ id: 10202 }], 99: [{ id: 10203 }], 131: [{ id: 10204 }], 133: [{ id: 10205 }], 143: [{ id: 10206 }],
  569: [{ id: 10207 }], 809: [{ id: 10208 }], 812: [{ id: 10209 }], 815: [{ id: 10210 }], 818: [{ id: 10211 }], 823: [{ id: 10212 }],
  826: [{ id: 10213 }], 834: [{ id: 10214 }], 839: [{ id: 10215 }], 841: [{ id: 10216 }], 842: [{ id: 10217 }], 844: [{ id: 10218 }],
  849: [{ id: 10219 }], 851: [{ id: 10220 }], 858: [{ id: 10221 }], 861: [{ id: 10222 }], 869: [{ id: 10223 }], 879: [{ id: 10224 }], 884: [{ id: 10225 }]
};
// Movimento G-Max oficial de cada um (traduzido para os efeitos do jogo) + bônus extras ("bufada")
const GMAX_EFEITOS = {
  10195: [["sangra",4,4],["regen",3],["resistSuper",15],["crit",15,1.5]],                       // G-Max Vine Lash
  10196: [["sangra",4,4],["brasa",2],["furia",30],["crit",20,1.6]],                             // G-Max Wildfire
  10197: [["sangra",4,4],["escudo",25],["resistSuper",15],["teto",25]],                         // G-Max Cannonade
  10198: [["paralisa",25],["sangra",4,2],["esquiva",15],["enfraquece",30,20]],                  // G-Max Befuddle
  10199: [["paralisa",35],["sobrecarga",30],["crit",20,1.6],["energiaTurno",3]],                // G-Max Volt Crash
  10200: [["eco",30,50],["crit",25,1.7],["reembolso",4],["esquiva",12]],                        // G-Max Gold Rush
  10201: [["crit",35,2.0],["golpeN",3,80],["furia",30],["exec",25,35]],                         // G-Max Chi Strike
  10202: [["paralisa",25],["drenaEn",6],["esquivaBaixa",20],["sangra",3,3]],                    // G-Max Terror
  10203: [["expor",35,30],["crit",20,1.6],["espinhos",12],["furia",25]],                        // G-Max Foam Burst
  10204: [["teto",25],["resistSuper",30],["guardaCheia",20],["escudo",20]],                     // G-Max Resonance
  10205: [["enfraquece",40,30],["regen",3],["curaInicial",20],["esquiva",15]],                  // G-Max Cuddle
  10206: [["regen",4],["curaInicial",30],["teto",30],["vampiro",8]],                            // G-Max Replenish
  10207: [["sangra",4,4],["espinhos",15],["enfraquece",30,20],["purificar"]],                   // G-Max Malodor
  10208: [["paralisa",30],["teto",28],["contra",25,50],["resistSuper",20]],                     // G-Max Meltdown
  10209: [["abertura",80],["crescente",4,40],["crit",20,1.6],["regen",2]],                      // G-Max Drum Solo
  10210: [["brasa",3],["crit",25,1.7],["golpeN",3,70],["cdMenos",3]],                           // G-Max Fireball
  10211: [["crit",40,2.0],["exec",30,40],["abertura",70],["esquivaBaixa",15]],                  // G-Max Hydrosnipe
  10212: [["esquiva",20],["expor",30,25],["escudo",20],["resistSuper",20],["cdMenos",3]],       // G-Max Wind Rage
  10213: [["expor",35,25],["enfraquece",30,25],["escudo",25],["guardaCheia",20]],               // G-Max Gravitas
  10214: [["sangra",3,5],["espinhos",20],["teto",28],["contra",25,50]],                         // G-Max Stonesurge
  10215: [["sangra",4,4],["brasa",2],["resistSuper",20],["espinhos",15]],                       // G-Max Volcalith
  10216: [["expor",40,30],["crit",20,1.6],["furia",28],["regen",2]],                            // G-Max Tartness
  10217: [["purificar"],["regen",4],["curaInicial",25],["vampiro",8]],                          // G-Max Sweetness
  10218: [["sangra",4,4],["paralisa",15],["teto",28],["espinhos",12]],                          // G-Max Sandblast
  10219: [["paralisa",30],["sangra",3,4],["sobrecarga",30],["energiaTurno",4]],                 // G-Max Stun Shock
  10220: [["sangra",4,4],["brasa",3],["furia",30],["espinhos",15]],                             // G-Max Centiferno
  10221: [["paralisa",20],["enfraquece",40,30],["escudo",25],["drenaEn",6]],                    // G-Max Smite
  10222: [["paralisa",30],["drenaEn",6],["vampiro",10],["esquivaBaixa",20]],                    // G-Max Snooze
  10223: [["regen",4],["curaInicial",30],["escudo",25],["purificar"]],                          // G-Max Finale
  10224: [["espinhos",25],["teto",30],["contra",30,50],["guardaCheia",20]],                     // G-Max Steelsurge
  10225: [["drenaEn",8],["cdMenos",2],["crit",25,1.7],["resistSuper",25]]                       // G-Max Depletion
};
let gmaxLiberadas = (() => { try { return JSON.parse(localStorage.getItem("gmaxLiberadas") || "{}") || {}; } catch (e) { return {}; } })();
function gmaxLiberada(k = playerId) { return !!gmaxLiberadas[Number(k)]; }
function gmaxLiberar(k) { gmaxLiberadas[Number(k)] = 1; try { localStorage.setItem("gmaxLiberadas", JSON.stringify(gmaxLiberadas)); } catch (e) {} }
const ehFormaGmax = (id) => !!GMAX_EFEITOS[id];
function megaEfeitosDe(id) { return MEGA_EFEITOS[id] || GMAX_EFEITOS[id] || []; }
// formas que o Pokémon pode usar agora (megas e gmax já liberadas)
function megaFormasLiberadas(k = playerId) {
  const sp = especieDe(k), r = [];
  if (MEGA_FORMAS[sp] && megaLiberada(k)) MEGA_FORMAS[sp].forEach((f) => r.push({ ...f, gmax: false }));
  if (GMAX_FORMAS[sp] && gmaxLiberada(k)) GMAX_FORMAS[sp].forEach((f) => r.push({ ...f, gmax: true }));
  return r;
}
const megaSoGmax = (k = playerId) => { const f = megaFormasLiberadas(k); return f.length > 0 && f.every((x) => x.gmax); };
function megaEfeitosTexto(formaId) { return megaEfeitosDe(formaId).map((e) => (MEGA_FX[e[0]] ? MEGA_FX[e[0]](...e.slice(1)) : e[0])); }
function megaEfeitosObj(formaId) { const o = {}; megaEfeitosDe(formaId).forEach((e) => { o[e[0]] = e.slice(1); }); return o; }
function megaEfs() { const e = megaEstado[playerId]; return e && e.turnos > 0 && e.efs ? e.efs : null; }
const megaPct = (v, p) => Math.max(1, Math.floor(v * p / 100));

const megaEstado = {};
const megaCargaSalva = (() => { try { return JSON.parse(localStorage.getItem("megaAtaques") || "{}"); } catch (e) { return {}; } })();
for (const k in megaCargaSalva) megaEstado[k] = { ataques: Math.min(Number(megaCargaSalva[k]) || 0, MEGA_CONFIG.ataquesNecessarios), turnos: 0, forma: 0 };
// Nos modos Time/Raid a carga começa cheia (temporária): a carga REAL guardada no jogo normal fica em modoOrig e é restaurada ao sair do modo
function megaSalvarCarga() { try { const o = {}; for (const k in megaEstado) { const e = megaEstado[k], v = e.modoTemp ? (e.modoOrig || 0) : e.ataques; if (v > 0) o[k] = v; } localStorage.setItem("megaAtaques", JSON.stringify(o)); } catch (e) {} }
// Carga real guardada (ignora a carga cheia temporária do modo Time)
function megaCargaReal(k) { const e = megaEstado[k]; if (!e) return 0; return Math.min(MEGA_CONFIG.ataquesNecessarios, Number(e.modoTemp ? (e.modoOrig || 0) : e.ataques) || 0); }
const megaEmMp = () => !!document.querySelector(".game")?.classList.contains("multiplayer-active");
const megaNome = (k) => String(pegarPokemon(k)).replace(/-/g, " ");
// Mega por Pokémon individual: só quem foi liberado (ou já tinha antes do sistema) pode mega evoluir.
const MEGA_DANO_MIN = 0.20; // o Pokémon precisa causar 20% da vida do Mega selvagem
let megaLiberadas = (() => { try { return JSON.parse(localStorage.getItem("megaLiberadas") || "{}") || {}; } catch (e) { return {}; } })();
function megaSalvarLiberadas() { try { localStorage.setItem("megaLiberadas", JSON.stringify(megaLiberadas)); } catch (e) {} }
function megaLiberada(k = playerId) { return !!megaLiberadas[Number(k)]; }
function megaLiberar(k) { megaLiberadas[Number(k)] = 1; megaSalvarLiberadas(); }
(function megaMigrarLiberadas() { // quem já tinha mega mantém (uma vez só)
  try {
    if (localStorage.getItem("megaLiberadasV1")) return;
    inventario.forEach((k) => { if (MEGA_FORMAS[especieDe(k)]) megaLiberadas[Number(k)] = 1; });
    megaSalvarLiberadas();
    localStorage.setItem("megaLiberadasV1", "1");
  } catch (e) {}
})();
function megaLimparChave(k) {
  k = Number(k);
  let mexeu = false;
  if (megaLiberadas[k]) { delete megaLiberadas[k]; megaSalvarLiberadas(); mexeu = true; }
  if (gmaxLiberadas[k]) { delete gmaxLiberadas[k]; try { localStorage.setItem("gmaxLiberadas", JSON.stringify(gmaxLiberadas)); } catch (e) {} }
  if (megaEstado[k]) { delete megaEstado[k]; mexeu = true; }
  if (mexeu) megaSalvarCarga();
  try { if (typeof megaSincronizarFx === "function") megaSincronizarFx(); } catch (e) {}
}
window.megaLimparChave = megaLimparChave;
(function megaLimparOrfas() { // sobras de Pokémon que já não estão no inventário
  try {
    const tem = new Set(inventario.map(Number));
    [megaLiberadas, gmaxLiberadas, megaEstado].forEach((o) => Object.keys(o).forEach((k) => { if (!tem.has(Number(k))) delete o[k]; }));
    megaSalvarLiberadas();
    localStorage.setItem("gmaxLiberadas", JSON.stringify(gmaxLiberadas));
    megaSalvarCarga();
  } catch (e) {}
})();
function megaPodeTer(k = playerId) { return megaFormasLiberadas(k).length > 0; }
function megaTextoDetalhes(id) {
  try {
    const sp = especieDe(id), m = MEGA_FORMAS[sp], g = GMAX_FORMAS[sp];
    if (!m && !g) return "⚡ Mega Evolução ❌";
    const partes = [];
    if (m) partes.push(megaLiberada(id) ? "⚡ Mega Evolução ✔️" : "🔒 Mega bloqueada (derrote o Mega selvagem da espécie causando 20% da vida dele)");
    if (g) partes.push(gmaxLiberada(id) ? "🦖 Gigantamax ✔️" : "🔒 Gigantamax bloqueada (derrote o Gigantamax selvagem da espécie causando 15% da vida dele)");
    return partes.join(" · ");
  } catch (_) { return ""; }
}
function megaCardsDetalhes(id) {
  try {
    const sp = especieDe(id), formas = [...(MEGA_FORMAS[sp] || []).map((f) => ({ ...f, gmax: false })), ...(GMAX_FORMAS[sp] || []).map((f) => ({ ...f, gmax: true }))];
    if (!formas.length) return "";
    const nome = megaNome(id), brilho = ehShiny(id) ? "shiny/" : "", git = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/";
    return formas.map((f) => {
      const nomeMega = f.gmax ? `Gigantamax ${nome}` : `Mega ${nome}${f.rotulo ? " " + f.rotulo : ""}`;
      return `<div class="mega-mini"><small>${f.gmax ? "🦖 G-MAX" : "⚡ MEGA"}</small><img src="${spriteForma(f.id, !!brilho)}${sufixoMatiz(id)}" alt="${nomeMega}" onerror="this.onerror=function(){this.onerror=null;this.src='${git}${brilho}${f.id}.png${sufixoMatiz(id)}'};this.src='${baseUrl}${brilho}${f.id}.gif${sufixoMatiz(id)}'"><strong>${nomeMega}</strong></div>`;
    }).join("");
  } catch (_) { return ""; }
}
function megaDe(k) { return (megaEstado[k] = megaEstado[k] || { ataques: 0, turnos: 0, forma: 0, passados: 0 }); }
function megaAtiva(k = playerId) { return megaPodeTer(k) && !!megaEstado[k] && megaEstado[k].turnos > 0; }

(function megaMigrarCharizard() {
  try {
    let mudou = false;
    for (const k in habilidadesPokemon) {
      const d = habilidadesPokemon[k];
      if (!d) continue;
      if (Array.isArray(d.desbloqueadas) && d.desbloqueadas.includes("megaEvolucao")) { d.desbloqueadas = d.desbloqueadas.filter((x) => x !== "megaEvolucao"); mudou = true; }
      if (d.equipada === "megaEvolucao") { d.equipada = null; mudou = true; }
      if (d.pontos && d.pontos.megaEvolucao !== undefined) { delete d.pontos.megaEvolucao; mudou = true; }
    }
    if (mudou) salvarHabilidades();
  } catch (e) {}
})();

function megaSincronizarFx() {
  for (const k in megaEstado) {
    const e = megaEstado[k], f = (fxJogador[k] = fxJogador[k] || {});
    if (e.turnos > 0) f.megaEvo = { p: 0, t: 99999, turnos: e.turnos };
    else delete f.megaEvo;
  }
}

function megaSprite(lado = "player") {
  if (lado === "enemy") {
    try { const f = MEGA_FORMAS[especieDe(enemyId)]; if (ehShiny(enemyId) && typeof raidChefeEmMega === "function" && raidChefeEmMega()) { const rf = (typeof raidTipoChefe === "function" && raidTipoChefe(especieDe(enemyId)) === "gmax" ? GMAX_FORMAS : MEGA_FORMAS)[especieDe(enemyId)]; if (rf) return rf[0].id; } if (window.megaInimigoAtivo) { const fg = window.megaInimigoTipo === "gmax" ? GMAX_FORMAS[especieDe(enemyId)] : f; if (fg) return fg[Math.floor((Number(enemyLevel) || 0) % fg.length)].id; }  } catch (e) {}
    return (megaEmMp() && window.mpMegaForma && window.mpMegaForma.enemy) || null;
  }
  if (megaEmMp()) return (window.mpMegaForma && window.mpMegaForma.player) || null;
  if (megaEmMp() || !megaAtiva()) return null;
  return megaEstado[playerId].forma || null;
}
window.megaSprite = megaSprite;

function megaPontosDoAtaque(mult) { return Number(mult) > 1 ? MEGA_CONFIG.pontosSuper : MEGA_CONFIG.pontosNormal; }
function megaRegistrarAtaque(mult) {
  try {
    if (megaEmMp() || !megaPodeTer()) return;
    const e = megaDe(playerId);
    if (e.turnos > 0 || e.ataques >= MEGA_CONFIG.ataquesNecessarios) return;
    e.ataques = Math.min(MEGA_CONFIG.ataquesNecessarios, e.ataques + megaPontosDoAtaque(mult));
    megaSalvarCarga();
    megaAtualizarBotao();
  } catch (err) {}
}
window.megaRegistrarAtaque = megaRegistrarAtaque;

function megaSuperMG(mult) {
  try {
    if (megaEmMp() || !megaAtiva() || !(Number(mult) > 1)) return "";
    if (Math.random() * 100 >= MEGA_CONFIG.chanceSuperMG) return "";
    const e = megaEstado[playerId], n = MEGA_CONFIG.turnosSuperMG;
    e.turnos += n;
    megaSincronizarFx();
    atualizarVida();
    const pop = document.getElementById("eficaciaInimigo");
    if (pop) {
      pop.textContent = "⚡ SUPER MG!";
      pop.className = "effectiveness-popup supermg";
      pop.style.display = "block"; pop.style.opacity = "1";
      pop.setAttribute("aria-label", "SUPER MG");
      void pop.offsetWidth; pop.classList.add("show");
      clearTimeout(pop.tempoAviso);
      pop.tempoAviso = setTimeout(() => { pop.classList.remove("show"); pop.style.display = "none"; }, 3000);
    }
    return ` ⚡✨ SUPER MG! A Mega Evolução ganhou +${n} turnos (${e.turnos} restantes)!`;
  } catch (err) { return ""; }
}
window.megaSuperMG = megaSuperMG;

// Aviso visual do SUPER MG no multiplayer / Raid dupla (a lógica e o sorteio estão em mp-logic.js)
function megaAvisoSuperMG(lado) {
  try {
    const pop = document.getElementById(lado === "enemy" ? "eficaciaInimigo" : "eficaciaJogador");
    if (!pop) return;
    pop.textContent = "⚡ SUPER MG!";
    pop.className = "effectiveness-popup supermg";
    pop.style.display = "block"; pop.style.opacity = "1";
    pop.setAttribute("aria-label", "SUPER MG");
    void pop.offsetWidth; pop.classList.add("show");
    clearTimeout(pop.tempoAviso);
    pop.tempoAviso = setTimeout(() => { pop.classList.remove("show"); pop.style.display = "none"; }, 3000);
  } catch (err) {}
}
window.megaAvisoSuperMG = megaAvisoSuperMG;

function megaFaltaTexto(falta) {
  const s = Math.ceil(falta / MEGA_CONFIG.pontosSuper);
  return `Para a Mega Evolução faltam ${s} ataque${s > 1 ? "s" : ""} SUPER EFICAZ${s > 1 ? "ES" : ""} ou ${falta} ataque${falta > 1 ? "s" : ""} normal${falta > 1 ? "is" : ""}/pouco eficaz${falta > 1 ? "es" : ""} (dá para misturar: super eficaz vale ${MEGA_CONFIG.pontosSuper}, os outros valem ${MEGA_CONFIG.pontosNormal}).`;
}
function megaAtualizarBotao() {
  const b = document.getElementById("megaButton");
  if (!b) return;
  if (megaEmMp()) return;
  if (!megaPodeTer()) { b.style.display = "none"; return; }
  const e = megaDe(playerId), nec = MEGA_CONFIG.ataquesNecessarios;
  b.style.display = "block";
  b.classList.toggle("mega-ativa", e.turnos > 0);
  b.classList.toggle("mega-pronta", e.turnos <= 0 && e.ataques >= nec);
  const so = megaSoGmax(), nm = so ? "G-MAX" : "MEGA", ic = so ? "🦖" : "⚡", gm = !!(e.turnos > 0 && ehFormaGmax(e.forma));
  if (e.turnos > 0) { b.textContent = `${gm ? "🦖 G-MAX" : "⚡ MEGA"} ${e.turnos}`; b.disabled = true; b.title = `${gm ? "Gigantamax" : "Mega Evolução"} ativa: ${e.turnos} turno(s) restante(s)`; }
  else if (e.ataques >= nec) { b.textContent = `${ic} ${nm}!`; b.disabled = false; b.title = `${so ? "Gigantamax" : "Mega Evoluir"} agora! Custa ${MEGA_CONFIG.energia} de energia.`; const fs = megaFormasLiberadas(); if (fs.length === 1) b.title += "\n" + megaEfeitosTexto(fs[0].id).join("\n"); }
  else { b.textContent = `${nm} ${e.ataques}/${nec}`; b.disabled = true; b.title = megaFaltaTexto(nec - e.ataques); }
}

function megaBotao() {
  if (megaEmMp() || !megaPodeTer()) return;
  const status = document.getElementById("statusText");
  if (attacking || playerHealth <= 0) return;
  if (typeof tempoRecuperacao === "function" && tempoRecuperacao(playerId) > 0) { status.textContent = "Este Pokémon não pode lutar agora."; return; }
  const e = megaDe(playerId), nec = MEGA_CONFIG.ataquesNecessarios;
  if (e.turnos > 0) { status.textContent = `${megaNome(playerId)} já está em Mega Evolução! (${e.turnos} turno${e.turnos > 1 ? "s" : ""})`; return; }
  if (e.ataques < nec) { status.textContent = megaFaltaTexto(nec - e.ataques); return; }
  if (playerEnergy < MEGA_CONFIG.energia) { status.textContent = `Energia insuficiente para a Mega Evolução! (${MEGA_CONFIG.energia})`; return; }
  const formas = megaFormasLiberadas();
  if (formas.length === 1) { megaEvoluir(formas[0].id); return; }
  if (typeof exclusivasMenu !== "function") { megaEvoluir(formas[0].id); return; }
  exclusivasMenu("⚡ MEGA EVOLUÇÃO / 🦖 GIGANTAMAX", `${megaNome(playerId)} tem ${formas.length} formas. Escolha uma: Mega dura ${MEGA_CONFIG.turnos} turnos, Gigantamax dura ${GMAX_CONFIG.turnos}. NÃO gasta turno e custa ${MEGA_CONFIG.energia} de energia.`,
    formas.map((f) => ({
      html: `<img src="${spriteForma(f.id, ehShiny(playerId))}${sufixoMatiz(playerId)}" alt="" width="56" height="56" style="object-fit:contain;float:left;margin-right:10px"><strong>${f.gmax ? "Gigantamax" : "Mega"} ${megaNome(playerId)} ${f.rotulo || ""}</strong><br><small>${megaEfeitosTexto(f.id).join("<br>")}</small>`,
      botao: "EVOLUIR", aoEscolher: () => megaEvoluir(f.id)
    })));
}

function megaEvoluir(formaId) {
  if (megaEmMp() || attacking || playerHealth <= 0 || !megaPodeTer()) return;
  const e = megaDe(playerId);
  if (e.turnos > 0 || e.ataques < MEGA_CONFIG.ataquesNecessarios) return;
  const gx = ehFormaGmax(formaId), rotuloForma = gx ? "Gigantamax" : "Mega Evolução", durForma = gx ? GMAX_CONFIG.turnos : MEGA_CONFIG.turnos;
  if (!megaFormasLiberadas().some((f) => f.id === formaId)) return;
  if (playerEnergy < MEGA_CONFIG.energia) { document.getElementById("statusText").textContent = `Energia insuficiente para a ${rotuloForma}! (${MEGA_CONFIG.energia})`; return; }
  playerEnergy -= MEGA_CONFIG.energia;
  e.turnos = durForma; // a contagem NÃO zera ao evoluir: só zera quando a Mega/G-Max acabar
  megaSalvarCarga();
  if (typeof registrarEvento === "function") registrarEvento(gx ? "gmax" : "megas");
  e.forma = formaId;
  e.efs = megaEfeitosObj(formaId);
  e.abertura = false; e.sobreviveu = false; e.ultimo = false; e.golpes = 0; e.curaPend = 0; e.passados = 0;
  megaSincronizarFx();
  const srcAntes = document.getElementById("playerSprite")?.src;
  if (typeof exclusivasSincronizar === "function") exclusivasSincronizar(true);
  else mostrarPokemonAgora(playerId, "player");
  if (typeof animarTransformacaoBatalha === "function") animarTransformacaoBatalha(srcAntes);
  let extra = megaAoEvoluir();
  { const c = Math.min(playerMaxHealth - playerHealth, Math.ceil(playerMaxHealth * MEGA_CONFIG.curaAoEvoluir / 100)); if (c > 0) { playerHealth += c; extra += ` 💚 ${gx ? "Gigantamax" : "Mega"} recuperou ${c} de vida (${MEGA_CONFIG.curaAoEvoluir}%).`; } }
  atualizarVida();
  document.getElementById("statusText").textContent = `${gx ? "🦖" : "⚡"} ${megaNome(playerId)} fez ${rotuloForma} por ${durForma} turnos! +${MEGA_CONFIG.danoExtra}% de dano e -${MEGA_CONFIG.defesaExtra}% de dano recebido, gastando ${MEGA_CONFIG.energia} de energia (continua mesmo se o inimigo cair).${extra} ✨ ${megaEfeitosTexto(formaId).length} efeitos: ${megaEfeitosTexto(formaId).map((t) => t.split(":")[0]).join(" · ")} (detalhes na Poké-net › ⚡ Megas)`;
}
document.getElementById("megaButton")?.addEventListener("click", megaBotao);

function megaEncerrar(k, motivo) {
  const e = megaEstado[k];
  if (!e) return;
  const usou = e.turnos > 0 || !!e.forma || motivo === "acabou";
  e.turnos = 0; e.forma = 0; e.efs = null;
  if (usou) { e.ataques = 0; if (motivo === "derrotado") { e.modoTemp = false; delete e.modoOrig; } megaSalvarCarga(); }
  megaSincronizarFx();
  if (k === playerId && motivo !== "derrotado") {
    if (typeof exclusivasSincronizar === "function") exclusivasSincronizar(false);
    else mostrarPokemonAgora(playerId, "player");
  }
  atualizarVida();
}
function megaAoEvoluir() {
  const E = megaEfs(); if (!E) return "";
  let t = "";
  if (E.curaInicial) { const c = Math.min(playerMaxHealth - playerHealth, megaPct(playerMaxHealth, E.curaInicial[0])); if (c > 0) { playerHealth += c; t += ` 💚 +${c} de vida.`; } }
  if (E.escudo) { const f = (fxJogador[playerId] = fxJogador[playerId] || {}), n = megaPct(playerMaxHealth, E.escudo[0]); f.escudo = Math.min(Math.floor(playerMaxHealth), (f.escudo || 0) + n); t += ` 🔰 Escudo de ${n}.`; }
  return t;
}
function megaModAtaque(v) {
  const E = megaEfs(), e = megaEstado[playerId]; if (!E) return v;
  const hpE = enemyMaxHealth > 0 ? enemyHealth / enemyMaxHealth * 100 : 100, hpP = playerMaxHealth > 0 ? playerHealth / playerMaxHealth : 1;
  let m = 1;
  if (E.crit && Math.random() * 100 < E.crit[0]) m *= E.crit[1];
  if (E.exec && hpE < E.exec[0]) m *= 1 + E.exec[1] / 100;
  if (E.gigante && hpE > 75) m *= 1 + E.gigante[0] / 100;
  if (E.furia && hpP < 0.5) m *= 1 + E.furia[0] / 100;
  if (E.crescente) m *= 1 + Math.min(E.crescente[1], (e.passados || 0) * E.crescente[0]) / 100;
  if (E.abertura && !e.abertura) { e.abertura = true; m *= 1 + E.abertura[0] / 100; }
  if (E.sobrecarga && playerMaxEnergy > 0 && playerEnergy >= playerMaxEnergy * 0.7) m *= 1 + E.sobrecarga[0] / 100;
  if (E.golpeN) { e.golpes = (e.golpes || 0) + 1; if (e.golpes % E.golpeN[0] === 0) m *= 1 + E.golpeN[1] / 100; }
  return v * m;
}
function megaModDefesa(v, opc = {}) {
  const E = megaEfs(); if (!E) return v;
  let m = 1;
  if (E.guardaCheia && playerMaxHealth > 0 && playerHealth / playerMaxHealth > 0.7) m *= 1 - E.guardaCheia[0] / 100;
  if (E.resistSuper && opc.mult > 1) m *= 1 - E.resistSuper[0] / 100;
  v *= m;
  if (E.teto) v = Math.min(v, Math.max(1, Math.floor(playerMaxHealth * E.teto[0] / 100)));
  return v;
}
function megaConfrontoMod(A, D, opc = {}) {
  try {
    if (A && D && A.k !== undefined && D.k !== undefined) {
      const lado = (M) => ({ mega: !!(M.mega && Number(M.mega.t) > 0), shiny: ehShiny(M.k) });
      const a = lado(A), d = lado(D);
      let m = 1;
      if (a.mega && !opc.perfura) { if (d.shiny) m *= 1 - MEGA_CONFIG.defesaShinyVsMega / 100; if (d.mega) m *= 1 - MEGA_CONFIG.defesaMegaVsMega / 100; }
      if (d.mega && !a.mega && !a.shiny && Number(opc.mult) > 1) m *= 1 + MEGA_CONFIG.danoNormalVsMega / 100;
      return m;
    }
    if (megaEmMp() || !efeitosInimigo || !efeitosInimigo.fx) return 1;
    const aInimigo = A.fx === efeitosInimigo.fx, dInimigo = D.fx === efeitosInimigo.fx;
    if (aInimigo === dInimigo) return 1;
    const lado = (inimigo) => ({
      mega: inimigo ? !!megaSprite("enemy") : megaAtiva(playerId),
      shiny: ehShiny(inimigo ? enemyId : playerId)
    });
    const a = lado(aInimigo), d = lado(dInimigo);
    let m = 1;
    if (a.mega && !opc.perfura) {
      if (d.shiny) m *= 1 - MEGA_CONFIG.defesaShinyVsMega / 100;
      if (d.mega) m *= 1 - MEGA_CONFIG.defesaMegaVsMega / 100;
    }
    if (d.mega && !a.mega && !a.shiny && Number(opc.mult) > 1) m *= 1 + MEGA_CONFIG.danoNormalVsMega / 100;
    return m;
  } catch (err) { return 1; }
}
window.megaConfrontoMod = megaConfrontoMod;
function megaEsquivou() {
  const E = megaEfs(); if (!E) return false;
  let p = 0;
  if (E.esquiva) p += E.esquiva[0];
  if (E.esquivaBaixa && playerHealth / playerMaxHealth < 0.5) p += E.esquivaBaixa[0];
  return p > 0 && Math.random() * 100 < p;
}
function megaSobreviver(v) {
  const E = megaEfs(), e = megaEstado[playerId];
  if (!E || !E.sobrevive || e.sobreviveu || !(v >= playerHealth) || playerHealth <= 1) return v;
  e.sobreviveu = true; e.curaPend = E.sobrevive[0];
  avisoEfeito = (avisoEfeito ? avisoEfeito + " " : "") + "🪽 Resistir! A Mega aguentou o golpe fatal!";
  return playerHealth - 1;
}
function megaPosAtaque(dano) {
  const E = megaEfs(); if (!E || !(dano > 0)) return "";
  const t = [], fxE = (efeitosInimigo.fx = efeitosInimigo.fx || {});
  if (E.vampiro) { const c = Math.min(playerMaxHealth - playerHealth, Math.floor(dano * E.vampiro[0] / 100)); if (c > 0) { playerHealth += c; t.push(`🧛 +${c} de vida`); } }
  if (E.reembolso) { const n = Math.min(playerMaxEnergy - playerEnergy, megaPct(playerMaxEnergy, E.reembolso[0])); if (n > 0) { playerEnergy += n; t.push(`♻️ +${n} de energia`); } }
  if (E.eco && enemyHealth > 0 && Math.random() * 100 < E.eco[0]) { const x = Math.max(1, Math.floor(dano * E.eco[1] / 100)); enemyHealth = Math.max(0, enemyHealth - x); t.push(`🔁 Eco: +${x} de dano`); }
  if (E.enfraquece && Math.random() * 100 < E.enfraquece[0]) { fxE.fraco = { p: E.enfraquece[1], t: 2 }; t.push(`📉 inimigo enfraquecido (-${E.enfraquece[1]}%)`); }
  if (E.expor && Math.random() * 100 < E.expor[0]) { fxE.vuln = { p: E.expor[1], t: 2 }; t.push(`🎯 inimigo exposto (+${E.expor[1]}%)`); }
  if (E.paralisa && Math.random() * 100 < E.paralisa[0]) { efeitosInimigo.atordoado = Math.max(efeitosInimigo.atordoado || 0, 1); t.push("⚡ inimigo paralisado!"); }
  if (E.sangra) { const d = megaPct(enemyMaxHealth, E.sangra[0]); if (efeitosInimigo.dotTurnos <= 0 || d >= efeitosInimigo.dotDano) { efeitosInimigo.dotDano = d; efeitosInimigo.dotTurnos = Math.max(efeitosInimigo.dotTurnos || 0, E.sangra[1]); t.push(`🩸 sangrando (${d}/turno)`); } }
  if (E.drenaEn) { const n = Math.min(enemyEnergy, megaPct(enemyMaxEnergy, E.drenaEn[0])); if (n > 0) { enemyEnergy -= n; t.push(`🪫 -${n} de energia do inimigo`); } }
  return t.length ? " ⚡ Mega: " + t.join(", ") + "." : "";
}
function megaPosDefesa(dano) {
  const E = megaEfs(); if (!E || !(dano > 0)) return "";
  const t = [], devolve = (p, nome) => { const x = Math.min(Math.max(1, Math.floor(dano * p / 100)), Math.max(0, enemyHealth - 1)); if (x > 0) { enemyHealth -= x; t.push(`${nome} devolveu ${x}`); } };
  if (E.espinhos) devolve(E.espinhos[0], "🌵 Espinhos");
  if (E.contra && Math.random() * 100 < E.contra[0]) devolve(E.contra[1], "↩️ Contra-ataque");
  if (E.reativo) { const n = Math.min(playerMaxEnergy - playerEnergy, megaPct(playerMaxEnergy, E.reativo[0])); if (n > 0) { playerEnergy += n; t.push(`🔌 +${n} de energia`); } }
  return t.length ? " ⚡ Mega: " + t.join(", ") + "." : "";
}
function megaEfeitosDoTurno() {
  const E = megaEfs(), e = megaEstado[playerId]; if (!E || playerHealth <= 0) return;
  const msg = [], decorridos = (e.passados || 0) + 1;
  const cura = (p) => { const c = Math.min(playerMaxHealth - playerHealth, megaPct(playerMaxHealth, p)); if (c > 0) playerHealth += c; return c; };
  if (e.curaPend) { const c = cura(e.curaPend); e.curaPend = 0; if (c) msg.push(`🪽 recuperou ${c} de vida`); }
  if (E.regen) { const c = cura(E.regen[0]); if (c) msg.push(`🌿 +${c} de vida`); }
  if (E.ultimoFolego && !e.ultimo && playerHealth / playerMaxHealth < 0.3) { e.ultimo = true; const c = cura(E.ultimoFolego[0]); if (c) msg.push(`❤️‍🔥 Último Fôlego +${c}`); }
  if (E.energiaTurno) { const n = Math.min(playerMaxEnergy - playerEnergy, megaPct(playerMaxEnergy, E.energiaTurno[0])); if (n > 0) { playerEnergy += n; msg.push(`⚡ +${n} de energia`); } }
  if (E.brasa && enemyHealth > 1) { const d = Math.min(megaPct(enemyMaxHealth, E.brasa[0]), enemyHealth - 1); enemyHealth -= d; msg.push(`🔥 inimigo perdeu ${d}`); }
  if (E.cdMenos && decorridos % E.cdMenos[0] === 0 && typeof passarCooldownsHab === "function" && temCooldownAtivo(playerId)) { passarCooldownsHab(playerId); msg.push("⏩ recarga -1"); }
  if (E.purificar && dotJogador && dotJogador.turnos > 0) { dotJogador = { dano: 0, turnos: 0 }; msg.push("✨ purificado"); }
  if (msg.length) avisoEfeito = (avisoEfeito ? avisoEfeito + " " : "") + "⚡ Mega: " + msg.join(", ") + ".";
}
function megaPassarTurno() {
  try {
    if (megaEmMp() || !megaAtiva()) return;
    const e = megaEstado[playerId];
    megaEfeitosDoTurno();
    e.turnos--; e.passados = (e.passados || 0) + 1;
    if (e.turnos <= 0) {
      const fimGmax = ehFormaGmax(e.forma);
      megaEncerrar(playerId, "acabou");
      avisoEfeito = (avisoEfeito ? avisoEfeito + " " : "") + (fimGmax ? `🦖 O Gigantamax de ${megaNome(playerId)} acabou!` : `⚡ A Mega Evolução de ${megaNome(playerId)} acabou!`);
    } else {
      megaSincronizarFx();
      atualizarVida();
    }
  } catch (err) {}
}
window.megaPassarTurno = megaPassarTurno;

(function () {
  const embrulha = (nome, fn) => { const o = window[nome]; if (typeof o !== "function") return; window[nome] = function (...a) { return fn.call(this, o, ...a); }; };
  embrulha("resolverTurnoInimigo", function (o, ...a) { const r = o.apply(this, a); megaPassarTurno(); return r; });
  embrulha("resetarEfeitosInimigo", function (o, ...a) { const r = o.apply(this, a); try { megaSincronizarFx(); } catch (e) {} return r; });
  embrulha("verificarJogadorDerrotado", function (o, status) { try { if (playerHealth <= 0 && megaEstado[playerId]) megaEncerrar(playerId, "derrotado"); } catch (e) {} return o.call(this, status); });
  embrulha("atualizarVida", function (o, ...a) { const r = o.apply(this, a); try { megaAtualizarBotao(); } catch (e) {} return r; });
  embrulha("atualizarInventario", function (o, ...a) { const r = o.apply(this, a); try { megaAtualizarBotao(); } catch (e) {} return r; });
})();
megaAtualizarBotao();

window.mpMegaFormaId = (m) => { try { if (mpMegaAtiva(m)) return mpMegaLista(m.id)[m.mega.f]?.id || null; const t = m && m.fx && m.fx.transforma; if (t && Number(t.t) > 0 && t.id && especieDe(m.id) === 132) return Number(t.id); return null; } catch (e) { return null; } };
window.mpMegaBotaoUI = function (mm, liberado) {
  const b = document.getElementById("megaButton"); if (!b) return;
  const formas = mm && mpMegaLista(mm.id);
  if (!formas || !formas.length || !mpMegaPermitida(mm)) { b.style.display = "none"; return; }
  const nec = MEGA_CONFIG.ataquesNecessarios, ativa = mpMegaAtiva(mm), c = Math.min(nec, Number(mm.megaC || 0));
  const gAtiva = ativa && mpMegaEhGmax(formas[mm.mega.f]), soG = !ativa && megaSoGmax(mm.k ?? mm.id), nm = (gAtiva || soG) ? "G-MAX" : "MEGA", ic = (gAtiva || soG) ? "🦖" : "⚡";
  b.style.display = "block";
  b.classList.toggle("mega-ativa", ativa);
  b.classList.toggle("mega-pronta", !ativa && c >= nec && !!liberado);
  if (ativa) { b.textContent = `${ic} ${nm} ${mm.mega.t}`; b.disabled = true; b.title = `${gAtiva ? "Gigantamax" : "Mega Evolução"} ativa: ${mm.mega.t} turno(s) restante(s)`; }
  else if (c >= nec) { b.textContent = `${ic} ${nm}!`; b.disabled = !liberado || Number(mm.energy) < MEGA_CONFIG.energia; b.title = `Mega Evoluir agora! Custa ${MEGA_CONFIG.energia} de energia e não gasta a vez.`; }
  else { b.textContent = `${nm} ${c}/${nec}`; b.disabled = true; b.title = megaFaltaTexto(nec - c); }
};
window.mpMegaClique = function (mm, enviar) {
  const lista = mm ? mpMegaLista(mm.id) : []; if (!lista.length) return;
  const k = mm.k ?? mm.id, nome = megaNome(k);
  let ops = lista.map((f, i) => ({ f, i, gmax: mpMegaEhGmax(f) })).filter((o) => (o.gmax ? gmaxLiberada(k) : megaLiberada(k)));
  if (!ops.length) return;
  if (ops.length === 1 || typeof exclusivasMenu !== "function") { enviar(ops[0].i); return; }
  exclusivasMenu("⚡ MEGA EVOLUÇÃO / 🦖 GIGANTAMAX", `${nome} tem ${ops.length} formas. Escolha uma: Mega dura ${MEGA_CONFIG.turnos} turnos, Gigantamax dura ${GMAX_CONFIG.turnos}. NÃO gasta a vez e custa ${MEGA_CONFIG.energia} de energia.`,
    ops.map((o) => ({
      html: `<img src="${spriteForma(o.f.id, ehShiny(k))}${sufixoMatiz(k)}" alt="" width="56" height="56" style="object-fit:contain;float:left;margin-right:10px"><strong>${o.gmax ? "Gigantamax" : "Mega"} ${nome} ${o.f.rotulo || ""}</strong>`,
      botao: "EVOLUIR", aoEscolher: () => enviar(o.i)
    })));
};

// ===== Modo Time: Pokémon com Mega/G-Max liberada entram com a carga cheia (10/10) =====
function megaModoSincronizar() {
  try {
    const nec = MEGA_CONFIG.ataquesNecessarios;
    let mudou = false;
    const emRaid = (typeof RAID !== "undefined" && RAID.ativo) || (typeof RD !== "undefined" && RD.ativo);
    // Em Raid a carga é a REAL do Pokémon (não vira 10/10): só o modo Time dá carga cheia temporária
    if (!emRaid && typeof teamMode !== "undefined" && teamMode && typeof teamMembers !== "undefined") {
      teamMembers.forEach((k) => {
        if (!megaPodeTer(k)) return;
        const e = megaDe(k);
        if (e.modoJa || e.turnos > 0) return;
        e.modoJa = true; e.modoTemp = true; e.modoOrig = e.ataques; e.ataques = nec; mudou = true;
      });
    } else {
      for (const k in megaEstado) {
        const e = megaEstado[k];
        if (!e.modoJa && !e.modoTemp) continue;
        if (e.modoTemp) e.ataques = e.modoOrig || 0;
        delete e.modoTemp; delete e.modoOrig; delete e.modoJa; mudou = true;
      }
    }
    if (mudou) megaAtualizarBotao();
  } catch (err) {}
}
// ===== Mega ativa antes de Raid/Time/Multiplayer: guarda os turnos que faltavam e devolve ao sair =====
// Dentro desses modos a Mega funciona separada (carga cheia temporária). Quem estava com Mega/G-Max ATIVA
// volta do jeito que estava (mesma forma e mesmos turnos restantes), em vez de zerar ou ficar pronta de novo.
let _megaSnapModo = null;
function megaSnapshotModo() {
  try {
    const dentro = megaEmMp() || (typeof teamMode !== "undefined" && !!teamMode);
    if (dentro && !_megaSnapModo) {
      const snap = {};
      for (const k in megaEstado) {
        const e = megaEstado[k];
        if (e && e.turnos > 0) snap[k] = JSON.parse(JSON.stringify(e));
      }
      _megaSnapModo = snap;
    } else if (!dentro && _megaSnapModo) {
      const snap = _megaSnapModo; _megaSnapModo = null;
      let voltou = false;
      for (const k in snap) {
        const e = megaDe(k);
        Object.assign(e, snap[k]);
        delete e.modoTemp; delete e.modoOrig; delete e.modoJa;
        voltou = true;
      }
      if (voltou) {
        megaSalvarCarga();
        megaSincronizarFx();
        try { if (typeof exclusivasSincronizar === "function") exclusivasSincronizar(false); else mostrarPokemonAgora(playerId, "player"); } catch (_) {}
        megaAtualizarBotao();
        try { atualizarVida(); } catch (_) {}
      }
    }
  } catch (err) {}
}
setInterval(() => { megaSnapshotModo(); megaModoSincronizar(); }, 300);
setInterval(() => { try { if (_megaSnapModo && !(megaEmMp() || (typeof teamMode !== "undefined" && teamMode))) megaSnapshotModo(); } catch (_) {} }, 150);

// ===== Detalhes: clicar no card de Mega/G-Max troca com o Pokémon grande (só para visualizar) =====
let _verMega = null; // { card, baseSrc, formaHtml }
function megaVerRestaurar() {
  if (!_verMega) return;
  const spr = document.getElementById("detailsSprite");
  if (spr) spr.src = _verMega.baseSrc;
  _verMega.card.innerHTML = _verMega.formaHtml;
  _verMega.card.classList.remove("trocado");
  _verMega = null;
}
window.megaVerReset = function () { _verMega = null; };
document.addEventListener("click", (e) => {
  const card = e.target.closest && e.target.closest("#detailsMegaCard .mega-mini");
  if (!card) return;
  const spr = document.getElementById("detailsSprite");
  if (!spr) return;
  if (_verMega && _verMega.card === card) { megaVerRestaurar(); return; } // clicou de novo: volta ao normal
  const formaImg = card.querySelector("img");
  if (!formaImg) return;
  const formaSrc = formaImg.src, formaHtml = card.innerHTML;
  const baseSrc = _verMega ? _verMega.baseSrc : spr.src;
  megaVerRestaurar();
  let nomeBase = "";
  try { nomeBase = megaNome(pokemonSelecionado); } catch (_) {}
  spr.src = formaSrc;
  card.innerHTML = `<small>👁️ NORMAL</small><img src="${baseSrc}" alt="${nomeBase}"><strong>${nomeBase}</strong>`;
  card.classList.add("trocado");
  _verMega = { card, baseSrc, formaHtml };
});

