// Escolha de personagem (avatar) do jogador: treinadores ANIMADOS (GIF) que ficam DENTRO do jogo,
// na pasta principal/img/avatar/. Não depende mais de wiki nem de internet.
// Os 4 que começam com a animação de entrada (Janine, Koga, Marlon, Shadow Triad) usam o ÚLTIMO quadro
// parado (arquivos *_fim.png). Os outros tocam o GIF em loop. (Ethan, Hugh, Lyra, N, Rood, Rosa e Zinzolin são PNG parados.)

const PASTA = "principal/img/avatar/";
// [nome no estilo antigo (o id é o "slug" dele, então perfis já salvos continuam valendo), arquivo]
const LISTA = [
  ["AaronPlatinum", "AaronPlatinum.gif"],
  ["Alder B2W2", "Alder_B2W2.gif"],
  ["Banjir B2W2", "BanjirB2W2sprite.gif"],
  ["Battle Girl B2W2", "Battle_Girl_B2W2.gif"],
  ["Beauty B2W2", "Beauty_B2W2.gif"],
  ["Bellelba B2W2", "Bellelba_B2W2.gif"],
  ["Benga B2W2", "Benga_B2W2.gif"],
  ["BerthaPlatinum", "BerthaPlatinum.gif"],
  ["Bianca B2W2", "Bianca_B2W2.gif"],
  ["Blaine B2W2", "Blaine_B2W2.gif"],
  ["Blue HGSS", "Blue_HGSS.gif"],
  ["Brawly B2W2", "Brawly_B2W2.gif"],
  ["Brock (Game)HGSS", "Brock_GameHGSS.gif"],
  ["Bruno HGSS", "Bruno_HGSS.gif"],
  ["Brycen-Man B2W2", "Brycen-Man_B2W2.gif"],
  ["Brycen B2W2", "Brycen_B2W2.gif"],
  ["BuckPlatinum", "BuckPlatinum.gif"],
  ["Bugsy B2W2", "Bugsy_B2W2.gif"],
  ["Burgh B2W2", "Burgh_B2W2.gif"],
  ["Byron B2W2", "Byron_B2W2.gif"],
  ["Caitlin B2W2", "Caitlin_B2W2.gif"],
  ["CandicePlatinum", "CandicePlatinum.gif"],
  ["Champion Iris B2W2", "Champion_Iris_B2W2.gif"],
  ["Cheren B2W2", "Cheren_B2W2.gif"],
  ["Chili B2W2", "Chili_B2W2.gif"],
  ["Chuck B2W2", "Chuck_B2W2.gif"],
  ["Cilan B2W2", "Cilan_B2W2.gif"],
  ["Clair B2W2", "Clair_B2W2.gif"],
  ["Clay B2W2", "Clay_B2W2.gif"],
  ["Colress B2W2", "Colress_B2W2.gif"],
  ["Crasher Wake B2W2", "Crasher_Wake_B2W2.gif"],
  ["Cress B2W2", "Cress_B2W2.gif"],
  ["CynthiaPlatinum", "CynthiaPlatinum.gif"],
  ["CyrusPlatinum", "CyrusPlatinum.gif"],
  ["Dahlia", "Dahlia.gif"],
  ["Drayden BW", "Drayden_BW.gif"],
  ["Elesa B2W2", "Elesa_B2W2.gif"],
  ["Erika B2W2", "Erika_B2W2.gif"],
  ["Ethan HGSS", "Ethan_HGSS.png"],
  ["Falkner B2W2", "Falkner_B2W2.gif"],
  ["FantinaPlatinum", "FantinaPlatinum.gif"],
  ["Flannery B2W2", "Flannery_B2W2.gif"],
  ["FlintPlatinum", "FlintPlatinum.gif"],
  ["Full Metal Cop B2W2", "Full_Metal_Cop_B2W2.gif"],
  ["GardeniaPlatinum", "GardeniaPlatinum.gif"],
  ["Ghetsis B2W2", "Ghetsis_B2W2.gif"],
  ["Giovanni B2W2", "Giovanni_B2W2.gif"],
  ["Grimsley B2W2", "Grimsley_B2W2.gif"],
  ["Hilbert B2W2", "Hilbert_B2W2.gif"],
  ["Hugh B2W2", "Hugh_B2W2.png"],
  ["Janine B2W2", "Janine_B2W2_fim.png"],
  ["Jasmine B2W2", "Jasmine_B2W2.gif"],
  ["Juan B2W2", "Juan_B2W2.gif"],
  ["Karen HGSS", "Karen_HGSS.gif"],
  ["KatePlatinum", "KatePlatinum.gif"],
  ["KochraneCattleyaPlatinum", "KochraneCattleyaPlatinum.gif"],
  ["Koga HGSS", "Koga_HGSS_fim.png"],
  ["Lance B2W2", "Lance_B2W2.gif"],
  ["Lass B2W2", "Lass_B2W2.gif"],
  ["Lenora BW", "Lenora_BW.gif"],
  ["Liza B2W2", "Liza_B2W2.gif"],
  ["Lt. Surge B2W2", "Lt._Surge_B2W2.gif"],
  ["LucianPlatinum", "LucianPlatinum.gif"],
  ["Lyra HGSS", "Lyra_HGSS.png"],
  ["Marlon B2W2", "Marlon_B2W2_fim.png"],
  ["Marshal B2W2", "Marshal_B2W2.gif"],
  ["MaylenePlatinum", "MaylenePlatinum.gif"],
  ["Mei Front", "Mei_Front.gif"],
  ["Misty B2W2", "Misty_B2W2.gif"],
  ["Morty B2W2", "Morty_B2W2.gif"],
  ["N B2W2", "N_B2W2.png"],
  ["Nate B2W2", "Nate_B2W2.gif"],
  ["NejikiPlatinum", "NejikiPlatinum.gif"],
  ["Norman B2W2", "Norman_B2W2.gif"],
  ["PalmerPlatinum", "PalmerPlatinum.gif"],
  ["Pryce B2W2", "Pryce_B2W2.gif"],
  ["Red HGSS", "Red_HGSS.gif"],
  ["RileyPlatinum", "RileyPlatinum.gif"],
  ["RivalPlatinum", "RivalPlatinum.gif"],
  ["Roark B2W2", "Roark_B2W2.gif"],
  ["Rood B2W2", "Rood_B2W2.png"],
  ["Rosa BW", "Rosa_BW.png"],
  ["Roxanne B2W2", "Roxanne_B2W2.gif"],
  ["Roxie B2W2", "Roxie_B2W2.gif"],
  ["Sabrina B2W2", "Sabrina_B2W2.gif"],
  ["Shadow Triad B2W2", "Shadow_Triad_B2W2_fim.png"],
  ["Shauntal B2W2", "Shauntal_B2W2.gif"],
  ["Silver HGSS", "Silver_HGSS.gif"],
  ["Skyla B2W2", "Skyla_B2W2.gif"],
  ["Steven Stone B2W2", "Steven_Stone_B2W2.gif"],
  ["Striker B2W2", "Striker_B2W2.gif"],
  ["Tate B2W2", "Tate_B2W2.gif"],
  ["Teacher B2W2", "Teacher_B2W2.gif"],
  ["VolknerPlatinum", "VolknerPlatinum.gif"],
  ["Wallace B2W2", "Wallace_B2W2.gif"],
  ["Wattson B2W2", "Wattson_B2W2.gif"],
  ["Whitney B2W2", "Whitney_B2W2.gif"],
  ["Will HGSS", "Will_HGSS.gif"],
  ["Winona B2W2", "Winona_B2W2.gif"],
  ["Youngster B2W2", "Youngster_B2W2.gif"],
  ["Zinzolin B2W2", "Zinzolin_B2W2.png"],
];

export const TREINADORES = LISTA.map((x) => x[0]);   // usado por treinador-normal.js (sorteia o treinador inimigo)

const LS_OFERTA = "pkTreinadoresOferta_v1";      // os 5 sorteados da 1ª escolha (ficam fixos até confirmar)
const QTD_OFERTA = 5;                            // quantos treinadores aparecem na 1ª entrada

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
const limpo = (n) => n.replace(/\(.*?\)/g, "").replace(/(B2W2|HGSS|Platinum|Front|BW)$/i, "")
  .replace(/([a-z])([A-Z])/g, "$1 $2").replace(/\s+/g, " ").trim();

const MAPA = new Map(LISTA.map(([n, arq]) => [slug(n), { arquivo: n, nome: limpo(n) || n, file: arq }]));

export const AVATAR_OK = (id) => MAPA.has(String(id || ""));
export const urlAvatar = (id) => (MAPA.has(id) ? PASTA + MAPA.get(id).file : "");
export const imgAvatar = (id, cls = "av-img") =>
  AVATAR_OK(id) ? `<img class="${cls}" data-av="${id}" src="${urlAvatar(id)}" alt="" decoding="async" onerror="this.style.visibility='hidden'">` : "";

// Mantidos por compatibilidade (agora tudo é local, não há o que esperar/baixar).
export const treinadoresProntos = () => Promise.resolve(MAPA.size);
export const preCarregarTreinadores = () => Promise.resolve();

// Sorteia QTD_OFERTA treinadores entre os 101 disponíveis. Fica salvo no aparelho até o jogador
// confirmar, assim fechar/recarregar a página não serve pra "re-sortear" até achar o favorito.
function sortearOferta(ids) {
  const alvo = Math.min(QTD_OFERTA, ids.length);
  let salvos = [];
  try { salvos = JSON.parse(localStorage.getItem(LS_OFERTA) || "[]"); } catch (_) {}
  const oferta = [...new Set(salvos)].filter((id) => ids.includes(id)).slice(0, alvo);
  const resto = ids.filter((id) => !oferta.includes(id));
  for (let i = resto.length - 1; i > 0; i--) {           // embaralha (Fisher-Yates)
    const j = Math.floor(Math.random() * (i + 1)); [resto[i], resto[j]] = [resto[j], resto[i]];
  }
  while (oferta.length < alvo) oferta.push(resto.shift());
  try { localStorage.setItem(LS_OFERTA, JSON.stringify(oferta)); } catch (_) {}
  return oferta;
}
const limparOferta = () => { try { localStorage.removeItem(LS_OFERTA); } catch (_) {} };

// Confere se a imagem do treinador realmente carrega (arquivo ausente/corrompido).
const imagemOk = (id) => new Promise((ok) => {
  const im = new Image(); let fim = false;
  const f = (v) => { if (!fim) { fim = true; im.onload = im.onerror = null; ok(v); } };
  im.onload = () => f(im.naturalWidth > 0);
  im.onerror = () => f(false);
  setTimeout(() => f(true), 8000);
  im.src = urlAvatar(id);
});
// Monta a oferta de 5 só com treinadores cuja imagem carrega; os quebrados são trocados por outros.
async function ofertaValida(ids) {
  const ruins = new Set();
  for (let rodada = 0; rodada < 5; rodada++) {
    const oferta = sortearOferta(ids.filter((i) => !ruins.has(i)));
    const res = await Promise.all(oferta.map(async (id) => [id, await imagemOk(id)]));
    const falhou = res.filter(([, ok]) => !ok).map(([id]) => id);
    if (!falhou.length) return oferta;
    console.warn("[avatar] imagem quebrada, trocando:", falhou);
    falhou.forEach((id) => ruins.add(id));
    try { localStorage.setItem(LS_OFERTA, JSON.stringify(oferta.filter((id) => !falhou.includes(id)))); } catch (_) {}
  }
  return sortearOferta(ids.filter((i) => !ruins.has(i)));
}

// ---------- tela de escolha ----------
// Abre a tela de escolha. Resolve com o id escolhido. Se "podeFechar" for true, resolve com null ao cancelar.
export function escolherAvatar(atual = "", podeFechar = false) {
  return new Promise((resolve) => {
    const m = document.createElement("section");
    m.className = "mp-modal open av-modal";
    m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
    let sel = AVATAR_OK(atual) ? atual : "";
    const primeiraVez = !AVATAR_OK(atual);            // 1ª entrada: só 5 sorteados; senão, a lista toda
    m.innerHTML = `<div class="mp-box av-box"><h2>ESCOLHA SEU PERSONAGEM</h2>
      <p class="av-sub">${primeiraVez ? `Escolha <b>1 entre ${QTD_OFERTA}</b> treinadores sorteados para você. ` : ""}Ele vai representar você no jogo. <b>A escolha é definitiva e não poderá ser trocada.</b></p>
      <div class="av-preview" id="avPrev"><span>Toque em um personagem</span></div>
      <div class="av-lista" id="avLista"><p class="av-sub">Carregando treinadores…</p></div>
      <div class="mp-actions"><button type="button" id="avOk" disabled>CONFIRMAR (DEFINITIVO)</button>${podeFechar ? `<button type="button" id="avCancel">VOLTAR</button>` : ""}</div></div>`;
    document.body.appendChild(m);
    const ok = m.querySelector("#avOk"), prev = m.querySelector("#avPrev"), lista = m.querySelector("#avLista");
    const marcar = (id) => {
      sel = id; ok.disabled = !id;
      m.querySelectorAll(".av-op").forEach((b) => b.classList.toggle("sel", b.dataset.id === id));
      prev.innerHTML = id ? imgAvatar(id, "av-big") + `<b>${MAPA.get(id).nome}</b>` : "<span>Toque em um personagem</span>";
    };
    const montar = async () => {
      lista.innerHTML = `<p class="av-sub">Carregando treinadores…</p>`;
      let ids = [...MAPA.keys()];
      ids = primeiraVez ? await ofertaValida(ids) : ids.sort((a, b) => MAPA.get(a).nome.localeCompare(MAPA.get(b).nome));
      if (!ids.length) {
        lista.innerHTML = `<p class="av-sub">Não consegui carregar os treinadores.</p><div class="mp-actions"><button type="button" id="avRetry">TENTAR DE NOVO</button></div>`;
        lista.querySelector("#avRetry").onclick = montar; return;
      }
      lista.innerHTML = `<div class="av-grid${primeiraVez ? " av-poucos" : ""}">${ids.map((id) =>
        `<button type="button" class="av-op" data-id="${id}" title="${MAPA.get(id).nome}">${imgAvatar(id)}<span class="av-nome">${MAPA.get(id).nome}</span></button>`).join("")}</div>`;
      lista.querySelectorAll(".av-op").forEach((b) => { b.onclick = () => marcar(b.dataset.id); });
      if (sel && MAPA.has(sel)) marcar(sel);
    };
    montar();
    ok.onclick = () => { if (!sel) return; limparOferta(); m.remove(); resolve(sel); };
    const c = m.querySelector("#avCancel");
    if (c) c.onclick = () => { m.remove(); resolve(null); };
  });
}

// Mostra o personagem na tela: na arena de batalha (canto superior esquerdo).
export function mostrarNaTela(id) {
  if (!AVATAR_OK(id)) return;
  const nome = (localStorage.getItem("pokemonPlayerName") || "").trim();
  desenharTreinador("trainerMe", id, nome);
}

export function desenharTreinador(elId, id, nome) {
  const e = document.getElementById(elId); if (!e) return;
  if (!AVATAR_OK(id)) { e.innerHTML = ""; e.classList.remove("on"); return; }
  const t = String(nome || "").replace(/[&<>"']/g, "");
  e.innerHTML = imgAvatar(id, "trainer-img") + (t ? `<small>${t}</small>` : "");
  e.classList.add("on");
}

// Avatar de outro jogador pelo nome (nomes/{chave} -> perfis/{uid}/avatar), com cache.
const cacheAv = {};
export async function avatarPorNome(db, get, ref, nome) {
  const chave = String(nome || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 18);
  if (!chave) return "";
  if (chave in cacheAv) return cacheAv[chave];
  let av = "";
  try {
    const uid = (await get(ref(db, `nomes/${chave}`))).val();
    if (uid) av = String((await get(ref(db, `perfis/${uid}/avatar`))).val() || "");
  } catch (_) {}
  return (cacheAv[chave] = AVATAR_OK(av) ? av : "");
}
