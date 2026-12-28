import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { FALAS, PORTAO, TELAS, TELAS_ATE_O_PORTAO, DURACAO, segundoEm, focoEm } from '../src/roteiro.js';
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
test('antes do portão a história para no pássaro de papel; depois, continua de onde a arara nasceu', () => {
  assert.equal(segundoEm(TELAS_ATE_O_PORTAO), PORTAO.de);
  assert.ok(segundoEm(TELAS_ATE_O_PORTAO + 0.01) >= PORTAO.ate);
});
test('as falas não se atropelam e nenhuma cai durante a metamorfose', () => {
  FALAS.forEach((f, i) => {
    assert.ok(f.ate > f.de);
    if (i) assert.ok(f.de - FALAS[i - 1].ate >= 0.5, `${f.graudo} entra em cima da anterior`);
    assert.ok(f.ate <= PORTAO.de || f.de >= PORTAO.ate, f.graudo);
  });
});
test('o olhar da câmera fica dentro do quadro', () => { for (let s = 0; s <= 40; s += 0.5) assert.ok(focoEm(s) > 0.19 && focoEm(s) < 0.81); });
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
