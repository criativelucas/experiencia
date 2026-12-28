import './estilo.css';
import { FALAS, PORTAO, TELAS, TELAS_ATE_O_PORTAO, segundoEm, focoEm } from './roteiro.js';
import { criarTela } from './tela.js';
import { criarFilme } from './filme.js';
import { fontesProntas, pintarFala } from './letras.js';
import { criarMapa } from './mapa.js';
import { CONTATO } from './dados.js';

const $ = s => document.querySelector(s);
const corpo = document.body;
const reduzido = matchMedia('(prefers-reduced-motion: reduce)');
const empe = () => innerWidth / innerHeight < 0.85;
const suave = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const img = src => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; });

const tela = criarTela($('#tela'));
if (!tela) corpo.classList.add('so-lista'); // sem WebGL2 fica a página simples, que já está no HTML
else comecar().catch(e => { console.error(e); corpo.classList.add('so-lista'); });

function aviso(t) {
  const a = $('#aviso');
  a.textContent = t;
  a.classList.add('ver');
  clearTimeout(aviso.t);
  aviso.t = setTimeout(() => a.classList.remove('ver'), 2600);
}

async function comecar() {
  corpo.classList.add('com-filme');
  history.scrollRestoration = 'manual';
  scrollTo(0, 0);
  // celular em pé: arquivo próprio, já recortado seguindo a arara (2:3 em vez de 16:9)
  const recortado = innerWidth / innerHeight < 0.62;
  const filme = criarFilme(recortado ? 'filme/filme-em-pe.mp4' : 'filme/filme.mp4');
  tela.formato(recortado ? 2 / 3 : 16 / 9);
  const mapa = criarMapa($('#mapa'), aviso);
  const anel = $('#segurar circle:last-child'), botaoSegurar = $('#segurar');
  let solto = false, segurando = false, energia = 0, noMapa = false, clarao = 0, comecou = false;
  let dpr = 1, largura = 0, altura = 0, mx = 0, my = 0, px = 0, py = 0, vento = 0, rolagem = 0, geral = 0;
  const falas = FALAS.map(f => ({ ...f, entra: 0, sai: 0, estado: 'fora' }));

  function medir() {
    const mudou = innerWidth !== largura || Math.abs(innerHeight - altura) > 120; // a barra do celular some e volta: ignora
    dpr = Math.min(devicePixelRatio || 1, innerWidth < 820 ? 2 : 1.75);
    tela.medir(dpr);
    if (!mudou) return;
    largura = innerWidth; altura = innerHeight;
    for (const f of falas) { f.tex?.forEach(p => tela.soltarTexto(p.t)); f.tex = null; }
    trilho();
  }
  const trilho = () => { $('#trilho').style.height = `${((solto ? TELAS : TELAS_ATE_O_PORTAO) + 1) * 100}vh`; };
  const telaCheia = () => $('#trilho').offsetHeight / ((solto ? TELAS : TELAS_ATE_O_PORTAO) + 1);

  addEventListener('resize', medir);
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; } });
  addEventListener('pointerdown', () => filme.soltar(), { passive: true });
  addEventListener('touchend', () => filme.soltar(), { passive: true });

  await fontesProntas();
  medir();
  img('penas.webp').then(tela.penas).catch(() => {});
  await filme.pronto();
  filme.corta(0.05);
  corpo.classList.add('pronto');
  setTimeout(() => { comecou = true; }, reduzido.matches ? 0 : 500);
  // a cidade é pesada e só aparece no fim: vem depois
  const cidade = Promise.all([img('mapa/cidade.webp'), img('mapa/ids.png')]).then(([foto, ids]) => tela.cidade(foto, ids));
  cidade.catch(() => corpo.classList.add('so-lista'));

  // ---------- segurar para acordar
  const apertar = () => { if (!solto && corpo.classList.contains('no-portao')) { segurando = true; corpo.classList.add('segurando'); navigator.vibrate?.(12); } };
  // no portão a tela não rola com o dedo; puxar para baixo volta a história
  let dedoY = 0;
  $('#palco').addEventListener('pointerdown', e => { dedoY = e.clientY; });
  $('#palco').addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' && corpo.classList.contains('no-portao') && e.isPrimary && e.clientY - dedoY > 70) { soltarDedo(); dedoY = Infinity; scrollTo({ top: 2.2 * telaCheia(), behavior: 'smooth' }); }
  });
  const soltarDedo = () => { segurando = false; corpo.classList.remove('segurando'); };
  $('#palco').addEventListener('pointerdown', e => { if (e.isPrimary && e.button === 0 && !e.target.closest('a, button:not(#segurar)')) apertar(); });
  addEventListener('pointerup', soltarDedo);
  addEventListener('pointercancel', soltarDedo);
  addEventListener('blur', soltarDedo);
  addEventListener('contextmenu', e => { if (segurando) e.preventDefault(); });
  botaoSegurar.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); apertar(); } });
  botaoSegurar.addEventListener('keyup', soltarDedo);
  // leitor de tela e teclado de acessibilidade só conseguem "clicar": vale como segurar até o fim
  botaoSegurar.addEventListener('click', e => { if (e.detail === 0 && !solto) energia = 0.6; });

  function acordou() {
    solto = true;
    corpo.classList.remove('no-portao', 'segurando');
    corpo.classList.add('acordou', 'continua');
    $('#role').textContent = 'agora role';
    navigator.vibrate?.([20, 40, 60]);
    trilho();
    scrollTo(0, (TELAS_ATE_O_PORTAO + 0.02) * telaCheia());
    tela.semear([0, 1, 2, 0, 1, 2, 4, 6]);
  }

  $('#pular').addEventListener('click', async () => {
    solto = true; energia = 1;
    corpo.classList.remove('no-portao');
    corpo.classList.add('acordou');
    trilho();
    tela.semear([0, 1, 2, 0, 1, 2, 4, 6]);
    clarao = 1;
    await cidade.catch(() => {});
    scrollTo(0, TELAS * telaCheia());
    filme.corta(39.9);
  });
  $('#inicio').addEventListener('click', () => { clarao = 1; mapa.abrir(null); scrollTo(0, 0); filme.corta(0.05); });

  // ---------- cada quadro
  let antes = performance.now();
  function quadro(agora) {
    requestAnimationFrame(quadro);
    const dt = Math.min((agora - antes) / 1000, 0.1);
    antes = agora;
    const t = agora / 1000, telas = scrollY / telaCheia();
    const s = filme.segundo;
    vento += (telas - rolagem) * 0.9; // rolar levanta vento nas penas
    rolagem = telas;
    mx += (px - mx) * (1 - Math.exp(-dt * 3)); my += (py - my) * (1 - Math.exp(-dt * 3));
    clarao = Math.max(0, clarao - dt * 1.3);

    // para onde o filme vai
    if (comecou) {
      const portao = !solto && telas > TELAS_ATE_O_PORTAO - 0.06;
      corpo.classList.toggle('no-portao', portao && s > 7);
      if (portao && (energia > 0 || segurando || s >= PORTAO.de - 0.15)) {
        const passou = s > 12.3; // a arara já saiu do papel: termina sozinha
        if (segurando || passou || energia >= 0.6) { energia = Math.max(energia, 0.01); filme.leva(PORTAO.ate + 0.3, passou ? 0.55 : 0.75); }
        else { filme.leva(PORTAO.de); energia = 0; }
        const progresso = suave(PORTAO.de, 12.3, s);
        anel.style.strokeDashoffset = String(100 - progresso * 100);
        botaoSegurar.style.setProperty('--p', progresso.toFixed(3));
        if (s >= PORTAO.ate - 0.2) acordou();
      } else {
        const alvo = segundoEm(telas);
        const longe = Math.abs(alvo - s);
        if (longe > 7) { clarao = Math.max(clarao, 0.9); filme.corta(alvo); }
        else filme.leva(alvo);
      }
    }

    const q = filme.quadro();
    if (q) tela.quadroDoFilme(q);

    // cidade: assume quando o filme chega ao último quadro, que é a mesma imagem
    const chegou = solto && s > 39.55 && telas > TELAS - 0.5 && tela.temCidade();
    if (chegou !== noMapa) { noMapa = chegou; corpo.classList.toggle('no-mapa', chegou); mapa.ativar(chegou); }
    geral += ((noMapa ? 1 : 0) - geral) * (1 - Math.exp(-dt * 7));
    if (geral < 0.002) geral = 0;

    const respira = reduzido.matches ? 0 : 1;
    const treme = segurando ? 0.004 * suave(8.2, 10.5, s) : 0;
    const cena = {
      t, foco: recortado ? 0.5 : focoEm(s), zoom: 1.045 + respira * 0.012 * Math.sin(t * 0.35) + (segurando ? 0.03 * suave(8, 12, s) : 0),
      mx: mx * respira + (Math.random() - 0.5) * treme * 60, my: my * respira + (Math.random() - 0.5) * treme * 60,
      branco: Math.max(clarao, 1 - suave(0, 1, (t - inicio) / 1.6)),
    };
    if (geral < 0.999) {
      tela.filme(cena);
      const letras = f => desenharFala(f, s, dt, cena);
      falas.filter(f => f.atras).forEach(letras);
      const papel = suave(6.2, 8, s) * (1 - suave(16, 17.5, s)), pena = suave(17, 18.5, s) * (1 - suave(34, 36, s));
      const forca = Math.max(0.12, papel * (0.35 + 0.65 * suave(9.5, 11.5, s)), pena * 0.62) * (s < 5 ? suave(4.5, 5, s) : 1);
      if (respira) tela.soltas(cena, forca, vento, s < 16 ? [.92, .86, .78] : s > 27 ? [1, .93, .86] : [1, 1, 1]);
      falas.filter(f => !f.atras).forEach(letras);
    }
    if (geral > 0) {
      const m = mapa.quadro(dt, mx * respira, my * respira);
      tela.desenharCidade({ ...m, t: t * respira, geral, nuvem: Math.max(0, clarao - 0.05) });
    }
    $('#fio').style.transform = `scaleX(${Math.min(1, s / 39.5).toFixed(4)})`;
    corpo.classList.toggle('claro', s < 4.6 || (s > 34.2 && s < 36));
    corpo.classList.toggle('rolou', telas > 0.25);
    if (telas > TELAS_ATE_O_PORTAO + 0.25) corpo.classList.remove('continua');
    corpo.classList.toggle('esperando', filme.esperando);
  }

  function desenharFala(f, s, dt, cena) {
    const dentro = comecou && s >= f.de && s < f.ate;
    if (dentro) { f.estado = 'dentro'; f.sai = Math.max(0, f.sai - dt * 3); f.entra = Math.min(1, f.entra + dt / 1.15); }
    else if (f.estado === 'dentro') { f.sai = Math.min(1, f.sai + dt / 0.65); if (f.sai >= 1) { f.estado = 'fora'; f.entra = f.sai = 0; } }
    // as letras são imagens grandes: nascem pouco antes de entrar e somem da memória depois
    const perto = s > f.de - 1.6 && s < f.ate + 1.6;
    if (!perto && f.estado === 'fora' && f.tex) { f.tex.forEach(p => tela.soltarTexto(p.t)); f.tex = null; }
    if (perto && !f.tex) {
      const { grande, fino } = pintarFala(f, innerWidth, innerHeight, dpr);
      // nunca encosta no nome lá em cima
      const y = Math.max(empe() ? f.yEmPe ?? f.y : f.y, 60 / innerHeight - fino.dy + fino.altura * 0.21);
      f.tex = [[grande, f.atras], [fino, false]].map(([p, atras]) => ({ t: tela.texto(p.c), atras, caixa: [0.5, y + p.dy, p.largura, p.altura] }));
    }
    if (f.estado === 'fora' || !f.tex) return;
    const anda = Math.min(1, Math.max(0, (s - f.de) / (f.ate - f.de)));
    f.tex.forEach(({ t, atras, caixa }, i) => {
      const e = Math.min(1, Math.max(0, f.entra * 1.18 - i * 0.18)); // a cursiva chega um tiquinho depois
      tela.letra(cena, t, caixa, {
        entra: 1 - (1 - e) ** 2.2, sai: f.sai ** 1.4, atras,
        escala: 0.97 + anda * 0.05 + f.sai * f.sai * 0.28, dx: -mx * 0.006, dy: -my * 0.006 - f.sai * f.sai * i * 0.04,
        brilho: f.tinta === 'escura' ? [.75, .82, .86] : [1, .78, .42],
      });
    });
  }
  const inicio = performance.now() / 1000;
  requestAnimationFrame(quadro);
  if (import.meta.env.DEV) window.__exp = { filme, falas, mapa, get s() { return filme.segundo; } };
}

$('#quero').href = CONTATO.whatsapp;
