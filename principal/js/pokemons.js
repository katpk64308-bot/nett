document.addEventListener("error", (e) => {
  const img = e.target;
  if (!img || img.tagName !== "IMG") return;
  const base = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/";
  const fr = ((img.getAttribute("src") || "").match(/#(?:m=\d+)?&?(?:rgb)?$/) || [""])[0];   // matiz do shiny e a marca RGB acompanham o sprite reserva
  // PNG de fêmea inexistente (ex.: Basculegion ♀): tenta a forma-fêmea (10248) e depois a espécie normal
  const f = /\/sprites\/pokemon\/(shiny\/)?female\/(\d+)\.png/.exec(img.src);
  if (f && !img.dataset.spriteFallback) {
    const sh = f[1] || "";
    img.dataset.spriteId = f[2]; img.dataset.spriteShiny = sh ? "1" : ""; img.dataset.spriteBack = "";
    img.dataset.spriteFallback = "2";
    img.src = base + sh + (FORMA_FEMEA_PNG[f[2]] || f[2]) + ".png" + fr;
    return;
  }
  const m = /\/sprites\/pokemon\/other\/showdown\/(back\/)?(shiny\/)?(?:female\/)?(\d+)\.gif/.exec(img.src)
    || /pokemonshowdown\.com\/sprites\/ani(-back)?(-shiny)?\/[^?]+\.gif\?d=(\d+)/.exec(img.src);
  if (!m && !img.dataset.spriteFallback) return;
  if (m) {
    img.dataset.spriteId = m[3];
    img.dataset.spriteBack = m[1] ? "1" : "";
    img.dataset.spriteShiny = m[2] ? "1" : "";
    img.dataset.spriteFallback = "0";
  }
  const id = img.dataset.spriteId;
  const etapa = Number(img.dataset.spriteFallback || 0);
  const sh = img.dataset.spriteShiny ? "shiny/" : "";
  const tentativas = [
    (img.dataset.spriteBack ? base + "back/" : base) + sh + id + ".png",
    base + sh + id + ".png",
    base + "other/official-artwork/" + sh + id + ".png"
  ];
  if (etapa >= tentativas.length) return;
  img.dataset.spriteFallback = String(etapa + 1);
  img.src = tentativas[etapa] + fr;
}, true);

const NIVEL_MAXIMO = 2500;
const ENERGIA_INICIAL = 100, ENERGIA_POR_NIVEL = 5, ENERGIA_MAX_NIVEL = 12650;
function energiaDoNivel(level) { return Math.min(ENERGIA_MAX_NIVEL, ENERGIA_INICIAL + (Math.max(1, Number(level) || 1) - 1) * ENERGIA_POR_NIVEL); }
function energiaGanhaAoSubir(maxAtual, bonus, niveis) {
  const parteNivel = Math.max(0, Number(maxAtual || 0) - Number(bonus || 0));
  return Math.max(0, Math.min(ENERGIA_POR_NIVEL * Math.max(0, niveis), ENERGIA_MAX_NIVEL - parteNivel));
}
const COPIA_OFFSET = 100000;
const SHINY_OFFSET = 200000;
const SHINY_DIVISOR = 40;
const SHINY_FORCA = 2;
const SHINY_DEFESA = 1;
function especieDe(id) { id = Number(id); return id % COPIA_OFFSET; }
function ehCopia(id) { return Math.floor(Number(id) / COPIA_OFFSET) % 2 === 1; }
function ehShiny(id) { return Number(id) >= SHINY_OFFSET; }
function chaveShiny(especie) { return Number(especie) % COPIA_OFFSET + SHINY_OFFSET; }
// ===== Matiz aleatória dos shinies =====
// Cada shiny capturado guarda a sua matiz (0-359°). Ela viaja na URL do sprite como "#m=graus" (o navegador ignora
// o #, então o cache não muda) e o script matiz-shiny.js transforma isso em hue-rotate na <img>.
const MATIZ_SHINY = (() => { try { return JSON.parse(localStorage.getItem("matizShiny") || "{}") || {}; } catch (_) { return {}; } })();
function salvarMatizes() { try { localStorage.setItem("matizShiny", JSON.stringify(MATIZ_SHINY)); } catch (_) {} }
function sortearMatiz() { return 30 + Math.floor(Math.random() * 300); }   // 30°-329°: nunca fica parecido demais com o shiny original
function matizDe(id) { return ehShiny(id) ? Number(MATIZ_SHINY[id]) || 0 : 0; }
function definirMatiz(id, graus) { if (!ehShiny(id)) return; MATIZ_SHINY[id] = Math.round(Number(graus) || 0) % 360; salvarMatizes(); }
function herdarMatiz(idAntigo, idNovo) { if (ehShiny(idAntigo) && ehShiny(idNovo)) definirMatiz(idNovo, matizDe(idAntigo)); }
// ===== Pokémon RGB 🌈 =====
// Um Pokémon RGB (sempre shiny) troca de cor o tempo todo. Quem marca é o ADM (comando "Dar Pokémon" com RGB).
// A marca fica guardada por chave do inventário e viaja na URL do sprite como "#rgb" (ou "#m=graus&rgb" no shiny);
// o matiz-shiny.js transforma isso na animação de cor. Em eventos que o ADM escolhe (admin-sync.js) todo RGB volta ao normal.
const RGB_POKES = (() => { try { return JSON.parse(localStorage.getItem("rgbPokes") || "{}") || {}; } catch (_) { return {}; } })();
function salvarRGB() { try { localStorage.setItem("rgbPokes", JSON.stringify(RGB_POKES)); } catch (_) {} }
function ehRGB(id) { return ehShiny(id) && RGB_POKES[Number(id)] === 1; }   // RGB só existe em shiny
function definirRGB(id, ligado) { id = Number(id); if (!ehShiny(id)) return; if (ligado === false) delete RGB_POKES[id]; else RGB_POKES[id] = 1; salvarRGB(); }
// Quarentena: marcas RGB que saíram da lista só porque o Pokémon sumiu do inventário (ex.: lista zerada por erro).
// Não voltam sozinhas (a chave pode ser reaproveitada por outro Pokémon): só na recuperação, para quem foi recuperado.
const RGB_QUAR = (() => { try { return JSON.parse(localStorage.getItem("rgbQuarentena") || "{}") || {}; } catch (_) { return {}; } })();
function salvarRGBQuar() { try { localStorage.setItem("rgbQuarentena", JSON.stringify(RGB_QUAR)); } catch (_) {} }
function limparRGB(id) { id = Number(id); let q = false; if (RGB_QUAR[id] !== undefined) { delete RGB_QUAR[id]; q = true; } if (RGB_POKES[id] !== undefined) { delete RGB_POKES[id]; salvarRGB(); } if (q) salvarRGBQuar(); }   // chamado quando o Pokémon sai do inventário (a chave pode ser reaproveitada)
function herdarRGB(idAntigo, idNovo) { if (ehRGB(idAntigo)) { definirRGB(idNovo); limparRGB(idAntigo); } }
// RGB do inventário do jogador, restrito aos Pokémon que de fato existem (rede de segurança contra marca "órfã")
function limparRGBOrfaos(lista) { let mudou = false; Object.keys(RGB_POKES).forEach((k) => { if (!(lista || []).includes(Number(k))) { RGB_QUAR[k] = 1; delete RGB_POKES[k]; mudou = true; } }); if (mudou) { salvarRGB(); salvarRGBQuar(); } }
// "forcado" definido = sprite de um Pokémon que não é do inventário (inimigo): nunca herda a marca RGB do jogador.
// "rgb" definido (true/false) = quem chama já sabe (Pokémon de outro jogador, no multiplayer ou na aba Jogadores).
function sufixoMatiz(id, forcado, rgb) {
  const m = forcado !== undefined ? Number(forcado) || 0 : matizDe(id);
  const r = ehShiny(id) && (rgb !== undefined ? !!rgb : (forcado === undefined && ehRGB(id)));
  const mz = ehShiny(id) && m ? "#m=" + m : "";
  return r ? (mz ? mz + "&rgb" : "#rgb") : mz;
}
// Rede de segurança: todo shiny que entra no inventário sem matiz ganha uma aleatória.
// Na 1ª vez que o jogo abre com este sistema, os shinies que o jogador JÁ tinha ficam com a cor original (matiz 0).
function garantirMatizes(lista) {
  try { limparRGBOrfaos(lista); } catch (_) {}
  const novoSistema = localStorage.getItem("matizLegado") === "1";
  let mudou = false;
  (lista || []).forEach((id) => { if (ehShiny(id) && MATIZ_SHINY[id] === undefined) { MATIZ_SHINY[id] = novoSistema ? sortearMatiz() : 0; mudou = true; } });
  if (!novoSistema) { try { localStorage.setItem("matizLegado", "1"); } catch (_) {} }
  if (mudou) salvarMatizes();
}
function nomeComShiny(id) { return (ehShiny(id) ? "✨ " : "") + pegarPokemon(id) + simboloGenero(id); }
// ===== Gênero (♀/♂) via PokéAPI: pokemon-species.gender_rate (-1 sem gênero, 0 só ♂, 8 só ♀, senão chance de ♀ = rate/8) =====
const GENERO_RATE = (() => { try { return JSON.parse(localStorage.getItem("generoRate") || "{}"); } catch (_) { return {}; } })();
const GENERO_PEDIDO = {};
const GENERO_FIXO = (() => { try { return JSON.parse(localStorage.getItem("generoFixo") || "{}"); } catch (_) { return {}; } })();
// Ao evoluir, o Pokémon mantém o gênero que tinha
function herdarGenero(idAntigo, idNovo) {
  const g = generoDe(idAntigo);
  if (!g) return;
  GENERO_FIXO[idNovo] = g;
  try { localStorage.setItem("generoFixo", JSON.stringify(GENERO_FIXO)); } catch (_) {}
}
function carregarGenero(id) {
  const e = especieDe(id);
  if (GENERO_RATE[e] !== undefined) return Promise.resolve(GENERO_RATE[e]);
  if (!GENERO_PEDIDO[e]) GENERO_PEDIDO[e] = fetch(`https://pokeapi.co/api/v2/pokemon-species/${e}/`)
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((d) => { GENERO_RATE[e] = Number(d.gender_rate); try { localStorage.setItem("generoRate", JSON.stringify(GENERO_RATE)); } catch (_) {} return GENERO_RATE[e]; })
    .catch(() => { GENERO_RATE[e] = -1; return -1; });
  return GENERO_PEDIDO[e];
}
function generoDe(id) {
  const rate = GENERO_RATE[especieDe(id)];
  if (rate === undefined) return null;
  if (rate < 0) return "";
  if (rate === 0) return "♂";
  if (rate >= 8) return "♀";
  if (GENERO_FIXO[id]) return GENERO_FIXO[id];
  return (((Math.imul(Number(id), 2654435761) >>> 0) >>> 13) % 8) < rate ? "♀" : "♂";
}
function simboloGenero(id) {
  const g = generoDe(id);
  if (g === null) { carregarGenero(id).then(() => { if (typeof atualizarNomeDetalhes === "function") atualizarNomeDetalhes(); }); return ""; }
  return g ? " " + g : "";
}
function htmlGenero(id) {
  const g = generoDe(id);
  return g ? ` <span style="color:${g === "♀" ? "#f472b6" : "#60a5fa"}">${g}</span>` : "";
}
// Nome para mostrar na batalha: ✨ (shiny) + nome + gênero no fim (♂/♀). Pede o gênero à API se ainda não carregado.
function nomeBatalhaHtml(id, aoCarregar) {
  if (generoDe(id) === null && typeof aoCarregar === "function") carregarGenero(id).then(aoCarregar);
  return (ehShiny(id) ? "✨ " : "") + String(pegarPokemon(id)).replace(/-/g, " ") + htmlGenero(id);
}
function atualizarNomeDetalhes() {
  const el = document.getElementById("detailsName");
  let id = null;
  try { id = pokemonSelecionado; } catch (_) {}
  if (!el || !id) return;
  if (generoDe(id) === null) { carregarGenero(id).then(atualizarNomeDetalhes); }
  el.innerHTML = (ehRGB(id) ? "🌈 " : "") + (ehShiny(id) ? "✨ " : "") + pegarPokemon(id) + htmlGenero(id) + (ehRGB(id) && window.rgbPausado ? ' <small style="font-size:.5em;opacity:.8">(cor parada: evento do ADM)</small>' : "");
}
// Espécies que têm sprite de fêmea diferente na PokéAPI (ex.: Pikachu ♀ com cauda em coração)
const ESPECIES_SPRITE_FEMEA = new Set([3,12,19,20,25,26,41,42,44,45,64,65,84,85,97,111,112,118,119,123,129,130,154,165,166,178,185,186,190,194,195,202,203,207,208,212,214,215,217,221,224,229,232,255,256,257,267,269,272,274,275,307,308,315,316,317,322,323,332,350,369,396,397,398,399,400,401,402,403,404,405,407,415,417,418,419,424,443,444,445,449,450,453,454,456,457,459,460,461,464,465,473,521,592,593,668,678,876,902]);
function pastaFemea(id) {
  const e = especieDe(id);
  if (!ESPECIES_SPRITE_FEMEA.has(Number(e))) return "";
  const g = generoDe(id);
  if (g === null) { carregarGenero(id); return ""; }
  return g === "♀" ? "female/" : "";
}
// ===== Sprites =====
// A PokéAPI só tem GIFs animados até a geração 8 (#905). Da geração 9 em diante (#906+, Iron *, Great Tusk etc.)
// usamos os GIFs animados do Pokémon Showdown. Se falhar, o handler global cai para PNG estático.
const ESPECIE_MAX_GIF_POKEAPI = 905;
const FORMA_FEMEA_PNG = { 902: 10248 };               // Basculegion ♀ é uma "forma" separada na PokéAPI
const SHOWDOWN_FEMEA = new Set([902, 916]);           // espécies com GIF "-f" no Showdown (Basculegion, Oinkologne)
function usaShowdownAni(id) {
  const e = especieDe(id);
  return e > ESPECIE_MAX_GIF_POKEAPI || (SHOWDOWN_FEMEA.has(e) && generoDe(id) === "♀");
}
function slugShowdown(id) {
  const e = especieDe(id);
  let slug = String((POKEMONS_POR_ID[e] || {}).nome || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  if (SHOWDOWN_FEMEA.has(e) && generoDe(id) === "♀") slug += "-f";
  return slug;
}
function spriteShowdownAni(id, back, matiz, rgb) {
  return `https://play.pokemonshowdown.com/sprites/ani${back ? "-back" : ""}${ehShiny(id) ? "-shiny" : ""}/${slugShowdown(id)}.gif?d=${especieDe(id)}` + sufixoMatiz(id, matiz, rgb);
}
// ===== Sprites das formas Gigantamax =====
// Os GIFs/PNGs dos G-Max (ids 10195–10225) da PokéAPI ficam borrados/"banhados a óleo". Usamos os do Pokémon Showdown (<espécie>-gmax.gif),
// que são os certos. Se falhar, o handler onerror de quem chamou cai para a PokéAPI (ver spriteFormaFallback).
const GMAX_SLUGS = ["venusaur","charizard","blastoise","butterfree","pikachu","meowth","machamp","gengar","kingler","lapras","eevee","snorlax","garbodor","melmetal","rillaboom","cinderace","inteleon","corviknight","orbeetle","drednaw","coalossal","flapple","appletun","sandaconda","toxtricity","centiskorch","hatterene","grimmsnarl","alcremie","copperajah","duraludon"];
const ehIdGmax = (fid) => { fid = Number(fid); return fid >= 10195 && fid < 10195 + GMAX_SLUGS.length; };
// URL do sprite de uma forma (Mega/G-Max/outras). G-Max → Showdown; o resto → PokéAPI (como antes).
function spriteForma(formaId, shiny, back) {
  if (ehIdGmax(formaId)) return `https://play.pokemonshowdown.com/sprites/ani${back ? "-back" : ""}${shiny ? "-shiny" : ""}/${GMAX_SLUGS[Number(formaId) - 10195]}-gmax.gif`;
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/${back ? "back/" : ""}${shiny ? "shiny/" : ""}${formaId}.gif`;
}
function spriteGif(id, back, matiz, rgb) {
  if (usaShowdownAni(id)) return spriteShowdownAni(id, back, matiz, rgb);
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/${back ? "back/" : ""}${ehShiny(id) ? "shiny/" : ""}${pastaFemea(id)}${especieDe(id)}.gif` + sufixoMatiz(id, matiz, rgb);
}
function spritePng(id, matiz, rgb) {
  const e = especieDe(id), sh = ehShiny(id) ? "shiny/" : "";
  if (FORMA_FEMEA_PNG[e] && generoDe(id) === "♀") return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${sh}${FORMA_FEMEA_PNG[e]}.png` + sufixoMatiz(id, matiz, rgb);
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${sh}${pastaFemea(id)}${e}.png` + sufixoMatiz(id, matiz, rgb);
}
const POKEMONS = {
  104: { id: 1, nome: "bulbasaur" },
  113: { id: 2, nome: "ivysaur" },
  271: { id: 3, nome: "venusaur" },
  105: { id: 4, nome: "charmander" },
  114: { id: 5, nome: "charmeleon" },
  272: { id: 6, nome: "charizard" },
  106: { id: 7, nome: "squirtle" },
  115: { id: 8, nome: "wartortle" },
  273: { id: 9, nome: "blastoise" },
  2: { id: 10, nome: "caterpie" },
  5: { id: 11, nome: "metapod" },
  132: { id: 12, nome: "butterfree" },
  3: { id: 13, nome: "weedle" },
  6: { id: 14, nome: "kakuna" },
  133: { id: 15, nome: "beedrill" },
  25: { id: 16, nome: "pidgey" },
  122: { id: 17, nome: "pidgeotto" },
  239: { id: 18, nome: "pidgeot" },
  24: { id: 19, nome: "rattata" },
  134: { id: 20, nome: "raticate" },
  36: { id: 21, nome: "spearow" },
  135: { id: 22, nome: "fearow" },
  31: { id: 23, nome: "ekans" },
  136: { id: 24, nome: "arbok" },
  67: { id: 25, nome: "pikachu" },
  186: { id: 26, nome: "raichu" },
  32: { id: 27, nome: "sandshrew" },
  137: { id: 28, nome: "sandslash" },
  34: { id: 29, nome: "nidoran-f" },
  184: { id: 30, nome: "nidorina" },
  241: { id: 31, nome: "nidoqueen" },
  35: { id: 32, nome: "nidoran-m" },
  185: { id: 33, nome: "nidorino" },
  242: { id: 34, nome: "nidoking" },
  65: { id: 35, nome: "clefairy" },
  188: { id: 36, nome: "clefable" },
  63: { id: 37, nome: "vulpix" },
  190: { id: 38, nome: "ninetales" },
  66: { id: 39, nome: "jigglypuff" },
  187: { id: 40, nome: "wigglytuff" },
  26: { id: 41, nome: "zubat" },
  139: { id: 42, nome: "golbat" },
  27: { id: 43, nome: "oddish" },
  146: { id: 44, nome: "gloom" },
  210: { id: 45, nome: "vileplume" },
  28: { id: 46, nome: "paras" },
  140: { id: 47, nome: "parasect" },
  38: { id: 48, nome: "venonat" },
  141: { id: 49, nome: "venomoth" },
  33: { id: 50, nome: "diglett" },
  142: { id: 51, nome: "dugtrio" },
  39: { id: 52, nome: "meowth" },
  138: { id: 53, nome: "persian" },
  40: { id: 54, nome: "psyduck" },
  189: { id: 55, nome: "golduck" },
  37: { id: 56, nome: "mankey" },
  143: { id: 57, nome: "primeape" },
  64: { id: 58, nome: "growlithe" },
  243: { id: 59, nome: "arcanine" },
  29: { id: 60, nome: "poliwag" },
  144: { id: 61, nome: "poliwhirl" },
  213: { id: 62, nome: "poliwrath" },
  54: { id: 63, nome: "abra" },
  147: { id: 64, nome: "kadabra" },
  281: { id: 65, nome: "alakazam" },
  55: { id: 66, nome: "machop" },
  148: { id: 67, nome: "machoke" },
  252: { id: 68, nome: "machamp" },
  30: { id: 69, nome: "bellsprout" },
  145: { id: 70, nome: "weepinbell" },
  209: { id: 71, nome: "victreebel" },
  58: { id: 72, nome: "tentacool" },
  192: { id: 73, nome: "tentacruel" },
  41: { id: 74, nome: "geodude" },
  149: { id: 75, nome: "graveler" },
  251: { id: 76, nome: "golem" },
  56: { id: 77, nome: "ponyta" },
  207: { id: 78, nome: "rapidash" },
  42: { id: 79, nome: "slowpoke" },
  228: { id: 80, nome: "slowbro" },
  43: { id: 81, nome: "magnemite" },
  152: { id: 82, nome: "magneton" },
  153: { id: 83, nome: "farfetchd" },
  57: { id: 84, nome: "doduo" },
  208: { id: 85, nome: "dodrio" },
  51: { id: 86, nome: "seel" },
  191: { id: 87, nome: "dewgong" },
  53: { id: 88, nome: "grimer" },
  193: { id: 89, nome: "muk" },
  52: { id: 90, nome: "shellder" },
  253: { id: 91, nome: "cloyster" },
  59: { id: 92, nome: "gastly" },
  151: { id: 93, nome: "haunter" },
  282: { id: 94, nome: "gengar" },
  150: { id: 95, nome: "onix" },
  44: { id: 96, nome: "drowzee" },
  195: { id: 97, nome: "hypno" },
  45: { id: 98, nome: "krabby" },
  196: { id: 99, nome: "kingler" },
  46: { id: 100, nome: "voltorb" },
  197: { id: 101, nome: "electrode" },
  62: { id: 102, nome: "exeggcute" },
  255: { id: 103, nome: "exeggutor" },
  60: { id: 104, nome: "cubone" },
  198: { id: 105, nome: "marowak" },
  199: { id: 106, nome: "hitmonlee" },
  200: { id: 107, nome: "hitmonchan" },
  201: { id: 108, nome: "lickitung" },
  47: { id: 109, nome: "koffing" },
  194: { id: 110, nome: "weezing" },
  61: { id: 111, nome: "rhyhorn" },
  240: { id: 112, nome: "rhydon" },
  285: { id: 113, nome: "chansey" },
  202: { id: 114, nome: "tangela" },
  256: { id: 115, nome: "kangaskhan" },
  48: { id: 116, nome: "horsea" },
  203: { id: 117, nome: "seadra" },
  49: { id: 118, nome: "goldeen" },
  204: { id: 119, nome: "seaking" },
  50: { id: 120, nome: "staryu" },
  254: { id: 121, nome: "starmie" },
  206: { id: 122, nome: "mr-mime" },
  245: { id: 123, nome: "scyther" },
  205: { id: 124, nome: "jynx" },
  247: { id: 125, nome: "electabuzz" },
  248: { id: 126, nome: "magmar" },
  244: { id: 127, nome: "pinsir" },
  246: { id: 128, nome: "tauros" },
  1: { id: 129, nome: "magikarp" },
  283: { id: 130, nome: "gyarados" },
  257: { id: 131, nome: "lapras" },
  69: { id: 132, nome: "ditto" },
  68: { id: 133, nome: "eevee" },
  258: { id: 134, nome: "vaporeon" },
  259: { id: 135, nome: "jolteon" },
  260: { id: 136, nome: "flareon" },
  249: { id: 137, nome: "porygon" },
  101: { id: 138, nome: "omanyte" },
  236: { id: 139, nome: "omastar" },
  102: { id: 140, nome: "kabuto" },
  237: { id: 141, nome: "kabutops" },
  238: { id: 142, nome: "aerodactyl" },
  284: { id: 143, nome: "snorlax" },
  290: { id: 144, nome: "articuno" },
  291: { id: 145, nome: "zapdos" },
  292: { id: 146, nome: "moltres" },
  103: { id: 147, nome: "dratini" },
  287: { id: 148, nome: "dragonair" },
  289: { id: 149, nome: "dragonite" },
  300: { id: 150, nome: "mewtwo" },
  297: { id: 151, nome: "mew" },
  107: { id: 152, nome: "chikorita" },
  116: { id: 153, nome: "bayleef" },
  274: { id: 154, nome: "meganium" },
  108: { id: 155, nome: "cyndaquil" },
  117: { id: 156, nome: "quilava" },
  275: { id: 157, nome: "typhlosion" },
  109: { id: 158, nome: "totodile" },
  118: { id: 159, nome: "croconaw" },
  276: { id: 160, nome: "feraligatr" },
  23: { id: 161, nome: "sentret" },
  154: { id: 162, nome: "furret" },
  22: { id: 163, nome: "hoothoot" },
  155: { id: 164, nome: "noctowl" },
  21: { id: 165, nome: "ledyba" },
  156: { id: 166, nome: "ledian" },
  20: { id: 167, nome: "spinarak" },
  157: { id: 168, nome: "ariados" },
  263: { id: 169, nome: "crobat" },
  84: { id: 170, nome: "chinchou" },
  217: { id: 171, nome: "lanturn" },
  12: { id: 172, nome: "pichu" },
  13: { id: 173, nome: "cleffa" },
  14: { id: 174, nome: "igglybuff" },
  15: { id: 175, nome: "togepi" },
  159: { id: 176, nome: "togetic" },
  70: { id: 177, nome: "natu" },
  160: { id: 178, nome: "xatu" },
  71: { id: 179, nome: "mareep" },
  127: { id: 180, nome: "flaaffy" },
  214: { id: 181, nome: "ampharos" },
  211: { id: 182, nome: "bellossom" },
  72: { id: 183, nome: "marill" },
  215: { id: 184, nome: "azumarill" },
  182: { id: 185, nome: "sudowoodo" },
  212: { id: 186, nome: "politoed" },
  73: { id: 187, nome: "hoppip" },
  126: { id: 188, nome: "skiploom" },
  158: { id: 189, nome: "jumpluff" },
  74: { id: 190, nome: "aipom" },
  9: { id: 191, nome: "sunkern" },
  161: { id: 192, nome: "sunflora" },
  174: { id: 193, nome: "yanma" },
  75: { id: 194, nome: "wooper" },
  216: { id: 195, nome: "quagsire" },
  261: { id: 196, nome: "espeon" },
  262: { id: 197, nome: "umbreon" },
  175: { id: 198, nome: "murkrow" },
  229: { id: 199, nome: "slowking" },
  176: { id: 200, nome: "misdreavus" },
  10: { id: 201, nome: "unown" },
  181: { id: 202, nome: "wobbuffet" },
  179: { id: 203, nome: "girafarig" },
  76: { id: 204, nome: "pineco" },
  227: { id: 205, nome: "forretress" },
  169: { id: 206, nome: "dunsparce" },
  177: { id: 207, nome: "gligar" },
  268: { id: 208, nome: "steelix" },
  77: { id: 209, nome: "snubbull" },
  223: { id: 210, nome: "granbull" },
  172: { id: 211, nome: "qwilfish" },
  269: { id: 212, nome: "scizor" },
  264: { id: 213, nome: "shuckle" },
  266: { id: 214, nome: "heracross" },
  178: { id: 215, nome: "sneasel" },
  78: { id: 216, nome: "teddiursa" },
  224: { id: 217, nome: "ursaring" },
  79: { id: 218, nome: "slugma" },
  219: { id: 219, nome: "magcargo" },
  80: { id: 220, nome: "swinub" },
  218: { id: 221, nome: "piloswine" },
  173: { id: 222, nome: "corsola" },
  81: { id: 223, nome: "remoraid" },
  220: { id: 224, nome: "octillery" },
  170: { id: 225, nome: "delibird" },
  221: { id: 226, nome: "mantine" },
  267: { id: 227, nome: "skarmory" },
  82: { id: 228, nome: "houndour" },
  222: { id: 229, nome: "houndoom" },
  270: { id: 230, nome: "kingdra" },
  83: { id: 231, nome: "phanpy" },
  265: { id: 232, nome: "donphan" },
  250: { id: 233, nome: "porygon2" },
  180: { id: 234, nome: "stantler" },
  171: { id: 235, nome: "smeargle" },
  19: { id: 236, nome: "tyrogue" },
  225: { id: 237, nome: "hitmontop" },
  16: { id: 238, nome: "smoochum" },
  17: { id: 239, nome: "elekid" },
  18: { id: 240, nome: "magby" },
  226: { id: 241, nome: "miltank" },
  286: { id: 242, nome: "blissey" },
  293: { id: 243, nome: "raikou" },
  294: { id: 244, nome: "entei" },
  295: { id: 245, nome: "suicune" },
  100: { id: 246, nome: "larvitar" },
  183: { id: 247, nome: "pupitar" },
  288: { id: 248, nome: "tyranitar" },
  298: { id: 249, nome: "lugia" },
  299: { id: 250, nome: "ho-oh" },
  296: { id: 251, nome: "celebi" },
  110: { id: 252, nome: "treecko" },
  119: { id: 253, nome: "grovyle" },
  277: { id: 254, nome: "sceptile" },
  111: { id: 255, nome: "torchic" },
  120: { id: 256, nome: "combusken" },
  278: { id: 257, nome: "blaziken" },
  112: { id: 258, nome: "mudkip" },
  121: { id: 259, nome: "marshtomp" },
  279: { id: 260, nome: "swampert" },
  85: { id: 261, nome: "poochyena" },
  168: { id: 262, nome: "mightyena" },
  86: { id: 263, nome: "zigzagoon" },
  167: { id: 264, nome: "linoone" },
  4: { id: 265, nome: "wurmple" },
  7: { id: 266, nome: "silcoon" },
  162: { id: 267, nome: "beautifly" },
  8: { id: 268, nome: "cascoon" },
  163: { id: 269, nome: "dustox" },
  87: { id: 270, nome: "lotad" },
  124: { id: 271, nome: "lombre" },
  231: { id: 272, nome: "ludicolo" },
  88: { id: 273, nome: "seedot" },
  125: { id: 274, nome: "nuzleaf" },
  230: { id: 275, nome: "shiftry" },
  89: { id: 276, nome: "taillow" },
  165: { id: 277, nome: "swellow" },
  90: { id: 278, nome: "wingull" },
  166: { id: 279, nome: "pelipper" },
  91: { id: 280, nome: "ralts" },
  123: { id: 281, nome: "kirlia" },
  280: { id: 282, nome: "gardevoir" },
  92: { id: 283, nome: "surskit" },
  164: { id: 284, nome: "masquerain" },
  93: { id: 285, nome: "shroomish" },
  232: { id: 286, nome: "breloom" },
  94: { id: 287, nome: "slakoth" },
  129: { id: 288, nome: "vigoroth" },
  235: { id: 289, nome: "slaking" },
  95: { id: 290, nome: "nincada" },
  130: { id: 291, nome: "ninjask" },
  131: { id: 292, nome: "shedinja" },
  96: { id: 293, nome: "whismur" },
  128: { id: 294, nome: "loudred" },
  234: { id: 295, nome: "exploud" },
  97: { id: 296, nome: "makuhita" },
  233: { id: 297, nome: "hariyama" },
  11: { id: 298, nome: "azurill" },
  98: { id: 299, nome: "nosepass" },
  99: { id: 300, nome: "skitty" },
  301: { id: 301, nome: "delcatty" },
  302: { id: 302, nome: "sableye" },
  303: { id: 303, nome: "mawile" },
  304: { id: 304, nome: "aron" },
  305: { id: 305, nome: "lairon" },
  306: { id: 306, nome: "aggron" },
  307: { id: 307, nome: "meditite" },
  308: { id: 308, nome: "medicham" },
  309: { id: 309, nome: "electrike" },
  310: { id: 310, nome: "manectric" },
  311: { id: 311, nome: "plusle" },
  312: { id: 312, nome: "minun" },
  313: { id: 313, nome: "volbeat" },
  314: { id: 314, nome: "illumise" },
  315: { id: 315, nome: "roselia" },
  316: { id: 316, nome: "gulpin" },
  317: { id: 317, nome: "swalot" },
  318: { id: 318, nome: "carvanha" },
  319: { id: 319, nome: "sharpedo" },
  320: { id: 320, nome: "wailmer" },
  321: { id: 321, nome: "wailord" },
  322: { id: 322, nome: "numel" },
  323: { id: 323, nome: "camerupt" },
  324: { id: 324, nome: "torkoal" },
  325: { id: 325, nome: "spoink" },
  326: { id: 326, nome: "grumpig" },
  327: { id: 327, nome: "spinda" },
  328: { id: 328, nome: "trapinch" },
  329: { id: 329, nome: "vibrava" },
  330: { id: 330, nome: "flygon" },
  331: { id: 331, nome: "cacnea" },
  332: { id: 332, nome: "cacturne" },
  333: { id: 333, nome: "swablu" },
  334: { id: 334, nome: "altaria" },
  335: { id: 335, nome: "zangoose" },
  336: { id: 336, nome: "seviper" },
  337: { id: 337, nome: "lunatone" },
  338: { id: 338, nome: "solrock" },
  339: { id: 339, nome: "barboach" },
  340: { id: 340, nome: "whiscash" },
  341: { id: 341, nome: "corphish" },
  342: { id: 342, nome: "crawdaunt" },
  343: { id: 343, nome: "baltoy" },
  344: { id: 344, nome: "claydol" },
  345: { id: 345, nome: "lileep" },
  346: { id: 346, nome: "cradily" },
  347: { id: 347, nome: "anorith" },
  348: { id: 348, nome: "armaldo" },
  349: { id: 349, nome: "feebas" },
  350: { id: 350, nome: "milotic" },
  351: { id: 351, nome: "castform" },
  352: { id: 352, nome: "kecleon" },
  353: { id: 353, nome: "shuppet" },
  354: { id: 354, nome: "banette" },
  355: { id: 355, nome: "duskull" },
  356: { id: 356, nome: "dusclops" },
  357: { id: 357, nome: "tropius" },
  358: { id: 358, nome: "chimecho" },
  359: { id: 359, nome: "absol" },
  360: { id: 360, nome: "wynaut" },
  361: { id: 361, nome: "snorunt" },
  362: { id: 362, nome: "glalie" },
  363: { id: 363, nome: "spheal" },
  364: { id: 364, nome: "sealeo" },
  365: { id: 365, nome: "walrein" },
  366: { id: 366, nome: "clamperl" },
  367: { id: 367, nome: "huntail" },
  368: { id: 368, nome: "gorebyss" },
  369: { id: 369, nome: "relicanth" },
  370: { id: 370, nome: "luvdisc" },
  371: { id: 371, nome: "bagon" },
  372: { id: 372, nome: "shelgon" },
  373: { id: 373, nome: "salamence" },
  374: { id: 374, nome: "beldum" },
  375: { id: 375, nome: "metang" },
  376: { id: 376, nome: "metagross" },
  377: { id: 377, nome: "regirock" },
  378: { id: 378, nome: "regice" },
  379: { id: 379, nome: "registeel" },
  380: { id: 380, nome: "latias" },
  381: { id: 381, nome: "latios" },
  382: { id: 382, nome: "kyogre" },
  383: { id: 383, nome: "groudon" },
  384: { id: 384, nome: "rayquaza" },
  385: { id: 385, nome: "jirachi" },
  386: { id: 386, nome: "deoxys" },
  387: { id: 387, nome: "turtwig" },
  388: { id: 388, nome: "grotle" },
  389: { id: 389, nome: "torterra" },
  390: { id: 390, nome: "chimchar" },
  391: { id: 391, nome: "monferno" },
  392: { id: 392, nome: "infernape" },
  393: { id: 393, nome: "piplup" },
  394: { id: 394, nome: "prinplup" },
  395: { id: 395, nome: "empoleon" },
  396: { id: 396, nome: "starly" },
  397: { id: 397, nome: "staravia" },
  398: { id: 398, nome: "staraptor" },
  399: { id: 399, nome: "bidoof" },
  400: { id: 400, nome: "bibarel" },
  401: { id: 401, nome: "kricketot" },
  402: { id: 402, nome: "kricketune" },
  403: { id: 403, nome: "shinx" },
  404: { id: 404, nome: "luxio" },
  405: { id: 405, nome: "luxray" },
  406: { id: 406, nome: "budew" },
  407: { id: 407, nome: "roserade" },
  408: { id: 408, nome: "cranidos" },
  409: { id: 409, nome: "rampardos" },
  410: { id: 410, nome: "shieldon" },
  411: { id: 411, nome: "bastiodon" },
  412: { id: 412, nome: "burmy" },
  413: { id: 413, nome: "wormadam" },
  414: { id: 414, nome: "mothim" },
  415: { id: 415, nome: "combee" },
  416: { id: 416, nome: "vespiquen" },
  417: { id: 417, nome: "pachirisu" },
  418: { id: 418, nome: "buizel" },
  419: { id: 419, nome: "floatzel" },
  420: { id: 420, nome: "cherubi" },
  421: { id: 421, nome: "cherrim" },
  422: { id: 422, nome: "shellos" },
  423: { id: 423, nome: "gastrodon" },
  424: { id: 424, nome: "ambipom" },
  425: { id: 425, nome: "drifloon" },
  426: { id: 426, nome: "drifblim" },
  427: { id: 427, nome: "buneary" },
  428: { id: 428, nome: "lopunny" },
  429: { id: 429, nome: "mismagius" },
  430: { id: 430, nome: "honchkrow" },
  431: { id: 431, nome: "glameow" },
  432: { id: 432, nome: "purugly" },
  433: { id: 433, nome: "chingling" },
  434: { id: 434, nome: "stunky" },
  435: { id: 435, nome: "skuntank" },
  436: { id: 436, nome: "bronzor" },
  437: { id: 437, nome: "bronzong" },
  438: { id: 438, nome: "bonsly" },
  439: { id: 439, nome: "mime-jr" },
  440: { id: 440, nome: "happiny" },
  441: { id: 441, nome: "chatot" },
  442: { id: 442, nome: "spiritomb" },
  443: { id: 443, nome: "gible" },
  444: { id: 444, nome: "gabite" },
  445: { id: 445, nome: "garchomp" },
  446: { id: 446, nome: "munchlax" },
  447: { id: 447, nome: "riolu" },
  448: { id: 448, nome: "lucario" },
  449: { id: 449, nome: "hippopotas" },
  450: { id: 450, nome: "hippowdon" },
  451: { id: 451, nome: "skorupi" },
  452: { id: 452, nome: "drapion" },
  453: { id: 453, nome: "croagunk" },
  454: { id: 454, nome: "toxicroak" },
  455: { id: 455, nome: "carnivine" },
  456: { id: 456, nome: "finneon" },
  457: { id: 457, nome: "lumineon" },
  458: { id: 458, nome: "mantyke" },
  459: { id: 459, nome: "snover" },
  460: { id: 460, nome: "abomasnow" },
  461: { id: 461, nome: "weavile" },
  462: { id: 462, nome: "magnezone" },
  463: { id: 463, nome: "lickilicky" },
  464: { id: 464, nome: "rhyperior" },
  465: { id: 465, nome: "tangrowth" },
  466: { id: 466, nome: "electivire" },
  467: { id: 467, nome: "magmortar" },
  468: { id: 468, nome: "togekiss" },
  469: { id: 469, nome: "yanmega" },
  470: { id: 470, nome: "leafeon" },
  471: { id: 471, nome: "glaceon" },
  472: { id: 472, nome: "gliscor" },
  473: { id: 473, nome: "mamoswine" },
  474: { id: 474, nome: "porygon-z" },
  475: { id: 475, nome: "gallade" },
  476: { id: 476, nome: "probopass" },
  477: { id: 477, nome: "dusknoir" },
  478: { id: 478, nome: "froslass" },
  479: { id: 479, nome: "rotom" },
  480: { id: 480, nome: "uxie" },
  481: { id: 481, nome: "mesprit" },
  482: { id: 482, nome: "azelf" },
  483: { id: 483, nome: "dialga" },
  484: { id: 484, nome: "palkia" },
  485: { id: 485, nome: "heatran" },
  486: { id: 486, nome: "regigigas" },
  487: { id: 487, nome: "giratina" },
  488: { id: 488, nome: "cresselia" },
  489: { id: 489, nome: "phione" },
  490: { id: 490, nome: "manaphy" },
  491: { id: 491, nome: "darkrai" },
  492: { id: 492, nome: "shaymin" },
  493: { id: 493, nome: "arceus" },
  494: { id: 494, nome: "victini" },
  495: { id: 495, nome: "snivy" },
  496: { id: 496, nome: "servine" },
  497: { id: 497, nome: "serperior" },
  498: { id: 498, nome: "tepig" },
  499: { id: 499, nome: "pignite" },
  500: { id: 500, nome: "emboar" },
  501: { id: 501, nome: "oshawott" },
  502: { id: 502, nome: "dewott" },
  503: { id: 503, nome: "samurott" },
  504: { id: 504, nome: "patrat" },
  505: { id: 505, nome: "watchog" },
  506: { id: 506, nome: "lillipup" },
  507: { id: 507, nome: "herdier" },
  508: { id: 508, nome: "stoutland" },
  509: { id: 509, nome: "purrloin" },
  510: { id: 510, nome: "liepard" },
  511: { id: 511, nome: "pansage" },
  512: { id: 512, nome: "simisage" },
  513: { id: 513, nome: "pansear" },
  514: { id: 514, nome: "simisear" },
  515: { id: 515, nome: "panpour" },
  516: { id: 516, nome: "simipour" },
  517: { id: 517, nome: "munna" },
  518: { id: 518, nome: "musharna" },
  519: { id: 519, nome: "pidove" },
  520: { id: 520, nome: "tranquill" },
  521: { id: 521, nome: "unfezant" },
  522: { id: 522, nome: "blitzle" },
  523: { id: 523, nome: "zebstrika" },
  524: { id: 524, nome: "roggenrola" },
  525: { id: 525, nome: "boldore" },
  526: { id: 526, nome: "gigalith" },
  527: { id: 527, nome: "woobat" },
  528: { id: 528, nome: "swoobat" },
  529: { id: 529, nome: "drilbur" },
  530: { id: 530, nome: "excadrill" },
  531: { id: 531, nome: "audino" },
  532: { id: 532, nome: "timburr" },
  533: { id: 533, nome: "gurdurr" },
  534: { id: 534, nome: "conkeldurr" },
  535: { id: 535, nome: "tympole" },
  536: { id: 536, nome: "palpitoad" },
  537: { id: 537, nome: "seismitoad" },
  538: { id: 538, nome: "throh" },
  539: { id: 539, nome: "sawk" },
  540: { id: 540, nome: "sewaddle" },
  541: { id: 541, nome: "swadloon" },
  542: { id: 542, nome: "leavanny" },
  543: { id: 543, nome: "venipede" },
  544: { id: 544, nome: "whirlipede" },
  545: { id: 545, nome: "scolipede" },
  546: { id: 546, nome: "cottonee" },
  547: { id: 547, nome: "whimsicott" },
  548: { id: 548, nome: "petilil" },
  549: { id: 549, nome: "lilligant" },
  550: { id: 550, nome: "basculin" },
  551: { id: 551, nome: "sandile" },
  552: { id: 552, nome: "krokorok" },
  553: { id: 553, nome: "krookodile" },
  554: { id: 554, nome: "darumaka" },
  555: { id: 555, nome: "darmanitan" },
  556: { id: 556, nome: "maractus" },
  557: { id: 557, nome: "dwebble" },
  558: { id: 558, nome: "crustle" },
  559: { id: 559, nome: "scraggy" },
  560: { id: 560, nome: "scrafty" },
  561: { id: 561, nome: "sigilyph" },
  562: { id: 562, nome: "yamask" },
  563: { id: 563, nome: "cofagrigus" },
  564: { id: 564, nome: "tirtouga" },
  565: { id: 565, nome: "carracosta" },
  566: { id: 566, nome: "archen" },
  567: { id: 567, nome: "archeops" },
  568: { id: 568, nome: "trubbish" },
  569: { id: 569, nome: "garbodor" },
  570: { id: 570, nome: "zorua" },
  571: { id: 571, nome: "zoroark" },
  572: { id: 572, nome: "minccino" },
  573: { id: 573, nome: "cinccino" },
  574: { id: 574, nome: "gothita" },
  575: { id: 575, nome: "gothorita" },
  576: { id: 576, nome: "gothitelle" },
  577: { id: 577, nome: "solosis" },
  578: { id: 578, nome: "duosion" },
  579: { id: 579, nome: "reuniclus" },
  580: { id: 580, nome: "ducklett" },
  581: { id: 581, nome: "swanna" },
  582: { id: 582, nome: "vanillite" },
  583: { id: 583, nome: "vanillish" },
  584: { id: 584, nome: "vanilluxe" },
  585: { id: 585, nome: "deerling" },
  586: { id: 586, nome: "sawsbuck" },
  587: { id: 587, nome: "emolga" },
  588: { id: 588, nome: "karrablast" },
  589: { id: 589, nome: "escavalier" },
  590: { id: 590, nome: "foongus" },
  591: { id: 591, nome: "amoonguss" },
  592: { id: 592, nome: "frillish" },
  593: { id: 593, nome: "jellicent" },
  594: { id: 594, nome: "alomomola" },
  595: { id: 595, nome: "joltik" },
  596: { id: 596, nome: "galvantula" },
  597: { id: 597, nome: "ferroseed" },
  598: { id: 598, nome: "ferrothorn" },
  599: { id: 599, nome: "klink" },
  600: { id: 600, nome: "klang" },
  601: { id: 601, nome: "klinklang" },
  602: { id: 602, nome: "tynamo" },
  603: { id: 603, nome: "eelektrik" },
  604: { id: 604, nome: "eelektross" },
  605: { id: 605, nome: "elgyem" },
  606: { id: 606, nome: "beheeyem" },
  607: { id: 607, nome: "litwick" },
  608: { id: 608, nome: "lampent" },
  609: { id: 609, nome: "chandelure" },
  610: { id: 610, nome: "axew" },
  611: { id: 611, nome: "fraxure" },
  612: { id: 612, nome: "haxorus" },
  613: { id: 613, nome: "cubchoo" },
  614: { id: 614, nome: "beartic" },
  615: { id: 615, nome: "cryogonal" },
  616: { id: 616, nome: "shelmet" },
  617: { id: 617, nome: "accelgor" },
  618: { id: 618, nome: "stunfisk" },
  619: { id: 619, nome: "mienfoo" },
  620: { id: 620, nome: "mienshao" },
  621: { id: 621, nome: "druddigon" },
  622: { id: 622, nome: "golett" },
  623: { id: 623, nome: "golurk" },
  624: { id: 624, nome: "pawniard" },
  625: { id: 625, nome: "bisharp" },
  626: { id: 626, nome: "bouffalant" },
  627: { id: 627, nome: "rufflet" },
  628: { id: 628, nome: "braviary" },
  629: { id: 629, nome: "vullaby" },
  630: { id: 630, nome: "mandibuzz" },
  631: { id: 631, nome: "heatmor" },
  632: { id: 632, nome: "durant" },
  633: { id: 633, nome: "deino" },
  634: { id: 634, nome: "zweilous" },
  635: { id: 635, nome: "hydreigon" },
  636: { id: 636, nome: "larvesta" },
  637: { id: 637, nome: "volcarona" },
  638: { id: 638, nome: "cobalion" },
  639: { id: 639, nome: "terrakion" },
  640: { id: 640, nome: "virizion" },
  641: { id: 641, nome: "tornadus" },
  642: { id: 642, nome: "thundurus" },
  643: { id: 643, nome: "reshiram" },
  644: { id: 644, nome: "zekrom" },
  645: { id: 645, nome: "landorus" },
  646: { id: 646, nome: "kyurem" },
  647: { id: 647, nome: "keldeo" },
  648: { id: 648, nome: "meloetta" },
  649: { id: 649, nome: "genesect" },
  650: { id: 650, nome: "chespin" },
  651: { id: 651, nome: "quilladin" },
  652: { id: 652, nome: "chesnaught" },
  653: { id: 653, nome: "fennekin" },
  654: { id: 654, nome: "braixen" },
  655: { id: 655, nome: "delphox" },
  656: { id: 656, nome: "froakie" },
  657: { id: 657, nome: "frogadier" },
  658: { id: 658, nome: "greninja" },
  659: { id: 659, nome: "bunnelby" },
  660: { id: 660, nome: "diggersby" },
  661: { id: 661, nome: "fletchling" },
  662: { id: 662, nome: "fletchinder" },
  663: { id: 663, nome: "talonflame" },
  664: { id: 664, nome: "scatterbug" },
  665: { id: 665, nome: "spewpa" },
  666: { id: 666, nome: "vivillon" },
  667: { id: 667, nome: "litleo" },
  668: { id: 668, nome: "pyroar" },
  669: { id: 669, nome: "flabebe" },
  670: { id: 670, nome: "floette" },
  671: { id: 671, nome: "florges" },
  672: { id: 672, nome: "skiddo" },
  673: { id: 673, nome: "gogoat" },
  674: { id: 674, nome: "pancham" },
  675: { id: 675, nome: "pangoro" },
  676: { id: 676, nome: "furfrou" },
  677: { id: 677, nome: "espurr" },
  678: { id: 678, nome: "meowstic" },
  679: { id: 679, nome: "honedge" },
  680: { id: 680, nome: "doublade" },
  681: { id: 681, nome: "aegislash" },
  682: { id: 682, nome: "spritzee" },
  683: { id: 683, nome: "aromatisse" },
  684: { id: 684, nome: "swirlix" },
  685: { id: 685, nome: "slurpuff" },
  686: { id: 686, nome: "inkay" },
  687: { id: 687, nome: "malamar" },
  688: { id: 688, nome: "binacle" },
  689: { id: 689, nome: "barbaracle" },
  690: { id: 690, nome: "skrelp" },
  691: { id: 691, nome: "dragalge" },
  692: { id: 692, nome: "clauncher" },
  693: { id: 693, nome: "clawitzer" },
  694: { id: 694, nome: "helioptile" },
  695: { id: 695, nome: "heliolisk" },
  696: { id: 696, nome: "tyrunt" },
  697: { id: 697, nome: "tyrantrum" },
  698: { id: 698, nome: "amaura" },
  699: { id: 699, nome: "aurorus" },
  700: { id: 700, nome: "sylveon" },
  701: { id: 701, nome: "hawlucha" },
  702: { id: 702, nome: "dedenne" },
  703: { id: 703, nome: "carbink" },
  704: { id: 704, nome: "goomy" },
  705: { id: 705, nome: "sliggoo" },
  706: { id: 706, nome: "goodra" },
  707: { id: 707, nome: "klefki" },
  708: { id: 708, nome: "phantump" },
  709: { id: 709, nome: "trevenant" },
  710: { id: 710, nome: "pumpkaboo" },
  711: { id: 711, nome: "gourgeist" },
  712: { id: 712, nome: "bergmite" },
  713: { id: 713, nome: "avalugg" },
  714: { id: 714, nome: "noibat" },
  715: { id: 715, nome: "noivern" },
  716: { id: 716, nome: "xerneas" },
  717: { id: 717, nome: "yveltal" },
  718: { id: 718, nome: "zygarde" },
  719: { id: 719, nome: "diancie" },
  720: { id: 720, nome: "hoopa" },
  721: { id: 721, nome: "volcanion" },
  722: { id: 722, nome: "rowlet" },
  723: { id: 723, nome: "dartrix" },
  724: { id: 724, nome: "decidueye" },
  725: { id: 725, nome: "litten" },
  726: { id: 726, nome: "torracat" },
  727: { id: 727, nome: "incineroar" },
  728: { id: 728, nome: "popplio" },
  729: { id: 729, nome: "brionne" },
  730: { id: 730, nome: "primarina" },
  731: { id: 731, nome: "pikipek" },
  732: { id: 732, nome: "trumbeak" },
  733: { id: 733, nome: "toucannon" },
  734: { id: 734, nome: "yungoos" },
  735: { id: 735, nome: "gumshoos" },
  736: { id: 736, nome: "grubbin" },
  737: { id: 737, nome: "charjabug" },
  738: { id: 738, nome: "vikavolt" },
  739: { id: 739, nome: "crabrawler" },
  740: { id: 740, nome: "crabominable" },
  741: { id: 741, nome: "oricorio" },
  742: { id: 742, nome: "cutiefly" },
  743: { id: 743, nome: "ribombee" },
  744: { id: 744, nome: "rockruff" },
  745: { id: 745, nome: "lycanroc" },
  746: { id: 746, nome: "wishiwashi" },
  747: { id: 747, nome: "mareanie" },
  748: { id: 748, nome: "toxapex" },
  749: { id: 749, nome: "mudbray" },
  750: { id: 750, nome: "mudsdale" },
  751: { id: 751, nome: "dewpider", forca: 52 },
  752: { id: 752, nome: "araquanid", forca: 89 },
  753: { id: 753, nome: "fomantis", forca: 126 },
  754: { id: 754, nome: "lurantis", forca: 62 },
  755: { id: 755, nome: "morelull", forca: 99 },
  756: { id: 756, nome: "shiinotic", forca: 136 },
  757: { id: 757, nome: "salandit", forca: 72 },
  758: { id: 758, nome: "salazzle", forca: 109 },
  759: { id: 759, nome: "stufful", forca: 45 },
  760: { id: 760, nome: "bewear", forca: 82 },
  761: { id: 761, nome: "bounsweet", forca: 119 },
  762: { id: 762, nome: "steenee", forca: 55 },
  763: { id: 763, nome: "tsareena", forca: 92 },
  764: { id: 764, nome: "comfey", forca: 129 },
  765: { id: 765, nome: "oranguru", forca: 65 },
  766: { id: 766, nome: "passimian", forca: 102 },
  767: { id: 767, nome: "wimpod", forca: 139 },
  768: { id: 768, nome: "golisopod", forca: 75 },
  769: { id: 769, nome: "sandygast", forca: 112 },
  770: { id: 770, nome: "palossand", forca: 48 },
  771: { id: 771, nome: "pyukumuku", forca: 85 },
  772: { id: 772, nome: "typenull", forca: 122 },
  773: { id: 773, nome: "silvally", forca: 58 },
  774: { id: 774, nome: "minior", forca: 95 },
  775: { id: 775, nome: "komala", forca: 132 },
  776: { id: 776, nome: "turtonator", forca: 68 },
  777: { id: 777, nome: "togedemaru", forca: 105 },
  778: { id: 778, nome: "mimikyu", forca: 41 },
  779: { id: 779, nome: "bruxish", forca: 78 },
  780: { id: 780, nome: "drampa", forca: 115 },
  781: { id: 781, nome: "dhelmise", forca: 51 },
  782: { id: 782, nome: "jangmo-o", forca: 88 },
  783: { id: 783, nome: "hakamo-o", forca: 125 },
  784: { id: 784, nome: "kommo-o", forca: 61 },
  785: { id: 785, nome: "tapu-koko", forca: 98 },
  786: { id: 786, nome: "tapu-lele", forca: 135 },
  787: { id: 787, nome: "tapu-bulu", forca: 71 },
  788: { id: 788, nome: "tapu-fini", forca: 108 },
  789: { id: 789, nome: "cosmog", forca: 44 },
  790: { id: 790, nome: "cosmoem", forca: 81 },
  791: { id: 791, nome: "solgaleo", forca: 118 },
  792: { id: 792, nome: "lunala", forca: 54 },
  793: { id: 793, nome: "nihilego", forca: 91 },
  794: { id: 794, nome: "buzzwole", forca: 128 },
  795: { id: 795, nome: "pheromosa", forca: 64 },
  796: { id: 796, nome: "xurkitree", forca: 101 },
  797: { id: 797, nome: "celesteela", forca: 138 },
  798: { id: 798, nome: "kartana", forca: 74 },
  799: { id: 799, nome: "guzzlord", forca: 111 },
  800: { id: 800, nome: "necrozma", forca: 47 },
  801: { id: 801, nome: "magearna", forca: 95 },
  802: { id: 802, nome: "marshadow", forca: 125 },
  803: { id: 803, nome: "poipole", forca: 84 },
  804: { id: 804, nome: "naganadel", forca: 121 },
  805: { id: 805, nome: "stakataka", forca: 57 },
  806: { id: 806, nome: "blacephalon", forca: 94 },
  807: { id: 807, nome: "zeraora", forca: 131 },
  808: { id: 808, nome: "meltan", forca: 67 },
  809: { id: 809, nome: "melmetal", forca: 104 },
  810: { id: 810, nome: "grookey", forca: 40 },
  811: { id: 811, nome: "thwackey", forca: 77 },
  812: { id: 812, nome: "rillaboom", forca: 114 },
  813: { id: 813, nome: "scorbunny", forca: 50 },
  814: { id: 814, nome: "raboot", forca: 87 },
  815: { id: 815, nome: "cinderace", forca: 124 },
  816: { id: 816, nome: "sobble", forca: 60 },
  817: { id: 817, nome: "drizzile", forca: 97 },
  818: { id: 818, nome: "inteleon", forca: 134 },
  819: { id: 819, nome: "skwovet", forca: 70 },
  820: { id: 820, nome: "greedent", forca: 107 },
  821: { id: 821, nome: "rookidee", forca: 43 },
  822: { id: 822, nome: "corvisquire", forca: 80 },
  823: { id: 823, nome: "corviknight", forca: 117 },
  824: { id: 824, nome: "blipbug", forca: 53 },
  825: { id: 825, nome: "dottler", forca: 90 },
  826: { id: 826, nome: "orbeetle", forca: 127 },
  827: { id: 827, nome: "nickit", forca: 63 },
  828: { id: 828, nome: "thievul", forca: 100 },
  829: { id: 829, nome: "gossifleur", forca: 137 },
  830: { id: 830, nome: "eldegloss", forca: 73 },
  831: { id: 831, nome: "wooloo", forca: 110 },
  832: { id: 832, nome: "dubwool", forca: 46 },
  833: { id: 833, nome: "chewtle", forca: 83 },
  834: { id: 834, nome: "drednaw", forca: 120 },
  835: { id: 835, nome: "yamper", forca: 56 },
  836: { id: 836, nome: "boltund", forca: 93 },
  837: { id: 837, nome: "rolycoly", forca: 130 },
  838: { id: 838, nome: "carkol", forca: 66 },
  839: { id: 839, nome: "coalossal", forca: 103 },
  840: { id: 840, nome: "applin", forca: 140 },
  841: { id: 841, nome: "flapple", forca: 76 },
  842: { id: 842, nome: "appletun", forca: 113 },
  843: { id: 843, nome: "silicobra", forca: 49 },
  844: { id: 844, nome: "sandaconda", forca: 86 },
  845: { id: 845, nome: "cramorant", forca: 123 },
  846: { id: 846, nome: "arrokuda", forca: 59 },
  847: { id: 847, nome: "barraskewda", forca: 96 },
  848: { id: 848, nome: "toxel", forca: 133 },
  849: { id: 849, nome: "toxtricity", forca: 69 },
  850: { id: 850, nome: "sizzlipede", forca: 106 },
  851: { id: 851, nome: "centiskorch", forca: 42 },
  852: { id: 852, nome: "clobbopus", forca: 79 },
  853: { id: 853, nome: "grapploct", forca: 116 },
  854: { id: 854, nome: "sinistea", forca: 52 },
  855: { id: 855, nome: "polteageist", forca: 89 },
  856: { id: 856, nome: "hatenna", forca: 126 },
  857: { id: 857, nome: "hattrem", forca: 62 },
  858: { id: 858, nome: "hatterene", forca: 99 },
  859: { id: 859, nome: "impidimp", forca: 136 },
  860: { id: 860, nome: "morgrem", forca: 72 },
  861: { id: 861, nome: "grimmsnarl", forca: 109 },
  862: { id: 862, nome: "obstagoon", forca: 45 },
  863: { id: 863, nome: "perrserker", forca: 82 },
  864: { id: 864, nome: "cursola", forca: 119 },
  865: { id: 865, nome: "sirfetchd", forca: 55 },
  866: { id: 866, nome: "mr-rime", forca: 85 },
  867: { id: 867, nome: "runerigus", forca: 95 },
  868: { id: 868, nome: "milcery", forca: 92 },
  869: { id: 869, nome: "alcremie", forca: 129 },
  870: { id: 870, nome: "falinks", forca: 65 },
  871: { id: 871, nome: "pincurchin", forca: 102 },
  872: { id: 872, nome: "snom", forca: 139 },
  873: { id: 873, nome: "frosmoth", forca: 75 },
  874: { id: 874, nome: "stonjourner", forca: 112 },
  875: { id: 875, nome: "eiscue", forca: 48 },
  876: { id: 876, nome: "indeedee", forca: 85 },
  877: { id: 877, nome: "morpeko", forca: 122 },
  878: { id: 878, nome: "cufant", forca: 58 },
  879: { id: 879, nome: "copperajah", forca: 95 },
  880: { id: 880, nome: "dracozolt", forca: 132 },
  881: { id: 881, nome: "arctozolt", forca: 68 },
  882: { id: 882, nome: "dracovish", forca: 105 },
  883: { id: 883, nome: "arctovish", forca: 41 },
  884: { id: 884, nome: "duraludon", forca: 78 },
  885: { id: 885, nome: "dreepy", forca: 115 },
  886: { id: 886, nome: "drakloak", forca: 51 },
  887: { id: 887, nome: "dragapult", forca: 88 },
  888: { id: 888, nome: "zacian", forca: 125 },
  889: { id: 889, nome: "zamazenta", forca: 61 },
  890: { id: 890, nome: "eternatus", forca: 98 },
  891: { id: 891, nome: "kubfu", forca: 135 },
  892: { id: 892, nome: "urshifu", forca: 71 },
  893: { id: 893, nome: "zarude", forca: 108 },
  894: { id: 894, nome: "regieleki", forca: 44 },
  895: { id: 895, nome: "regidrago", forca: 81 },
  896: { id: 896, nome: "glastrier", forca: 118 },
  897: { id: 897, nome: "spectrier", forca: 54 },
  898: { id: 898, nome: "calyrex", forca: 91 },
  899: { id: 899, nome: "wyrdeer", forca: 128 },
  900: { id: 900, nome: "kleavor", forca: 64 },
  901: { id: 901, nome: "ursaluna", forca: 101 },
  902: { id: 902, nome: "basculegion", forca: 138 },
  903: { id: 903, nome: "sneasler", forca: 74 },
  904: { id: 904, nome: "overqwil", forca: 111 },
  905: { id: 905, nome: "enamorus", forca: 47 },
  906: { id: 906, nome: "sprigatito", forca: 84 },
  907: { id: 907, nome: "floragato", forca: 121 },
  908: { id: 908, nome: "meowscarada", forca: 57 },
  909: { id: 909, nome: "fuecoco", forca: 94 },
  910: { id: 910, nome: "crocalor", forca: 131 },
  911: { id: 911, nome: "skeledirge", forca: 67 },
  912: { id: 912, nome: "quaxly", forca: 104 },
  913: { id: 913, nome: "quaxwell", forca: 40 },
  914: { id: 914, nome: "quaquaval", forca: 77 },
  915: { id: 915, nome: "lechonk", forca: 114 },
  916: { id: 916, nome: "oinkologne", forca: 50 },
  917: { id: 917, nome: "tarountula", forca: 87 },
  918: { id: 918, nome: "spidops", forca: 124 },
  919: { id: 919, nome: "nymble", forca: 60 },
  920: { id: 920, nome: "lokix", forca: 97 },
  921: { id: 921, nome: "pawmi", forca: 50 },
  922: { id: 922, nome: "pawmo", forca: 75 },
  923: { id: 923, nome: "pawmot", forca: 115 },
  924: { id: 924, nome: "tandemaus", forca: 50 },
  925: { id: 925, nome: "maushold", forca: 74 },
  926: { id: 926, nome: "fidough", forca: 58 },
  927: { id: 927, nome: "dachsbun", forca: 95 },
  928: { id: 928, nome: "smoliv", forca: 99 },
  929: { id: 929, nome: "dolliv", forca: 136 },
  930: { id: 930, nome: "arboliva", forca: 72 },
  931: { id: 931, nome: "squawkabilly", forca: 92 },
  932: { id: 932, nome: "nacli", forca: 55 },
  933: { id: 933, nome: "naclstack", forca: 60 },
  934: { id: 934, nome: "garganacl", forca: 100 },
  935: { id: 935, nome: "charcadet", forca: 48 },
  936: { id: 936, nome: "armarouge", forca: 85 },
  937: { id: 937, nome: "ceruledge", forca: 122 },
  938: { id: 938, nome: "tadbulb", forca: 109 },
  939: { id: 939, nome: "bellibolt", forca: 45 },
  940: { id: 940, nome: "wattrel", forca: 82 },
  941: { id: 941, nome: "kilowattrel", forca: 119 },
  942: { id: 942, nome: "maschiff", forca: 86 },
  943: { id: 943, nome: "mabosstiff", forca: 123 },
  944: { id: 944, nome: "shroodle", forca: 59 },
  945: { id: 945, nome: "grafaiai", forca: 96 },
  946: { id: 946, nome: "bramblin", forca: 133 },
  947: { id: 947, nome: "brambleghast", forca: 69 },
  948: { id: 948, nome: "toedscool", forca: 106 },
  949: { id: 949, nome: "toedscruel", forca: 42 },
  950: { id: 950, nome: "klawf", forca: 79 },
  951: { id: 951, nome: "capsakid", forca: 116 },
  952: { id: 952, nome: "scovillain", forca: 52 },
  953: { id: 953, nome: "rellor", forca: 134 },
  954: { id: 954, nome: "rabsca", forca: 70 },
  955: { id: 955, nome: "flittle", forca: 80 },
  956: { id: 956, nome: "espathra", forca: 117 },
  957: { id: 957, nome: "tinkatink", forca: 139 },
  958: { id: 958, nome: "tinkatuff", forca: 75 },
  959: { id: 959, nome: "tinkaton", forca: 112 },
  960: { id: 960, nome: "wiglett", forca: 25 },
  961: { id: 961, nome: "wugtrio", forca: 100 },
  962: { id: 962, nome: "bombirdier", forca: 55 },
  963: { id: 963, nome: "finizen", forca: 126 },
  964: { id: 964, nome: "palafin", forca: 62 },
  965: { id: 965, nome: "varoom", forca: 70 },
  966: { id: 966, nome: "revavroom", forca: 90 },
  967: { id: 967, nome: "cyclizar", forca: 65 },
  968: { id: 968, nome: "orthworm", forca: 102 },
  969: { id: 969, nome: "glimmet", forca: 113 },
  970: { id: 970, nome: "glimmora", forca: 49 },
  971: { id: 971, nome: "greavard", forca: 107 },
  972: { id: 972, nome: "houndstone", forca: 43 },
  973: { id: 973, nome: "flamigo", forca: 129 },
  974: { id: 974, nome: "cetoddle", forca: 132 },
  975: { id: 975, nome: "cetitan", forca: 68 },
  976: { id: 976, nome: "veluza", forca: 89 },
  977: { id: 977, nome: "dondozo", forca: 115 },
  978: { id: 978, nome: "tatsugiri", forca: 105 },
  979: { id: 979, nome: "annihilape", forca: 41 },
  980: { id: 980, nome: "clodsire", forca: 78 },
  981: { id: 981, nome: "farigiraf", forca: 53 },
  982: { id: 982, nome: "dudunsparce", forca: 90 },
  983: { id: 983, nome: "kingambit", forca: 127 },
  984: { id: 984, nome: "great-tusk", forca: 63 },
  985: { id: 985, nome: "scream-tail", forca: 100 },
  986: { id: 986, nome: "brute-bonnet", forca: 137 },
  987: { id: 987, nome: "flutter-mane", forca: 73 },
  988: { id: 988, nome: "slither-wing", forca: 110 },
  989: { id: 989, nome: "sandy-shocks", forca: 46 },
  990: { id: 990, nome: "iron-treads", forca: 83 },
  991: { id: 991, nome: "iron-bundle", forca: 120 },
  992: { id: 992, nome: "iron-hands", forca: 56 },
  993: { id: 993, nome: "iron-jugulis", forca: 93 },
  994: { id: 994, nome: "iron-moth", forca: 130 },
  995: { id: 995, nome: "iron-thorns", forca: 66 },
  996: { id: 996, nome: "frigibax", forca: 103 },
  997: { id: 997, nome: "arctibax", forca: 140 },
  998: { id: 998, nome: "baxcalibur", forca: 76 },
  999: { id: 999, nome: "gimmighoul", forca: 30 },
  1000: { id: 1000, nome: "gholdengo", forca: 60 },
  1001: { id: 1001, nome: "wo-chien", forca: 111 },
  1002: { id: 1002, nome: "chien-pao", forca: 148 },
  1003: { id: 1003, nome: "ting-lu", forca: 85 },
  1004: { id: 1004, nome: "chi-yu", forca: 122 },
  1005: { id: 1005, nome: "roaring-moon", forca: 51 },
  1006: { id: 1006, nome: "iron-valiant", forca: 88 },
  1007: { id: 1007, nome: "koraidon", forca: 125 },
  1008: { id: 1008, nome: "miraidon", forca: 61 },
  1009: { id: 1009, nome: "walking-wake", forca: 98 },
  1010: { id: 1010, nome: "iron-leaves", forca: 108 },
  1011: { id: 1011, nome: "dipplin", forca: 138 },
  1012: { id: 1012, nome: "poltchageist", forca: 74 },
  1013: { id: 1013, nome: "sinistcha", forca: 55 },
  1014: { id: 1014, nome: "okidogi", forca: 64 },
  1015: { id: 1015, nome: "munkidori", forca: 91 },
  1016: { id: 1016, nome: "fezandipiti", forca: 128 },
  1017: { id: 1017, nome: "ogerpon", forca: 101 },
  1018: { id: 1018, nome: "archaludon", forca: 140 },
  1019: { id: 1019, nome: "hydrapple", forca: 77 },
  1020: { id: 1020, nome: "gouging-fire", forca: 135 },
  1021: { id: 1021, nome: "raging-bolt", forca: 71 },
  1022: { id: 1022, nome: "iron-boulder", forca: 44 },
  1023: { id: 1023, nome: "iron-crown", forca: 81 },
  1024: { id: 1024, nome: "terapagos", forca: 118 },
  1025: { id: 1025, nome: "pecharunt", forca: 54 },
};

const POKEMONS_751_1000 = `dewpider araquanid fomantis lurantis morelull shiinotic salandit salazzle stufful bewear bounsweet steenee tsareena comfey oranguru passimian wimpod golisopod sandygast palossand pyukumuku typenull silvally minior komala turtonator togedemaru mimikyu bruxish drampa dhelmise jangmo-o hakamo-o kommo-o tapu-koko tapu-lele tapu-bulu tapu-fini cosmog cosmoem solgaleo lunala nihilego buzzwole pheromosa xurkitree celesteela kartana guzzlord necrozma poipole naganadel stakataka blacephalon zeraora meltan melmetal grookey thwackey rillaboom scorbunny raboot cinderace sobble drizzile inteleon skwovet greedent rookidee corvisquire corviknight blipbug dottler orbeetle nickit thievul gossifleur eldegloss wooloo dubwool chewtle drednaw yamper boltund rolycoly carkol coalossal applin flapple appletun silicobra sandaconda cramorant arrokuda barraskewda toxel toxtricity sizzlipede centiskorch clobbopus grapploct sinistea polteageist hatenna hattrem hatterene impidimp morgrem grimmsnarl obstagoon perrserker cursola sirfetchd milcery alcremie falinks pincurchin snom frosmoth stonjourner eiscue indeedee morpeko cufant copperajah dracozolt arctozolt dracovish arctovish duraludon dreepy drakloak dragapult zacian zamazenta eternatus kubfu urshifu zarude regieleki regidrago glastrier spectrier calyrex wyrdeer kleavor ursaluna basculegion sneasler overqwil enamorus sprigatito floragato meowscarada fuecoco crocalor skeledirge quaxly quaxwell quaquaval lechonk oinkologne tarountula spidops nymble lokix rellor rabsca greavard houndstone flittle espathra farigiraf dudunsparce kingambit great-tusk scream-tail brute-bonnet flutter-mane slither-wing sandy-shocks iron-treads iron-bundle iron-hands iron-jugulis iron-moth iron-thorns frigibax arctibax baxcalibur glimmet glimmora maschiff mabosstiff shroodle grafaiai bramblin brambleghast toedscool toedscruel klawf capsakid scovillain rellor veluza finizen palafin smoliv dolliv arboliva tadbulb bellibolt wattrel kilowattrel bombirdier squawkabilly flamigo cyclizar orthworm glimmet tinkatink tinkatuff tinkaton charcadet armarouge ceruledge fidough dachsbun bramblin cetoddle cetitan veluza tatsugiri tatsugiri annihilape clodsire farigiraf dondozo flamigo glimmora roaring-moon iron-valiant koraidon miraidon walking-wake gouging-fire raging-bolt iron-leaves iron-boulder iron-crown terapagos pecharunt`.split(" ");

const FORCA_OFICIAL = [49, 62, 82, 52, 64, 84, 48, 63, 83, 30, 20, 45, 35, 25, 90, 45, 60, 80, 56, 81, 60, 90, 60, 95, 55, 90, 75, 100, 47, 62, 92, 57, 72, 102, 45, 70, 41, 76, 45, 70, 45, 80, 50, 65, 80, 70, 95, 55, 65, 55, 100, 45, 70, 52, 82, 80, 105, 70, 110, 50, 65, 95, 20, 35, 50, 80, 100, 130, 75, 90, 105, 40, 70, 80, 95, 120, 85, 100, 65, 75, 35, 60, 90, 85, 110, 45, 70, 80, 105, 65, 95, 35, 50, 65, 45, 48, 73, 105, 130, 30, 50, 40, 95, 50, 80, 120, 105, 55, 65, 90];
const FORCA_OFICIAL_2 = [85, 130, 5, 55, 95, 40, 65, 67, 92, 45, 75, 45, 110, 50, 83, 95, 125, 100, 10, 125, 85, 48, 55, 65, 65, 130, 60, 40, 60, 80, 115, 105, 110, 85, 90, 100, 64, 84, 134, 110, 100, 49, 62, 82, 52, 64, 84, 65, 80, 105, 46, 76, 30, 50, 20, 35, 60, 90, 90, 38, 58, 40, 25, 30, 20, 40, 50, 75, 40, 55, 75, 80, 20, 50, 100, 75, 35, 45, 55, 70, 30, 75, 65, 45, 85, 65, 65, 85, 75, 60, 72, 33, 80, 65, 90, 70, 75, 85, 80, 120, 95, 130, 10, 125, 95, 80, 130, 40, 50, 50];
const FORCA_OFICIAL_3 = [100, 55, 65, 105, 55, 40, 80, 60, 90, 95, 60, 120, 80, 95, 20, 35, 95, 30, 63, 75, 80, 10, 85, 115, 75, 64, 84, 134, 90, 130, 100, 45, 65, 85, 60, 85, 120, 70, 85, 110, 55, 90, 30, 70, 45, 35, 70, 35, 50, 30, 50, 70, 40, 70, 100, 55, 85, 30, 50, 25, 35, 65, 30, 60, 40, 130, 60, 80, 160, 45, 90, 90, 51, 71, 91, 60, 120, 20, 45, 45, 65, 75, 85, 70, 90, 110, 40, 60, 45, 75, 50, 40, 73, 47, 60, 43, 73, 90, 120, 70, 90, 60, 100, 85, 25, 45, 60, 100, 70, 100];
const FORCA_OFICIAL_4 = [85, 115, 40, 70, 115, 100, 55, 95, 48, 78, 80, 120, 40, 70, 41, 81, 95, 125, 15, 60, 70, 90, 75, 115, 40, 70, 68, 50, 130, 23, 50, 80, 40, 60, 80, 64, 104, 84, 90, 30, 75, 95, 135, 55, 75, 135, 100, 50, 75, 80, 90, 100, 150, 150, 100, 150, 68, 89, 109, 58, 78, 104, 51, 66, 86, 55, 75, 120, 45, 85, 25, 85, 65, 85, 120, 30, 70, 125, 165, 42, 52, 29, 59, 94, 30, 80, 45, 65, 105, 35, 60, 48, 83, 100, 50, 80, 66, 76, 60, 125, 55, 82, 30, 63, 93, 24, 89, 80, 25, 5];
const FORCA_OFICIAL_5 = [65, 92, 70, 90, 130, 85, 70, 110, 72, 112, 50, 90, 61, 106, 100, 49, 69, 20, 62, 92, 120, 70, 85, 140, 100, 123, 95, 50, 76, 110, 60, 95, 130, 80, 125, 55, 100, 80, 50, 75, 105, 125, 120, 120, 90, 160, 100, 70, 80, 100, 90, 100, 120, 100, 45, 60, 75, 63, 93, 123, 55, 75, 100, 55, 85, 60, 80, 110, 50, 88, 53, 98, 53, 98, 53, 98, 25, 55, 55, 77, 115, 60, 100, 75, 105, 135, 45, 57, 85, 135, 60, 80, 105, 140, 50, 65, 95, 100, 125, 53, 63, 103, 45, 55, 100, 27, 67, 35, 60, 92];
const FORCA_OFICIAL_6 = [72, 82, 117, 90, 140, 86, 65, 105, 75, 90, 58, 30, 50, 78, 108, 112, 140, 50, 95, 65, 105, 50, 95, 30, 45, 55, 30, 40, 65, 44, 87, 50, 65, 95, 60, 100, 75, 75, 135, 55, 85, 40, 60, 75, 47, 77, 50, 94, 55, 80, 100, 55, 85, 115, 55, 75, 30, 40, 55, 87, 117, 147, 70, 130, 50, 40, 70, 66, 85, 125, 120, 74, 124, 85, 125, 110, 83, 123, 55, 65, 97, 109, 65, 85, 105, 85, 60, 90, 129, 90, 115, 115, 120, 150, 125, 130, 72, 77, 120, 61, 78, 107, 45, 59, 69, 56, 63, 95, 36, 56, 50, 73, 81, 35, 22, 52, 50, 68, 38, 45, 65, 65, 100, 82, 124, 80, 48, 48, 80, 110, 50, 52, 72, 48, 80, 54, 92, 52, 105, 60, 75, 53, 73, 38, 55, 89, 121, 59, 77, 65, 92, 58, 50, 50, 75, 100, 80, 70, 110, 66, 90, 69, 117, 30, 70, 131, 131, 100, 100, 110, 110, 55, 75, 107, 65, 85, 115, 54, 69, 74, 75, 85, 120, 70, 110, 62, 82, 70, 82, 132, 70, 45, 55, 65, 115, 20, 53, 63, 100, 125];

function pegarForcaBase(numero) {
  return FORCA_OFICIAL[numero - 1] || FORCA_OFICIAL_2[numero - 111] || FORCA_OFICIAL_3[numero - 221] || FORCA_OFICIAL_4[numero - 331] || FORCA_OFICIAL_5[numero - 441] || FORCA_OFICIAL_6[numero - 551] || POKEMONS_POR_ID[numero]?.forca || 25;
}

const POKEMONS_POR_ID = new Proxy(Object.fromEntries(
  Object.values(POKEMONS)
    .sort((a, b) => a.id - b.id)
    .map((pokemon) => [pokemon.id, pokemon])
), { get: (alvo, chave) => (typeof chave === "string" && /^\d+$/.test(chave) ? alvo[especieDe(chave)] : alvo[chave]) });

function sortear(min, max) {
  const disponiveis = [];
  for (let n = min; n <= max; n++) {
    if (POKEMONS_POR_ID[n]) disponiveis.push(n);
  }
  if (disponiveis.length === 0) return null;
  return disponiveis[Math.floor(Math.random() * disponiveis.length)];
}

function pegarPokemon(numero) {
  return POKEMONS_POR_ID[numero].nome;
}

function pegarId(numero) {
  return POKEMONS_POR_ID[numero].id;
}

const TIPOS_POKEMON = {};
(function carregarTodosOsTipos() {
  const LISTA = ["normal","fighting","flying","poison","ground","rock","bug","ghost","steel","fire","water","grass","electric","psychic","ice","dragon","dark","fairy"];
  const CHAVE = "tiposTodosPokemon_v1";
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE) || "null");
    if (salvo && typeof salvo === "object" && Object.keys(salvo).length > 900) { for (const id in salvo) if (!TIPOS_POKEMON[id]) TIPOS_POKEMON[id] = salvo[id]; return; }
  } catch (_) {}
  const mapa = {};
  Promise.all(LISTA.map((tipo) => fetch("https://pokeapi.co/api/v2/type/" + tipo).then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => {
    d.pokemon.forEach((p) => {
      const id = Number(String(p.pokemon.url).split("/").filter(Boolean).pop());
      if (id >= 1 && id <= 1025) (mapa[id] ||= []).push([Number(p.slot) || 1, tipo]);
    });
  }))).then(() => {
    const final = {};
    for (const id in mapa) final[id] = mapa[id].sort((x, y) => x[0] - y[0]).map((x) => x[1]);
    for (const id in final) if (!TIPOS_POKEMON[id]) TIPOS_POKEMON[id] = final[id];
    try { localStorage.setItem(CHAVE, JSON.stringify(final)); } catch (_) {}
  }).catch(() => {});
})();
const VANTAGENS_TIPO = { normal: [], fire: ["grass", "ice", "bug", "steel"], water: ["fire", "ground", "rock"], electric: ["water", "flying"], grass: ["water", "ground", "rock"], ice: ["grass", "ground", "flying", "dragon"], fighting: ["normal", "ice", "rock", "dark", "steel"], poison: ["grass", "fairy"], ground: ["fire", "electric", "poison", "rock", "steel"], flying: ["grass", "fighting", "bug"], psychic: ["fighting", "poison"], bug: ["grass", "psychic", "dark"], rock: ["fire", "ice", "flying", "bug"], ghost: ["psychic", "ghost"], dragon: ["dragon"], dark: ["psychic", "ghost"], steel: ["ice", "rock", "fairy"], fairy: ["fighting", "dragon", "dark"] };
const IMUNIDADES_TIPO = { normal: ["ghost"], fire: [], water: [], electric: ["ground"], grass: [], ice: [], fighting: ["ghost"], poison: ["steel"], ground: ["flying"], flying: [], psychic: ["dark"], bug: [], rock: [], ghost: ["normal"], dragon: ["fairy"], dark: [], steel: [], fairy: [] };
const RESISTENCIAS_TIPO = { normal: ["rock", "steel"], fire: ["fire", "water", "rock", "dragon"], water: ["water", "grass", "dragon"], electric: ["electric", "grass", "dragon"], grass: ["fire", "grass", "poison", "flying", "bug", "dragon", "steel"], ice: ["fire", "water", "ice", "steel"], fighting: ["poison", "flying", "psychic", "bug", "fairy"], poison: ["poison", "ground", "rock", "ghost"], ground: ["grass", "bug"], flying: ["electric", "rock", "steel"], psychic: ["steel", "psychic"], bug: ["fire", "fighting", "poison", "flying", "ghost", "steel", "fairy"], rock: ["fighting", "ground", "steel"], ghost: ["dark"], dragon: ["steel"], dark: ["fighting", "dark", "fairy"], steel: ["fire", "water", "electric", "steel"], fairy: ["fire", "poison", "steel"] };
const NOMES_TIPOS_PT = { normal: "Normal", fire: "Fogo", water: "Água", electric: "Elétrico", grass: "Planta", ice: "Gelo", fighting: "Lutador", poison: "Venenoso", ground: "Terra", flying: "Voador", psychic: "Psíquico", bug: "Inseto", rock: "Pedra", ghost: "Fantasma", dragon: "Dragão", dark: "Sombrio", steel: "Aço", fairy: "Fada" };
function tiposPokemon(id) { return TIPOS_POKEMON[id] || TIPOS_POKEMON[especieDe(id)] || ["normal"]; }
function textoTiposPokemon(id) { return tiposPokemon(id).map((tipo) => NOMES_TIPOS_PT[tipo] || tipo).join(" / "); }
function textoTiposPokemon(id) {
  const nomes = { normal: "Normal", fire: "Fogo", water: "\u00C1gua", electric: "El\u00E9trico", grass: "Planta", ice: "Gelo", fighting: "Lutador", poison: "Venenoso", ground: "Terra", flying: "Voador", psychic: "Ps\u00EDquico", bug: "Inseto", rock: "Pedra", ghost: "Fantasma", dragon: "Drag\u00E3o", dark: "Sombrio", steel: "A\u00E7o", fairy: "Fada" };
  return tiposPokemon(id).map((tipo) => nomes[tipo] || tipo).join(" / ");
}
const SIMBOLOS_TIPOS = { normal: "\u25CF", fire: "\u2666", water: "\u25BC", electric: "\u26A1", grass: "\u273F", ice: "\u2744", fighting: "\u2694", poison: "\u2620", ground: "\u25B2", flying: "\u27A4", psychic: "\u25C9", bug: "\u2731", rock: "\u25C6", ghost: "\u2605", dragon: "\u2606", dark: "\u25D0", steel: "\u2699", fairy: "\u2726" };
function htmlTiposPokemon(id) {
  return tiposPokemon(id).map((tipo) => `<span class="tipo-badge tipo-${tipo}" title="${tipo}">${SIMBOLOS_TIPOS[tipo] || "?"} <b>${tipo}</b></span>`).join("");
}
const IDS_TIPOS_POKEMON = { normal: 1, fighting: 2, flying: 3, poison: 4, ground: 5, rock: 6, bug: 7, ghost: 8, steel: 9, fire: 10, water: 11, grass: 12, electric: 13, psychic: 14, ice: 15, dragon: 16, dark: 17, fairy: 18 };
function htmlTiposPokemon(id) {
  const nomes = { normal: "Normal", fire: "Fogo", water: "\u00C1gua", electric: "El\u00E9trico", grass: "Planta", ice: "Gelo", fighting: "Lutador", poison: "Venenoso", ground: "Terra", flying: "Voador", psychic: "Ps\u00EDquico", bug: "Inseto", rock: "Pedra", ghost: "Fantasma", dragon: "Drag\u00E3o", dark: "Sombrio", steel: "A\u00E7o", fairy: "Fada" };
  const urlBase = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/types/generation-viii/sword-shield/symbol";
  return tiposPokemon(id).map((tipo) => `<span class="tipo-badge tipo-${tipo}" title="${nomes[tipo] || tipo}"><img src="${urlBase}/${IDS_TIPOS_POKEMON[tipo]}.png" alt="${nomes[tipo] || tipo}"><b>${nomes[tipo] || tipo}</b></span>`).join("");
}
function iconeTipo(tipo, extra = "") { const nome = (typeof NOMES_TIPOS_PT !== "undefined" && NOMES_TIPOS_PT[tipo]) || tipo; return `<img class="tipo-img${extra ? " " + extra : ""}" src="principal/img/tipos/${tipo}.svg" alt="${nome}" draggable="false">`; }
function htmlTiposPokemon(id) {
  const nomes = { normal: "Normal", fire: "Fogo", water: "\u00C1gua", electric: "El\u00E9trico", grass: "Planta", ice: "Gelo", fighting: "Lutador", poison: "Venenoso", ground: "Terra", flying: "Voador", psychic: "Ps\u00EDquico", bug: "Inseto", rock: "Pedra", ghost: "Fantasma", dragon: "Drag\u00E3o", dark: "Sombrio", steel: "A\u00E7o", fairy: "Fada" };
  return tiposPokemon(id).map((tipo) => `<span class="tipo-badge tipo-${tipo}" title="${nomes[tipo] || tipo}">${iconeTipo(tipo)} <b>${nomes[tipo] || tipo}</b></span>`).join("");
}
function multiplicadorTipo(ataque, defensor) { return defensor.reduce((total, tipo) => { if (IMUNIDADES_TIPO[ataque]?.includes(tipo)) return 0; if (VANTAGENS_TIPO[ataque]?.includes(tipo)) return total * 2; if (RESISTENCIAS_TIPO[ataque]?.includes(tipo)) return total * 0.5; return total; }, 1); }
const _tiposPendentes = {};
let _tiposAtivos = 0; const _tiposFila = [];   // no máximo 6 buscas ao mesmo tempo (antes: centenas de fetch juntos travavam o celular)
function _tiposVez() { return _tiposAtivos < 6 ? Promise.resolve() : new Promise((ok) => _tiposFila.push(ok)); }
async function carregarTiposPokemon(id) {
  // shiny (200000+) e cópia (100000+) têm os tipos da espécie base: antes cada um disparava um fetch inútil (404) na PokeAPI
  const esp = especieDe(id);
  if (TIPOS_POKEMON[esp]) return TIPOS_POKEMON[esp];
  if (_tiposPendentes[esp]) return _tiposPendentes[esp];
  return (_tiposPendentes[esp] = (async () => {
    await _tiposVez();
    _tiposAtivos++;
    try { const resposta = await fetch(`https://pokeapi.co/api/v2/pokemon/${esp}`); if (!resposta.ok) throw new Error(); TIPOS_POKEMON[esp] = (await resposta.json()).types.map(({ type }) => type.name); }
    catch (_) { TIPOS_POKEMON[esp] = ["normal"]; }
    _tiposAtivos--; const prox = _tiposFila.shift(); if (prox) prox();
    delete _tiposPendentes[esp];
    return TIPOS_POKEMON[esp];
  })());
}

const MITICOS = [151, 251, 385, 386, 489, 490, 491, 492, 493, 494, 647, 648, 649, 719, 720, 721, 801, 802, 807, 808, 809, 893, 1025];
const LENDARIOS = [144, 145, 146, 150, 243, 244, 245, 249, 250, 377, 378, 379, 380, 381, 382, 383, 384, 480, 481, 482, 483, 484, 485, 486, 487, 488, 638, 639, 640, 641, 642, 643, 644, 645, 646, 716, 717, 718, 785, 786, 787, 788, 789, 790, 791, 792, 793, 794, 795, 796, 797, 798, 799, 800, 803, 804, 805, 806, 888, 889, 890, 891, 892, 894, 895, 896, 897, 898, 1001, 1002, 1003, 1004, 1007, 1008, 1014, 1015, 1016, 1017, 1024];
const RAROS = [3, 6, 9, 65, 68, 94, 130, 131, 134, 135, 136, 143, 149, 154, 157, 160, 196, 197, 248, 254, 257, 260, 282, 373, 376, 389, 392, 395, 445, 448, 475, 497, 500, 503, 612, 635, 637, 652, 655, 658, 706, 724, 727, 730, 784, 812, 815, 818, 887, 908, 911, 914, 984, 985, 986, 987, 988, 989, 990, 991, 992, 993, 994, 995, 998, 1005, 1006, 1009, 1010, 1020, 1021, 1022, 1023];
const RARIDADES = {
  comum:    { nome: "Comum",    defesa: 0,     peso: 60, preco: 1,  cor: "#9CA3AF", icone: "⚪" },
  incomum:  { nome: "Incomum",  defesa: 0.02,  peso: 25, preco: 1.5, cor: "#22C55E", icone: "🟢" },
  raro:     { nome: "Raro",     defesa: 0.04,  peso: 10, preco: 3,  cor: "#3B82F6", icone: "🔵" },
  lendario: { nome: "Lendário", defesa: 0.06,  peso: 4,  preco: 10, cor: "#F59E0B", icone: "🟡" },
  mitico:   { nome: "Mítico",   defesa: 0.085, peso: 1,  preco: 20, cor: "#A855F7", icone: "🟣" }
};
function raridadePokemon(id) {
  if (typeof RARIDADE_INDIVIDUAL !== "undefined" && RARIDADE_INDIVIDUAL[id]) return RARIDADE_INDIVIDUAL[id][0];
  if (MITICOS.includes(id)) return "mitico";
  if (LENDARIOS.includes(id)) return "lendario";
  if (RAROS.includes(id)) return "raro";
  if (pegarForcaBase(id) >= 85 || [133, 147, 148].includes(id)) return "incomum";
  return "comum";
}
const CHANCE_TOTAL_RARIDADE = { comum: 58.8, incomum: 22, raro: 14, lendario: 4, mitico: 1.2 };
const PESO_ESPECIAL = {
  151: 0.25, 251: 0.25, 385: 0.25, 386: 0.25, 489: 0.2, 490: 0.2, 491: 0.2, 492: 0.2,
  494: 0.2, 647: 0.2, 648: 0.2, 649: 0.2, 719: 0.2, 720: 0.2, 721: 0.2,
  801: 0.2, 802: 0.2, 807: 0.2, 808: 0.2, 809: 0.2, 893: 0.2, 1025: 0.15,
  150: 0.3, 384: 0.3, 483: 0.3, 484: 0.3, 487: 0.3, 643: 0.3, 644: 0.3, 646: 0.3, 718: 0.3, 800: 0.3, 888: 0.3, 889: 0.3, 890: 0.25, 898: 0.3
};
const CHANCE_FIXA = { 493: 0.0001 }; // chance (%) de aparecer o Arceus
let PESO_ADMIN = {};
function pesoIndividual(n) {
  if (PESO_ADMIN[n] > 0) return PESO_ADMIN[n];
  if (typeof RARIDADE_INDIVIDUAL !== "undefined" && RARIDADE_INDIVIDUAL[n]) return RARIDADE_INDIVIDUAL[n][1];
  return PESO_ESPECIAL[n] ?? 1;
}
let _pesosAparecer = null;
function pesosAparecer() {
  if (_pesosAparecer) return _pesosAparecer;
  const soma = {}, mult = {};
  for (let n = 1; n <= 1025; n++) if (POKEMONS_POR_ID[n] && CHANCE_FIXA[n] === undefined) { const r = raridadePokemon(n); mult[n] = pesoIndividual(n); soma[r] = (soma[r] || 0) + mult[n]; }
  _pesosAparecer = {};
  for (const n in mult) _pesosAparecer[n] = CHANCE_TOTAL_RARIDADE[raridadePokemon(+n)] / soma[raridadePokemon(+n)] * mult[n];
  for (const n in CHANCE_FIXA) if (POKEMONS_POR_ID[n]) _pesosAparecer[n] = CHANCE_FIXA[n];
  return _pesosAparecer;
}
function pesoAparecer(id) { return pesosAparecer()[id] || 0; }
function chanceAparecer(id) { return pesoAparecer(id); }
function formatarChance(p) { return (p >= 1 ? p.toFixed(1) : p >= 0.1 ? p.toFixed(2) : p >= 0.01 ? p.toFixed(3) : p >= 0.001 ? p.toFixed(4) : p.toFixed(5)).replace(".", ",") + "%"; }
function formatarChanceIndividual(p, id) {
  if (!(p > 0) || (id !== undefined && CHANCE_FIXA[id] !== undefined)) return formatarChance(p);
  const casas = Math.min(8, Math.max(0, 3 - Math.floor(Math.log10(p))));
  return p.toFixed(casas).replace(".", ",") + "%";
}
const TIPOS_SHINY_POR_BIOMA = {
  normal: ["normal", "fighting", "flying", "poison", "bug", "rock", "ground", "ghost", "steel"],
  gelo: ["ice", "water", "psychic", "ghost", "steel", "ground", "rock", "flying", "dragon"],
  trop: ["grass", "fire", "water", "bug", "poison", "electric", "fighting", "ground", "dragon", "dark", "fairy"]
};
function shinyPermitidoNoBioma(id) {
  const cenario = Number(typeof window !== "undefined" ? window.cenarioAtual?.() : 1) || 1;
  const bioma = cenario <= 3 ? "normal" : cenario <= 6 ? "gelo" : "trop";
  const tiposPermitidos = TIPOS_SHINY_POR_BIOMA[bioma];
  const tipos = typeof tiposPokemon === "function" ? tiposPokemon(id) : [];
  return Array.isArray(tipos) && tipos.some(tipo => tiposPermitidos.includes(tipo));
}
function sortearPonderado(ids, permitirShiny = false) {
  const total = ids.reduce((s, n) => s + pesoAparecer(n), 0);
  if (!(total > 0)) return ids[Math.floor(Math.random() * ids.length)];
  let r = Math.random() * total;
  let escolhido = ids[ids.length - 1];
  for (const n of ids) { r -= pesoAparecer(n); if (r < 0) { escolhido = n; break; } }

  if (!permitirShiny || !shinyPermitidoNoBioma(escolhido)) return escolhido;

  if (escolhido === 493) return Math.random() < 1 / 3 ? chaveShiny(escolhido) : escolhido;

  const chanceShinyArceusPorSorteio = (CHANCE_FIXA[493] || 0) / 3;
  const chanceEspeciePorSorteio = pesoAparecer(escolhido);
  const chanceMinimaCondicional = chanceEspeciePorSorteio > 0
    ? chanceShinyArceusPorSorteio / chanceEspeciePorSorteio
    : 1;
  const chanceShiny = Math.min(1, Math.max(1 / SHINY_DIVISOR, chanceMinimaCondicional));
  return Math.random() < chanceShiny ? chaveShiny(escolhido) : escolhido;
}
function sortearBonusCenario(min = 1, max = 1025, permitirShiny = false) {
  const chance = typeof window !== "undefined" ? Number(window.BONUS_TIPO_CENARIO || 0) : 0;
  if (!(chance > 0) || Math.random() >= chance) return null;
  const pool = (window.idsDoCenario?.() || []).filter((n) => n >= min && n <= max && POKEMONS_POR_ID[n]);
  return pool.length ? sortearPonderado(pool, permitirShiny) : null;
}
function sortearRaro(min = 1, max = 1025) {
  const bonus = sortearBonusCenario(min, max, true);
  if (bonus) return bonus;
  const ids = [];
  for (let n = min; n <= max; n++) if (POKEMONS_POR_ID[n]) ids.push(n);
  return ids.length ? sortearPonderado(ids, true) : sortear(min, max);
}
const SHINY_DIVISOR_EQUIPE = 20;
function sortearInimigoEquipe() {
  const id = sortearBonusCenario() || sortear(1, 1025);
  if (!id || ehShiny(id) || ehCopia(id)) return id;
  const chance = especieDe(id) === 493 ? 1 / 3 : 1 / SHINY_DIVISOR_EQUIPE;
  return Math.random() < chance ? chaveShiny(id) : id;
}
const PESO_RARIDADE_LOJA = { comum: 30, incomum: 28, raro: 22, lendario: 14, mitico: 6 };
function sortearPorRaridade(pesos, min = 1, max = 1025) {
  for (const n in CHANCE_FIXA) if (POKEMONS_POR_ID[n] && n >= min && n <= max && pesos[raridadePokemon(+n)] > 0 && Math.random() * 100 < CHANCE_FIXA[n]) return +n;
  const pools = {};
  for (let n = min; n <= max; n++) if (POKEMONS_POR_ID[n] && CHANCE_FIXA[n] === undefined) (pools[raridadePokemon(n)] ||= []).push(n);
  const chaves = Object.keys(pools).filter((k) => pesos[k] > 0);
  const total = chaves.reduce((s, k) => s + pesos[k], 0);
  let r = Math.random() * total;
  for (const k of chaves) { r -= pesos[k]; if (r < 0) return sortearPonderado(pools[k]); }
  return sortear(min, max);
}
const DEFESA_FIXA = { 493: 0.50 }; // defesa do Arceus na forma base (sem Adaptar)
function defesaEspecial(id) { return DEFESA_FIXA[id] || RARIDADES[raridadePokemon(id)].defesa || 0; }
function formatarDefesa(p) { return (Math.round(p * 1000) / 10).toString().replace(".", ",") + "%"; }
function aplicarDefesaEspecial(id, dano, mult) {
  const d = defesaEspecial(id);
  if (!(dano > 0) || d <= 0) return dano;
  if (!DEFESA_FIXA[id] && (!(mult > 0) || mult > 1)) return dano;
  return Math.max(1, Math.floor(dano * (1 - d)));
}
function avisoDefesaEspecial(id, mult) {
  const d = defesaEspecial(id);
  return d > 0 && mult > 0 && (mult <= 1 || DEFESA_FIXA[id]) ? ` 🛡️ Defesa especial (-${formatarDefesa(d)})!` : "";
}
function htmlRaridade(id) {
  const r = RARIDADES[raridadePokemon(id)];
  return `<em style="color:${r.cor};font-style:normal;font-weight:bold">${r.icone} ${r.nome} · ${formatarChanceIndividual(chanceAparecer(id), id)}${defesaEspecial(id) > 0 ? ` · 🛡️ ${formatarDefesa(defesaEspecial(id))}` : ""}</em>`;
}

function corRaridade(id) { return RARIDADES[raridadePokemon(id)].cor; }


["pegarForcaBase", "pegarPokemon", "pegarId", "tiposPokemon", "textoTiposPokemon", "htmlTiposPokemon", "carregarTiposPokemon", "raridadePokemon", "htmlRaridade", "corRaridade", "defesaEspecial", "aplicarDefesaEspecial", "avisoDefesaEspecial"].forEach((nome) => {
  const original = window[nome];
  window[nome] = function (id, ...resto) { return original.call(this, especieDe(id), ...resto); };
});
(function () {
  const def = window.aplicarDefesaEspecial, aviso = window.avisoDefesaEspecial, hr = window.htmlRaridade;
  window.aplicarDefesaEspecial = function (id, dano, mult) {
    let r = def.call(this, id, dano, mult);
    return r;
  };
  window.avisoDefesaEspecial = function (id, mult) {
    return aviso.call(this, id, mult);
  };
  window.htmlRaridade = function (id, ...r) {
    return hr.call(this, id, ...r) + (ehShiny(id) ? ` <em style="color:#FDE047;font-style:normal;font-weight:bold">✨ SHINY · ⚔️2x</em>` : "");
  };
})();
(function () {
  const ativo = (id) => { try { return typeof adaptarAtivo === "function" && adaptarAtivo(id); } catch (e) { return false; } };
  const tp = window.tiposPokemon, hr = window.htmlRaridade, cr = window.corRaridade;
  window.tiposPokemon = function (id, ...r) { return ativo(id) ? ["???"] : tp.call(this, id, ...r); };
  window.htmlRaridade = function (id, ...r) { return ativo(id) ? `<em style="color:#E5E7EB;font-style:normal;font-weight:bold">❓ ???</em>` : hr.call(this, id, ...r); };
  window.corRaridade = function (id, ...r) { return ativo(id) ? "#E5E7EB" : cr.call(this, id, ...r); };
})();
