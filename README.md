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
js/lib/ui.js     # utilitários comuns: arrastar para reordenar, botão de confirmação
js/games/*.js    # placar de cada jogo (css/<jogo>.css para os estilos)
manifest.webmanifest, icon.svg  # instalação na tela inicial do celular
```

## Adicionando o placar de um jogo

1. Crie um arquivo, por exemplo `js/games/meu-jogo.js`, registrando a função de renderização:

   ```js
   window.SCOREBOARDS["meu-jogo"] = function (container, game) {
     container.innerHTML = "...";
   };
   ```

2. Inclua o script no `index.html` antes de `js/app.js`.
3. Adicione o jogo em `js/games.js`.

## Jogos disponíveis

### Fofinha

Versão sem palavrão do jogo de cartas "Fodinha". É sempre jogado com o baralho **sujo** do truco: 40 cartas, incluindo 4, 5, 6 e 7 (sem 8, 9, 10 e coringas). Por isso a rodada pode ter no máximo `floor(39 / jogadores vivos)` cartas, já que uma carta fica de fora como vira.

- A cada rodada, cada jogador aposta quantas vazas vai fazer. Quem dá as cartas aposta por último e não pode fazer a soma das apostas fechar no número de cartas da rodada.
- As rodadas começam com 1 carta (na testa, sem ver a própria) e vão subindo até o máximo que o baralho permite, depois descem.
- Para cada vaza de diferença entre o que apostou e o que fez, o jogador ganha uma letra de **FOFINHA**. Quem completa a palavra está fora, e o último que sobrar vence.

No placar: toque em **+**/**−** para dar ou tirar letras, **segure e arraste** um jogador para mudar a ordem, e use **Editar** para remover ou renomear. As letras tremem cada vez mais forte conforme o jogador se aproxima de completar a palavra, e quem completa vai para o fim da fila. A partida fica salva no aparelho.

### Flip 7

Jogo de "forçar a sorte": cada jogador compra cartas tentando não repetir número. Pontuação no fim de cada rodada:

- **Estourou** (número repetido): 0 pontos na rodada.
- Soma das cartas de número (0 a 12). O **×2** dobra só essa soma.
- Somam-se os modificadores **+2, +4, +6, +8, +10**.
- **Flip 7** (7 números diferentes): **+15** de bônus, que não é dobrado.
- O jogo acaba no fim da rodada em que alguém chega a **200**. Vence o maior total; empate no topo joga mais uma rodada.

No placar: toque no nome de um jogador para abrir as cartas dele ali mesmo, sem sair da tela, e marque o que ele tem na mesa. O placar calcula os pontos (com ×2, modificadores e bônus) e mostra a conta. **Próximo ›** abre o jogador seguinte. **Salvar rodada** soma tudo, passa a vez de dar as cartas e verifica o fim de jogo. **Desfazer** logo depois de salvar devolve as cartas marcadas.

### Segue o Fluxo

Jogo de festa da Party Games, de 4 a 8 jogadores (até 12 com o Kit Extra). Lê-se uma pergunta, todo mundo escreve a resposta na lousa ao mesmo tempo e revela junto. O objetivo é escrever o que a **maioria** vai escrever: quem escreveu diferente "saiu do fluxo" e pega um **peixe** do cardume. Vence quem terminar com **menos peixes**.

- O cardume tem **50 peixes**. Acima de 8 jogadores, o placar soma 24 peixes por Kit Extra (um kit a cada 4 jogadores a mais).
- A caixa não diz quando o jogo acaba, então o placar encerra quando o cardume esvazia, ou antes, no botão **Encerrar**.

No placar: depois de revelar, **toque em quem saiu do fluxo** (a linha fica laranja com "+1 🐟") e em **Próxima ›**, que entrega os peixes e passa para a próxima pergunta. Se ninguém errou, o botão vira **Todos no fluxo ›**. Se metade ou mais da mesa for marcada, o placar avisa que não houve maioria. Quem tem menos peixes ganha a 👑. Em **Editar** dá para remover, renomear e devolver um peixe com **−**.
