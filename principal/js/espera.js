import "./conta-gate.js?v=conta2";
import { getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, onValue } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const IDADE_MAX_MS = 30 * 60000;

window.esperaListar = function (tipo, cb) {
  if (!getApps().length) { cb(null); return () => {}; }
  const off = onValue(ref(getDatabase(getApp()), "rooms"), (snap) => {
    const lista = [];
    Object.entries(snap.val() || {}).forEach(([sala, d]) => {
      if (sala.startsWith("duelo_")) return;
      const ehRaid = sala.startsWith("raid_");
      if ((tipo === "raid") !== ehRaid) return;
      const jogadores = Object.values(d?.players || {});
      if (jogadores.length !== 1) return;
      if (ehRaid ? d.raid : d.match) return;
      const j = jogadores[0];
      const desde = Number(j.joinedAt) || 0;
      if (desde && Date.now() - desde > IDADE_MAX_MS) return;
      lista.push({ sala, porta: ehRaid ? sala.slice(5) : sala, nome: String(j.name || "Jogador").slice(0, 18), desde });
    });
    lista.sort((a, b) => b.desde - a.desde);
    cb(lista);
  }, (e) => { console.error("[espera] erro ao listar salas:", e); window.__esperaErro = e; cb(null); });
  return off;
};

window.esperaRender = function (el, lista, aoEntrar) {
  el.innerHTML = "";
  const aviso = (t) => { const d = document.createElement("div"); d.className = "espera-vazio"; d.textContent = t; el.appendChild(d); };
  if (lista === null) {
    const cod = window.__esperaErro && (window.__esperaErro.code || window.__esperaErro.message);
    if (/permission/i.test(cod || "")) return aviso("Sem permissão para listar as salas (as regras do Firebase bloqueiam a leitura de \"rooms\").");
    return aviso(`Não foi possível listar as salas agora${cod ? ` (${cod})` : ""}. Tente de novo em instantes.`);
  }
  if (!lista.length) return aviso("Nenhum jogador esperando no momento.");
  lista.forEach((it) => {
    const row = document.createElement("div"); row.className = "espera-item";
    const info = document.createElement("span");
    const b = document.createElement("b"); b.textContent = it.nome;
    const s = document.createElement("small");
    const min = it.desde ? Math.max(0, Math.floor((Date.now() - it.desde) / 60000)) : null;
    s.textContent = `${it.porta.length ? (it.sala.startsWith("raid_") ? "Porta " : "Sala ") + it.porta : ""}${min !== null ? ` · há ${min} min` : ""}`;
    info.append(b, s);
    const btn = document.createElement("button"); btn.type = "button"; btn.textContent = "ENTRAR";
    btn.onclick = () => aoEntrar(it);
    row.append(info, btn);
    el.appendChild(row);
  });
};
