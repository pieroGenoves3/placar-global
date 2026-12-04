/**
 * Placar de Flip 7.
 *
 * Regras de pontuação (fim de cada rodada):
 * - Estourou (tirou um número repetido): 0 pontos na rodada.
 * - Soma das cartas de número (0 a 12, sem repetir).
 * - ×2 dobra só a soma das cartas de número.
 * - Somam-se os modificadores +2, +4, +6, +8 e +10.
 * - Flip 7 (7 números diferentes): +15 de bônus, que não é dobrado.
 * - O jogo termina no fim da rodada em que alguém chega a 200 pontos.
 *   Vence o maior total; se houver empate no topo, joga-se mais uma rodada.
 */
(function () {
  "use strict";

  const { escapeHtml, uid, enableLongPressSort, confirmButton } = window.PlacarUI;

  const TARGET = 200;
  const FLIP7_BONUS = 15;
  const NUMBERS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const MODS = [2, 4, 6, 8, 10];
  const MAX_PLAYERS = 12;
  const STORAGE_KEY = "placar:flip7";

  const emptyHand = () => ({ nums: [], mods: [], x2: false, bust: false });

  /** Calcula a pontuação de uma mão e a explicação da conta. */
  function scoreHand(h) {
    const flip7 = h.nums.length === 7;
    if (h.bust) return { score: 0, flip7: false, text: "Estourou: 0 pontos" };
    const sum = h.nums.reduce((a, b) => a + b, 0);
    const mods = h.mods.reduce((a, b) => a + b, 0);
    const score = (h.x2 ? sum * 2 : sum) + mods + (flip7 ? FLIP7_BONUS : 0);
    const parts = [h.nums.length ? `${sum}${h.x2 ? " ×2" : ""}` : (h.x2 ? "×2 sem números" : "")];
    h.mods.slice().sort((a, b) => a - b).forEach((m) => parts.push(`+${m}`));
    if (flip7) parts.push(`+${FLIP7_BONUS} Flip 7`);
    const text = parts.filter(Boolean).join(" ").replace(/^\+/, "") || "Toque nas cartas do jogador";
    return { score, flip7, text };
  }

  const newState = (players = []) => ({
    players: players.map((p) => ({ id: p.id, name: p.name, total: 0, last: null })),
    round: 1,
    dealerId: players[0] ? players[0].id : null,
    entry: null, // rodada sendo pontuada: { idx, open, hands: { [id]: hand } }
  });

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && Array.isArray(saved.players)) return saved;
    } catch (e) { /* estado inválido: começa do zero */ }
    return newState();
  }

  window.SCOREBOARDS = window.SCOREBOARDS || {};
  window.SCOREBOARDS.flip7 = function render(root) {
    let state = load();
    let history = [];
    let editing = false;

    const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(state));

    function commit(mutator) {
      history.push(JSON.stringify(state));
      if (history.length > 100) history.shift();
      mutator(state);
      if (!state.players.some((p) => p.id === state.dealerId)) {
        state.dealerId = state.players[0] ? state.players[0].id : null;
      }
      save();
      draw();
    }

    function nextPlayerId(id) {
      const list = state.players;
      const i = list.findIndex((p) => p.id === id);
      return list.length ? list[(i + 1) % list.length].id : null;
    }

    /** Situação do fim de jogo: vencedor único, empate no topo ou nada. */
    function outcome() {
      if (!state.players.length) return null;
      const top = Math.max(...state.players.map((p) => p.total));
      if (top < TARGET) return null;
      const leaders = state.players.filter((p) => p.total === top);
      return leaders.length === 1 ? { winner: leaders[0] } : { tie: leaders, top };
    }

    /* ---------- Estrutura fixa ---------- */

    root.innerHTML = `
      <div class="f7">
        <div class="ff-round" id="f7-round"></div>
        <ul class="f7-list" id="f7-list" aria-label="Jogadores"></ul>
        <form class="ff-add" id="f7-add" autocomplete="off">
          <input id="f7-name" type="text" maxlength="20" placeholder="Nome do jogador"
                 enterkeyhint="done" autocapitalize="words" spellcheck="false" aria-label="Nome do jogador" />
          <button type="submit" class="btn primary">Adicionar</button>
        </form>
        <div class="ff-tools">
          <button type="button" class="btn ghost" id="f7-undo">↩︎ Desfazer</button>
          <button type="button" class="btn ghost" id="f7-edit">Editar</button>
          <button type="button" class="btn ghost" id="f7-reset">Nova partida</button>
        </div>
        <div class="f7-sheet" id="f7-sheet" hidden role="dialog" aria-modal="true" aria-label="Pontuar rodada"></div>
      </div>`;

    const roundEl = root.querySelector("#f7-round");
    const listEl = root.querySelector("#f7-list");
    const form = root.querySelector("#f7-add");
    const input = root.querySelector("#f7-name");
    const undoBtn = root.querySelector("#f7-undo");
    const editBtn = root.querySelector("#f7-edit");
    const resetBtn = root.querySelector("#f7-reset");
    const sheet = root.querySelector("#f7-sheet");

    /* ---------- Tela principal ---------- */

    function draw() {
      const end = outcome();
      const dealer = state.players.find((p) => p.id === state.dealerId);
      const leaderTotal = Math.max(0, ...state.players.map((p) => p.total));

      if (end && end.winner) {
        roundEl.innerHTML = `
          <div class="ff-round-info winner">🏆 <strong>${escapeHtml(end.winner.name)}</strong> venceu com ${end.winner.total}!</div>
          <button type="button" class="btn primary" data-action="restart">Jogar de novo</button>`;
      } else if (state.players.length < 2) {
        roundEl.innerHTML = `
          <div class="ff-round-info"><strong>Adicione os jogadores</strong>
          <span>Quem chegar a ${TARGET} pontos primeiro vence.</span></div>`;
      } else {
        const tie = end && end.tie
          ? `<span class="f7-tie">Empate em ${end.top}! Mais uma rodada para desempatar.</span>` : "";
        roundEl.innerHTML = `
          <div class="ff-round-info">
            <div><strong>Rodada ${state.round}</strong> · meta ${TARGET}</div>
            <span>Dá as cartas: <b>${escapeHtml(dealer ? dealer.name : "-")}</b></span>
            ${tie}
          </div>
          <button type="button" class="btn primary" data-action="open">${state.entry ? "Continuar ›" : "Pontuar ›"}</button>`;
      }

      if (!state.players.length) {
        listEl.innerHTML = `<li class="ff-empty">Adicione os jogadores abaixo 👇</li>`;
      } else {
        listEl.innerHTML = state.players.map((p) =>
          rowTemplate(p, p.id === state.dealerId && !(end && end.winner), p.total > 0 && p.total === leaderTotal)).join("");
      }

      listEl.classList.toggle("editing", editing);
      editBtn.textContent = editing ? "Concluir" : "Editar";
      editBtn.classList.toggle("active", editing);
      undoBtn.disabled = history.length === 0;
      const full = state.players.length >= MAX_PLAYERS;
      input.disabled = full;
      if (full) input.value = "";
      input.placeholder = full ? `Máximo de ${MAX_PLAYERS} jogadores` : "Nome do jogador";

      drawSheet();
    }

    function rowTemplate(p, isDealer, isLeader) {
      const pct = Math.min(100, (p.total / TARGET) * 100);
      let last = "";
      if (p.last) {
        if (p.last.bust) last = '<span class="f7-last bust" title="Estourou na última rodada">💥 0</span>';
        else last = `<span class="f7-last${p.last.flip7 ? " flip7" : ""}">+${p.last.score}${p.last.flip7 ? " ⚡" : ""}</span>`;
      }
      return `
        <li class="f7-row${isLeader ? " leader" : ""}${isDealer ? " dealer" : ""}" data-id="${p.id}">
          <button type="button" class="ff-del" data-action="del" aria-label="Remover ${escapeHtml(p.name)}">×</button>
          <span class="f7-main">
            <span class="ff-name">
              ${isLeader ? '<span class="f7-crown" aria-label="Liderando">👑</span>' : ""}
              <span class="ff-name-text">${escapeHtml(p.name)}</span>
              ${isDealer ? '<span class="ff-tag f7-tag">dá</span>' : ""}
            </span>
            <span class="f7-bar" aria-hidden="true"><i style="width:${pct}%"></i></span>
          </span>
          ${last}
          <span class="f7-total" aria-label="${p.total} pontos">${p.total}</span>
        </li>`;
    }

    /* ---------- Painel de pontuação da rodada ---------- */

    function openEntry() {
      if (!state.entry) {
        const hands = {};
        state.players.forEach((p) => { hands[p.id] = emptyHand(); });
        state.entry = { idx: 0, hands };
      }
      state.entry.open = true;
      // Garante mão para jogadores adicionados depois de abrir a rodada
      state.players.forEach((p) => { if (!state.entry.hands[p.id]) state.entry.hands[p.id] = emptyHand(); });
      state.entry.idx = Math.min(state.entry.idx, state.players.length - 1);
      save();
      draw();
    }

    function drawSheet() {
      const entry = state.entry;
      const open = !!entry && entry.open && state.players.length >= 2 && !(outcome() || {}).winner;
      sheet.hidden = !open;
      document.body.classList.toggle("sheet-open", open);
      if (!open) return;

      const players = state.players;
      const p = players[entry.idx];
      const hand = entry.hands[p.id];
      const result = scoreHand(hand);
      const isLast = entry.idx === players.length - 1;
      const full = hand.nums.length >= 7;

      const chips = players.map((pl, i) => {
        const r = scoreHand(entry.hands[pl.id]);
        const h = entry.hands[pl.id];
        const touched = h.bust || h.nums.length || h.mods.length || h.x2;
        return `<button type="button" class="f7-chip${i === entry.idx ? " active" : ""}${touched ? " done" : ""}"
                  data-action="goto" data-idx="${i}">
                  <span>${escapeHtml(pl.name)}</span><b>${h.bust ? "💥" : r.score}</b>
                </button>`;
      }).join("");

      const nums = NUMBERS.map((n) => {
        const on = hand.nums.includes(n);
        return `<button type="button" class="f7-card num${on ? " on" : ""}" data-action="num" data-n="${n}"
                  ${(!on && full) || hand.bust ? "disabled" : ""} aria-pressed="${on}">${n}</button>`;
      }).join("");

      const mods = `<button type="button" class="f7-card mod x2${hand.x2 ? " on" : ""}" data-action="x2"
                      ${hand.bust ? "disabled" : ""} aria-pressed="${hand.x2}">×2</button>` +
        MODS.map((m) => {
          const on = hand.mods.includes(m);
          return `<button type="button" class="f7-card mod${on ? " on" : ""}" data-action="mod" data-m="${m}"
                    ${hand.bust ? "disabled" : ""} aria-pressed="${on}">+${m}</button>`;
        }).join("");

      sheet.innerHTML = `
        <div class="f7-sheet-head">
          <button type="button" class="back-btn" data-action="close" aria-label="Fechar">×</button>
          <strong>Rodada ${state.round}</strong>
          <span>${entry.idx + 1} de ${players.length}</span>
        </div>
        <div class="f7-chips" id="f7-chips">${chips}</div>
        <div class="f7-player${hand.bust ? " bust" : ""}${result.flip7 ? " flip7" : ""}">
          <div class="f7-player-name">${escapeHtml(p.name)}</div>
          <div class="f7-score">${result.score}<small>pts</small></div>
          <div class="f7-formula">${result.flip7 ? '<span class="f7-flip7-badge">FLIP 7!</span> ' : ""}${escapeHtml(result.text)}</div>
        </div>
        <div class="f7-label">Cartas de número <span>${hand.nums.length}/7</span></div>
        <div class="f7-nums">${nums}</div>
        <div class="f7-label">Modificadores</div>
        <div class="f7-mods">${mods}</div>
        <div class="f7-flags">
          <button type="button" class="btn f7-bust${hand.bust ? " on" : ""}" data-action="bust" aria-pressed="${hand.bust}">💥 Estourou</button>
          <button type="button" class="btn ghost" data-action="clear">Limpar</button>
        </div>
        <div class="f7-nav">
          <button type="button" class="btn" data-action="prev" ${entry.idx === 0 ? "disabled" : ""}>‹ Anterior</button>
          ${isLast
            ? '<button type="button" class="btn primary" data-action="save">Salvar rodada ✓</button>'
            : '<button type="button" class="btn primary" data-action="next">Próximo ›</button>'}
        </div>`;

      const active = sheet.querySelector(".f7-chip.active");
      if (active) active.scrollIntoView({ block: "nearest", inline: "center" });
    }

    function updateHand(fn) {
      const p = state.players[state.entry.idx];
      fn(state.entry.hands[p.id]);
      save();
      drawSheet();
    }

    function saveRound() {
      commit((s) => {
        s.players.forEach((p) => {
          const h = s.entry.hands[p.id] || emptyHand();
          const r = scoreHand(h);
          p.total += r.score;
          p.last = { score: r.score, bust: h.bust, flip7: r.flip7 };
        });
        s.entry = null;
        s.round += 1;
        s.dealerId = nextPlayerId(s.dealerId);
      });
    }

    /* ---------- Ações ---------- */

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = input.value.trim().replace(/\s+/g, " ");
      if (!name || state.players.length >= MAX_PLAYERS) return;
      commit((s) => {
        const id = uid();
        s.players.push({ id, name, total: 0, last: null });
        if (!s.dealerId) s.dealerId = id;
        if (s.entry) s.entry.hands[id] = emptyHand();
      });
      input.value = "";
      input.focus();
    });

    root.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn || btn.disabled) return;
      const action = btn.dataset.action;
      const row = btn.closest(".f7-row");
      const id = row && row.dataset.id;

      switch (action) {
        case "open": openEntry(); break;
        case "close": state.entry.open = false; save(); draw(); break;
        case "goto": state.entry.idx = Number(btn.dataset.idx); save(); drawSheet(); break;
        case "prev": state.entry.idx -= 1; save(); drawSheet(); break;
        case "next": state.entry.idx += 1; save(); drawSheet(); break;
        case "save": saveRound(); break;
        case "num": updateHand((h) => {
          const n = Number(btn.dataset.n);
          h.nums = h.nums.includes(n) ? h.nums.filter((x) => x !== n) : h.nums.concat(n);
        }); break;
        case "mod": updateHand((h) => {
          const m = Number(btn.dataset.m);
          h.mods = h.mods.includes(m) ? h.mods.filter((x) => x !== m) : h.mods.concat(m);
        }); break;
        case "x2": updateHand((h) => { h.x2 = !h.x2; }); break;
        case "bust": updateHand((h) => { h.bust = !h.bust; }); break;
        case "clear": updateHand((h) => Object.assign(h, emptyHand())); break;
        case "del": commit((s) => {
          if (s.dealerId === id) s.dealerId = nextPlayerId(id);
          s.players = s.players.filter((x) => x.id !== id);
          if (s.entry) delete s.entry.hands[id];
          if (!s.players.length) { editing = false; s.entry = null; }
        }); break;
        case "restart": commit((s) => Object.assign(s, newState(s.players))); break;
      }
    });

    // No modo edição, tocar no nome abre um campo para renomear
    listEl.addEventListener("click", (e) => {
      if (!editing || e.target.closest("input")) return;
      const textEl = e.target.closest(".ff-name-text");
      if (!textEl) return;
      const id = textEl.closest(".f7-row").dataset.id;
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
        if (keep && name && name !== p.name) commit((s) => { s.players.find((x) => x.id === id).name = name; });
        else draw();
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
      // Desfazer o "Salvar rodada" reabre o painel com as cartas marcadas
      save();
      draw();
    });

    editBtn.addEventListener("click", () => { editing = !editing; draw(); });

    confirmButton(resetBtn, {
      canStart: () => state.players.length > 0,
      onConfirm: () => commit((s) => Object.assign(s, newState(s.players))),
    });

    enableLongPressSort(listEl, {
      itemSelector: ".f7-row",
      canStart: () => state.players.length > 1,
      onDrop: (from, to) => commit((s) => {
        const [moved] = s.players.splice(from, 1);
        s.players.splice(to, 0, moved);
      }),
      onCancel: draw,
    });

    draw();
  };
})();
