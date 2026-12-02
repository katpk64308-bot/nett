/* Ajustes de desempenho (celular). Para desligar: apague a linha de mobile-perf.js no Jogar.html. */
(function () {
  const root = document.documentElement;
  const sync = () => root.classList.toggle("aba-oculta", document.hidden);
  document.addEventListener("visibilitychange", sync);
  sync();
})();
