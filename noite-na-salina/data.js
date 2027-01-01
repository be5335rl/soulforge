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
const DIFF = { facil: { name: 'Calma', k: .87, cd: 1.35 }, normal: { name: 'Tensa', k: .915, cd: 1.15 }, duro: { name: 'Pesadelo', k: 1.01, cd: .85 } };
const RULES = { night: 330, need: 5, lamps: 7, repair: 40, bleed: 45, walk: 92, run: 166, crouch: 48, damage: 50, hide: 14 };
