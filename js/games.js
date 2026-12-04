/**
 * Catálogo de jogos exibidos na tela principal.
 *
 * Para adicionar um jogo novo, basta incluir um objeto nesta lista.
 * - id:          usado na URL (#/jogo/<id>), sem espaços nem acentos
 * - nome:        título do card
 * - descricao:   texto curto abaixo do título
 * - icone:       emoji exibido no card
 * - cor:         cor de destaque do card
 * - jogadores:   texto informativo (ex.: "2 a 4")
 * - disponivel:  false enquanto o placar específico ainda não foi construído
 */
window.GAMES = [
  {
    id: "fofinha",
    nome: "Fofinha",
    descricao: "Aposte quantas vai fazer. Errou, ganha letra. Completou FOFINHA, está fora.",
    icone: "🤞",
    cor: "#ff6f91",
    jogadores: "2 a 10",
    disponivel: true,
  },
  {
    id: "truco",
    nome: "Truco",
    descricao: "Partidas até 12 tentos, com controle de truco, seis, nove e doze.",
    icone: "🃏",
    cor: "#e4572e",
    jogadores: "2 duplas",
    disponivel: false,
  },
  {
    id: "buraco",
    nome: "Buraco",
    descricao: "Soma de pontos por rodada, canastras e batida.",
    icone: "♠️",
    cor: "#2e86ab",
    jogadores: "2 a 4",
    disponivel: false,
  },
  {
    id: "uno",
    nome: "Uno",
    descricao: "Pontuação acumulada pelas cartas que sobram na mão.",
    icone: "🔴",
    cor: "#d62246",
    jogadores: "2 a 10",
    disponivel: false,
  },
  {
    id: "domino",
    nome: "Dominó",
    descricao: "Contagem de pontos por mão até a meta definida.",
    icone: "🁫",
    cor: "#3bb273",
    jogadores: "2 a 4",
    disponivel: false,
  },
  {
    id: "tranca",
    nome: "Tranca",
    descricao: "Rodadas com canastras limpas, sujas e penalidades.",
    icone: "♦️",
    cor: "#f4a259",
    jogadores: "4 (duplas)",
    disponivel: false,
  },
  {
    id: "livre",
    nome: "Placar Livre",
    descricao: "Placar genérico: adicione jogadores e some pontos à vontade.",
    icone: "➕",
    cor: "#8e7dbe",
    jogadores: "Qualquer",
    disponivel: false,
  },
];
