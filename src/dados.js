// Única fonte de dados do site: os projetos viram prédios no mapa.

// Trabalhos feitos por conta própria dizem "Inspirado em…" no texto; o aviso completo fica no rodapé de cada site.
const p = (id, categoria, nome, url, texto, enquadra = '') =>
  ({ id, categoria, nome, url, texto, enquadra, img: `cartas/${id}.webp` });

const TODOS = [
  p('primagnis', 'jogos', 'Primagnis', 'https://codex-primagnis.vercel.app/jogo',
    'Um jogo de tabuleiro em 3D num mundo movido pelo poder do plasma. Escolha uma facção, dispute territórios e chame os amigos para uma sala online.'),
  p('luzes-de-antioquia', 'jogos', 'A Luz de Antioquia', 'https://criativelucas.github.io/luzes-de-antioquia/',
    'Um jogo aconchegante em 3D: cuide da primeira igreja chamada cristã, às margens do rio Orontes. Dia e noite, estações, mini-games e um códice de histórias e versículos.'),
  p('bible-rush', 'jogos', 'Bible Rush', 'https://criativelucas.github.io/bible-rush/',
    'Ação em pixel art com os heróis do Antigo Testamento. Sobreviva às ondas, suba a Torre de Babel e volte todo dia para um desafio novo.'),
  p('jonah', 'jogos', 'Jonas: Três Dias Abaixo', 'https://criativelucas.github.io/jonah-three-days-below/',
    'Engolido pelo grande peixe, Jonas precisa sobreviver três dias dentro de um mundo vivo. Explore, colete, construa e enfrente o que se move no escuro.'),
  p('farm-defense-saga', 'jogos', 'Farm Defense Saga', 'https://criativelucas.github.io/farm-defense-saga/',
    'Você é o lavrador e a árvore está sob ataque. Ódio, Inveja e Discórdia vêm em ondas: proteja o jardim e não deixe nenhum passar.'),
  p('animal-rumble', 'jogos', 'Animal Rumble', 'https://criativelucas.github.io/animal-rumble/',
    'Um jogo de tabuleiro em 3D com animais: quatro mapas, passeios de carrinho, tirolesa e tartaruga, cartas para colecionar e a caça à Lupa Dourada.'),
  p('terra-brasilis', 'jogos', 'Terra Brasilis', 'https://criativelucas.github.io/terra-brasilis/',
    'Estratégia em pixel art: unifique os 27 estados do Brasil ao lado de líderes históricos. Tem campanhas, partida a dois e desafio do dia.'),

  p('kurzgesagt', 'sites', 'Kurzgesagt', 'https://criativelucas.github.io/kurzgesagt-concept/',
    'Uma queda só, da borda do universo até dentro de um átomo. No caminho você passa por galáxias, pela Terra, por um pássaro e por uma célula, e mexe em tudo. Inspirado no canal de ciência Kurzgesagt.'),
  p('direcional', 'sites', 'Direcional', 'https://criativelucas.github.io/direcional-concept/',
    'Um prédio sobe na sua frente, do terreno à chave na mão. Dá para conhecer o apartamento por dentro e descobrir quanto cabe no seu bolso. Inspirado na construtora Direcional.'),
  p('bibleproject', 'sites', 'Bible Project', 'https://criativelucas.github.io/bibleproject-concept/pt.html',
    'A Bíblia como uma história só, costurada por um fio dourado. São quinze páginas ilustradas no longo caminho de volta para casa. Inspirado no BibleProject.'),
  p('dois-dedos', 'sites', 'Dois Dedos de Teologia', 'https://criativelucas.github.io/yago-martins-concept/',
    'Os vídeos, os quadros e os livros de Yago Martins num site que puxa conversa: escolha uma pergunta e a resposta vem em seguida. Inspirado no canal Dois Dedos de Teologia.', '50% 92%'),
  p('comunidade-rara', 'sites', 'Comunidade Rara', 'https://criativelucas.github.io/comunidade-rara/',
    'Passe a mão na pedra, quebre a casca e encontre a esmeralda. É assim que uma comunidade de mulheres que empreendem se apresenta.'),
  p('medrado', 'sites', 'Medrado de Mello', 'https://medrado-de-mello.vercel.app',
    'Site de um escritório de advocacia em Manaus. Apresenta os sócios, as áreas de atuação e deixa a conversa com um advogado a um toque de distância.'),
  p('duo-clinic', 'sites', 'Duo Clinic', 'https://duo-clinic-eosin.vercel.app',
    'Site de uma clínica de reposição hormonal, ginecologia e urologia em Manaus. Apresenta os médicos, explica cada especialidade e leva ao agendamento pelo WhatsApp.'),
  p('efraim', 'sites', 'Efraim Gomes Fotografia', 'https://site-efraim.vercel.app',
    'Site de um fotógrafo de ensaios gestante, newborn e família. As fotos ocupam a tela inteira e contam a história antes de qualquer texto.'),
  p('portfolio', 'sites', 'Portfólio clássico', 'https://criativelucas.github.io/',
    'O portfólio em versão escura e tipográfica, com a prévia de cada projeto aparecendo quando você passa o mouse.'),
  p('fichario', 'sites', 'Fichário 3D', 'https://criativelucas.github.io/arquivo/',
    'Outra versão do portfólio: um fichário de argolas em 3D, que você folheia página por página até achar cada projeto.'),

  p('faith-steps', 'apps', 'Faith Steps', 'https://criativelucas.github.io/faith-steps/',
    'Hábitos cristãos com cara de jogo. Seu personagem cresce a cada passo de fé que você dá no dia.'),
  p('jornada-biblia', 'apps', 'Jornada Bíblica', 'https://jornadabiblia.lovable.app/',
    'Um companheiro para a leitura da Bíblia: mostra a leitura de hoje, acompanha seu progresso e deixa o caminho inteiro à vista.'),
  p('eternos-planner', 'apps', 'Eternos Planner', 'https://eternos-planner.lovable.app',
    'Um planejador de casamento para casais. Tudo o que precisa ser decidido até o grande dia, organizado num só lugar.'),
];

// Ordem: sites, apps e, por fim, jogos.
export const PROJETOS = ['sites', 'apps', 'jogos'].flatMap(c => TODOS.filter(p => p.categoria === c));

export const CONTATO = {
  nome: 'Lucas Antonio',
  whatsapp: 'https://wa.me/5592993625934?text=' + encodeURIComponent('Oi Lucas, vi seu site e quero um assim.'),
  pixChave: '+5592993625934',
  pixExibicao: '(92) 99362-5934',
  cidade: 'Manaus',
};
