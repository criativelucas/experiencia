// Tudo que se desenha: o quadro do filme, as letras (com a arara passando na frente), as penas soltas e a cidade.
// WebGL2 puro, sem biblioteca: são só quatro desenhos.

const VERT = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = p; gl_Position = vec4(p, 0., 1.); }`;

// Enquadramento "cover" com foco horizontal, folga para o balanço do ponteiro e aproximação. uForma: largura/altura do filme.
const ENQUADRA = `
uniform vec2 uTela, uMexe; uniform float uFoco, uZoom, uForma;
vec2 noFilme(vec2 px){ // px: 0..1 da tela, y para baixo → uv do filme, y para baixo
  float at = uTela.x / uTela.y, ai = uForma; vec2 esc = at > ai ? vec2(1., ai / at) : vec2(at / ai, 1.);
  esc /= uZoom; vec2 meio = vec2(clamp(uFoco, esc.x * .5, 1. - esc.x * .5), .5);
  return meio + (px - .5) * esc + uMexe * (1. - 1. / uZoom) * .5;
}`;

const F_FILME = `#version 300 es
precision highp float; in vec2 v; out vec4 cor;
uniform sampler2D uFilme; uniform float uT, uBranco, uGrao, uProp; ${ENQUADRA}
float ruido(vec2 q){ return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 px = vec2(v.x, -v.y) * .5 + .5; vec2 uv = noFilme(px); uv.y *= uProp;
  vec2 lim = vec2(.5 / 1600., .5 / 1350.); uv = clamp(uv, lim, vec2(1., uProp) - lim * 2.);
  vec2 d = (px - .5) * dot(px - .5, px - .5) * .006; // franja de cor de lente, só nas bordas
  vec3 c = vec3(texture(uFilme, uv + d * vec2(1., uProp)).r, texture(uFilme, uv).g, texture(uFilme, uv - d * vec2(1., uProp)).b);
  float vin = 1. - .32 * smoothstep(.35, .95, length((px - .5) * vec2(1.05, .95)));
  c *= vin; c += (ruido(px * uTela + fract(uT) * 91.7) - .5) * uGrao;
  cor = vec4(mix(c, vec3(1., .985, .96), uBranco), 1.);
}`;

const V_LETRA = `#version 300 es
in vec2 p; out vec2 v; out vec2 px; uniform vec4 uCaixa; uniform float uEscala; uniform vec2 uDesvio;
void main(){ v = p * .5 + .5; v.y = 1. - v.y; vec2 c = uCaixa.xy + uDesvio; px = c + (p * vec2(1., -1.) * .5) * uCaixa.zw * uEscala; gl_Position = vec4(px.x * 2. - 1., 1. - px.y * 2., 0., 1.); }`;
// A letra nasce de um borrão que varre da esquerda para a direita, acesa, e vai embora como se a câmera a atravessasse.
const F_LETRA = `#version 300 es
precision highp float; in vec2 v; in vec2 px; out vec4 cor;
uniform sampler2D uTexto, uFilme; uniform float uEntra, uSai, uAtras, uProp, uNiveis; uniform vec3 uBrilho; ${ENQUADRA}
void main(){
  float frente = uEntra * 1.55 - .3 - v.x + (v.y - .5) * .12; float nasce = smoothstep(0., .42, frente);
  float borrao = (1. - nasce) * 5.2 + uSai * 4.6;
  vec2 q = v; q.x += (1. - nasce) * .035;
  vec4 t = textureLod(uTexto, q, min(borrao, uNiveis));
  float a = t.a * nasce * (1. - smoothstep(.15, 1., uSai));
  if (uAtras > .5) { vec2 uv = noFilme(px); float m = texture(uFilme, vec2(uv.x * .5, uProp + uv.y * (1. - uProp))).r; a *= 1. - smoothstep(.28, .72, m); }
  vec3 c = t.a > .001 ? t.rgb / t.a : t.rgb; c = mix(uBrilho, c, smoothstep(.1, .95, nasce));
  cor = vec4(c * a, a);
}`;

const V_PENA = `#version 300 es
in vec2 p; in vec4 aLugar; in vec4 aJeito; out vec2 v; out float vF, vB;
uniform vec2 uTela, uMexe; uniform float uT, uForca, uVento;
void main(){
  float prof = aLugar.z, tam = mix(.02, .2, prof * prof * prof) * aJeito.x; // perto da lente = grande e borrada
  float vel = mix(.012, .06, prof); vec2 c = aLugar.xy;
  c.x = fract(c.x + uT * vel * aJeito.y * .6 + uVento * vel * 3.) * 1.5 - .25; c.y = fract(c.y + uT * vel + uVento * vel * 5.) * 1.5 - .25;
  c.x += sin(uT * .7 * aJeito.y + aJeito.z * 9.) * .03 * prof; c += uMexe * prof * .05;
  float g = uT * aJeito.y * .8 + aJeito.z * 6.3, vira = cos(uT * aJeito.y * 1.3 + aJeito.z * 20.); mat2 R = mat2(cos(g), sin(g), -sin(g), cos(g));
  vec2 q = R * (p * vec2(1., .35 + .65 * abs(vira))) * tam * vec2(uTela.y / uTela.x, 1.);
  v = (p * vec2(1., -1.) * .5 + .5); v = (v + vec2(mod(aJeito.w, 4.), floor(aJeito.w / 4.))) / vec2(4., 2.);
  float ordem = fract(aJeito.z * 7.13); vF = step(ordem, uForca) * smoothstep(0., .1, c.x + .22) ; vB = abs(prof - .45) * 6.5;
  gl_Position = vec4((c + q * .5) * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}`;
const F_PENA = `#version 300 es
precision highp float; in vec2 v; in float vF, vB; out vec4 cor; uniform sampler2D uPenas; uniform vec3 uLuz;
void main(){ vec4 t = textureLod(uPenas, v, vB); cor = vec4(t.rgb * uLuz, t.a) * vF * mix(1., .82, clamp(vB * .3, 0., 1.)); }`;

const F_CIDADE = `#version 300 es
precision highp float; in vec2 v; out vec4 cor;
uniform sampler2D uFoto, uIds; uniform vec4 uJanela; uniform float uT, uLiga, uGeral, uNuvem, uAceso[21]; uniform vec2 uTela;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
int dono(vec2 uv){ return int(floor(texture(uIds, uv).r * 255. / 12. + .5)) - 1; }
void main(){
  vec2 px = vec2(v.x, -v.y) * .5 + .5, uv = uJanela.xy + px * uJanela.zw; vec3 c = texture(uFoto, uv).rgb;
  float meu = 0., perto = 0.; vec2 e = vec2(1.) / vec2(1920., 1080.); // média de várias amostras: contorno macio
  for (int i = 0; i < 12; i++) { vec2 d = vec2(cos(float(i) * .5236 + .2), sin(float(i) * .5236 + .2)); int a = dono(uv + e * d * 1.1), b = dono(uv + e * d * 4.6); if (a >= 0) meu += uAceso[a] / 12.; if (b >= 0) perto += uAceso[b] / 12.; }
  float borda = smoothstep(0., .5, perto) * (1. - meu);
  float cinza = dot(c, vec3(.3, .59, .11)); vec3 apagado = mix(vec3(cinza), c, .45) * .5;
  c = mix(c, apagado, uLiga * (1. - meu)); c *= 1. + meu * .22; c += borda * vec3(1., .84, .5) * .8;
  vec2 q = uv * vec2(3.2, 1.9); float nv = fbm(q + vec2(uT * .012, 0.) + fbm(q * 1.7 - uT * .008) * .7); // névoa nas beiradas, sempre passando
  float beira = smoothstep(.34, .62, length((uv - vec2(.5, .5)) * vec2(1., 1.02))); float mist = smoothstep(.42, .95, nv + beira * .42) * beira;
  c = mix(c, vec3(1., .93, .84), clamp(mist * (.8 - .55 * uLiga) + smoothstep(1. - uNuvem * 1.5, 1.25 - uNuvem, nv + .1) * step(.001, uNuvem), 0., 1.));
  float vin = 1. - .3 * smoothstep(.4, .95, length((px - .5) * vec2(1.05, .95)));
  cor = vec4(c * vin * uGeral, uGeral);
}`;

export function criarTela(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const programa = (vs, fs) => {
    const p = gl.createProgram();
    for (const [tipo, cod] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(tipo);
      gl.shaderSource(s, cod); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const nome = gl.getActiveUniform(p, i).name.replace('[0]', '');
      u[nome] = gl.getUniformLocation(p, nome);
    }
    return { p, u };
  };
  const P = { filme: programa(VERT, F_FILME), letra: programa(V_LETRA, F_LETRA), pena: programa(V_PENA, F_PENA), cidade: programa(VERT, F_CIDADE) };

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const novaTextura = (mip = false, perto = false) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, perto ? gl.NEAREST : mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, perto ? gl.NEAREST : gl.LINEAR);
    return t;
  };
  const subir = (t, fonte, { mip = false, pre = false } = {}) => {
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  };

  // penas e papel: 34 folhas, cada uma com lugar, profundidade e giro próprios
  const N = 34, dados = new Float32Array(N * 8);
  let semente = 5;
  const r = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  const vaoPena = gl.createVertexArray(), bufPena = gl.createBuffer();
  function semear(tipos) {
    semente = 5;
    for (let i = 0; i < N; i++) dados.set([r(), r(), r(), 0, 0.7 + r() * 0.6, (0.5 + r()) * (r() < 0.5 ? -1 : 1), r(), tipos[Math.floor(r() * tipos.length)]], i * 8);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufPena);
    gl.bufferData(gl.ARRAY_BUFFER, dados, gl.DYNAMIC_DRAW);
  }
  gl.bindVertexArray(vaoPena);
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  semear([4, 5, 6, 7]);
  for (const [nome, desloc] of [['aLugar', 0], ['aJeito', 16]]) {
    const l = gl.getAttribLocation(P.pena.p, nome);
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, desloc);
    gl.vertexAttribDivisor(l, 1);
  }

  const T = { filme: novaTextura(), penas: null, foto: null, ids: null };
  subir(T.filme, new ImageData(1, 1));
  const usar = ({ p }) => gl.useProgram(p);
  const tex = (u, i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, i); };
  const enquadra = (u, e) => { gl.uniform2f(u.uTela, canvas.width, canvas.height); gl.uniform2f(u.uMexe, e.mx, e.my); gl.uniform1f(u.uFoco, e.foco); gl.uniform1f(u.uZoom, e.zoom); gl.uniform1f(u.uForma, forma); };
  let forma = 16 / 9;
  const PROP = 2 / 3; // altura da imagem dentro do quadro (o resto é o recorte)

  return {
    formato(f) { forma = f; },
    medir(dpr) {
      const l = Math.round(innerWidth * dpr), a = Math.round(innerHeight * dpr);
      if (canvas.width !== l || canvas.height !== a) { canvas.width = l; canvas.height = a; }
      gl.viewport(0, 0, l, a);
    },
    quadroDoFilme: fonte => subir(T.filme, fonte),
    texto: c => ({ t: subir(novaTextura(true), c, { mip: true, pre: true }), niveis: Math.log2(Math.max(c.width, c.height)) - 2 }),
    soltarTexto: t => gl.deleteTexture(t.t),
    penas: img => { T.penas = subir(novaTextura(true), img, { mip: true, pre: true }); },
    semear,
    cidade: (foto, ids) => { T.foto = subir(novaTextura(true), foto, { mip: true }); T.ids = subir(novaTextura(false, true), ids); },
    temCidade: () => !!T.foto,

    filme(e) {
      gl.disable(gl.BLEND);
      gl.bindVertexArray(vao);
      usar(P.filme);
      const { u } = P.filme;
      tex(u.uFilme, 0, T.filme); enquadra(u, e);
      gl.uniform1f(u.uT, e.t); gl.uniform1f(u.uBranco, e.branco); gl.uniform1f(u.uGrao, 0.05); gl.uniform1f(u.uProp, PROP);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    // caixa: [centro x, centro y, largura, altura] em frações da tela
    letra(e, { t, niveis }, caixa, { entra, sai, atras, escala, dx = 0, dy = 0, brilho }) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindVertexArray(vao);
      usar(P.letra);
      const { u } = P.letra;
      tex(u.uFilme, 0, T.filme); tex(u.uTexto, 1, t); enquadra(u, e);
      gl.uniform4f(u.uCaixa, ...caixa); gl.uniform1f(u.uEscala, escala); gl.uniform2f(u.uDesvio, dx, dy);
      gl.uniform1f(u.uEntra, entra); gl.uniform1f(u.uSai, sai); gl.uniform1f(u.uAtras, atras ? 1 : 0); gl.uniform1f(u.uProp, PROP);
      gl.uniform1f(u.uNiveis, niveis); gl.uniform3f(u.uBrilho, ...brilho);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    soltas(e, forca, vento, luz) {
      if (!T.penas || forca <= 0) return;
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindVertexArray(vaoPena);
      usar(P.pena);
      const { u } = P.pena;
      tex(u.uPenas, 0, T.penas);
      gl.uniform2f(u.uTela, canvas.width, canvas.height); gl.uniform2f(u.uMexe, e.mx, e.my);
      gl.uniform1f(u.uT, e.t); gl.uniform1f(u.uForca, forca); gl.uniform1f(u.uVento, vento); gl.uniform3f(u.uLuz, ...luz);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N);
    },
    // janela: [x, y, largura, altura] da foto que aparece na tela, em 0..1
    desenharCidade({ janela, t, liga, acesos, geral, nuvem }) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindVertexArray(vao);
      usar(P.cidade);
      const { u } = P.cidade;
      tex(u.uFoto, 0, T.foto); tex(u.uIds, 1, T.ids);
      gl.uniform4f(u.uJanela, ...janela); gl.uniform1f(u.uT, t); gl.uniform1f(u.uLiga, liga); gl.uniform1fv(u.uAceso, acesos);
      gl.uniform1f(u.uGeral, geral); gl.uniform1f(u.uNuvem, nuvem);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
