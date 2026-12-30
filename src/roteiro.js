// O roteiro do filme: o que aparece em cada segundo e quanto a pessoa rola para chegar lá.
// Um filme só, de 9 cenas emendadas (scripts/montar-filme.sh):
//   0–8 a multidão de papel · 8–16 a fábrica · 16–24 a chuva · 24–32 a pena escondida · 32–40 a luz volta
//   40–46,25 a arara nasce · e do VOO em diante, 8 s cada: a floresta, as nuvens, a cidade
export const VOO = 46.25;
export const DURACAO = VOO + 24;
export const PAPEL = { chuva: 17.5, nasce: 41 };

// miudo = cursiva fina; graudo = letra gigante. atras: a arara passa na frente da letra gigante (nunca da cursiva). vao: abre espaço no meio para ela.
// y: centro, 0 topo, 1 base. teto: altura máxima da letra gigante, em telas. linha: não quebra em duas no celular.
export const FALAS = [
  // o que acontece
  { de: 0.0, ate: 1.6, miudo: 'alguém abriu o', graudo: 'seu site', tinta: 'escura', y: 0.33 },
  { de: 2.1, ate: 3.6, miudo: 'deu uma olhada', graudo: 'e foi embora', tinta: 'escura', y: 0.33 },
  { de: 5.7, ate: 7.7, miudo: 'porque ele era', graudo: 'igual a todos', tinta: 'clara', y: 0.3 },
  // por quê
  { de: 10.2, ate: 12.4, miudo: 'a mesma foto, o mesmo texto,', graudo: 'o mesmo molde', tinta: 'clara', y: 0.3 },
  { de: 13.3, ate: 15.5, miudo: 'feito só para', graudo: 'dizer que tem', tinta: 'clara', y: 0.3 },
  // o que isso custa
  { de: 19.0, ate: 21.0, miudo: 'e o que é igual', graudo: 'ninguém lembra', tinta: 'clara', y: 0.27 },
  { de: 21.7, ate: 23.8, miudo: 'nem na hora', graudo: 'de comprar', tinta: 'clara', y: 0.27 },
  // a virada
  { de: 25.0, ate: 26.9, miudo: 'só que o seu negócio', graudo: 'não é igual', tinta: 'clara', y: 0.25 },
  { de: 29.1, ate: 31.6, miudo: 'por dentro, ele', graudo: 'tem cor', tinta: 'arara', y: 0.19, teto: 0.25, linha: true },
  { de: 36.2, ate: 39.2, miudo: 'então por que o site', graudo: 'seria cinza?', tinta: 'clara', y: 0.26, teto: 0.3 },
  // a resposta
  { de: VOO + 1.1, ate: VOO + 3.1, miudo: 'seu site não precisa ser', graudo: 'chato', tinta: 'clara', y: 0.6, yEmPe: 0.77, atras: true },
  { de: VOO + 5.2, ate: VOO + 8.3, miudo: 'ele pode ser', graudo: 'vi vo', tinta: 'clara', y: 0.58, yEmPe: 0.235, atras: true, vao: true },
  { de: VOO + 11.7, ate: VOO + 13.7, miudo: 'e quem entra', graudo: 'não esquece', tinta: 'clara', y: 0.24, atras: true },
  { de: VOO + 14.4, ate: VOO + 16.5, miudo: 'muito prazer,', graudo: 'Lucas Antonio', tinta: 'clara', y: 0.3, atras: true },
  { de: VOO + 18.3, ate: VOO + 19.9, miudo: 'eu faço sites', graudo: 'assim', tinta: 'clara', y: 0.46 },
];

// [quanto rolou, em telas → segundo do filme]. Onde há letra, o filme anda mais devagar.
const TRILHO = [
  [0, 0.25], [0.8, 1.35], [1, 2.1], [1.6, 3.2], [2, 5.7], [2.8, 7.5], [2.95, 8.6],
  [3.5, 11], [4.1, 12.4], [4.4, 13.7], [5.2, 15.4], [5.8, 19],
  [6.6, 20.6], [7.1, 22], [7.8, 23.6], [8.2, 25.3], [8.9, 26.8], [9.5, 29.2],
  [10.3, 31.2], [11, 36.2], [11.9, 38.9], [12.3, 41], [13.4, VOO],
  [14.1, VOO + 1.4], [14.9, VOO + 2.6], [16, VOO + 5.9], [17.1, VOO + 8.1], [18, VOO + 12.2], [18.9, VOO + 13.6],
  [19.7, VOO + 15], [20.5, VOO + 16.3], [21.6, VOO + 19.8], [23, DURACAO],
];
export const TELAS = TRILHO.at(-1)[0];

const entre = (lista, x) => {
  for (let i = 1; i < lista.length; i++) if (x <= lista[i][0]) { const [a, m] = lista[i - 1], [b, n] = lista[i]; return m + (n - m) * (x - a) / (b - a); }
  return lista.at(-1)[1];
};
export const segundoEm = telas => entre(TRILHO, Math.max(0, telas));

// Onde a câmera olha em cada segundo (0 esquerda, 1 direita). Só pesa em tela em pé, que mostra um pedaço da largura.
// Quem muda aqui roda scripts/montar-filme.sh: o arquivo do celular já vem recortado por esta lista.
export const FOCO = [
  [0, .5], [5.6, .5], [6.4, .53], [9.5, .53], [12.5, .5], [17.5, .5], [19, .48], [25, .48], [28, .5], [33.5, .5], [36, .53], [VOO, .53],
  [VOO + 1.4, .61], [VOO + 2.6, .575], [VOO + 4, .5], [VOO + 8, .5], [VOO + 9.5, .55], [VOO + 11.3, .52], [VOO + 12.5, .48], [VOO + 14, .4], [VOO + 16, .36], [VOO + 17, .42], [VOO + 18.4, .5], [DURACAO, .495],
];
export const focoEm = s => entre(FOCO, s);
