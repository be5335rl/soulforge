// Personagens e números de balanceamento. Mexa aqui para ajustar o jogo.
const KILLERS = {
  inquilino: { name: 'O Inquilino', bot: .96, speed: 147, reach: 48, color: '#d9a93a',
    lore: 'Ninguém alugou o quarto dos fundos. Mesmo assim, toda noite ele testa uma chave nova em cada porta da vila.',
    moves: [
      { k: 'q', name: 'Bote', cd: 11, d: 'avança em linha reta e corta quem estiver no caminho.' },
      { k: 'e', name: 'Molho de chaves', cd: 24, d: 'atravessa paredes por 2,5 s, mas não ataca enquanto isso.' },
      { k: 'r', name: 'Queda de luz', cd: 34, d: 'apaga a vila por 7 s. Todos enxergam menos e ele fica mais rápido.' }] },
  garca: { name: 'A Garça do Brejo', bot: 1, speed: 149, reach: 62, color: '#8fc4bd',
    lore: 'Mais alta que a caixa-d’água. Guarda na garganta a voz de cada pessoa que já pediu ajuda na salina.',
    moves: [
      { k: 'q', name: 'Bicada longa', cd: 10, d: 'demora a armar, mas alcança muito longe.' },
      { k: 'e', name: 'Voz emprestada', cd: 21, d: 'imita um ferido em outro canto do mapa e atrai os sobreviventes.' },
      { k: 'r', name: 'Coro dos afogados', cd: 31, d: 'um grito em onda revela todos e deixa lento quem está perto.' }] },
  sapo: { name: 'Sapo Fanfarra', bot: .96, speed: 144, reach: 48, color: '#f08a35',
    lore: 'Mascote de um desenho que só passou uma vez, de madrugada. A emissora nega. Ele continua ensaiando o desfile.',
    moves: [
      { k: 'q', name: 'Língua de borracha', cd: 14, d: 'estica a língua, gruda em alguém e puxa para perto.' },
      { k: 'e', name: 'Caixa-surpresa', cd: 9, d: 'esconde até 4 armadilhas que prendem e revelam.' },
      { k: 'r', name: 'Pulo de mola', cd: 20, d: 'salta por cima das paredes e atordoa na queda.' }] },
  rei: { name: 'Rei Bug', bot: 1, speed: 149, reach: 48, color: '#ef5fb0',
    lore: 'Chefe final de um cartucho sem etiqueta. Quem perde não volta ao menu: vira parte do cenário.',
    moves: [
      { k: 'q', name: 'Comando trocado', cd: 11, d: 'um cubo atravessa paredes e inverte os controles do alvo.' },
      { k: 'e', name: 'Ponto salvo', cd: 15, d: 'marca um lugar. Use de novo para voltar a ele na hora.' },
      { k: 'r', name: 'Vidas extras', cd: 29, d: 'solta 3 cópias que perseguem e corrompem ao toque.' }] },
  banido: { name: 'O Banido', bot: .98, speed: 147, reach: 54, color: '#a891d6',
    lore: 'Apagaram a conta dele sem explicar por quê. O rancor ficou no servidor e agora ele carimba quem ainda pode jogar.',
    moves: [
      { k: 'q', name: 'Carimbada', cd: 10, d: 'arremessa um carimbo. A tinta tira vida aos poucos e revela o alvo.' },
      { k: 'e', name: 'Burocracia', cd: 17, d: 'espalha papelada no chão por 8 s. Quem pisa fica lento.' },
      { k: 'r', name: 'Rancor', cd: 32, d: 'por 7 s ele corre mais, ataca mais rápido e sente todos.' }] },
};
const SURVIVORS = {
  iara: { name: 'Iara', job: 'Enfermeira', color: '#e96f5d', ab: 'Curativo', cd: 30, d: 'Curativo: recupera 50 de vida sua e de quem estiver por perto.' },
  tonho: { name: 'Tonho', job: 'Eletricista', color: '#e9c04a', ab: 'Gambiarra', cd: 28, d: 'Gambiarra: conserta lampiões no dobro da velocidade por 7 s.' },
  bia: { name: 'Bia', job: 'Entregadora', color: '#7fcf8a', ab: 'Arrancada', cd: 17, d: 'Arrancada: dispara para a frente sem gastar fôlego.' },
  celso: { name: 'Celso', job: 'Vigia', color: '#8db4f0', ab: 'Lanterna', cd: 26, d: 'Lanterna: cega o monstro à sua frente por 2,2 s.' },
};
const DIFF = { facil: { name: 'Calma', k: .87, cd: 1.35 }, normal: { name: 'Tensa', k: .94, cd: 1.1 }, duro: { name: 'Pesadelo', k: 1.01, cd: .85 } };
const RULES = { night: 300, need: 5, lamps: 7, repair: 40, bleed: 40, walk: 98, run: 168, damage: 50 };
