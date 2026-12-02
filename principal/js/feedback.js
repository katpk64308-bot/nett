import "./conta-gate.js?v=conta2";
import { getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, push, set, remove, onValue, query, limitToLast } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

if (getApps().length) {
  const db = getDatabase(getApp());
  const $ = (id) => document.getElementById(id);

  const MIN_CHARS = 10;
  const MAX_CHARS = 1500;
  const ESPERA_MS = 60000;
  const MAX_SUGESTOES = 200;

  const meuId = () => localStorage.getItem("presencaId") || "";
  const meuNome = () => (localStorage.getItem("pokemonPlayerName") || "").trim();
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let offset = 0;
  onValue(ref(db, ".info/serverTimeOffset"), (s) => { offset = Number(s.val()) || 0; });
  const agora = () => Date.now() + offset;

  const PALAVROES_PT = [
    "porra", "caralho", "karalho", "puta", "puto", "putaria", "putinha", "merda", "bosta", "foda", "foder", "fodase", "foda-se", "fodido", "fodida",
    "fdp", "filho da puta", "filha da puta", "pqp", "puta que pariu", "vsf", "vtnc", "tnc", "krl", "vai tomar no cu", "tomar no cu", "vai se foder",
    "buceta", "boceta", "xoxota", "xereca", "ppk", "piroca", "punheta", "siririca", "cu", "cuzao", "arrombado", "arrombada", "babaca", "escroto",
    "cacete", "viado", "viadinho", "bicha", "sapatao", "corno", "corna", "desgraca", "desgracado", "vagabundo", "vagabunda", "prostituta", "meretriz",
    "retardado", "retardada", "mongoloide", "crioulo", "macaco fedido", "nazista", "estuprador", "estupro", "cuceta", "otario", "otaria", "imbecil", "cretino", "lazarento"
  ];
  const PALAVROES_EN_RESERVA = ["fuck", "fucking", "shit", "bitch", "asshole", "bastard", "dick", "pussy", "cunt", "slut", "whore", "nigger", "nigga", "faggot", "retard", "cock", "motherfucker"];

  const semAcento = (t) => String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const juntar = (t) => t.replace(/(.)\1+/g, "$1");
  const monta = (lista, plural) => new RegExp("(?:^|[^a-z])(?:" + lista.map((w) => juntar(semAcento(w)).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")" + (plural ? "s?" : "") + "(?![a-z])");
  const RX_PT = monta(PALAVROES_PT, true);
  const RX_EN = monta(PALAVROES_EN_RESERVA, true);

  let filtroLib = null;
  import("https://cdn.jsdelivr.net/npm/bad-words@3.0.4/+esm").then((m) => {
    const F = m?.Filter || m?.default?.Filter || m?.default;
    if (typeof F === "function") { filtroLib = new F(); filtroLib.addWords(...PALAVROES_PT.map(semAcento)); }
  }).catch(() => {  });

  const leet = (t) => semAcento(t).replace(/[@4]/g, "a").replace(/3/g, "e").replace(/[1!|]/g, "i").replace(/0/g, "o").replace(/[$5]/g, "s").replace(/7/g, "t");
  const colar = (t) => t.replace(/\b(?:[a-z][\s.\-_*]+){2,}[a-z]\b/g, (m) => m.replace(/[\s.\-_*]+/g, ""));

  function temPalavrao(texto) {
    const variantes = new Set([semAcento(texto), leet(texto)]);
    [...variantes].forEach((v) => variantes.add(colar(v)));
    for (const v of variantes) {
      try { if (filtroLib && filtroLib.isProfane(v)) return true; } catch (_) {}
      if (RX_PT.test(juntar(v))) return true;
      if (RX_EN.test(v)) return true;
    }
    return false;
  }

  function aparelho() {
    const ua = navigator.userAgent || "";
    const so = /Android/.test(ua) ? "Android" : /iPhone|iPad|iPod/.test(ua) ? "iOS" : /Windows/.test(ua) ? "Windows" : /Mac/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "?";
    let nav = "?";
    for (const [k, nome] of [["Edg", "Edge"], ["OPR", "Opera"], ["Firefox", "Firefox"], ["Chrome", "Chrome"], ["Safari", "Safari"]]) {
      const m = new RegExp(k + "/(\\d+)").exec(ua);
      if (m) { nav = nome + " " + m[1]; break; }
    }
    return `${so} · ${nav} · ${innerWidth}x${innerHeight}`;
  }
  const quando = (t) => {
    const m = Math.round((agora() - (Number(t) || 0)) / 60000);
    return m < 1 ? "agora" : m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.round(m / 60)} h` : `há ${Math.round(m / 1440)} d`;
  };

  async function enviar(tipo, bruto) {
    const nome = meuNome(), id = meuId();
    if (!nome) return { erro: "Crie seu nome de jogador primeiro (botão DUELO ou MULTIPLAYER no menu)." };
    if (!id) return { erro: "Não consegui identificar este aparelho. Recarregue o jogo e tente de novo." };
    const texto = String(bruto || "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
    if (texto.length < MIN_CHARS) return { erro: `Escreva pelo menos ${MIN_CHARS} letras para a gente entender.` };
    if (texto.length > MAX_CHARS) return { erro: `Passou de ${MAX_CHARS} letras. Resuma um pouco.` };
    const chaveEspera = "fbUltimoEnvio_" + tipo;
    const falta = ESPERA_MS - (Date.now() - (Number(localStorage.getItem(chaveEspera)) || 0));
    if (falta > 0) return { erro: `Aguarde ${Math.ceil(falta / 1000)} s para enviar outra.` };
    if (temPalavrao(texto)) return { erro: "Sua mensagem tem palavras impróprias. Reescreva sem palavrões e envie de novo." };
    const novo = push(ref(db, "poknet/" + (tipo === "bug" ? "bugs" : "sugestoes")));
    const dado = { jogador: nome, jid: id, texto, em: agora() };
    if (tipo === "bug") dado.aparelho = aparelho();
    try { await set(novo, dado); } catch (_) { return { erro: "Não foi possível enviar agora. Verifique a internet e tente de novo." }; }
    localStorage.setItem(chaveEspera, String(Date.now()));
    return { ok: true };
  }

  function formulario(alvo, tipo, dica, rotuloBotao, aoEnviar) {
    alvo.innerHTML = `
      <div class="fb-box">
        <p class="fb-dica">${dica}</p>
        <textarea class="fb-text" maxlength="${MAX_CHARS}" rows="5" placeholder="Escreva aqui..."></textarea>
        <div class="fb-linha"><span class="fb-cont">0/${MAX_CHARS}</span><button type="button" class="fb-send">${rotuloBotao}</button></div>
        <p class="fb-msg" role="status"></p>
      </div>`;
    const ta = alvo.querySelector(".fb-text"), cont = alvo.querySelector(".fb-cont"), msg = alvo.querySelector(".fb-msg"), bt = alvo.querySelector(".fb-send");
    ta.addEventListener("input", () => { cont.textContent = `${ta.value.length}/${MAX_CHARS}`; });
    bt.addEventListener("click", async () => {
      bt.disabled = true; msg.className = "fb-msg"; msg.textContent = "Enviando...";
      const r = await enviar(tipo, ta.value);
      bt.disabled = false;
      if (r.erro) { msg.className = "fb-msg erro"; msg.textContent = r.erro; return; }
      ta.value = ""; cont.textContent = `0/${MAX_CHARS}`;
      msg.className = "fb-msg ok"; msg.textContent = tipo === "bug" ? "✅ Bug reportado! Obrigado por ajudar." : "✅ Sugestão enviada! Obrigado!";
      aoEnviar?.();
    });
  }

  function abrir(painel) {
    ["exitMenu", "extrasMenu"].forEach((id) => $(id)?.classList.remove("open"));
    painel.classList.add("open");
  }

  const painelBug = $("bugPanel"), corpoBug = $("bugBody");
  if (painelBug && corpoBug) {
    $("bugButton")?.addEventListener("click", () => {
      abrir(painelBug);
      formulario(corpoBug, "bug", "Encontrou algo errado? Conte o que aconteceu, onde estava e o que você fez. Quanto mais detalhes, mais fácil de arrumar. O aparelho e o tamanho da tela vão junto automaticamente.", "ENVIAR RELATO");
    });
    $("closeBug")?.addEventListener("click", () => { painelBug.classList.remove("open"); $("extrasMenu")?.classList.add("open"); });
  }

  const painelSug = $("sugPanel"), corpoSug = $("sugBody");
  if (painelSug && corpoSug) {
    let sugs = {}, offSug = null, lista = null;

    function desenharLista() {
      if (!lista) return;
      const meu = meuId();
      const itens = Object.entries(sugs).filter(([, s]) => s && s.texto)
        .map(([k, s]) => ({ k, ...s, n: Object.keys(s.votos || {}).length }))
        .sort((a, b) => b.n - a.n || (Number(b.em) || 0) - (Number(a.em) || 0));
      if (!itens.length) { lista.innerHTML = `<p class="fb-vazio">Ainda não há sugestões. Seja o primeiro!</p>`; return; }
      lista.innerHTML = itens.map((s, i) => {
        const minha = s.jid === meu, votei = !!(s.votos && s.votos[meu]);
        return `<article class="fb-item">
          <div class="fb-topo"><b>${esc(s.jogador || "?")}${minha ? " <small>(você)</small>" : ""}</b><span>${quando(s.em)}</span></div>
          <p>${esc(s.texto)}</p>
          <div class="fb-acoes">
            <button type="button" class="fb-star${votei ? " on" : ""}" data-star="${esc(s.k)}" ${minha ? "disabled title=\"Você não pode dar estrela na sua própria sugestão\"" : ""}>🌟 ${s.n}</button>
            ${minha ? `<button type="button" class="fb-del" data-del="${esc(s.k)}">🗑️ APAGAR</button>` : ""}
            ${i === 0 && s.n > 0 ? `<span class="fb-top">MAIS VOTADA</span>` : ""}
          </div>
        </article>`;
      }).join("");
    }

    function pararSug() { if (offSug) { offSug(); offSug = null; } }

    $("sugButton")?.addEventListener("click", () => {
      abrir(painelSug);
      corpoSug.innerHTML = `<div id="sugForm"></div><h3 class="fb-h3">SUGESTÕES DOS JOGADORES</h3><p class="fb-dica">Toque na 🌟 para apoiar uma ideia. As mais estreladas ficam no topo.</p><div id="sugLista"><p class="fb-vazio">Carregando...</p></div>`;
      formulario($("sugForm"), "sugestao", "Tem uma ideia para melhorar o jogo? Conte aqui!", "ENVIAR SUGESTÃO");
      lista = $("sugLista");
      lista.addEventListener("click", (e) => {
        const star = e.target.closest("[data-star]"), del = e.target.closest("[data-del]");
        const id = meuId(); if (!id) return;
        if (star && !star.disabled) {
          const k = star.dataset.star, r = ref(db, `poknet/sugestoes/${k}/votos/${id}`);
          const votei = !!(sugs[k]?.votos && sugs[k].votos[id]);
          (votei ? remove(r) : set(r, true)).catch(() => {});
        } else if (del) {
          const k = del.dataset.del;
          if (sugs[k]?.jid === id && confirm("Apagar a sua sugestão?")) remove(ref(db, "poknet/sugestoes/" + k)).catch(() => {});
        }
      });
      pararSug();
      offSug = onValue(query(ref(db, "poknet/sugestoes"), limitToLast(MAX_SUGESTOES)), (s) => { sugs = s.val() || {}; desenharLista(); },
        () => { if (lista) lista.innerHTML = `<p class="fb-vazio">Não foi possível carregar as sugestões agora.</p>`; });
    });
    $("closeSug")?.addEventListener("click", () => { pararSug(); lista = null; painelSug.classList.remove("open"); $("extrasMenu")?.classList.add("open"); });
  }
}
