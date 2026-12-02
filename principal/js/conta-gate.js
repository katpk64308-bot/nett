import { auth } from "./firebase-app.js?v=conta1";

const pronto = () => {
  try {
    const u = auth.currentUser;
    return !!u && localStorage.getItem("contaUid") === u.uid && !!(localStorage.getItem("pokemonPlayerName") || "").trim();
  } catch (_) { return false; }
};

// Se o login ainda não foi confirmado quando a página carrega (internet lenta, sessão voltando),
// espera ficar pronto em vez de travar para sempre (assim botões como TROCAR não somem do menu).
if (!pronto()) await new Promise((ok) => { const t = setInterval(() => { if (pronto()) { clearInterval(t); ok(); } }, 500); });
try { localStorage.setItem("presencaId", auth.currentUser.uid); } catch (_) {}
