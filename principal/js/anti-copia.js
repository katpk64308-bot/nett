(() => {
  const editavel = (el) => !!(el && el.closest && el.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']"));
  const alvo = (e) => (e.target && e.target.nodeType === 3 ? e.target.parentElement : e.target);
  const bloquear = (e) => { if (!editavel(alvo(e))) e.preventDefault(); };

  document.addEventListener("contextmenu", bloquear, true);
  document.addEventListener("selectstart", bloquear, true);
  document.addEventListener("copy", bloquear, true);
  document.addEventListener("cut", bloquear, true);
  document.addEventListener("dragstart", (e) => e.preventDefault(), true);

  document.addEventListener("selectionchange", () => {
    const sel = window.getSelection && window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return;
    const ativo = document.activeElement;
    if (editavel(ativo)) return;
    sel.removeAllRanges();
  });

  document.addEventListener("keydown", (e) => {
    if (!(e.ctrlKey || e.metaKey) || editavel(alvo(e))) return;
    const k = (e.key || "").toLowerCase();
    if (k === "c" || k === "x" || k === "a") e.preventDefault();
  }, true);
})();
