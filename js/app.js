(function () {
  "use strict";

  const app = document.getElementById("app");
  const games = window.GAMES || [];

  // Placares específicos de cada jogo se registram aqui:
  // window.SCOREBOARDS["truco"] = function render(container, game) { ... }
  window.SCOREBOARDS = window.SCOREBOARDS || {};

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  /* ---------- Tela principal ---------- */

  function cardTemplate(game) {
    const badge = game.disponivel
      ? ""
      : '<span class="badge">Em breve</span>';
    return `
      <li>
        <a class="game-card" href="#/jogo/${encodeURIComponent(game.id)}"
           style="--accent:${escapeHtml(game.cor)}">
          <span class="game-icon" aria-hidden="true">${escapeHtml(game.icone)}</span>
          <span class="game-body">
            <span class="game-title">${escapeHtml(game.nome)} ${badge}</span>
            <span class="game-desc">${escapeHtml(game.descricao)}</span>
            <span class="game-meta">👥 ${escapeHtml(game.jogadores)}</span>
          </span>
          <span class="game-arrow" aria-hidden="true">›</span>
        </a>
      </li>`;
  }

  function renderHome() {
    document.title = "Placar Global";
    app.innerHTML = `
      <section class="hero">
        <h1>Qual é o jogo de hoje?</h1>
        <p>Escolha um jogo para abrir o placar feito especialmente para ele.</p>
        <label class="search">
          <span class="visually-hidden">Buscar jogo</span>
          <input id="search" type="search" placeholder="Buscar jogo..." autocomplete="off"
                 autocapitalize="off" spellcheck="false" enterkeyhint="search" />
        </label>
      </section>
      <ul id="game-grid" class="game-grid"></ul>
      <p id="empty" class="empty" hidden>Nenhum jogo encontrado.</p>
    `;

    const grid = document.getElementById("game-grid");
    const empty = document.getElementById("empty");
    const search = document.getElementById("search");

    const normalize = (s) =>
      s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

    function draw(filter) {
      const term = normalize(filter || "");
      const list = games.filter((g) => normalize(g.nome).includes(term));
      grid.innerHTML = list.map(cardTemplate).join("");
      empty.hidden = list.length > 0;
    }

    search.addEventListener("input", (e) => draw(e.target.value));
    // No celular, "Buscar" no teclado fecha o teclado para mostrar os resultados
    search.addEventListener("keydown", (e) => {
      if (e.key === "Enter") search.blur();
    });
    draw(search.value);
  }

  /* ---------- Tela de um jogo ---------- */

  function renderGame(id) {
    const game = games.find((g) => g.id === id);
    if (!game) return renderNotFound();

    document.title = `${game.nome} · Placar Global`;
    const render = window.SCOREBOARDS[game.id];
    // Placar em tela cheia: sem rolagem, o placar ocupa o espaço disponível
    document.body.classList.toggle("game-mode", typeof render === "function");

    app.innerHTML = `
      <section class="game-header" style="--accent:${escapeHtml(game.cor)}">
        <a href="#/" class="back-btn" aria-label="Voltar aos jogos">‹</a>
        <span class="game-icon small" aria-hidden="true">${escapeHtml(game.icone)}</span>
        <h1>${escapeHtml(game.nome)}</h1>
      </section>
      <div id="scoreboard"></div>
    `;

    const container = document.getElementById("scoreboard");
    if (typeof render === "function") {
      render(container, game);
    } else {
      container.innerHTML = `
        <div class="placeholder">
          <p>🚧 O placar de <strong>${escapeHtml(game.nome)}</strong> ainda está sendo construído.</p>
        </div>`;
    }
  }

  function renderNotFound() {
    document.title = "Não encontrado · Placar Global";
    app.innerHTML = `
      <div class="placeholder">
        <p>Jogo não encontrado.</p>
        <a href="#/" class="back">‹ Voltar aos jogos</a>
      </div>`;
  }

  /* ---------- Roteamento por hash ---------- */

  function router() {
    const hash = location.hash.replace(/^#/, "") || "/";
    const match = hash.match(/^\/jogo\/([^/]+)$/);
    document.body.classList.remove("game-mode");
    if (match) renderGame(decodeURIComponent(match[1]));
    else renderHome();
    window.scrollTo(0, 0);
  }

  window.addEventListener("hashchange", router);
  router();
})();
