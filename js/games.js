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
    id: "flip7",
    nome: "Flip 7",
    descricao: "Toque nas cartas de cada jogador e o placar soma tudo, com ×2, bônus e meta de 200.",
    icone: "7️⃣",
    cor: "#2ec4b6",
    jogadores: "2 a 12",
    disponivel: true,
  },
  {
    id: "seguefluxo",
    nome: "Segue o Fluxo",
    descricao: "Escreva o que a maioria vai escrever. Saiu do fluxo, pega peixe. Menos peixes vence.",
    icone: "🐟",
    cor: "#4cc9f0",
    jogadores: "3 a 12",
    disponivel: true,
  },
];
