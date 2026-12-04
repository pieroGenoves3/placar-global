/**
 * Utilitários compartilhados pelos placares.
 */
(function () {
  "use strict";

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  /**
   * Reordenar itens de uma lista segurando o dedo e arrastando (como no iPhone).
   * - itemSelector: seletor das linhas arrastáveis
   * - ignore:       seletor de elementos que não iniciam o arraste (botões, campos)
   * - canStart():   retorna false para bloquear (ex.: menos de 2 itens)
   * - onDrop(from, to): chamado ao soltar em outra posição
   * - onCancel():   chamado ao soltar na mesma posição depois de arrastar
   * Classes aplicadas: "pressing"/"dragging" na linha e "sorting" na lista.
   * A linha precisa de `touch-action: none` no CSS para funcionar no toque.
   */
  function enableLongPressSort(listEl, opts) {
    const {
      itemSelector,
      ignore = "button, input",
      delay = 350,
      canStart = () => true,
      onDrop = () => {},
      onCancel = () => {},
    } = opts;
    let press = null;

    listEl.addEventListener("pointerdown", (e) => {
      const row = e.target.closest(itemSelector);
      if (!row || e.target.closest(ignore) || e.button > 0 || !canStart()) return;
      press = { row, id: e.pointerId, startY: e.clientY, startX: e.clientX, dragging: false };
      press.timer = setTimeout(startDrag, delay);
      row.classList.add("pressing");
    });

    function startDrag() {
      if (!press) return;
      const rows = [...listEl.querySelectorAll(itemSelector)];
      const rects = rows.map((r) => r.getBoundingClientRect());
      const from = rows.indexOf(press.row);
      const slot = rows.length > 1 ? rects[1].top - rects[0].top : rects[0].height;
      Object.assign(press, { dragging: true, rows, rects, from, to: from, slot });
      try { press.row.setPointerCapture(press.id); } catch (err) { /* ok */ }
      press.row.classList.remove("pressing");
      press.row.classList.add("dragging");
      listEl.classList.add("sorting");
      if (navigator.vibrate) navigator.vibrate(15);
    }

    listEl.addEventListener("pointermove", (e) => {
      if (!press || e.pointerId !== press.id) return;
      if (!press.dragging) {
        // Mexeu o dedo antes do tempo: não é um "segurar"
        if (Math.hypot(e.clientX - press.startX, e.clientY - press.startY) > 10) cancel();
        return;
      }
      e.preventDefault();
      const { rows, rects, from, slot } = press;
      const minDy = rects[0].top - rects[from].top;
      const maxDy = rects[rects.length - 1].top - rects[from].top;
      const dy = Math.max(minDy, Math.min(maxDy, e.clientY - press.startY));
      press.row.style.transform = `translateY(${dy}px) scale(1.02)`;

      const center = rects[from].top + rects[from].height / 2 + dy;
      let to = 0;
      rects.forEach((r, i) => { if (i !== from && r.top + r.height / 2 < center) to++; });
      press.to = to;

      rows.forEach((r, i) => {
        if (i === from) return;
        let shift = 0;
        if (from < to && i > from && i <= to) shift = -slot;
        if (from > to && i >= to && i < from) shift = slot;
        r.style.transform = shift ? `translateY(${shift}px)` : "";
      });
    });

    function end(e) {
      if (!press || (e && e.pointerId !== press.id)) return;
      const { dragging, from, to } = press;
      cancel();
      if (dragging && from !== to) onDrop(from, to);
      else if (dragging) onCancel();
    }

    function cancel() {
      if (!press) return;
      clearTimeout(press.timer);
      press.row.classList.remove("pressing", "dragging");
      listEl.classList.remove("sorting");
      (press.rows || []).forEach((r) => { r.style.transform = ""; });
      press = null;
    }

    listEl.addEventListener("pointerup", end);
    listEl.addEventListener("pointercancel", end);
    listEl.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  /**
   * Botão que pede um segundo toque para confirmar (substitui o confirm() nativo,
   * que é bloqueado em alguns navegadores e no app da tela inicial do iPhone).
   */
  function confirmButton(btn, { confirmLabel = "Toque p/ confirmar", canStart = () => true, onConfirm }) {
    const label = btn.textContent;
    let timer = null;
    const disarm = () => {
      clearTimeout(timer);
      timer = null;
      btn.textContent = label;
      btn.classList.remove("danger");
    };
    btn.addEventListener("click", () => {
      if (!canStart()) return;
      if (!timer) {
        btn.textContent = confirmLabel;
        btn.classList.add("danger");
        timer = setTimeout(disarm, 3000);
        return;
      }
      disarm();
      onConfirm();
    });
  }

  window.PlacarUI = { escapeHtml, uid, enableLongPressSort, confirmButton };
})();
