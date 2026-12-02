import "./conta-gate.js?v=conta2";
import { getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, query, orderByChild, limitToLast, onValue, get, update } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

if (getApps().length) {
  const db = getDatabase(getApp());
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const meuId = () => localStorage.getItem("presencaId") || "";
  const meuNome = () => (localStorage.getItem("pokemonPlayerName") || "").trim();
  const DIA_MS = 86400000, SEMANA_MS = 7 * DIA_MS, TOP = 50, BUSCAR = 150;

  // Hora SEGURA: vem do servidor do Firebase (.info/serverTimeOffset), não do relógio do aparelho.
  let offset = 0, conectado = false, sincronizado = false;
  onValue(ref(db, ".info/serverTimeOffset"), (s) => { offset = Number(s.val()) || 0; });
  const agora = () => Date.now() + offset;
  window.hunterRankAgora = agora;

  // Semana do Hunter: de domingo 23:59 a domingo 23:59 (horário de Brasília, UTC-3 fixo, sem horário de verão).
  // A semana 0 começou no domingo 01/11/2026 às 23:59. Número da semana = quantas semanas se passaram desde então.
  const INICIO_SEMANA_0 = Date.UTC(2026, 10, 2, 2, 59, 0);
  const semanaDe = (t) => Math.floor((t - INICIO_SEMANA_0) / SEMANA_MS);
  const fimDaSemana = (n) => INICIO_SEMANA_0 + (n + 1) * SEMANA_MS;
  window.hunterRankSemana = () => (sincronizado ? semanaDe(agora()) : null); // null = ainda sem hora do servidor
  window.hunterRankFimSemana = fimDaSemana;
  const caminhoSemana = (n) => `poknet/hunterSemanal/${n}`;

  onValue(ref(db, ".info/connected"), (s) => {
    conectado = !!s.val();
    if (!conectado) return;
    if (!sincronizado) setTimeout(() => { sincronizado = true; window.hunter?.rankAjustarSemana?.(); publicar(true); window.hunterRankPrimeiro?.().catch(() => {}); }, 1500);
    else { publicar(true); setTimeout(() => window.hunterRankPrimeiro?.().catch(() => {}), 2500); }
  });

  let ultimaPub = "";
  function publicar(forcar) {
    const id = meuId(); if (!id || !conectado || !sincronizado) return;
    const d = window.hunter?.rankDados?.(); if (!d || d.semana == null || (!d.base && !d.ultima)) return;
    if (d.semana !== semanaDe(agora())) return; // semana já encerrada: o hunter.js zera e publica na semana nova
    const nome = meuNome() || "(sem nome)";
    const chave = `${d.semana}|${d.base}|${d.ultima}|${nome}`;
    if (!forcar && chave === ultimaPub) return;
    ultimaPub = chave;
    update(ref(db, `${caminhoSemana(d.semana)}/${id}`), { pontos: d.base, ultima: d.ultima, nome })
      .catch((e) => { ultimaPub = ""; console.warn("hunter-rank: não foi possível publicar (confira as regras do Firebase para poknet/hunterSemanal):", e && e.message); });
  }
  window.hunterRankPublicar = publicar;
  setInterval(() => publicar(false), 30000);

  function efetivo(base, ultima, t) {
    base = Number(base) || 0; ultima = Number(ultima) || 0;
    const R = window.hunter?.config?.rank || { diasSemPerder: 2, perdaPorDia: 3 };
    const dias = ultima ? Math.floor((t - ultima) / DIA_MS) : 0;
    const n = dias >= R.diasSemPerder ? dias - R.diasSemPerder + 1 : 0;
    const perda = R.perdaPorDia * n * (n + 1) / 2; // cada dia perde 3 a mais que o anterior: -3, -6, -9...
    return { pts: Math.max(0, base - perda), perda: Math.min(base, perda), dias };
  }

  // Está em 1º lugar? (usado pelo hunter.js para dobrar as recompensas)
  async function souPrimeiro() {
    const id = meuId();
    const d = window.hunter?.rankDados?.();
    if (!id || !d) return !!window.hunterEhPrimeiro;
    const t = agora(), eu = efetivo(d.base, d.ultima, t);
    const sem = window.hunterRankSemana();
    if (sem === null) return !!window.hunterEhPrimeiro;
    let melhor = null, ok = false;
    const ler = (snap) => snap.forEach((c) => {
      const h = c.val();
      if (c.key === id || !h || !(Number(h.pontos) > 0)) return;
      const e = efetivo(h.pontos, h.ultima, t);
      if (e.pts <= 0) return;
      const ult = Number(h.ultima) || 0;
      if (!melhor || e.pts > melhor.pts || (e.pts === melhor.pts && ult > melhor.ultima)) melhor = { pts: e.pts, ultima: ult };
    });
    try { ler(await get(query(ref(db, caminhoSemana(sem)), orderByChild("pontos"), limitToLast(BUSCAR)))); ok = true; }
    catch (_) { melhor = null; }
    if (!ok) return !!window.hunterEhPrimeiro; // sem conexão: mantém o último valor conhecido
    const primeiro = eu.pts > 0 && (!melhor || eu.pts > melhor.pts || (eu.pts === melhor.pts && d.ultima > melhor.ultima));
    window.hunterEhPrimeiro = primeiro;
    window.hunterPrimeiroEm = Date.now();
    return primeiro;
  }
  window.hunterRankPrimeiro = souPrimeiro;

  // Vencedor de uma semana ENCERRADA: pontos efetivos no instante em que a semana acabou. null = ninguém pontuou.
  async function vencedorDaSemana(sem) {
    const t = fimDaSemana(sem);
    const snap = await get(query(ref(db, caminhoSemana(sem)), orderByChild("pontos"), limitToLast(BUSCAR)));
    let melhor = null;
    snap.forEach((c) => {
      const h = c.val();
      if (!h || !(Number(h.pontos) > 0)) return;
      const e = efetivo(h.pontos, h.ultima, t);
      if (e.pts <= 0) return;
      const ult = Number(h.ultima) || 0;
      if (!melhor || e.pts > melhor.pts || (e.pts === melhor.pts && ult > melhor.ultima)) melhor = { id: c.key, nome: h.nome || "(sem nome)", pts: e.pts, ultima: ult };
    });
    return melhor;
  }
  window.hunterRankVencedor = vencedorDaSemana;
  setInterval(() => { if (conectado) souPrimeiro().catch(() => {}); }, 10 * 60000);

  const painel = document.createElement("section");
  painel.id = "hunterRankPanel";
  painel.className = "item-inventory daily-panel hunter-panel";
  painel.innerHTML = `<button id="closeHunterRank" type="button">×</button><h2>RANK HUNTER</h2><div id="hunterRankBody"></div>`;
  document.body.appendChild(painel);
  const corpo = $("hunterRankBody");

  function fechar() {
    painel.classList.remove("open");
    $("hunterPanel")?.classList.add("open");
  }
  $("closeHunterRank").addEventListener("click", fechar);

  const medalha = (i) => (i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : String(i + 1));
  const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

  function topoMeu(t) {
    const d = window.hunter?.rankDados?.() || { base: 0, ultima: 0 };
    const e = efetivo(d.base, d.ultima, t);
    let nota = `<span class="ok">Faça uma caçada para começar a pontuar.</span>`;
    if (d.ultima) {
      if (e.perda > 0) nota = `<span class="aviso">⚠️ ${plural(e.dias, "dia", "dias")} sem caçar: você perdeu ${e.perda} pts. Caçe hoje para parar de cair!</span>`;
      else {
        const faltam = Math.max(0, d.ultima + 2 * DIA_MS - t);
        const h = Math.floor(faltam / 3600000), m = Math.floor(faltam % 3600000 / 60000);
        nota = `<span class="ok">Cace em até ${h}h${String(m).padStart(2, "0")} para não perder pontos.</span>`;
      }
    }
    return { e, html: `<div class="hrank-meu">Suas caçadas: <b>${e.pts}</b>${nota}</div>` };
  }

  async function abrir() {
    $("hunterPanel")?.classList.remove("open");
    painel.classList.add("open");
    corpo.innerHTML = `<p class="hrank-vazio">Carregando ranking...</p>`;
    window.hunter?.rankAjustarSemana?.();
    const sem = window.hunterRankSemana();
    if (sem === null) { corpo.innerHTML = `<p class="hrank-vazio">Sincronizando o horário com o servidor... feche e abra o ranking de novo em instantes.</p>`; return; }
    publicar(true);
    const t = agora();
    const falta = Math.max(0, fimDaSemana(sem) - t);
    const dd = Math.floor(falta / DIA_MS), hh = Math.floor(falta % DIA_MS / 3600000), mm = Math.floor(falta % 3600000 / 60000);
    const reinicio = `<div class="hrank-info hrank-semana">📅 <b>Ranking semanal:</b> reinicia em <b>${dd}d ${String(hh).padStart(2, "0")}h ${String(mm).padStart(2, "0")}m</b> (domingo 23:59, horário de Brasília).<br>🏆 O <b>1º lugar</b> da semana ganha <b>15 Pokémon (raro/lendário/mítico) para escolher 5</b> + <b>15 itens</b>.</div><div id="hrankSemanal"></div>`;
    const meu = topoMeu(t);
    const info = `<div class="hrank-info">Caçada <b>Fácil (normal) 1–3</b> · <b>Média (shiny) 6–10</b> · <b>Difícil (mega) 12–16</b> pontos, conforme as estrelas (raridade).<br>2 dias sem caçar: <b>-3 pts</b>, depois <b>-6</b>, <b>-9</b>, <b>-12</b>... a cada dia seguinte.<br>👑 O <b>1º lugar</b> do ranking ganha as recompensas das caçadas em <b>2x</b>.</div>`;
    let linhas = [];
    let falhou = false;
    const ler = (snap) => snap.forEach((c) => {
      const h = c.val();
      if (!h || !(Number(h.pontos) > 0)) return;
      const e = efetivo(h.pontos, h.ultima, t);
      if (e.pts <= 0) return;
      linhas.push({ id: c.key, nome: h.nome || "(sem nome)", pts: e.pts, perda: e.perda, dias: e.dias, ultima: Number(h.ultima) || 0 });
    });
    try {
      ler(await get(query(ref(db, caminhoSemana(sem)), orderByChild("pontos"), limitToLast(BUSCAR))));
    } catch (e1) {
      console.warn("hunter-rank: não foi possível ler o ranking da semana:", e1 && e1.message);
      falhou = true;
    }
    const id = meuId();
    linhas = linhas.filter((l) => l.id !== id);
    linhas.push({ id, nome: meuNome() || "(sem nome)", pts: meu.e.pts, perda: meu.e.perda, dias: meu.e.dias, ultima: window.hunter.rankDados().ultima });
    linhas.sort((a, b) => b.pts - a.pts || b.ultima - a.ultima);
    const minha = linhas.findIndex((l) => l.id === id);
    window.hunterEhPrimeiro = minha === 0 && linhas[0].pts > 0; window.hunterPrimeiroEm = Date.now();
    const posTxt = `<span class="ok">Sua posição: <b>#${minha + 1}</b> de ${linhas.length}${minha === 0 && linhas[0].pts > 0 ? " · 👑 recompensas em 2x!" : ""}</span>`;
    const linha = (l, i) => `<div class="hrank-linha${i < 3 && l.pts > 0 ? " top" + (i + 1) : ""}${l.id === id ? " eu" : ""}"><span class="hrank-pos">${i + 1} :</span><span class="hrank-nome">${esc(l.nome)}${l.id === id ? " (você)" : ""}${l.perda > 0 ? `<small>⚠️ ${plural(l.dias, "dia", "dias")} sem caçar · -${l.perda}</small>` : ""}</span><span class="hrank-pts">| caçadas (${l.pts})</span></div>`;
    let lista = linhas.slice(0, TOP).map(linha).join("");
    if (minha >= TOP) lista += `<div class="hrank-sep">⋮</div>` + linha(linhas[minha], minha);
    const aviso = falhou ? `<p class="hrank-vazio">Não foi possível carregar os outros jogadores agora (só você aparece).</p>` : "";
    corpo.innerHTML = reinicio + info + meu.html.replace("</div>", posTxt + "</div>") + aviso + `<div class="hrank-lista">${lista}</div>`;
    try { window.hunterSemanalRenderizar?.(document.getElementById("hrankSemanal")); } catch (_) {}
  }
  window.hunterRankAbrir = abrir;
}
