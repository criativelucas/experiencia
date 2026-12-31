import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { FALAS, TELAS, DURACAO, VOO, PAPEL, segundoEm, tetoEm, focoEm } from '../src/roteiro.js';
import { PROJETOS, CONTATO } from '../src/dados.js';
import { crc16, pixCopiaECola } from '../src/pix.js';
import { htmlLista } from '../src/lista.js';

const PREDIOS = JSON.parse(readFileSync('src/predios.json'));

test('rolar sempre leva o filme para a frente, do começo ao último quadro', () => {
  let antes = -1;
  for (let t = 0; t <= TELAS; t += 0.05) { const s = segundoEm(t); assert.ok(s >= antes, `voltou em ${t}`); antes = s; }
  assert.equal(segundoEm(TELAS), DURACAO);
  assert.equal(segundoEm(TELAS + 5), DURACAO);
});
test('as falas não se atropelam e nenhuma cai enquanto a arara nasce', () => {
  FALAS.forEach((f, i) => {
    assert.ok(f.ate > f.de);
    if (i) assert.ok(f.de - FALAS[i - 1].ate >= 0.5, `${f.graudo} entra em cima da anterior`);
    assert.ok(f.ate <= PAPEL.nasce || f.de >= VOO, f.graudo);
  });
});
test('cada fala ganha mais de uma tela de rolagem, e nada pede para segurar', () => {
  for (const f of FALAS) {
    let telas = 0;
    for (let t = 0; t <= TELAS; t += 0.01) { const s = segundoEm(t); if (s >= f.de && s < f.ate) telas += 0.01; }
    assert.ok(telas >= 1.4, `${f.graudo}: ${telas.toFixed(2)}`);
  }
  assert.doesNotMatch(readFileSync('index.html', 'utf8') + readFileSync('src/main.js', 'utf8'), /segur(ar|e)\b/i);
});
test('dá tempo de ler cada fala, rolando sem parar ou aos deslizes', () => {
  const continuo = t => t; // uma tela por segundo
  const deslizes = t => Math.floor(t / 2) * 2 + 2 * (1 - (1 - Math.min(1, (t % 2) / 0.8)) ** 3); // duas telas de uma vez, a cada 2 s
  for (const rolar of [continuo, deslizes]) {
    const tempo = FALAS.map(() => 0), dt = 1 / 60;
    for (let t = 0, s = 0.05; t < 120; t += dt) { // mesma conta do filme.leva
      const falta = segundoEm(rolar(t)) - s;
      if (falta > 0.05) s += dt * Math.round(Math.max(0.5, Math.min(tetoEm(s, falta), falta * 1.7)) * 4) / 4;
      const i = FALAS.findIndex(f => s >= f.de && s < f.ate);
      if (i >= 0) tempo[i] += dt;
    }
    FALAS.forEach((f, i) => assert.ok(tempo[i] >= 1.25, `${rolar.name}, ${f.graudo}: ${tempo[i].toFixed(2)} s`));
  }
});
test('o olhar da câmera fica dentro do quadro', () => { for (let s = 0; s <= DURACAO; s += 0.5) assert.ok(focoEm(s) > 0.19 && focoEm(s) < 0.81); });
test('20 projetos, cada um com prédio, imagem e link próprios', () => {
  assert.equal(PROJETOS.length, 20);
  for (const p of PROJETOS) {
    assert.ok(PREDIOS[p.id], `sem prédio: ${p.id}`);
    assert.ok(existsSync('public/' + p.img), `sem imagem: ${p.id}`);
    assert.match(p.url, /^https:\/\//);
  }
  assert.equal(Object.keys(PREDIOS).length, 21); // 20 + a cúpula do contato
  assert.equal(new Set(PROJETOS.map(p => p.url)).size, 20);
});
test('nenhum texto visível fala de código', () => {
  const visivel = htmlLista().replace(/<[^>]+>/g, ' ') + FALAS.map(f => f.miudo + f.graudo).join(' ');
  assert.doesNotMatch(visivel, /github|c[oó]digo|three\.?js|webgl|react/i);
});
test('versão em texto traz todos os projetos e o WhatsApp', () => {
  const h = htmlLista();
  for (const p of PROJETOS) assert.ok(h.includes(p.url));
  assert.ok(h.includes(CONTATO.whatsapp) && CONTATO.whatsapp.startsWith('https://wa.me/5592993625934'));
});
test('Pix no padrão do Banco Central', () => {
  assert.equal(crc16('123456789'), '29B1');
  const c = pixCopiaECola({ chave: CONTATO.pixChave, nome: CONTATO.nome, cidade: CONTATO.cidade });
  assert.equal(c.slice(-4), crc16(c.slice(0, -4)));
});
test('os dois arquivos do filme existem', () => { for (const f of ['filme', 'filme-em-pe']) assert.ok(existsSync(`public/filme/${f}.mp4`)); });
test('trabalhos por conta própria dizem em quem se inspiram, sem aviso na ficha', () => {
  for (const id of ['bibleproject', 'direcional', 'dois-dedos', 'kurzgesagt']) assert.match(PROJETOS.find(p => p.id === id).texto, /Inspirad[oa] n[oa] /);
  assert.doesNotMatch(htmlLista(), /conceito/i);
});
