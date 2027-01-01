// Personagens e números de balanceamento. Mexa aqui para ajustar o jogo.
const KILLERS = {
  inquilino: { name: 'O Inquilino', speed: 147, reach: 52, bot: .96, color: '#d9a93a',
    lore: 'Mora dentro das paredes. Onde havia um rosto, abriu um buraco de fechadura, e os dedos viraram chaves.',
    moves: [
      { k: 'q', name: 'Bote', cd: 11, d: 'salta de quatro para cima da presa. Quem é pego sangra e deixa rastro.' },
      { k: 'e', name: 'Entre paredes', cd: 22, d: 'some dentro das paredes por 4 s. Só se ouve o arranhar. Aperte de novo para sair.' },
      { k: 'r', name: 'Apagão', cd: 36, d: 'mata todas as lanternas e lampiões por 8 s e caça mais rápido no escuro.' }] },
  garca: { name: 'A Garça do Brejo', speed: 149, reach: 66, bot: 1, color: '#8fc4bd',
    lore: 'Quase cinco metros de osso molhado. As bocas presas na garganta ainda repetem os últimos pedidos de socorro.',
    moves: [
      { k: 'q', name: 'Arpão', cd: 10, d: 'dispara o bico a 9 metros e arrasta a vítima de volta.' },
      { k: 'e', name: 'Voz roubada', cd: 21, d: 'imita um companheiro ferido em outro canto do mapa.' },
      { k: 'r', name: 'Coro dos afogados', cd: 30, d: 'um grito que revela e derruba quem estiver de pé. Agachar ou se esconder salva.' }] },
  sapo: { name: 'Sapo Fanfarra', speed: 144, reach: 52, bot: .96, color: '#a3b04a',
    lore: 'A fantasia do mascote nunca foi retirada. Ela cresceu por cima dele, dentes e tudo.',
    moves: [
      { k: 'q', name: 'Língua', cd: 13, d: 'gruda em alguém a distância e puxa para a boca.' },
      { k: 'e', name: 'Ninhada', cd: 9, d: 'põe até 4 ovos que estouram em gosma, prendem e cegam.' },
      { k: 'r', name: 'Esmagar', cd: 20, d: 'salta sobre telhados e paredes. Cair em cima machuca, perto atordoa.' }] },
  rei: { name: 'Rei Bug', speed: 149, reach: 52, bot: .92, color: '#ef5f8a',
    lore: 'O chefe final de um cartucho sem etiqueta encontrou um corpo. Ele sorri quando a imagem trava.',
    moves: [
      { k: 'q', name: 'Sinal corrompido', cd: 11, d: 'atravessa paredes, inverte os controles e destrói a visão do alvo.' },
      { k: 'e', name: 'Ponto salvo', cd: 15, d: 'marca um lugar. Use de novo para reaparecer ali numa explosão de estática.' },
      { k: 'r', name: 'Tela de pausa', cd: 30, d: 'congela o mundo por 2,5 s. Quem se mexer perto dele se machuca.' }] },
  soneca: { name: 'Seu Soneca', speed: 145, reach: 52, bot: .97, color: '#8fd0dc',
    lore: 'Apresentava o programa que punha as crianças para dormir. A emissora saiu do ar com ele dentro da fantasia. Ele ainda canta.',
    moves: [
      { k: 'q', name: 'Canção de ninar', cd: 12, d: 'canta para quem está à frente: dá sono, pesa as pálpebras e as pernas. Quem já estava com sono apaga.' },
      { k: 'e', name: 'Pelúcia', cd: 10, d: 'deixa até 3 bonecos de vigia. Quem passa perto ouve o grito, fica com sono e é revelado.' },
      { k: 'r', name: 'Hora de dormir', cd: 32, d: 'todos fecham os olhos por um instante. Quando abrem, ele está atrás de alguém.' }] },
  banido: { name: 'O Banido', speed: 147, reach: 56, bot: .98, color: '#a891d6',
    lore: 'Apagaram a conta e enterraram o nome. O carimbo que o condenou fundiu no braço, ainda quente.',
    moves: [
      { k: 'q', name: 'Sentença', cd: 10, d: 'arremessa um selo em brasa. O marcado queima aos poucos e fica visível.' },
      { k: 'e', name: 'Interdição', cd: 18, d: 'lacra o lampião mais próximo por 12 s e espalha papéis que prendem os pés.' },
      { k: 'r', name: 'Rancor', cd: 32, d: 'por 8 s corre mais, bate mais rápido e enxerga todos.' }] },
};
const SURVIVORS = {
  iara: { name: 'Iara', job: 'Enfermeira', color: '#e96f5d', ab: 'Curativo', cd: 30, d: 'Recupera 50 de vida sua e de quem estiver por perto.' },
  tonho: { name: 'Tonho', job: 'Eletricista', color: '#e9c04a', ab: 'Gambiarra', cd: 28, d: 'Conserta lampiões no dobro da velocidade por 7 s.' },
  bia: { name: 'Bia', job: 'Entregadora', color: '#7fcf8a', ab: 'Arrancada', cd: 17, d: 'Dispara para a frente sem gastar fôlego.' },
  celso: { name: 'Celso', job: 'Vigia', color: '#8db4f0', ab: 'Clarão', cd: 26, d: 'Um clarão de lanterna cega o monstro à sua frente por 2,2 s.' },
};
// Cenários. A planta muda a cada partida; o jeito de jogar muda com o lugar.
const MAPS = {
  salina: { name: 'Vila da Salina', d: 'Casas de tijolo, becos e montes de sal. Muita parede para dar a volta.', cells: ['casa', 'casa', 'casa', 'pilha', 'muro', 'mata'], houses: 5, intro: 'Entrando na salina' },
  roca: { name: 'Roça do Milharal', d: 'Milho alto esconde quem anda agachado, mas correr nele balança as folhas e entrega você.', cells: ['milho', 'milho', 'milho', 'casa', 'casa', 'pilha', 'mata'], houses: 4, intro: 'Entrando na roça' },
  parque: { name: 'Parque Soninho', d: 'O parque do programa infantil, fechado há vinte anos. Aberto no meio, com carrossel, blocos e cogumelos gigantes.', cells: ['casa', 'casa', 'pilha', 'pilha', 'mata', 'muro'], houses: 4, intro: 'Entrando no parque' },
};
const HOURS = {
  tarde: { name: 'Tarde', d: 'Sol baixo e sombras longas. Anoitece durante a partida.' },
  noite: { name: 'Noite', d: 'Chuva, relâmpagos e quase nenhuma luz.' },
  neblina: { name: 'Neblina', d: 'Madrugada sem chuva. Ninguém enxerga longe, nem ele.' },
};
const ITEMS = {
  sal: { name: 'Saco de sal', d: 'joga nos olhos do monstro e o atordoa' },
  rojao: { name: 'Rojão', d: 'estoura longe e atrai o monstro' },
  remedio: { name: 'Bandagem', d: 'cura 50 de vida' },
};
const DIFF = { facil: { name: 'Calma', k: .87, cd: 1.35 }, normal: { name: 'Tensa', k: .915, cd: 1.15 }, duro: { name: 'Pesadelo', k: 1.01, cd: .85 } };
const RULES = { night: 330, need: 5, lamps: 7, repair: 40, bleed: 45, walk: 92, run: 166, crouch: 48, damage: 50, hide: 14, items: 7 };
