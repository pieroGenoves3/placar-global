# Placar Global

Contador de pontos para vários jogos. A tela principal lista os jogos em cards; ao clicar em um card, abre o placar feito especificamente para aquele jogo.

Feito em HTML + CSS + JavaScript puro, sem build e sem dependências, pensado primeiro para celular. No celular, use "Adicionar à tela inicial" para abrir em tela cheia, como um app.

## Como rodar

Abra o `index.html` direto no navegador, ou sirva a pasta:

```bash
python3 -m http.server 8000
```

e acesse http://localhost:8000.

## Estrutura

```
index.html       # casca do app
css/styles.css   # estilos
js/games.js      # catálogo de jogos (cards da tela principal)
js/app.js        # roteamento (#/ e #/jogo/<id>) e renderização das telas
manifest.webmanifest, icon.svg  # instalação na tela inicial do celular
```

## Adicionando o placar de um jogo

1. Crie um arquivo, por exemplo `js/games/truco.js`, registrando a função de renderização:

   ```js
   window.SCOREBOARDS["truco"] = function (container, game) {
     container.innerHTML = "...";
   };
   ```

2. Inclua o script no `index.html` antes de `js/app.js`.
3. Marque `disponivel: true` no jogo em `js/games.js`.

## Jogos disponíveis

### Fofinha

Versão sem palavrão do jogo de cartas "Fodinha". É sempre jogado com o baralho **sujo** do truco: 40 cartas, incluindo 4, 5, 6 e 7 (sem 8, 9, 10 e coringas). Por isso a rodada pode ter no máximo `floor(39 / jogadores vivos)` cartas, já que uma carta fica de fora como vira.

- A cada rodada, cada jogador aposta quantas vazas vai fazer. Quem dá as cartas aposta por último e não pode fazer a soma das apostas fechar no número de cartas da rodada.
- As rodadas começam com 1 carta (na testa, sem ver a própria) e vão subindo até o máximo que o baralho permite, depois descem.
- Para cada vaza de diferença entre o que apostou e o que fez, o jogador ganha uma letra de **FOFINHA**. Quem completa a palavra está fora, e o último que sobrar vence.

No placar: toque em **+**/**−** para dar ou tirar letras, **segure e arraste** um jogador para mudar a ordem, e use **Editar** para remover ou renomear. As letras tremem cada vez mais forte conforme o jogador se aproxima de completar a palavra, e quem completa vai para o fim da fila. A partida fica salva no aparelho.
