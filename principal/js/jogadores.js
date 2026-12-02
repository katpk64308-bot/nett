import "./conta-gate.js?v=conta2";
import { AVATAR_OK, imgAvatar } from "./avatar.js?v=av10";
import { getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, query, orderByChild, limitToLast, onValue, get, set, update, remove, onDisconnect, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

if (getApps().length) {
  const db = getDatabase(getApp());
  const $ = (id) => document.getElementById(id);

  const DURACAO_CONVITE = 20000;
  const BLOQUEIO_RECUSA = 30 * 60000;
  const sufixoModo = (modo) => (modo === "raid" ? "_raid" : "");
  const semEquipe = () => inventario.length < TEAM_SIZE;
  const ONLINE_MAX_MS = 150000;
  const MAX_MONS = 150;
  const EXIGE_SEGUIR = true; // true: só quem se segue mutuamente pode se convidar para Duelo e Raid
  let meuSegue = {}, offMeus = null, offAlvo = null, alvoSegueId = null, alvoMeSegue = false;
  async function saoAmigos(id) {
    try {
      const [a, b] = await Promise.all([get(ref(db, `poknet/jogadores/${meuId()}/seguindo/${id}`)), get(ref(db, `poknet/jogadores/${id}/seguindo/${meuId()}`))]);
      return !!a.val() && !!b.val();
    } catch (_) { return false; }
  }

  const meuId = () => localStorage.getItem("presencaId") || "";
  const meuAvatar = () => { const a = localStorage.getItem("pokemonAvatar") || ""; return AVATAR_OK(a) ? a : ""; };
  const meuNome = () => (localStorage.getItem("pokemonPlayerName") || "").trim();
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nomeMon = (k) => { try { return (typeof nomeComShiny === "function" ? nomeComShiny(k) : pegarPokemon(k)).replace(/-/g, " "); } catch (_) { return "#" + k; } };

  let offset = 0;
  onValue(ref(db, ".info/serverTimeOffset"), (s) => { offset = Number(s.val()) || 0; });
  const agora = () => Date.now() + offset;

  let conectado = false;
  function rotularDuelo() {
    const b = $("multiplayerButton"); if (b) b.textContent = conectado ? "Duelo" : "Multiplayer";
    const t = $("mpTitulo"); if (t) t.textContent = conectado ? "Duelo" : "Multiplayer";
  }
  onValue(ref(db, ".info/connected"), (s) => { conectado = !!s.val(); rotularDuelo(); if (conectado) publicarPerfil(true); });

  let ultimoPerfil = "", ultimaPub = 0;
  function montarMons() {
    try {
      const nivel = (k) => Number(pokemonStats?.[k]?.level || pokemonLevels?.[k] || 1);
      return inventario.map((k) => [k, nivel(k)]).sort((a, b) => b[1] - a[1]).slice(0, MAX_MONS).map((p) => p[0] + ":" + p[1]).join(",");
    } catch (_) { return ""; }
  }
  // pontos colocados em cada status (Vida.Dano.Energia.Q.I.Sorte) dos mesmos Pokémon de "mons"; quem tem tudo 0 fica de fora
  function montarStats() {
    try {
      const nivel = (k) => Number(pokemonStats?.[k]?.level || pokemonLevels?.[k] || 1);
      return inventario.map((k) => [k, nivel(k)]).sort((a, b) => b[1] - a[1]).slice(0, MAX_MONS).map((p) => {
        const v = ["vida", "forca", "energia", "esquiva", "sorte"].map((s) => Math.max(0, Math.round(Number(manualUsado(p[0], s)) || 0)));
        return v.some((x) => x > 0) ? p[0] + "=" + v.join(".") : "";
      }).filter(Boolean).join(",");
    } catch (_) { return ""; }
  }
  // ids dos favoritos (só entre os Pokémon publicados em "mons")
  function montarFavs(mons) {
    try {
      return String(mons || "").split(",").map((p) => Number(p.split(":")[0])).filter((k) => k > 0 && ehFavorito(k)).join(",");
    } catch (_) { return ""; }
  }
  // ids dos Pokémon RGB 🌈 (só entre os publicados em "mons"): os outros jogadores veem eles trocando de cor
  function montarRGB(mons) {
    try {
      return String(mons || "").split(",").map((p) => Number(p.split(":")[0])).filter((k) => k > 0 && ehRGB(k)).join(",");
    } catch (_) { return ""; }
  }
  function publicarPerfil(forcar) {
    const id = meuId(); if (!id || !conectado) return;
    const mons = montarMons(), stats = montarStats(), favs = montarFavs(mons), rgb = montarRGB(mons), nome = meuNome() || "(sem nome)", avatar = meuAvatar();
    const chave = nome + "|" + avatar + "|" + mons + "|" + stats + "|" + favs + "|" + rgb;
    if (!forcar && chave === ultimoPerfil && Date.now() - ultimaPub < 5 * 60000) return;
    ultimoPerfil = chave; ultimaPub = Date.now();
    update(ref(db, "poknet/jogadores/" + id), { nome, mons, visto: Date.now(), conta: true }).catch(() => {});
    update(ref(db, "poknet/jogadores/" + id), { stats }).catch(() => {});
    update(ref(db, "poknet/jogadores/" + id), { favs }).catch(() => {});
    update(ref(db, "poknet/jogadores/" + id), { rgb }).catch(() => {});
    if (avatar) update(ref(db, "poknet/jogadores/" + id), { avatar }).catch(() => {});
  }
  setInterval(() => publicarPerfil(false), 30000);

  const caixa = document.createElement("div");
  caixa.className = "duelo-toast";
  document.body.appendChild(caixa);
  let tAviso = null;
  function aviso(html, ms = 4500) {
    clearTimeout(tAviso);
    caixa.className = "duelo-toast show";
    caixa.innerHTML = html;
    if (ms) tAviso = setTimeout(esconderAviso, ms);
  }
  function esconderAviso() { clearTimeout(tAviso); caixa.classList.remove("show"); }

  function ocupado() {
    if (window.mpActive?.()) return true;
    if (window.mpEstado && window.mpEstado() !== "idle") return true;
    if (typeof teamMode !== "undefined" && teamMode) return true;
    if (typeof RAID !== "undefined" && RAID.ativo) return true;
    if (document.querySelector(".trade-box")?.closest(".mp-modal")?.classList.contains("open")) return true;
    return false;
  }

  const fila = [];
  const vistos = new Set();
  let atual = null;

  function fecharAtual(msg) {
    if (!atual) return;
    clearTimeout(atual.timer);
    atual = null;
    if (msg) aviso(msg); else esconderAviso();
    setTimeout(proximoDaFila, 600);
  }
  function proximoDaFila() {
    if (atual || !fila.length) return;
    const it = fila.shift();
    const restante = DURACAO_CONVITE - (agora() - it.c.em);
    if (restante <= 500) { proximoDaFila(); return; }
    mostrarConvite(it.deId, it.c, restante);
  }
  const refConvite = (deId) => ref(db, `poknet/jogadores/${meuId()}/convites/${deId}`);

  function mostrarConvite(deId, c, restante) {
    caixa.className = "duelo-toast show convite";
    caixa.innerHTML = `<small>${c.modo === "raid" ? "🐉 CONVITE DE RAID" : "⚔️ CONVITE DE DUELO"}</small><b>${esc(c.de)}</b> quer ${c.modo === "raid" ? "fazer uma Raid em dupla" : "duelar"} com você!<div class="duelo-barra"><i></i></div><div class="duelo-bts"><button type="button" id="dueloSim">ACEITAR</button><button type="button" id="dueloNao">RECUSAR</button></div>`;
    const barra = caixa.querySelector(".duelo-barra i");
    barra.style.width = (restante / DURACAO_CONVITE * 100) + "%";
    requestAnimationFrame(() => requestAnimationFrame(() => { barra.style.transition = `width ${restante}ms linear`; barra.style.width = "0%"; }));
    atual = { deId, c, timer: setTimeout(() => fecharAtual(), restante) };
    $("dueloSim").onclick = () => aceitar(deId, c);
    $("dueloNao").onclick = () => recusar(deId);
  }
  async function aceitar(deId, c) {
    if (!atual || atual.deId !== deId) return;
    if (ocupado() || semEquipe()) {
      update(refConvite(deId), { status: "ocupado" }).catch(() => {});
      return fecharAtual(semEquipe() ? `Você precisa de ${TEAM_SIZE} Pokémon para ${c.modo === "raid" ? "a Raid" : "duelar"}.` : "Você está ocupado agora.");
    }
    clearTimeout(atual.timer);
    try { await update(refConvite(deId), { status: "aceito" }); } catch (_) { return fecharAtual("Não foi possível aceitar o convite."); }
    atual = null; esconderAviso();
    if (c.modo === "raid") abrirRaid(c.sala);
    else if (!window.duelaoAbrir?.(c.sala, "convidado")) aviso("Não foi possível entrar no duelo.");
  }
  function recusar(deId) {
    if (!atual || atual.deId !== deId) return;
    const suf = sufixoModo(atual.c.modo);
    update(refConvite(deId), { status: "recusado" }).catch(() => {});
    set(ref(db, `poknet/jogadores/${meuId()}/recusas/${deId}${suf}`), serverTimestamp()).catch(() => {});
    fecharAtual("Convite recusado.");
  }

  let ouvindoConvites = null;
  function ouvirConvites() {
    const id = meuId(); if (!id || ouvindoConvites === id) return;
    ouvindoConvites = id;
    onValue(ref(db, `poknet/jogadores/${id}/convites`), (snap) => {
      const todos = snap.val() || {};
      if (atual && !todos[atual.deId]) fecharAtual("O convite foi cancelado.");
      Object.entries(todos).forEach(async ([deId, c]) => {
        if (!c || c.status !== "pendente" || !c.em || !c.sala) return;
        const chave = deId + "_" + c.em;
        if (vistos.has(chave)) return;
        vistos.add(chave);
        if (agora() - c.em > DURACAO_CONVITE) { remove(refConvite(deId)).catch(() => {}); return; }
        if (ocupado() || semEquipe()) { update(refConvite(deId), { status: "ocupado" }).catch(() => {}); return; }
        if (EXIGE_SEGUIR && !(await saoAmigos(deId))) { remove(refConvite(deId)).catch(() => {}); return; }
        fila.push({ deId, c });
        proximoDaFila();
      });
    });
  }
  const espera = setInterval(() => { if (meuId()) { clearInterval(espera); ouvirConvites(); } }, 800);

  let envio = null;
  const chaveLocal = (alvoId, modo) => "duelo_recusa_" + alvoId + sufixoModo(modo);

  async function restanteBloqueio(alvoId, modo = "duelo") {
    let ate = 0;
    const local = Number(localStorage.getItem(chaveLocal(alvoId, modo)) || 0);
    if (local) ate = local + BLOQUEIO_RECUSA;
    try {
      const v = (await get(ref(db, `poknet/jogadores/${alvoId}/recusas/${meuId()}${sufixoModo(modo)}`))).val();
      if (Number(v)) ate = Math.max(ate, Number(v) + BLOQUEIO_RECUSA);
    } catch (_) {}
    return Math.max(0, ate - agora());
  }
  const fmtMin = (ms) => Math.max(1, Math.ceil(ms / 60000)) + " min";

  function encerrarEnvio(msg, ms) {
    if (!envio) return;
    clearTimeout(envio.timer);
    envio.off?.();
    onDisconnect(envio.ref).cancel().catch(() => {});
    remove(envio.ref).catch(() => {});
    envio = null;
    if (msg) aviso(msg, ms); else esconderAviso();
    atualizarBotaoConvite();
  }

  function abrirRaid(porta) {
    if (window.raidAbrirComPorta?.(porta)) aviso(`🐉 Raid em dupla: escolha seus ${TEAM_SIZE} Pokémon e toque em ENTRAR NA SALA.`, 8000);
    else aviso("Não foi possível abrir a Raid.");
  }
  async function convidar(alvoId, alvoNome, modo = "duelo") {
    if (envio) return aviso("Você já tem um convite em andamento.");
    if (EXIGE_SEGUIR && !(await saoAmigos(alvoId))) return aviso(`Você e ${esc(alvoNome)} precisam se seguir para se convidar.`);
    if (!estaOnline(alvoId)) return aviso(`${esc(alvoNome)} está offline. Só dá para convidar quem está online.`);
    if (!meuId() || !conectado) return aviso("Sem conexão com o servidor.");
    if (!meuNome()) return aviso("Crie seu nome de jogador primeiro.");
    if (semEquipe()) return aviso(`Você precisa de pelo menos ${TEAM_SIZE} Pokémon para duelar.`);
    if (ocupado()) return aviso("Termine o que está fazendo antes de convidar.");
    const bloqueio = await restanteBloqueio(alvoId, modo);
    if (bloqueio > 0) { atualizarBotaoConvite(); return aviso(`${esc(alvoNome)} recusou seu convite. Tente de novo em ${fmtMin(bloqueio)}.`); }

    const sala = modo === "raid" ? Math.random().toString(36).slice(2, 12).padEnd(8, "x") : "duelo_" + Math.random().toString(36).slice(2, 10);
    const r = ref(db, `poknet/jogadores/${alvoId}/convites/${meuId()}`);
    try {
      await set(r, { de: meuNome(), deId: meuId(), sala, modo, status: "pendente", em: serverTimestamp() });
    } catch (e) { return aviso("Não foi possível enviar o convite."); }
    onDisconnect(r).remove();
    const e = envio = { alvoId, ref: r, off: null, timer: null };
    atualizarBotaoConvite();
    aviso(`⏳ Convite enviado para <b>${esc(alvoNome)}</b><div class="duelo-barra"><i></i></div><div class="duelo-bts"><button type="button" id="dueloCancelar">CANCELAR</button></div>`, 0);
    const barra = caixa.querySelector(".duelo-barra i");
    barra.style.width = "100%";
    requestAnimationFrame(() => requestAnimationFrame(() => { barra.style.transition = `width ${DURACAO_CONVITE}ms linear`; barra.style.width = "0%"; }));
    $("dueloCancelar").onclick = () => encerrarEnvio("Convite cancelado.");
    e.timer = setTimeout(() => { if (envio === e) encerrarEnvio(`${esc(alvoNome)} não respondeu ao convite.`); }, DURACAO_CONVITE + 1500);
    e.off = onValue(r, (snap) => {
      if (envio !== e) return;
      const c = snap.val();
      if (!c || c.status === "pendente") return;
      if (c.status === "aceito") {
        envio = null; clearTimeout(e.timer); e.off?.();
        onDisconnect(r).cancel().catch(() => {});
        setTimeout(() => remove(r).catch(() => {}), 4000);
        esconderAviso(); atualizarBotaoConvite();
        if (modo === "raid") abrirRaid(sala);
        else if (!window.duelaoAbrir?.(sala, "convidante")) aviso("Não foi possível entrar no duelo.");
      } else if (c.status === "recusado") {
        localStorage.setItem(chaveLocal(alvoId, modo), String(agora()));
        encerrarEnvio(`${esc(alvoNome)} recusou o convite. Você só poderá convidar de novo em 30 min.`, 6000);
      } else if (c.status === "ocupado") {
        encerrarEnvio(`${esc(alvoNome)} está ocupado agora.`);
      }
    });
  }

  const painel = $("playersPanel"), corpo = $("playersBody");
  const MAX_LISTA = 60;
  let offOnline = null, offTodos = null, online = {}, todos = {}, extras = {}, perfil = null, tempoLista = null, busca = "";
  const dadosDe = (id) => todos[id] || extras[id];
  const norm = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const campoBusca = document.createElement("input");
  campoBusca.type = "search"; campoBusca.className = "pj-busca"; campoBusca.placeholder = "🔍 Pesquisar jogador...";
  campoBusca.maxLength = 18; campoBusca.autocomplete = "off"; campoBusca.setAttribute("aria-label", "Pesquisar jogador");
  campoBusca.oninput = () => { busca = campoBusca.value; if (!perfil) desenhar(); };
  corpo.parentNode.insertBefore(campoBusca, corpo);
  // jogadores que sigo mas que não estão entre os 60 mais recentes: busca o perfil de cada um
  function carregarSeguidos() {
    Object.keys(meuSegue).forEach((id) => {
      if (todos[id] || extras[id] || extras[id] === null) return;
      extras[id] = null;
      get(ref(db, `poknet/jogadores/${id}`)).then((snap) => { const v = snap.val(); if (v) { extras[id] = v; desenhar(); } else delete extras[id]; }).catch(() => { delete extras[id]; });
    });
  }

  function pararAba() {
    offOnline?.(); offOnline = null;
    offTodos?.(); offTodos = null;
    offMeus?.(); offMeus = null; meuSegue = {};
    pararAlvo();
    online = {}; todos = {}; extras = {}; perfil = null; busca = ""; campoBusca.value = "";
    clearInterval(tempoLista); tempoLista = null;
  }
  function pararAlvo() { offAlvo?.(); offAlvo = null; alvoSegueId = null; alvoMeSegue = false; }
  function observarAlvo() {
    if (alvoSegueId === perfil) return;
    offAlvo?.();
    alvoSegueId = perfil; alvoMeSegue = false;
    offAlvo = onValue(ref(db, `poknet/jogadores/${perfil}/seguindo/${meuId()}`), (s) => { alvoMeSegue = !!s.val(); atualizarBotaoConvite(); });
  }
  async function alternarSeguir(alvo) {
    const r = ref(db, `poknet/jogadores/${meuId()}/seguindo/${alvo}`);
    try {
      if (meuSegue[alvo]) { delete meuSegue[alvo]; await remove(r); } else { meuSegue[alvo] = true; await set(r, true); }
    } catch (_) { aviso("Não foi possível atualizar agora. Tente de novo."); }
    atualizarBotaoConvite();
  }
  function estaOnline(id) { return !!online[id] && agora() - Number(online[id]) < ONLINE_MAX_MS; }
  function parseMons(txt) {
    return String(txt || "").split(",").map((p) => p.split(":")).map(([k, lv]) => ({ k: Number(k), lv: Number(lv) || 1 })).filter((m) => Number.isFinite(m.k) && m.k > 0);
  }
  let pjOrdem = "fav"; // critério principal da lista: fav | lv | st
  function parseFavs(txt) { return new Set(String(txt || "").split(",").map(Number).filter((n) => n > 0)); }
  const somaStatus = (v) => (v || []).reduce((a, b) => a + (Number(b) || 0), 0);
  // ordena pelo critério escolhido; os outros dois servem de desempate (favorito > nível > status)
  function ordenarMons(mons, favs, statsPj) {
    const f = (m) => (favs.has(m.k) ? 1 : 0), st = (m) => somaStatus(statsPj[m.k]);
    const prio = { fav: [f, (m) => m.lv, st], lv: [(m) => m.lv, st, f], st: [st, (m) => m.lv, f] }[pjOrdem] || [];
    return mons.slice().sort((a, b) => { for (const fn of prio) { const d = fn(b) - fn(a); if (d) return d; } return a.k - b.k; });
  }
  let pjSelK = 0; // Pokémon escolhido para mostrar o gráfico (lembrado quando a tela se atualiza)
  function parseStats(txt) {
    const o = {};
    String(txt || "").split(",").forEach((e) => { const [k, v] = e.split("="); if (k && v) o[Number(k)] = v.split(".").map((n) => Math.max(0, Number(n) || 0)); });
    return o;
  }
  // só o gráfico (pentágono) do status: Vida · Dano · Energia · Q.I · Sorte, sem textos
  const PJ_LIM = [10000, 10000, 500, 400, 400];
  const PJ_COR = ["#45d477", "#ff9f43", "#39b9ff", "#be7cff", "#ffd54a"];
  function graficoSvg(vals) {
    const cx = 100, cy = 100, R = 84, v = vals || [0, 0, 0, 0, 0];
    const xy = (i, r) => { const a = (-90 + i * 72) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
    const pt = (i, r) => xy(i, r).map((n) => n.toFixed(1)).join(",");
    const raios = PJ_LIM.map((m, i) => R * Math.max(0.05, Math.min(1, (v[i] || 0) / m)));
    let h = "";
    [0.2, 0.4, 0.6, 0.8, 1].forEach((k, n) => { h += `<polygon points="${[0, 1, 2, 3, 4].map((i) => pt(i, R * k)).join(" ")}" fill="${n === 4 ? "#0d1626aa" : "none"}" stroke="${n === 4 ? "#6f8cb8" : "#34496b"}" stroke-width="${n === 4 ? 1.4 : 0.8}" ${n === 4 ? "" : 'stroke-dasharray="3 4"'}/>`; });
    [0, 1, 2, 3, 4].forEach((i) => { const [x, y] = xy(i, R); h += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#34496b" stroke-width="0.8"/>`; });
    h += `<polygon points="${raios.map((r, i) => pt(i, r)).join(" ")}" fill="#2fe08f44" stroke="#2fe08f" stroke-width="2.4" stroke-linejoin="round"/>`;
    raios.forEach((r, i) => { const [x, y] = xy(i, r); h += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.2" fill="${PJ_COR[i]}"/>`; });
    return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${h}</svg>`;
  }
  // usados também pela escolha de Pokémon do Duelo (mesmo visual da aba Jogador)
  window.pjGraficoSvg = graficoSvg;
  window.pjStatsDe = (k) => { try { return ["vida", "forca", "energia", "esquiva", "sorte"].map((st) => Math.max(0, Math.round(Number(manualUsado(k, st)) || 0))); } catch (_) { return [0, 0, 0, 0, 0]; } };
  window.pjLegendaHtml = () => ["Vida", "Dano", "Energia", "Q.I", "Sorte"].map((t, i) => `<span><i style="background:${PJ_COR[i]}"></i>${t}</span>`).join("");
  function vistoHa(ms) {
    const min = Math.max(0, Math.floor((agora() - ms) / 60000));
    if (min < 1) return "agora há pouco";
    if (min < 60) return `há ${min} min`;
    const h = Math.floor(min / 60);
    return h < 24 ? `há ${h} h` : `há ${Math.floor(h / 24)} d`;
  }
  function jogadoresLista() {
    return Object.entries({ ...extras, ...todos })
      .filter(([id, d]) => id !== meuId() && d && d.nome && d.nome !== "(sem nome)" && d.conta === true)
      .map(([id, d]) => ({ id, d, on: estaOnline(id), seg: !!meuSegue[id] }))
      .sort((a, b) => (b.seg - a.seg) || (b.on - a.on) || ((Number(b.d.visto) || 0) - (Number(a.d.visto) || 0)));
  }

  function desenhar() {
    if (!painel.classList.contains("open")) return;
    campoBusca.style.display = perfil ? "none" : "";
    if (perfil) return desenharPerfil();
    carregarSeguidos();
    const todosJog = jogadoresLista();
    if (!todosJog.length) { corpo.innerHTML = `<p class="pj-vazio">Nenhum outro jogador por aqui ainda.</p>`; return; }
    const q = norm(busca);
    const lista = q ? todosJog.filter((x) => norm(x.d.nome).includes(q)) : todosJog;
    if (!lista.length) { corpo.innerHTML = `<p class="pj-vazio">Nenhum jogador encontrado para "${esc(busca.trim())}".</p>`; return; }
    const qtdOn = lista.filter((x) => x.on).length, qtdSeg = lista.filter((x) => x.seg).length;
    corpo.innerHTML = `<p class="pj-sub">🟢 ${qtdOn} online · ${lista.length} jogador${lista.length > 1 ? "es" : ""}${qtdSeg ? ` · ⭐ ${qtdSeg} seguindo` : ""}</p>` + lista.map(({ id, d, on }) =>
      `<button type="button" class="pj-linha${on ? "" : " off"}" data-id="${esc(id)}"><i class="pj-dot${on ? " on" : ""}"></i>${imgAvatar(d.avatar, "pj-av")}<span><b>${meuSegue[id] ? "⭐ " : ""}${esc(String(d.nome).slice(0, 18))}</b><small>${on ? "Online" : "Offline · visto " + vistoHa(Number(d.visto) || 0)} · Nível máx. ${Number(d.nivel) || 1} · ${Number(d.pokemon) || 0} Pokémon</small></span><em>${meuSegue[id] ? (dadosDe(id) && dadosDe(id).seguindo && dadosDe(id).seguindo[meuId()] ? "🤝 " : "✅ ") : ""}VER ›</em></button>`).join("");
    corpo.querySelectorAll(".pj-linha").forEach((b) => b.onclick = () => { perfil = b.dataset.id; pjSelK = 0; desenhar(); });
  }

  function desenharPerfil() {
    const d = dadosDe(perfil);
    if (!d) { perfil = null; return desenhar(); }
    const on = estaOnline(perfil);
    const statsPj = parseStats(d.stats), favsPj = parseFavs(d.favs), rgbPj = parseFavs(d.rgb);
    const mons = ordenarMons(parseMons(d.mons), favsPj, statsPj);
    const chips = [["fav", "⭐ Favoritos"], ["lv", "🔝 Nível"], ["st", "📊 Status"]].map(([k, t]) => `<button type="button" class="pj-ord${pjOrdem === k ? " sel" : ""}" data-o="${k}">${t}</button>`).join("");
    const legenda = ["Vida", "Dano", "Energia", "Q.I", "Sorte"].map((t, i) => `<span><i style="background:${PJ_COR[i]}"></i>${t}</span>`).join("");
    corpo.innerHTML = `<button type="button" class="pj-voltar">‹ VOLTAR</button><h3 class="pj-nome">${imgAvatar(d.avatar, "pj-av")}${esc(String(d.nome).slice(0, 18))}</h3><p class="pj-sub">${on ? "🟢 online" : "⚪ offline · visto " + vistoHa(Number(d.visto) || 0)} · ${Number(d.pokemon) || mons.length} Pokémon${mons.length < (Number(d.pokemon) || 0) ? ` (mostrando os ${mons.length} mais fortes)` : ""}</p><button type="button" class="pj-seguir" id="pjSeguir">➕ SEGUIR</button><p class="pj-amigos" id="pjAmigos"></p><div class="pj-convs"><button type="button" class="pj-convidar" id="pjConvidar">⚔️ CONVIDAR PARA DUELO</button><button type="button" class="pj-convidar raid" id="pjConvidarRaid">🐉 CONVIDAR PARA RAID</button></div><div class="pj-ordem">${chips}</div><div class="pj-duas"><div class="pj-grade">${mons.map((m) => `<div class="pj-mon${favsPj.has(m.k) ? " fav" : ""}${m.k === (mons.find((x) => x.k === pjSelK) || mons[0]).k ? " sel" : ""}" data-k="${m.k}">${favsPj.has(m.k) ? '<span class="pj-fav">⭐</span>' : ""}<img loading="lazy" alt="" src="${spritePng(m.k, undefined, rgbPj.has(m.k))}"><b>${rgbPj.has(m.k) ? "🌈 " : ""}${esc(nomeMon(m.k))}</b><small>Nv ${m.lv}</small><small class="pj-st">📊 ${somaStatus(statsPj[m.k])} pts</small></div>`).join("") || '<p class="pj-vazio">Sem Pokémon publicados.</p>'}</div><div class="pj-grafico" id="pjGrafico"><div class="pj-graf-svg" id="pjGrafSvg"></div><div class="pj-legenda">${legenda}</div></div></div>`;
    const grafico = $("pjGrafico"), grafSvg = $("pjGrafSvg");
    corpo.querySelectorAll(".pj-ord").forEach((b) => b.onclick = () => { pjOrdem = b.dataset.o; desenhar(); });
    const mostrarGrafico = (k) => { if (grafSvg) grafSvg.innerHTML = graficoSvg(statsPj[k]); };
    if (mons.length) mostrarGrafico((mons.find((x) => x.k === pjSelK) || mons[0]).k); else if (grafico) grafico.style.display = "none";
    corpo.querySelectorAll(".pj-mon").forEach((el) => el.onclick = () => {
      corpo.querySelectorAll(".pj-mon.sel").forEach((x) => x.classList.remove("sel"));
      el.classList.add("sel"); pjSelK = Number(el.dataset.k); mostrarGrafico(pjSelK);
    });
    corpo.querySelector(".pj-voltar").onclick = () => { perfil = null; pararAlvo(); desenhar(); };
    $("pjConvidar").onclick = () => convidar(perfil, d.nome, "duelo");
    $("pjConvidarRaid").onclick = () => convidar(perfil, d.nome, "raid");
    $("pjSeguir").onclick = () => alternarSeguir(perfil);
    observarAlvo();
    atualizarBotaoConvite();
  }

  async function atualizarBotaoConvite() {
    const bd = $("pjConvidar"), br = $("pjConvidarRaid"), bs = $("pjSeguir"), info = $("pjAmigos");
    if (!bd || !br || !perfil) return;
    const alvo = perfil;
    const euSigo = !!meuSegue[alvo], amigos = euSigo && alvoMeSegue;
    if (bs) { bs.classList.toggle("on", euSigo); bs.textContent = euSigo ? "✅ SEGUINDO · toque para deixar de seguir" : "➕ SEGUIR"; }
    if (info) info.textContent = amigos ? "🤝 Vocês se seguem: já podem se convidar para Duelo e Raid." : euSigo ? "Você segue este jogador. Quando ele seguir você de volta, vocês poderão se convidar para Duelo e Raid." : "Sigam um ao outro para poder se convidar para Duelo e Raid.";
    const rot = { duelo: "⚔️ CONVIDAR PARA DUELO", raid: "🐉 CONVIDAR PARA RAID" };
    const pares = [[bd, "duelo"], [br, "raid"]];
    const pintar = (b, modo, desab, txt) => { b.disabled = desab; b.textContent = txt || rot[modo]; };
    if (EXIGE_SEGUIR && !amigos) { pares.forEach(([b, m]) => pintar(b, m, true, m === "raid" ? "🔒 RAID · só entre quem se segue" : "🔒 DUELO · só entre quem se segue")); return; }
    if (!estaOnline(alvo)) { pares.forEach(([b, m]) => pintar(b, m, true, "OFFLINE · só dá para convidar online")); return; }
    if (envio) { pares.forEach(([b, m]) => pintar(b, m, true, "⏳ CONVITE ENVIADO...")); return; }
    const faltas = await Promise.all(pares.map(([, m]) => restanteBloqueio(alvo, m)));
    if (!$("pjConvidar") || perfil !== alvo || envio || !estaOnline(alvo)) return;
    pares.forEach(([b, m], k) => faltas[k] > 0 ? pintar(b, m, true, `RECUSOU · convide em ${fmtMin(faltas[k])}`) : pintar(b, m, false));
  }

  function fecharAba() {
    pararAba();
    painel.classList.remove("open");
    $("extrasMenu")?.classList.add("open");
  }

  $("playersButton")?.addEventListener("click", () => {
    if (!meuNome()) { alert("Crie seu nome de jogador primeiro (botão DUELO)."); return; }
    ["exitMenu", "extrasMenu"].forEach((id) => $(id)?.classList.remove("open"));
    painel.classList.add("open");
    corpo.innerHTML = `<p class="pj-vazio">Procurando jogadores...</p>`;
    perfil = null;
    publicarPerfil(true);
    pararAba();
    const erro = () => { corpo.innerHTML = `<p class="pj-vazio">Não foi possível listar os jogadores agora.</p>`; };
    offOnline = onValue(ref(db, "poknet/online"), (s) => { online = s.val() || {}; desenhar(); }, erro);
    offTodos = onValue(query(ref(db, "poknet/jogadores"), orderByChild("visto"), limitToLast(MAX_LISTA)), (s) => { todos = s.val() || {}; desenhar(); }, erro);
    offMeus = onValue(ref(db, `poknet/jogadores/${meuId()}/seguindo`), (s) => { meuSegue = s.val() || {}; desenhar(); }, () => {});
    tempoLista = setInterval(desenhar, 30000);
  });
  $("closePlayers")?.addEventListener("click", fecharAba);

  const css = document.createElement("style");
  css.textContent = `
.duelo-toast{position:fixed;top:14px;left:50%;z-index:3500;width:min(92vw,360px);padding:11px 14px;border:2px solid #79d9ff;border-radius:12px;background:#10202b;color:#fff;font-weight:800;text-align:center;box-shadow:0 8px 24px #000a;opacity:0;visibility:hidden;transform:translate(-50%,-300%);transition:transform .35s ease,opacity .35s ease,visibility 0s linear .35s;font-size:14px}
.duelo-toast.show{opacity:1;visibility:visible;transform:translate(-50%,0);transition:transform .35s ease,opacity .35s ease}
.duelo-toast.convite{border-color:#f59e0b;background:#2b2412}
.duelo-toast small{display:block;color:#ffd43b;font-weight:700;margin-bottom:3px}
.duelo-barra{height:6px;margin:9px 0;border-radius:4px;background:#0006;overflow:hidden}
.duelo-barra i{display:block;height:100%;width:100%;background:#f59e0b}
.duelo-bts{display:flex;gap:8px}
.duelo-bts button{flex:1;min-height:38px;border:0;border-radius:9px;font-weight:800;font-size:13px;cursor:pointer;background:#374151;color:#fff}
.duelo-bts #dueloSim{background:#16a34a}
.duelo-bts #dueloNao{background:#dc2626}
.players-panel{overflow-y:auto}
.players-panel h2{text-align:center}
.pj-busca{display:block;box-sizing:border-box;width:100%;margin:0 0 10px;padding:10px 12px;border:1px solid #79d9ff55;border-radius:10px;background:#16222d;color:#fff;font-size:15px;outline:none}
.pj-busca:focus{border-color:#79d9ff}
.pj-vazio{text-align:center;color:#9fb3c8;margin:24px 8px}
.pj-sub{text-align:center;color:#9fe7ff;font-weight:700;margin:4px 0 10px}
.pj-linha{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;margin:0 0 8px;padding:11px 12px;border:1px solid #79d9ff55;border-radius:11px;background:#16222d;color:#fff;text-align:left;cursor:pointer}
.pj-linha.off{opacity:.62}
.pj-dot{flex:none;width:11px;height:11px;border-radius:50%;background:#6b7280}
.pj-dot.on{background:#22c55e;box-shadow:0 0 8px #22c55e}
.pj-linha span{display:flex;flex-direction:column;gap:2px;min-width:0}
.pj-linha b{font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pj-linha small{color:#9fb3c8;font-size:12px}
.pj-linha em{font-style:normal;color:#79d9ff;font-weight:800;font-size:12px}
.pj-voltar{margin:0 0 6px;padding:7px 12px;border:0;border-radius:8px;background:#374151;color:#fff;font-weight:700;cursor:pointer}
.pj-nome{margin:4px 0;text-align:center;font-size:19px}
.pj-convidar{display:block;width:100%;min-height:44px;margin:0 0 12px;border:0;border-radius:10px;background:#f59e0b;color:#1b1200;font-weight:900;font-size:14px;cursor:pointer}
.pj-seguir{display:block;width:100%;min-height:42px;margin:0 0 6px;border:2px solid #79d9ff;border-radius:10px;background:#16222d;color:#9fe7ff;font-weight:900;font-size:13px;cursor:pointer}
.pj-seguir.on{background:#0f3d2a;border-color:#22c55e;color:#bbf7d0}
.pj-amigos{margin:0 0 10px;text-align:center;color:#9fb3c8;font-size:12px;font-weight:700}
.pj-convs{display:flex;gap:8px;margin:0 0 12px}
.pj-convs .pj-convidar{margin:0;flex:1;font-size:12px;padding:6px}
.pj-convidar.raid:not(:disabled){background:#a855f7;color:#fff}
.pj-convidar:disabled{background:#4b5563;color:#d1d5db;cursor:default}
.pj-grade{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}
.pj-duas{display:flex;gap:10px;align-items:flex-start}
.pj-duas .pj-grade{flex:1 1 62%;min-width:0}
.pj-grafico{flex:1 1 38%;min-width:0;position:sticky;top:6px;display:flex;align-items:center;justify-content:center}
.pj-grafico svg{width:100%;max-width:340px;height:auto}
@media (max-width:600px){.pj-duas .pj-grade{grid-template-columns:repeat(2,1fr)}}
.pj-ordem{display:flex;gap:6px;margin:0 0 10px}
.pj-ord{flex:1;min-height:0;padding:8px 4px;border:1px solid #ffffff22;border-radius:9px;background:#16222d;color:#cfe3f5;font-size:13px;font-weight:800;cursor:pointer}
.pj-ord.sel{border-color:#2fe08f;background:#12382b;color:#7dffc4}
.pj-mon{position:relative}
.pj-fav{position:absolute;top:3px;right:5px;font-size:13px}
.pj-mon.fav{border-color:#ffd54a88}
.pj-st{color:#9fb3c8;font-size:11px}
.pj-grafico{flex-direction:column;gap:8px}
.pj-graf-svg{width:100%}
.pj-legenda{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 12px;font-size:13px;font-weight:700;color:#dbe9f7}
.pj-legenda span{display:inline-flex;align-items:center;gap:5px}
.pj-legenda i{display:inline-block;width:12px;height:12px;border-radius:50%}
.pj-mon.sel{border-color:#2fe08f;box-shadow:0 0 0 1px #2fe08f inset}
.pj-mon{cursor:pointer;display:flex;flex-direction:column;align-items:center;padding:6px 3px;border:1px solid #ffffff22;border-radius:9px;background:#16222d;text-align:center}
.pj-mon img{width:56px;height:56px;image-rendering:pixelated;object-fit:contain}
.pj-mon b{font-size:11px;line-height:1.1;text-transform:capitalize}
.pj-mon small{color:#ffd43b;font-size:11px}
`;
  document.head.appendChild(css);
}
