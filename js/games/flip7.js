/**
 * Placar de Flip 7 (versão com pontuação dentro da linha de cada jogador).
 *
 * Regras de pontuação (fim de cada rodada):
 * - Estourou (tirou um número repetido): 0 pontos na rodada.
 * - Soma das cartas de número (0 a 12, sem repetir).
 * - ×2 dobra só a soma das cartas de número.
 * - Somam-se os modificadores +2, +4, +6, +8 e +10.
 * - Flip 7 (7 números diferentes): +15 de bônus, que não é dobrado.
 * - O jogo termina no fim da rodada em que alguém chega a 200 pontos.
 *   Vence o maior total; se houver empate no topo, joga-se mais uma rodada.
 *
 * Uso: toque no nome de um jogador para abrir as cartas dele, marque o que
 * ele tem na mesa e use "Próximo ›" para ir ao seguinte. "Salvar rodada"
 * soma os pontos de todos.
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
  const touched = (h) => !!h && (h.bust || h.x2 || h.nums.length > 0 || h.mods.length > 0);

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
    hands: {}, // cartas da rodada atual por jogador: { [id]: hand }
  });

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && Array.isArray(saved.players)) {
        if (!saved.hands) saved.hands = {};
        delete saved.entry; // formato da versão com painel
        return saved;
      }
    } catch (e) { /* estado inválido: começa do zero */ }
    return newState();
  }

  window.SCOREBOARDS = window.SCOREBOARDS || {};
  window.SCOREBOARDS.flip7 = function render(root) {
    let state = load();
    let history = [];
    let editing = false;
    let openId = null;        // jogador com as cartas abertas
    let ignoreClickUntil = 0; // evita abrir a linha ao soltar depois de arrastar
    let animateOpen = false;  // anima só quando a linha acabou de abrir

    const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    const handOf = (id) => state.hands[id] || (state.hands[id] = emptyHand());

    function commit(mutator) {
      history.push(JSON.stringify(state));
      if (history.length > 100) history.shift();
      mutator(state);
      if (!state.players.some((p) => p.id === state.dealerId)) {
        state.dealerId = state.players[0] ? state.players[0].id : null;
      }
      if (!state.players.some((p) => p.id === openId)) openId = null;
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
      </div>`;

    const wrap = root.querySelector(".f7");
    const roundEl = root.querySelector("#f7-round");
    const listEl = root.querySelector("#f7-list");
    const form = root.querySelector("#f7-add");
    const input = root.querySelector("#f7-name");
    const undoBtn = root.querySelector("#f7-undo");
    const editBtn = root.querySelector("#f7-edit");
    const resetBtn = root.querySelector("#f7-reset");

    /* ---------- Renderização ---------- */

    function draw() {
      const end = outcome();
      const winner = end && end.winner;
      if (winner) openId = null;
      const dealer = state.players.find((p) => p.id === state.dealerId);
      const leaderTotal = Math.max(0, ...state.players.map((p) => p.total));
      const pending = state.players.filter((p) => touched(state.hands[p.id])).length;

      if (winner) {
        roundEl.innerHTML = `
          <div class="ff-round-info winner">🏆 <strong>${escapeHtml(winner.name)}</strong> venceu com ${winner.total}!</div>
          <button type="button" class="btn primary" data-action="restart">Jogar de novo</button>`;
      } else if (state.players.length < 2) {
        roundEl.innerHTML = `
          <div class="ff-round-info"><strong>Adicione os jogadores</strong>
          <span>Quem chegar a ${TARGET} pontos primeiro vence.</span></div>`;
      } else {
        const sub = end && end.tie
          ? `<span class="f7-tie">Empate em ${end.top}! Mais uma rodada para desempatar.</span>`
          : `<span>Dá as cartas: <b>${escapeHtml(dealer ? dealer.name : "-")}</b> · ${pending
              ? `${pending} de ${state.players.length} pontuados`
              : "toque num jogador para pontuar"}</span>`;
        roundEl.innerHTML = `
          <div class="ff-round-info">
            <div><strong>Rodada ${state.round}</strong> · meta ${TARGET}</div>
            ${sub}
          </div>
          <button type="button" class="btn primary" data-action="save" ${pending ? "" : "disabled"}>Salvar rodada</button>`;
      }

      if (!state.players.length) {
        listEl.innerHTML = `<li class="ff-empty">Adicione os jogadores abaixo 👇</li>`;
      } else {
        listEl.innerHTML = state.players.map((p) =>
          rowTemplate(p, p.id === state.dealerId && !winner, p.total > 0 && p.total === leaderTotal)).join("");
      }

      wrap.classList.toggle("scoring", !!openId);
      if (animateOpen) {
        const openRow = listEl.querySelector(".f7-row.open");
        if (openRow) openRow.scrollIntoView({ block: "nearest" });
      }
      animateOpen = false;
      listEl.classList.toggle("editing", editing);
      editBtn.textContent = editing ? "Concluir" : "Editar";
      editBtn.classList.toggle("active", editing);
      undoBtn.disabled = history.length === 0;
      const full = state.players.length >= MAX_PLAYERS;
      input.disabled = full;
      if (full) input.value = "";
      input.placeholder = full ? `Máximo de ${MAX_PLAYERS} jogadores` : "Nome do jogador";
    }

    function rowTemplate(p, isDealer, isLeader) {
      const pct = Math.min(100, (p.total / TARGET) * 100);
      const hand = state.hands[p.id];
      const isOpen = p.id === openId;

      // Chip: pontos desta rodada (se já marcou cartas) ou da rodada anterior
      let chip = "";
      if (touched(hand)) {
        const r = scoreHand(hand);
        chip = hand.bust
          ? '<span class="f7-last now bust">💥 0</span>'
          : `<span class="f7-last now${r.flip7 ? " flip7" : ""}">+${r.score}${r.flip7 ? " ⚡" : ""}</span>`;
      } else if (p.last) {
        chip = p.last.bust
          ? '<span class="f7-last prev bust" title="Rodada anterior">💥 0</span>'
          : `<span class="f7-last prev${p.last.flip7 ? " flip7" : ""}" title="Rodada anterior">+${p.last.score}${p.last.flip7 ? " ⚡" : ""}</span>`;
      }

      return `
        <li class="f7-row${isOpen ? " open" : ""}${isLeader ? " leader" : ""}${isDealer ? " dealer" : ""}" data-id="${p.id}">
          <div class="f7-head" data-action="toggle">
            <button type="button" class="ff-del" data-action="del" aria-label="Remover ${escapeHtml(p.name)}">×</button>
            <span class="f7-main">
              <span class="ff-name">
                ${isLeader ? '<span class="f7-crown" aria-label="Liderando">👑</span>' : ""}
                <span class="ff-name-text">${escapeHtml(p.name)}</span>
                ${isDealer ? '<span class="ff-tag f7-tag">dá</span>' : ""}
              </span>
              <span class="f7-bar" aria-hidden="true"><i style="width:${pct}%"></i></span>
            </span>
            ${chip}
            <span class="f7-total" aria-label="${p.total} pontos">${p.total}</span>
          </div>
          ${isOpen ? padTemplate(p, hand || emptyHand()) : ""}
        </li>`;
    }

    function padTemplate(p, hand) {
      const r = scoreHand(hand);
      const full = hand.nums.length >= 7;
      const isLast = state.players[state.players.length - 1].id === p.id;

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

      return `
        <div class="f7-pad${animateOpen ? " enter" : ""}${hand.bust ? " bust" : ""}${r.flip7 ? " flip7" : ""}">
          <div class="f7-pad-score">
            <b>${hand.bust ? "💥 0" : r.score}</b><small>pts</small>
            <span>${r.flip7 ? '<span class="f7-flip7-badge">FLIP 7!</span> ' : ""}${escapeHtml(r.text)}</span>
          </div>
          <div class="f7-nums">${nums}</div>
          <div class="f7-mods">${mods}</div>
          <div class="f7-flags">
            <button type="button" class="btn f7-bust${hand.bust ? " on" : ""}" data-action="bust" aria-pressed="${hand.bust}">💥 Estourou</button>
            <button type="button" class="btn ghost" data-action="clear">Limpar</button>
            <button type="button" class="btn primary" data-action="${isLast ? "close" : "nextp"}">${isLast ? "Fechar ✓" : "Próximo ›"}</button>
          </div>
        </div>`;
    }

    function updateHand(fn) {
      fn(handOf(openId));
      save();
      draw();
    }

    function saveRound() {
      openId = null;
      commit((s) => {
        s.players.forEach((p) => {
          const h = s.hands[p.id] || emptyHand();
          const r = scoreHand(h);
          p.total += r.score;
          p.last = { score: r.score, bust: h.bust, flip7: r.flip7 };
        });
        s.hands = {};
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
      const end = outcome();

      switch (action) {
        case "toggle":
          if (editing || Date.now() < ignoreClickUntil || (end && end.winner)) return;
          openId = openId === id ? null : id;
          animateOpen = true;
          draw();
          break;
        case "nextp": openId = nextPlayerId(openId); animateOpen = true; draw(); break;
        case "close": openId = null; draw(); break;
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
        case "del":
          commit((s) => {
            if (s.dealerId === id) s.dealerId = nextPlayerId(id);
            s.players = s.players.filter((x) => x.id !== id);
            delete s.hands[id];
            if (!s.players.length) editing = false;
          });
          break;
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
      if (!state.players.some((p) => p.id === openId)) openId = null;
      save();
      draw();
    });

    editBtn.addEventListener("click", () => { editing = !editing; openId = null; draw(); });

    confirmButton(resetBtn, {
      canStart: () => state.players.length > 0,
      onConfirm: () => { openId = null; commit((s) => Object.assign(s, newState(s.players))); },
    });

    // Reordenar segurando o dedo (desligado enquanto as cartas de alguém estão abertas)
    enableLongPressSort(listEl, {
      itemSelector: ".f7-row",
      canStart: () => state.players.length > 1 && !openId,
      onDrop: (from, to) => {
        ignoreClickUntil = Date.now() + 400;
        commit((s) => {
          const [moved] = s.players.splice(from, 1);
          s.players.splice(to, 0, moved);
        });
      },
      onCancel: () => { ignoreClickUntil = Date.now() + 400; draw(); },
    });

    draw();
  };
})();
