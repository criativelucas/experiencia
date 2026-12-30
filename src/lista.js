// A mesma história em texto: para busca, leitor de tela e aparelho sem WebGL.
import { PROJETOS, CONTATO } from './dados.js';

const TITULO = { sites: 'Sites', apps: 'Apps', jogos: 'Jogos gratuitos' };

export function htmlLista() {
  const grupo = c => `<h2>${TITULO[c]}</h2><ul>${PROJETOS.filter(p => p.categoria === c).map(p =>
    `<li><img src="${p.img}" alt="Tela de ${p.nome}" width="640" height="480" loading="lazy"><h3>${p.nome}</h3><p>${p.texto}</p><a href="${p.url}" target="_blank" rel="noopener">${c === 'jogos' ? 'Jogar agora' : 'Experimentar'}</a></li>`).join('')}</ul>`;
  return `<div id="lista"><h1>Seu site não precisa ser chato.</h1>
    <p>Alguém abre o seu site, dá uma olhada e vai embora, porque ele é igual a todos: a mesma foto, o mesmo texto, o mesmo molde, feito só para dizer que tem. E o que é igual ninguém lembra, nem na hora de comprar.</p>
    <p>Só que o seu negócio não é igual. Por dentro, ele tem cor. Então por que o site seria cinza? Ele pode ser vivo, e quem entra não esquece. Muito prazer, eu sou Lucas Antonio, de Manaus, e faço sites assim.</p>
    <p><a href="${CONTATO.whatsapp}" target="_blank" rel="noopener">Quero um site assim</a></p>
    ${['sites', 'apps', 'jogos'].map(grupo).join('')}</div>`;
}
