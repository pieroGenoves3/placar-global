/**
 * Placar de "Fofinha" (versão sem palavrão do jogo de cartas "Fodinha").
 *
 * Regras resumidas:
 * - Sempre com o baralho "sujo" do truco: 40 cartas, incluindo 4, 5, 6 e 7
 *   (sem 8, 9, 10 e coringas). A carta virada (vira) define a manilha.
 * - A cada rodada cada jogador aposta quantas vazas vai fazer.
 *   Quem dá as cartas aposta por último e não pode "fechar" a soma
 *   das apostas no número de cartas da rodada.
 * - Rodada de 1 carta: cada um põe a carta na testa sem ver a própria.
 * - Ao fim da rodada, cada jogador perde uma vida (ganha uma letra) por vaza
 *   de diferença entre o que apostou e o que fez.
 * - Quem completa a palavra FOFINHA está fora. O último que sobrar vence.
 */
(function () {
  "use strict";

  const WORD = "FOFINHA";
  const MAX = WORD.length;
  const DECK = 40;          // baralho sujo do truco: A, 2, 3, 4, 5, 6, 7, Q, J, K × 4 naipes
  const MAX_PLAYERS = 10;
  const STORAGE_KEY = "placar:fofinha";
  const LONG_PRESS_MS = 350;

  const escapeHtml = (text) =>
    String(text).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));

  const newState = (players = []) => ({
    players: players.map((p) => ({ ...p, pts: 0 })),
    round: 1,
    cards: 1,
    dir: 1,          // 1 = subindo, -1 = descendo
    dealerId: players[0] ? players[0].id : null,
  });

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && Array.isArray(saved.players)) return saved;
    } catch (e) { /* estado inválido: começa do zero */ }
    return newState();
  }

  window.SCOREBOARDS = window.SCOREBOARDS || {};
  window.SCOREBOARDS.fofinha = function render(root) {
    let state = load();
    let history = [];
    let editing = false;

    const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    const alive = () => state.players.filter((p) => p.pts < MAX);
    // Cada jogador recebe N cartas e uma fica de fora como vira
    const maxCards = () => Math.max(1, Math.floor((DECK - 1) / Math.max(1, alive().length)));

    /** Aplica uma alteração guardando o estado anterior para o "Desfazer". */
    function commit(mutator) {
      history.push(JSON.stringify(state));
      if (history.length > 100) history.shift();
      mutator(state);
      fixRound();
      save();
      draw();
    }

    /** Mantém cartas e quem dá coerentes quando jogadores entram ou saem. */
    function fixRound() {
      state.cards = Math.min(state.cards, maxCards());
      const living = alive();
      if (!living.some((p) => p.id === state.dealerId)) {
        state.dealerId = nextAliveAfter(state.dealerId) || (living[0] && living[0].id) || null;
      }
    }

    function nextAliveAfter(id) {
      const list = state.players;
      const start = list.findIndex((p) => p.id === id);
      for (let i = 1; i <= list.length; i++) {
        const p = list[(start + i + list.length) % list.length];
        if (p && p.pts < MAX) return p.id;
      }
      return null;
    }

    function nextRound(s) {
      const max = maxCards();
      let next = s.cards + s.dir;
      if (next > max) { s.dir = -1; next = Math.max(1, s.cards - 1); }
      if (next < 1) { s.dir = 1; next = Math.min(max, 2); }
      s.cards = next;
      s.round += 1;
      s.dealerId = nextAliveAfter(s.dealerId);
    }

    /* ---------- Estrutura fixa ---------- */

    root.innerHTML = `
      <div class="ff">
        <div class="ff-round" id="ff-round"></div>
        <ul class="ff-list" id="ff-list" aria-label="Jogadores"></ul>
        <form class="ff-add" id="ff-add" autocomplete="off">
          <input id="ff-name" type="text" maxlength="20" placeholder="Nome do jogador"
                 enterkeyhint="done" autocapitalize="words" spellcheck="false" aria-label="Nome do jogador" />
          <button type="submit" class="btn primary">Adicionar</button>
        </form>
        <div class="ff-tools">
          <button type="button" class="btn ghost" id="ff-undo">↩︎ Desfazer</button>
          <button type="button" class="btn ghost" id="ff-edit">Editar</button>
          <button type="button" class="btn ghost" id="ff-reset">Nova partida</button>
        </div>
      </div>`;

    const roundEl = root.querySelector("#ff-round");
    const listEl = root.querySelector("#ff-list");
    const form = root.querySelector("#ff-add");
    const input = root.querySelector("#ff-name");
    const undoBtn = root.querySelector("#ff-undo");
    const editBtn = root.querySelector("#ff-edit");
    const resetBtn = root.querySelector("#ff-reset");

    /* ---------- Renderização ---------- */

    function draw() {
      const living = alive();
      const dealer = state.players.find((p) => p.id === state.dealerId);
      const winner = state.players.length >= 2 && living.length === 1 ? living[0] : null;

      if (winner) {
        roundEl.innerHTML = `
          <div class="ff-round-info winner">🏆 <strong>${escapeHtml(winner.name)}</strong> venceu!</div>
          <button type="button" class="btn primary" data-action="reset">Jogar de novo</button>`;
      } else if (living.length < 2) {
        roundEl.innerHTML = `
          <div class="ff-round-info"><strong>Adicione pelo menos 2 jogadores</strong>
          <span>Baralho sujo (40 cartas, com 4, 5, 6 e 7). Cada vaza errada vira uma letra de ${WORD}.</span></div>`;
      } else {
        const testa = state.cards === 1 ? " · carta na testa 🤔" : "";
        roundEl.innerHTML = `
          <div class="ff-round-info">
            <div><strong>Rodada ${state.round} · ${state.cards} carta${state.cards > 1 ? "s" : ""}</strong>${testa}</div>
            <span>Dá as cartas: <b>${escapeHtml(dealer ? dealer.name : "-")}</b> · não pode fechar ${state.cards}</span>
          </div>
          <button type="button" class="btn primary" data-action="next">Próxima ›</button>`;
      }

      if (!state.players.length) {
        listEl.innerHTML = `<li class="ff-empty">Adicione os jogadores abaixo 👇</li>`;
      } else {
        listEl.innerHTML = state.players.map((p) => rowTemplate(p, p.id === state.dealerId && !winner)).join("");
      }

      listEl.classList.toggle("editing", editing);
      editBtn.textContent = editing ? "Concluir" : "Editar";
      editBtn.classList.toggle("active", editing);
      undoBtn.disabled = history.length === 0;
      const full = state.players.length >= MAX_PLAYERS;
      input.disabled = full;
      input.placeholder = full ? `Máximo de ${MAX_PLAYERS} jogadores` : "Nome do jogador";
    }

    function rowTemplate(p, isDealer) {
      const out = p.pts >= MAX;
      const letters = WORD.split("").map((ch, i) =>
        `<b class="${i < p.pts ? "on" : ""}" style="--i:${i}">${ch}</b>`).join("");
      // Intensidade do tremor cresce a cada letra (0 a 1)
      const shake = p.pts > 0 && !out ? (p.pts / (MAX - 1)).toFixed(2) : 0;
      return `
        <li class="ff-row${out ? " out" : ""}${isDealer ? " dealer" : ""}" data-id="${p.id}" style="--shake:${shake}">
          <button type="button" class="ff-del" data-action="del" aria-label="Remover ${escapeHtml(p.name)}">×</button>
          <span class="ff-main">
            <span class="ff-name">
              <span class="ff-name-text">${escapeHtml(p.name)}</span>
              ${isDealer ? '<span class="ff-tag">dá</span>' : ""}
            </span>
            <span class="ff-word" aria-label="${p.pts} de ${MAX} letras">${letters}</span>
          </span>
          <button type="button" class="ff-btn minus" data-action="minus" aria-label="Tirar letra" ${p.pts === 0 ? "disabled" : ""}>−</button>
          <button type="button" class="ff-btn plus" data-action="plus" aria-label="Dar letra" ${out ? "disabled" : ""}>+</button>
        </li>`;
    }

    /* ---------- Ações ---------- */

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = input.value.trim().replace(/\s+/g, " ");
      if (!name || state.players.length >= MAX_PLAYERS) return;
      commit((s) => {
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        s.players.push({ id, name, pts: 0 });
        if (!s.dealerId) s.dealerId = id;
      });
      input.value = "";
      input.focus(); // mantém o teclado aberto para adicionar o próximo
    });

    root.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn || btn.disabled) return;
      const row = btn.closest(".ff-row");
      const id = row && row.dataset.id;
      const action = btn.dataset.action;

      if (action === "plus" || action === "minus") {
        commit((s) => {
          const p = s.players.find((x) => x.id === id);
          p.pts = Math.max(0, Math.min(MAX, p.pts + (action === "plus" ? 1 : -1)));
          // Completou a palavra: vai para o fim da fila (e passa a vez de dar as cartas)
          if (action === "plus" && p.pts === MAX) {
            if (s.dealerId === id) s.dealerId = nextAliveAfter(id);
            s.players = s.players.filter((x) => x.id !== id).concat(p);
          }
        });
      } else if (action === "del") {
        commit((s) => {
          if (s.dealerId === id) s.dealerId = nextAliveAfter(id);
          s.players = s.players.filter((x) => x.id !== id);
          if (!s.players.length) editing = false;
        });
      } else if (action === "next") {
        commit(nextRound);
      } else if (action === "reset") {
        commit((s) => Object.assign(s, newState(s.players)));
      }
    });

    // No modo edição, tocar no nome abre um campo para renomear
    listEl.addEventListener("click", (e) => {
      if (!editing || e.target.closest("input")) return;
      const textEl = e.target.closest(".ff-name-text");
      if (!textEl) return;
      const id = textEl.closest(".ff-row").dataset.id;
      const p = state.players.find((x) => x.id === id);
      const field = document.createElement("input");
      field.className = "ff-rename";
      field.value = p.name;
      field.maxLength = 20;
      field.setAttribute("enterkeyhint", "done");
      field.setAttribute("aria-label", "Novo nome");
      textEl.replaceWith(field);
      field.focus();
      field.select();
      let done = false;
      const finish = (keep) => {
        if (done) return;
        done = true;
        const name = field.value.trim().replace(/\s+/g, " ");
        if (keep && name && name !== p.name) {
          commit((s) => { s.players.find((x) => x.id === id).name = name; });
        } else {
          draw();
        }
      };
      field.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") finish(true);
        if (ev.key === "Escape") finish(false);
      });
      field.addEventListener("blur", () => finish(true));
    });

    undoBtn.addEventListener("click", () => {
      if (!history.length) return;
      state = JSON.parse(history.pop());
      save();
      draw();
    });

    editBtn.addEventListener("click", () => { editing = !editing; draw(); });

    // Confirmação no próprio botão: o confirm() nativo é bloqueado em alguns
    // navegadores e no modo "app na tela inicial" do iPhone
    let resetTimer = null;
    function disarmReset() {
      clearTimeout(resetTimer);
      resetTimer = null;
      resetBtn.textContent = "Nova partida";
      resetBtn.classList.remove("danger");
    }
    resetBtn.addEventListener("click", () => {
      if (!state.players.length) return;
      if (!resetTimer) {
        resetBtn.textContent = "Toque p/ confirmar";
        resetBtn.classList.add("danger");
        resetTimer = setTimeout(disarmReset, 3000);
        return;
      }
      disarmReset();
      commit((s) => Object.assign(s, newState(s.players)));
    });

    /* ---------- Reordenar segurando o dedo (como no iPhone) ---------- */

    let press = null;

    listEl.addEventListener("pointerdown", (e) => {
      const row = e.target.closest(".ff-row");
      if (!row || e.target.closest("button, input") || e.button > 0) return;
      if (state.players.length < 2) return;
      press = { row, id: e.pointerId, startY: e.clientY, startX: e.clientX, dragging: false };
      press.timer = setTimeout(() => startDrag(), LONG_PRESS_MS);
      row.classList.add("pressing");
    });

    function startDrag() {
      if (!press) return;
      const rows = [...listEl.querySelectorAll(".ff-row")];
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
        if (Math.hypot(e.clientX - press.startX, e.clientY - press.startY) > 10) cancelPress();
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

    function endPress(e) {
      if (!press || (e && e.pointerId !== press.id)) return;
      const { dragging, from, to } = press;
      cancelPress();
      if (dragging && from !== to) {
        commit((s) => {
          const [moved] = s.players.splice(from, 1);
          s.players.splice(to, 0, moved);
        });
      } else if (dragging) {
        draw();
      }
    }

    function cancelPress() {
      if (!press) return;
      clearTimeout(press.timer);
      press.row.classList.remove("pressing", "dragging");
      listEl.classList.remove("sorting");
      (press.rows || []).forEach((r) => { r.style.transform = ""; });
      press = null;
    }

    listEl.addEventListener("pointerup", endPress);
    listEl.addEventListener("pointercancel", endPress);
    listEl.addEventListener("contextmenu", (e) => e.preventDefault());

    draw();
  };
})();
