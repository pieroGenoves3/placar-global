/**
 * Placar de "Segue o Fluxo" (Party Games).
 *
 * Regras resumidas:
 * - Lê-se uma pergunta e todo mundo escreve a resposta na lousa ao mesmo tempo.
 *   O objetivo é escrever o que a MAIORIA da mesa vai escrever.
 * - Todos revelam juntos. Quem escreveu diferente da maioria "saiu do fluxo"
 *   e pega um peixe do cardume.
 * - O cardume tem 50 peixes (cada Kit Extra traz mais 24 e leva a mesa a até 12).
 * - Vence quem terminar com MENOS peixes.
 *
 * Decisões do placar (a caixa não diz quando o jogo acaba):
 * - O jogo acaba quando o cardume esvazia, ou antes, no botão "Encerrar".
 * - Até 8 jogadores o cardume é de 50; acima disso soma-se um kit (24) a cada 4.
 * - Cada pergunta: toque em quem saiu do fluxo e depois em "Próxima ›".
 */
(function () {
  "use strict";

  const BASE_FISH = 50;
  const KIT_FISH = 24;
  const MIN_PLAYERS = 3;
  const MAX_PLAYERS = 12;
  const STORAGE_KEY = "placar:seguefluxo";

  const { escapeHtml, uid, enableLongPressSort, confirmButton } = window.PlacarUI;

  const newState = (players = []) => ({
    players: players.map((p) => ({ id: p.id, name: p.name, fish: 0, last: 0 })),
    round: 1,
    marked: [],      // quem saiu do fluxo na pergunta atual
    ended: false,
  });

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && Array.isArray(saved.players)) return saved;
    } catch (e) { /* estado inválido: começa do zero */ }
    return newState();
  }

  /** Tamanho do cardume conforme a mesa: 50 até 8 jogadores, +24 por kit extra. */
  const schoolSize = (n) => BASE_FISH + KIT_FISH * Math.max(0, Math.ceil((n - 8) / 4));
  const poolOf = (s) => Math.max(0, schoolSize(s.players.length) - s.players.reduce((a, p) => a + p.fish, 0));

  window.SCOREBOARDS = window.SCOREBOARDS || {};
  window.SCOREBOARDS.seguefluxo = function render(root) {
    let state = load();
    let history = [];
    let editing = false;
    let ignoreClickUntil = 0;

    const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(state));

    /** Aplica uma alteração guardando o estado anterior para o "Desfazer". */
    function commit(mutator) {
      history.push(JSON.stringify(state));
      if (history.length > 100) history.shift();
      mutator(state);
      state.marked = state.marked.filter((id) => state.players.some((p) => p.id === id));
      save();
      draw();
    }

    /** Fim de jogo: menos peixes vence; empate no topo aparece como empate. */
    function outcome() {
      if (!state.ended || !state.players.length) return null;
      const least = Math.min(...state.players.map((p) => p.fish));
      const best = state.players.filter((p) => p.fish === least);
      return best.length === 1 ? { winner: best[0], least } : { tie: best, least };
    }

    /**
     * Entrega os peixes de quem saiu do fluxo e passa para a próxima pergunta.
     * Se o cardume não der para todos na última pergunta, todos os marcados
     * levam o seu peixe mesmo assim (ninguém escapa pela ordem da lista).
     */
    function nextQuestion(s) {
      s.players.forEach((p) => {
        const out = s.marked.includes(p.id);
        p.last = out ? 1 : 0;
        if (out) p.fish += 1;
      });
      s.marked = [];
      s.round += 1;
      if (poolOf(s) === 0) s.ended = true;
    }

    /* ---------- Estrutura fixa ---------- */

    root.innerHTML = `
      <div class="sf">
        <div class="ff-round sf-round" id="sf-round"></div>
        <ul class="sf-list" id="sf-list" aria-label="Jogadores"></ul>
        <form class="ff-add" id="sf-add" autocomplete="off">
          <input id="sf-name" type="text" maxlength="20" placeholder="Nome do jogador"
                 enterkeyhint="done" autocapitalize="words" spellcheck="false" aria-label="Nome do jogador" />
          <button type="submit" class="btn primary">Adicionar</button>
        </form>
        <div class="ff-tools">
          <button type="button" class="btn ghost" id="sf-undo">↩︎ Desfazer</button>
          <button type="button" class="btn ghost" id="sf-edit">Editar</button>
          <button type="button" class="btn ghost" id="sf-end">Encerrar</button>
          <button type="button" class="btn ghost" id="sf-reset">Nova partida</button>
        </div>
      </div>`;

    const wrap = root.querySelector(".sf");
    const roundEl = root.querySelector("#sf-round");
    const listEl = root.querySelector("#sf-list");
    const form = root.querySelector("#sf-add");
    const input = root.querySelector("#sf-name");
    const undoBtn = root.querySelector("#sf-undo");
    const editBtn = root.querySelector("#sf-edit");
    const endBtn = root.querySelector("#sf-end");
    const resetBtn = root.querySelector("#sf-reset");

    /* ---------- Renderização ---------- */

    function draw() {
      const n = state.players.length;
      const end = outcome();
      const left = poolOf(state);
      const total = schoolSize(n);

      if (end) {
        const who = end.winner
          ? `🏆 <strong>${escapeHtml(end.winner.name)}</strong> venceu!`
          : end.tie.length > 3
            ? `🤝 Empate entre <strong>${end.tie.length} jogadores</strong>`
            : `🤝 Empate: <strong>${listNames(end.tie)}</strong>`;
        roundEl.innerHTML = `
          <div class="ff-round-info">
            <div class="sf-winner">${who}</div>
            <span>Com ${end.least} peixe${end.least === 1 ? "" : "s"}. Menos peixes vence.</span>
          </div>
          <button type="button" class="btn primary" data-action="reset">Jogar de novo</button>`;
      } else if (n < MIN_PLAYERS) {
        roundEl.innerHTML = `
          <div class="ff-round-info"><strong>Adicione pelo menos ${MIN_PLAYERS} jogadores</strong>
          <span>Escreva o que a maioria vai escrever. Saiu do fluxo, pega peixe. Menos peixes vence.</span></div>`;
      } else {
        const marked = state.marked.length;
        let hint;
        if (marked === 0) hint = "Revelaram? Toque em quem saiu do fluxo";
        else if (marked * 2 >= n) hint = `<em class="sf-warn">${marked} de ${n} fora? Aí não teve maioria 🤔</em>`;
        else hint = `${marked} saí${marked === 1 ? "u" : "ram"} do fluxo · +${marked} 🐟`;
        roundEl.innerHTML = `
          <div class="ff-round-info">
            <div><strong>Pergunta ${state.round}</strong>
              <span class="sf-pool" aria-label="${left} de ${total} peixes no cardume">🐟 ${left} no cardume</span></div>
            <span>${hint}</span>
          </div>
          <button type="button" class="btn primary" data-action="next">${marked ? "Próxima ›" : "Todos no fluxo ›"}</button>`;
      }

      const least = n ? Math.min(...state.players.map((p) => p.fish)) : 0;
      const someone = state.players.some((p) => p.fish > 0);
      // A coroa só aparece quando destaca alguém (até 3 empatados com menos peixes)
      const leaders = state.players.filter((p) => p.fish === least).length;
      if (!n) {
        listEl.innerHTML = `<li class="ff-empty">Adicione os jogadores abaixo 👇</li>`;
      } else {
        listEl.innerHTML = state.players.map((p) =>
          rowTemplate(p, someone && p.fish === least && leaders <= 3, state.marked.includes(p.id), !!end)).join("");
      }

      wrap.classList.toggle("ended", !!end);
      listEl.classList.toggle("editing", editing);
      editBtn.textContent = editing ? "Concluir" : "Editar";
      editBtn.classList.toggle("active", editing);
      undoBtn.disabled = history.length === 0;
      endBtn.disabled = !!end || n < MIN_PLAYERS || !someone;
      const full = n >= MAX_PLAYERS;
      input.disabled = full;
      if (full) input.value = "";
      input.placeholder = full ? `Máximo de ${MAX_PLAYERS} jogadores` : "Nome do jogador";
    }

    const listNames = (players) => {
      const names = players.map((p) => escapeHtml(p.name));
      return names.length > 1 ? `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}` : names[0];
    };

    function fishTemplate(count) {
      // Desenha até 8 peixinhos; o número ao lado diz o total
      return Array.from({ length: Math.min(count, 8) }, (_, i) => `<i style="--i:${i}">🐟</i>`).join("");
    }

    function rowTemplate(p, isLeader, isOut, ended) {
      const tappable = !ended && !editing;
      return `
        <li class="sf-row${isOut ? " out" : ""}${isLeader ? " leader" : ""}${tappable ? " tappable" : ""}"
            data-id="${p.id}" ${tappable ? 'data-action="mark" role="button"' : ""} aria-pressed="${isOut}">
          <button type="button" class="ff-del" data-action="del" aria-label="Remover ${escapeHtml(p.name)}">×</button>
          <span class="sf-main">
            <span class="ff-name">
              ${isLeader ? '<span class="sf-crown" aria-label="Menos peixes">👑</span>' : ""}
              <span class="ff-name-text">${escapeHtml(p.name)}</span>
              ${p.last && !isOut ? '<span class="sf-last" title="Pegou peixe na pergunta anterior">+1</span>' : ""}
            </span>
            ${p.fish ? `<span class="sf-fishes" aria-hidden="true">${fishTemplate(p.fish)}</span>` : ""}
          </span>
          ${isOut ? '<span class="sf-chip">+1 🐟</span>' : ""}
          <button type="button" class="ff-btn sf-minus" data-action="minus" aria-label="Devolver um peixe" ${p.fish === 0 ? "disabled" : ""}>−</button>
          <span class="sf-count" aria-label="${p.fish} peixes">${p.fish}</span>
        </li>`;
    }

    /* ---------- Ações ---------- */

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = input.value.trim().replace(/\s+/g, " ");
      if (!name || state.players.length >= MAX_PLAYERS) return;
      commit((s) => { s.players.push({ id: uid(), name, fish: 0, last: 0 }); });
      input.value = "";
      input.focus(); // mantém o teclado aberto para adicionar o próximo
    });

    root.addEventListener("click", (e) => {
      if (Date.now() < ignoreClickUntil) return;
      if (editing && e.target.closest(".ff-name-text, .ff-rename")) return; // renomear
      const btn = e.target.closest("[data-action]");
      if (!btn || btn.disabled) return;
      const row = btn.closest(".sf-row");
      const id = row && row.dataset.id;

      switch (btn.dataset.action) {
        case "mark":
          if (state.players.length < MIN_PLAYERS) return;
          commit((s) => {
            s.marked = s.marked.includes(id) ? s.marked.filter((x) => x !== id) : s.marked.concat(id);
          });
          if (navigator.vibrate) navigator.vibrate(10);
          break;
        case "minus":
          commit((s) => {
            const p = s.players.find((x) => x.id === id);
            p.fish = Math.max(0, p.fish - 1);
            p.last = 0;
          });
          break;
        case "del":
          commit((s) => {
            s.players = s.players.filter((x) => x.id !== id);
            if (!s.players.length) editing = false;
          });
          break;
        case "next":
          commit(nextQuestion);
          break;
        case "reset":
          commit((s) => Object.assign(s, newState(s.players)));
          break;
      }
    });

    // No modo edição, tocar no nome abre um campo para renomear
    listEl.addEventListener("click", (e) => {
      if (!editing || e.target.closest("input")) return;
      const textEl = e.target.closest(".ff-name-text");
      if (!textEl) return;
      const id = textEl.closest(".sf-row").dataset.id;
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

    confirmButton(endBtn, {
      confirmLabel: "Encerrar?",
      canStart: () => !state.ended,
      onConfirm: () => commit((s) => { s.marked = []; s.ended = true; }),
    });

    confirmButton(resetBtn, {
      canStart: () => state.players.length > 0,
      onConfirm: () => commit((s) => Object.assign(s, newState(s.players))),
    });

    /* ---------- Reordenar segurando o dedo (como no iPhone) ---------- */

    enableLongPressSort(listEl, {
      itemSelector: ".sf-row",
      canStart: () => state.players.length > 1,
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
