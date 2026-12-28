# Limpa a máscara do Blender (ids.png) e guarda onde fica cada prédio.
# uso: python3 scripts/mascara.py <pasta do Blender> [recorte.png id x y largura altura]
# O recorte troca a forma de um prédio que o Flow redesenhou (a baleia), em pontos de 1920x1080.
import json, struct, subprocess, sys, zlib
W, H = 1920, 1080
C = sys.argv[1].rstrip('/')
def bruto(arq, l, a, *filtro): return subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', arq, *filtro, '-f', 'rawvideo', '-pix_fmt', 'gray' if filtro else 'rgb24', '-'], capture_output=True, check=True).stdout
perto = lambda b: round(b / 12) * 12 if abs(b - round(b / 12) * 12) <= 1 else 0
d = bytearray(bruto(C + '/ids.png', W, H)[0::3].translate(bytes(perto(b) for b in range(256))))
ordem = json.load(open(C + '/predios.json'))['ordem']
if len(sys.argv) > 2:
    arq, nome, x, y, l, a = sys.argv[2], sys.argv[3], *map(int, sys.argv[4:8])
    v = (ordem.index(nome) + 1) * 12
    for i in range(len(d)):
        if d[i] == v: d[i] = 0
    m = bruto(arq, l, a, '-vf', f'scale={l}:{a}')
    for j in range(a):
        for i in range(l):
            if m[j * l + i] > 110: d[(y + j) * W + x + i] = v
bloco = lambda t, b: struct.pack('>I', len(b)) + t + b + struct.pack('>I', zlib.crc32(t + b))
linhas = b''.join(b'\0' + bytes(d[y * W:(y + 1) * W]) for y in range(H))
open('public/mapa/ids.png', 'wb').write(b'\x89PNG\r\n\x1a\n' + bloco(b'IHDR', struct.pack('>IIBBBBB', W, H, 8, 0, 0, 0, 0)) + bloco(b'IDAT', zlib.compress(linhas, 9)) + bloco(b'IEND', b''))
sai = {}
for i, n in enumerate(ordem):
    v, xs, ys = (i + 1) * 12, [], []
    for y in range(0, H, 2):
        l = d[y * W:(y + 1) * W]; a = l.find(v)
        if a >= 0: xs += [a, l.rfind(v)]; ys.append(y)
    sai[n] = [round(min(xs) / W, 4), round(min(ys) / H, 4), round(max(xs) / W, 4), round(max(ys) / H, 4)]
json.dump(sai, open('src/predios.json', 'w'))
print(len(sai), 'prédios')
