// O roteiro do filme: o que aparece em cada segundo e quanto a pessoa rola para chegar lá.
// Um filme só, de 40 s, feito de 5 cenas de 8 s emendadas:
//   0–8 a multidão de papel · 8–16 a metamorfose · 16–24 o voo · 24–32 as nuvens · 32–40 a cidade
export const DURACAO = 40;
export const PORTAO = { de: 7.9, ate: 15.9 }; // só passa daqui segurando o toque

// miudo = cursiva fina; graudo = letra gigante. atras: a arara passa na frente da letra gigante (nunca da cursiva). vao: abre espaço no meio para ela. y: centro, 0 topo, 1 base.
export const FALAS = [
  { de: 0.0, ate: 2.0, miudo: 'alguém abriu o', graudo: 'seu site', tinta: 'escura', y: 0.33 },
  { de: 2.7, ate: 4.5, miudo: 'deu uma olhada', graudo: 'e foi embora', tinta: 'escura', y: 0.33 },
  { de: 5.7, ate: 7.7, miudo: 'porque ele era', graudo: 'igual a todos', tinta: 'clara', y: 0.3 },
  { de: 17.1, ate: 19.1, miudo: 'seu site não precisa ser', graudo: 'chato', tinta: 'clara', y: 0.6, yEmPe: 0.77, atras: true },
  { de: 21.2, ate: 24.3, miudo: 'ele pode ser', graudo: 'vi vo', tinta: 'clara', y: 0.58, yEmPe: 0.235, atras: true, vao: true },
  { de: 27.7, ate: 29.7, miudo: 'e quem entra', graudo: 'não esquece', tinta: 'clara', y: 0.24, atras: true },
  { de: 30.4, ate: 32.5, miudo: 'muito prazer,', graudo: 'Lucas Antonio', tinta: 'clara', y: 0.3, atras: true },
  { de: 34.3, ate: 35.9, miudo: 'eu faço sites', graudo: 'assim', tinta: 'clara', y: 0.46 },
];

// [quanto rolou, em telas → segundo do filme]. Onde há letra, o filme anda mais devagar.
const TRILHO = [
  [0, 0.25], [0.9, 1.7], [1.7, 4.2], [2.6, 7.2], [3, 7.9], // até o portão
  [3.001, 15.9], [3.7, 17.4], [4.5, 18.6], [5.6, 21.9], [6.8, 24.1], [7.8, 28.2], [8.7, 29.6], [9.5, 31], [10.3, 32.3], [11.5, 35.8], [13, 40],
];
export const TELAS_ATE_O_PORTAO = 3;
export const TELAS = 13;

export function segundoEm(telas) {
  const t = Math.max(0, Math.min(TELAS, telas));
  for (let i = 1; i < TRILHO.length; i++) {
    const [a, sa] = TRILHO[i - 1], [b, sb] = TRILHO[i];
    if (t <= b) return sa + (sb - sa) * (t - a) / (b - a);
  }
  return DURACAO;
}


// Onde a câmera olha em cada segundo (0 esquerda, 1 direita). Só pesa em tela em pé, que mostra um pedaço da largura.
// Quem muda aqui roda scripts/montar-filme.sh: o arquivo do celular já vem recortado por esta lista.
export const FOCO = [[0, .5], [5.6, .5], [6.4, .53], [16, .53], [17.4, .61], [18.6, .575], [20, .5], [24, .5], [25.5, .55], [27.3, .52], [28.5, .48], [30, .4], [32, .36], [33, .42], [34.4, .5], [40, .495]];
export function focoEm(s) {
  for (let i = 1; i < FOCO.length; i++) if (s <= FOCO[i][0]) { const [a, x] = FOCO[i - 1], [b, y] = FOCO[i]; return x + (y - x) * (s - a) / (b - a); }
  return FOCO.at(-1)[1];
}
