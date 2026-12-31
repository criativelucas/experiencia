// O filme toca para frente quando a pessoa rola, em vez de pular de quadro em quadro: é isso que deixa liso no celular.
// Para trás, volta em saltos curtos (o arquivo tem um quadro-chave a cada meio segundo).
export function criarFilme(url) {
  const v = document.createElement('video');
  Object.assign(v, { muted: true, playsInline: true, preload: 'auto', src: url, disableRemotePlayback: true });
  v.setAttribute('muted', '');
  v.setAttribute('playsinline', '');
  // no iPhone o vídeo só entrega quadros se estiver na página
  v.style.cssText = 'position:fixed;top:0;left:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1';
  v.setAttribute('aria-hidden', 'true');
  v.tabIndex = -1;
  document.body.append(v);
  let novo = false, preso = false, ritmo = 0;
  if (v.requestVideoFrameCallback) {
    const marca = () => { novo = true; v.requestVideoFrameCallback(marca); };
    v.requestVideoFrameCallback(marca);
  }
  v.addEventListener('seeked', () => { novo = true; });
  const parar = () => { ritmo = 0; if (!v.paused) v.pause(); };
  const tocar = r => {
    r = Math.round(r * 4) / 4; // poucas marchas: trocar de velocidade a todo quadro engasga no Safari
    if (r !== ritmo) { ritmo = r; v.playbackRate = r; }
    if (v.paused && !preso) v.play().catch(() => { preso = true; }); // economia de energia do iPhone não deixa tocar
  };
  const saltar = s => { if (!v.seeking) v.currentTime = Math.max(0.01, Math.min(v.duration - 0.05, s)); };

  return {
    v,
    get segundo() { return v.currentTime; },
    pronto: () => new Promise((ok, erro) => {
      const ver = () => { if (v.readyState >= 2) ok(); };
      v.addEventListener('error', erro, { once: true });
      for (const e of ['loadeddata', 'canplay', 'playing']) v.addEventListener(e, ver);
      v.load();
      v.play().then(() => { v.pause(); ver(); }).catch(() => { preso = true; }); // o iPhone só baixa depois de um play
      setTimeout(ok, 9000); // conexão lenta: segue com a foto de abertura e o filme entra quando chegar
      ver();
    }),
    get esperando() { return v.readyState < 3 && !v.paused; },
    soltar() { preso = false; }, // depois de um toque o aparelho costuma liberar
    corta(s) { parar(); v.currentTime = s; novo = true; },
    leva(alvo, teto = 4) {
      const falta = alvo - v.currentTime;
      if (falta > 0.05) {
        if (preso) saltar(v.currentTime + Math.min(falta, 0.035 * teto));
        else tocar(Math.max(0.5, Math.min(teto, falta * 1.7)));
      } else {
        parar();
        if (falta < -0.07) saltar(v.currentTime + Math.max(falta, -0.35));
      }
    },
    parar,
    // devolve o vídeo quando há quadro novo para subir
    quadro() {
      if (v.readyState < 2) return null;
      if (v.requestVideoFrameCallback && !novo) return null;
      novo = false;
      return v;
    },
  };
}
