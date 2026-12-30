// Pinta cada fala numa imagem: a cursiva fina em cima da palavra gigante.
const GRAUDA = '"Big Shoulders Display", "Arial Narrow", Impact, sans-serif';
const MIUDA = '"Instrument Serif", Georgia, serif';
const TINTA = { escura: '#15191d', clara: '#fffaf1', arara: '#ff4a2b' };

export const fontesProntas = () => Promise.race([
  Promise.all([document.fonts.load(`900 100px ${GRAUDA}`, 'VIVO'), document.fonts.load(`italic 400 40px ${MIUDA}`, 'alguém')]),
  new Promise(r => setTimeout(r, 3500)),
]);

export function pintarFala({ miudo, graudo, tinta, vao, linha, teto: limite = 1 }, largura, altura, dpr) {
  const g = document.createElement('canvas').getContext('2d');
  const empe = largura / altura < 0.85;
  const texto = graudo.toUpperCase();
  const linhas = empe && texto.includes(' ') && !vao && !linha ? quebrar(texto) : [vao && empe ? texto.replace(' ', '') : texto];

  g.font = `900 100px ${GRAUDA}`;
  g.letterSpacing = '-1px';
  g.wordSpacing = vao && !empe ? '34px' : '0px'; // o vão por onde a arara passa
  const maior = Math.max(...linhas.map(l => g.measureText(l).width)) / 100;
  const cabe = largura * (empe ? 0.88 : 0.84) / maior;
  const teto = altura * Math.min(limite, empe ? 0.3 : linhas[0].length <= 5 ? 0.6 : 0.42);
  const corpo = Math.min(cabe, teto), passo = corpo * (linhas.length > 1 ? 0.85 : 0.8);
  const fina = Math.max(empe ? 27 : 26, Math.min(corpo * 0.24, largura * (empe ? 0.085 : 0.045)));

  // duas imagens: a gigante pode ficar atrás da arara, a cursiva fica sempre na frente
  const bloco = passo * linhas.length, ar = fina * 0.34 + (/[ÁÂÃÉÊÍÓÔÕÚ]/.test(linhas[0]) ? corpo * 0.13 : 0); // ar: respiro entre a cursiva e a letra, maior se ela tem acento
  const grande = folha(maior * corpo, bloco, corpo * 0.22, dpr, tinta, corpo * 0.14, g => {
    g.font = `900 ${corpo}px ${GRAUDA}`;
    g.letterSpacing = `${-corpo * 0.01}px`;
    if (vao && !empe) g.wordSpacing = `${corpo * 0.34}px`;
    linhas.forEach((t, i) => g.fillText(t, 0, passo * (i + 1) - corpo * 0.045));
  });
  const fino = folha(miudo.length * fina * 0.46, fina, fina * 0.7, dpr, tinta, fina * 0.4, g => {
    g.font = `italic 400 ${fina}px ${MIUDA}`;
    g.letterSpacing = '-0.3px';
    g.fillText(miudo, 0, fina * 0.78);
  });
  const total = fina + ar + bloco, emTela = f => ({ c: f.c, largura: f.l / largura, altura: f.a / altura });
  return { grande: { ...emTela(grande), dy: (fina + ar + bloco / 2 - total / 2) / altura }, fino: { ...emTela(fino), dy: (fina / 2 - total / 2) / altura } };
}

// Folha transparente com sobra em volta (o borrão e a sombra precisam dela); desenha com a origem no topo, ao centro.
function folha(l, a, sobra, dpr, tinta, sombra, desenhar) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), L = l + sobra * 2, A = a + sobra * 2;
  const e = Math.min(dpr, 4096 / L);
  c.width = Math.ceil(L * e);
  c.height = Math.ceil(A * e);
  g.scale(c.width / L, c.height / A);
  g.translate(L / 2, sobra);
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillStyle = TINTA[tinta];
  if (tinta !== 'escura') { g.shadowColor = 'rgba(12,10,6,.36)'; g.shadowBlur = sombra * e; }
  desenhar(g);
  return { c, l: L, a: A };
}

// Duas linhas de tamanho parecido: "NÃO / ESQUECE", "IGUAL / A TODOS"
function quebrar(t) {
  const p = t.split(' ');
  let melhor = [t], dif = Infinity;
  for (let i = 1; i < p.length; i++) {
    const a = p.slice(0, i).join(' '), b = p.slice(i).join(' ');
    if (Math.abs(a.length - b.length) < dif) { dif = Math.abs(a.length - b.length); melhor = [a, b]; }
  }
  return melhor;
}
