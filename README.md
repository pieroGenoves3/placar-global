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
