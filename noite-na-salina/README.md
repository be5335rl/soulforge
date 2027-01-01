# Noite na Salina

Terror assimétrico em primeira pessoa, no navegador: um monstro contra quatro sobreviventes, sozinho com bots ou online.
Nome, monstros, personagens, mapa, golpes e sons são originais deste projeto.

## Rodar

```
npm install
npm start        # http://localhost:8080 (ou a porta em PORT)
```

O mesmo servidor entrega os arquivos e a conexão das salas. Para jogar com gente de fora, hospede em qualquer lugar que
rode Node ou Docker (há um `Dockerfile`), de preferência com HTTPS. Cada sala tem um código de 4 letras e até 8 conexões.

Publicado como artifact do Claude, o jogo usa a sala do próprio artifact: só entra quem tem conta e foi convidado pelo dono.

## Monstros, mapas e horas

Seis monstros: O Inquilino, A Garça do Brejo, Sapo Fanfarra, Rei Bug, O Banido e Seu Soneca.

Três mapas, montados de novo a cada partida: a vila de sal, a roça (o milharal esconde quem entra) e o parque infantil
abandonado. Três horas: tarde (o sol se põe durante a partida), noite de chuva e neblina.

## Regras

Acenda 5 dos 7 lampiões para abrir os portões e fuja, ou aguente até amanhecer (5 min 30 s). Quem cai sangra por 45 s
e pode ser levantado. Armários escondem por pouco tempo; correr e lanterna acesa entregam sua posição.

| Ação | Teclado | 
| --- | --- |
| Andar / olhar | WASD / mouse ou setas |
| Correr / agachar | Shift / C ou Ctrl |
| Usar, esconder, levantar | E |
| Habilidade do sobrevivente | Q |
| Lanterna / olhar atrás | F / V |
| Usar item do chão (sal, rojão, bandagem) | G |
| Monstro: atacar, golpes | clique ou Espaço, Q E R |

No celular há controles na tela.

## Arquivos

- `data.js` textos e números de balanceamento; `game.js` simulação sem DOM (bots, regras, pacote de rede)
- `net.js` e `server.js` salas: quem cria a sala calcula a partida, os outros enviam comandos
- `world.js`, `scenery.js`, `creature.js` imagem; `sound.js` som sintetizado; `ui.js` menus e controles
- `tools/` gera `assets/` (texturas e modelos) com Python, numpy, scikit-image e fast-simplification
- `lib/three.min.js` Three.js r160 com pós-processamento, licença MIT
