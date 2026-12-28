// A cidade: passar o mouse acende o prédio, tocar abre o projeto. A cúpula do centro é o contato.
import PREDIOS from './predios.json';
import { PROJETOS, CONTATO } from './dados.js';
import { pixCopiaECola } from './pix.js';

export const ORDEM = Object.keys(PREDIOS); // mesma ordem das cores em mapa/ids.png
const PROP = 16 / 9;
const GRUPOS = [['sites', 'Sites'], ['apps', 'Apps'], ['jogos', 'Jogos']];
const projeto = id => PROJETOS.find(p => p.id === id);
const meio = id => { const [a, b, c, d] = PREDIOS[id]; return [(a + c) / 2, (b + d) / 2]; };

// Pedaço da foto que cabe na tela, sem passar da beirada. sobra: quanto pode descer além dela
// (no celular a ficha cobre a parte de baixo, então ninguém vê esse pedaço vazio).
export function janelaDe({ x, y, zoom, sobra = 0 }, largura, altura) {
  const at = largura / altura;
  const l = Math.min(1, at / PROP) / zoom, a = Math.min(1, PROP / at) / zoom;
  const cx = Math.max(l / 2, Math.min(1 - l / 2, x)), cy = Math.max(a / 2, Math.min(1 - a / 2 + sobra, y));
  return [cx - l / 2, cy - a / 2, l, a];
}

export function criarMapa(raiz, aoFalar) {
  const contato = 'estudio';
  raiz.innerHTML = `
    <div class="pinos">${ORDEM.map(id => {
      const p = projeto(id);
      return `<button type="button" class="pino" data-id="${id}" data-grupo="${p ? p.categoria : 'contato'}"><span>${p ? p.nome : 'Fale comigo'}</span></button>`;
    }).join('')}</div>
    <div class="cabeca"><p>Cada prédio é um projeto meu.</p><h2><span class="largo">Entre em qualquer um.</span><span class="em-pe">Arraste e entre.</span></h2></div>
    <div class="nomes" hidden></div>
    <div class="grupos" role="group" aria-label="Destacar">${GRUPOS.map(([id, nome]) => `<button type="button" data-grupo="${id}" aria-pressed="false">${nome}</button>`).join('')}</div>
    <aside class="ficha" aria-live="polite" inert><button type="button" class="fechar" aria-label="Fechar"></button><div class="miolo"></div>
      <div class="vizinhos"><button type="button" data-anda="-1" aria-label="Projeto anterior"></button><button type="button" data-anda="1" aria-label="Próximo projeto"></button></div></aside>`;
  const $ = s => raiz.querySelector(s);
  const pinos = [...raiz.querySelectorAll('.pino')], ficha = $('.ficha'), miolo = $('.miolo');
  const acesos = new Float32Array(ORDEM.length);
  const alvo = { x: 0.495, y: 0.5, zoom: 1, sobra: 0 }, cam = { ...alvo };
  let sobre = null, aberto = null, grupo = null, arrasto = null, impulso = 0, liga = 0, ativo = false, foco = null;

  const conteudo = id => {
    const p = projeto(id);
    if (p) return `<img src="${p.img}"${p.enquadra ? ` style="object-position:${p.enquadra}"` : ''} alt="Tela de ${p.nome}" width="640" height="480"><p class="tipo">${p.conceito ? 'Conceito meu, sem vínculo com a marca' : { sites: 'Site', apps: 'App', jogos: 'Jogo gratuito' }[p.categoria]}</p><h3>${p.nome}</h3><p>${p.texto}</p><a class="botao" href="${p.url}" target="_blank" rel="noopener">${p.categoria === 'jogos' ? 'Jogar agora' : 'Experimentar'} <i aria-hidden="true">↗</i></a>`;
    return `<img class="retrato" src="sobre/lucas.webp" alt="Lucas Antonio" width="600" height="772"><p class="tipo">Manaus, Amazonas</p><h3>Lucas Antonio</h3><p>Seu site também pode deixar alguém parado na tela, rolando só para ver o que vem depois. Me conta o que você faz e eu te mostro como.</p>
      <a class="botao" href="${CONTATO.whatsapp}" target="_blank" rel="noopener">Quero um site assim <i aria-hidden="true">↗</i></a>
      <details><summary>Apoiar com um Pix</summary><div class="pix"><img src="pix.svg" alt="QR code do Pix" width="160" height="160"><div><p>Os jogos são gratuitos. Qualquer valor ajuda os próximos a nascer.</p><button type="button" class="copiar">Copiar chave Pix</button></div></div></details>`;
  };

  function abrir(id) {
    const antes = aberto;
    aberto = id;
    raiz.classList.toggle('com-ficha', !!id);
    document.body.classList.toggle('ficha-aberta', !!id);
    ficha.inert = !id;
    pinos.forEach(p => p.classList.toggle('aberto', p.dataset.id === id));
    if (!id) {
      Object.assign(alvo, innerWidth > innerHeight ? { zoom: 1, x: 0.495, y: 0.5, sobra: 0 } : { zoom: 1, y: 0.5, sobra: 0 });
      if (antes) pinos.find(p => p.dataset.id === antes).focus({ preventScroll: true });
      foco = null;
      return;
    }
    miolo.innerHTML = conteudo(id);
    miolo.scrollTop = 0;
    ficha.classList.toggle('do-contato', id === contato);
    const [x, y] = meio(id), empe = innerWidth / innerHeight < 0.85;
    // deixa o prédio no espaço que a ficha não cobre
    const zoom = empe ? 1.25 : 1.75, [, , l, a] = janelaDe({ x, y, zoom }, innerWidth, innerHeight);
    Object.assign(alvo, empe ? { zoom, x, y: y + a * 0.31, sobra: 0.6 } : { zoom, x: x + l * 0.17, y, sobra: 0 });
    $('.fechar').focus({ preventScroll: true });
  }

  raiz.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) { if (aberto && !e.target.closest('.ficha')) abrir(null); return; }
    if (b.classList.contains('pino')) return abrir(b.dataset.id);
    if (b.classList.contains('fechar')) return abrir(null);
    if (b.dataset.anda) { const i = ORDEM.indexOf(aberto) + Number(b.dataset.anda); return abrir(ORDEM[(i + ORDEM.length) % ORDEM.length]); }
    if (b.classList.contains('copiar')) {
      const cod = pixCopiaECola({ chave: CONTATO.pixChave, nome: CONTATO.nome, cidade: CONTATO.cidade });
      (navigator.clipboard ? navigator.clipboard.writeText(cod) : Promise.reject()).then(() => aoFalar('Pix copiado. Obrigado!'), () => window.prompt('Copie o Pix:', cod));
      return;
    }
    if (b.closest('.grupos')) {
      grupo = grupo === b.dataset.grupo ? null : b.dataset.grupo;
      raiz.querySelectorAll('.grupos button').forEach(o => o.setAttribute('aria-pressed', String(o.dataset.grupo === grupo)));
      raiz.dataset.grupo = grupo || '';
      // no celular o prédio aceso pode estar fora da tela: os nomes do grupo aparecem numa fila que rola
      const nomes = $('.nomes');
      nomes.hidden = !grupo;
      nomes.innerHTML = PROJETOS.filter(p => p.categoria === grupo).map(p => `<button type="button" data-abre="${p.id}">${p.nome}</button>`).join('');
      nomes.scrollLeft = 0;
      return;
    }
    if (b.dataset.abre) abrir(b.dataset.abre);
  });
  for (const p of pinos) {
    p.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') sobre = p.dataset.id; });
    p.addEventListener('pointerleave', () => { if (sobre === p.dataset.id) sobre = null; });
    p.addEventListener('focus', () => { foco = p.matches(':focus-visible') ? p.dataset.id : null; if (foco && !aberto) alvo.x = meio(foco)[0]; });
    p.addEventListener('blur', () => { foco = null; });
  }
  addEventListener('keydown', e => { if (e.key === 'Escape' && aberto) abrir(null); });

  // arrastar passeia pela cidade (no celular ela é mais larga que a tela)
  raiz.addEventListener('pointerdown', e => { if (e.isPrimary && !aberto && !e.target.closest('.ficha, .grupos, .nomes')) { arrasto = { x: e.clientX, id: e.pointerId, andou: 0, v: 0 }; impulso = 0; } });
  addEventListener('pointermove', e => {
    if (!arrasto || e.pointerId !== arrasto.id) return;
    const dx = e.clientX - arrasto.x;
    arrasto.x = e.clientX; arrasto.andou += Math.abs(dx); arrasto.v = dx;
    const [, , l] = janelaDe(cam, innerWidth, innerHeight);
    alvo.x = Math.max(l / 2, Math.min(1 - l / 2, alvo.x - dx / innerWidth * l));
  });
  const largar = e => { if (arrasto && e.pointerId === arrasto.id) { impulso = arrasto.v; raiz.classList.toggle('arrastou', arrasto.andou > 8); arrasto = null; setTimeout(() => raiz.classList.remove('arrastou'), 0); } };
  addEventListener('pointerup', largar);
  addEventListener('pointercancel', largar);
  raiz.addEventListener('click', e => { if (raiz.classList.contains('arrastou')) { e.stopPropagation(); e.preventDefault(); } }, true);

  return {
    abrir,
    get aberto() { return aberto; },
    ativar(sim) {
      if (sim === ativo) return;
      ativo = sim;
      raiz.classList.toggle('ligado', sim);
      raiz.inert = !sim;
      if (!sim && aberto) abrir(null);
      if (sim) Object.assign(cam, { x: 0.495, y: 0.5, zoom: 1, sobra: 0 }), Object.assign(alvo, cam);
    },
    // anda a câmera e devolve o que a tela precisa desenhar
    quadro(dt, mx, my) {
      if (!arrasto && Math.abs(impulso) > 0.2) { const [, , l] = janelaDe(cam, innerWidth, innerHeight); alvo.x = Math.max(l / 2, Math.min(1 - l / 2, alvo.x - impulso / innerWidth * l)); impulso *= Math.exp(-dt * 4); }
      const k = 1 - Math.exp(-dt * (arrasto ? 18 : 3.6));
      for (const c of ['x', 'y', 'zoom', 'sobra']) cam[c] += (alvo[c] - cam[c]) * k;
      const vivo = aberto || sobre || foco;
      const quer = id => (vivo ? id === vivo : grupo ? projeto(id)?.categoria === grupo : false) ? 1 : 0;
      ORDEM.forEach((id, i) => { acesos[i] += (quer(id) - acesos[i]) * (1 - Math.exp(-dt * 9)); });
      liga += ((vivo || grupo ? (aberto ? 0.85 : 0.62) : 0) - liga) * (1 - Math.exp(-dt * 6));
      const janela = janelaDe({ x: cam.x + mx * 0.006, y: cam.y + my * 0.006, zoom: cam.zoom * 1.012, sobra: cam.sobra }, innerWidth, innerHeight);
      const [jx, jy, jl, ja] = janela;
      for (const p of pinos) {
        const [a, b, c, d] = PREDIOS[p.dataset.id];
        p.style.transform = `translate(${((a - jx) / jl * innerWidth).toFixed(1)}px, ${((b - jy) / ja * innerHeight).toFixed(1)}px)`;
        const l = (c - a) / jl * innerWidth, meioX = (a - jx) / jl * innerWidth + l / 2, nome = p.firstElementChild, m = (p.larg ||= nome.offsetWidth) / 2 + 10;
        nome.style.marginLeft = `${meioX > -l && meioX < innerWidth + l ? Math.round(Math.max(m - meioX, 0) + Math.min(innerWidth - m - meioX, 0)) : 0}px`; // nome nunca corta na beirada
        p.style.width = `${l}px`;
        p.style.height = `${(d - b) / ja * innerHeight}px`;
      }
      return { janela, liga, acesos };
    },
  };
}
