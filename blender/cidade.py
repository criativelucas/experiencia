# Maquete da cidade: dá a posição exata de cada prédio. O Flow transforma esta imagem em "foto".
# Uso: Blender -b --factory-startup -P blender/cidade.py -- <pasta de saída>
# Saída: maquete.png (cores), ids.png (uma cor por projeto), predios.json (centro e caixa de cada um na imagem)
import bpy, sys, os, math, random, json
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view

SAIDA = os.path.abspath(sys.argv[sys.argv.index('--') + 1])
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene
mats, donos, atual = {}, {}, [None]

def mat(nome, cor, rug=.7, metal=0, luz=0):
    if nome not in mats:
        m = bpy.data.materials.new(nome); m.use_nodes = True
        b = m.node_tree.nodes['Principled BSDF']
        c = tuple(int(cor[i:i+2], 16) / 255 for i in (1, 3, 5)); c = tuple(x ** 2.2 for x in c) + (1,)
        b.inputs['Base Color'].default_value = c
        b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal
        if luz: b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = luz
        mats[nome] = m
    return mats[nome]

BRANCO = mat('branco', '#f1ece2'); CREME = mat('creme', '#e6d3b0'); PEDRA = mat('pedra', '#cdbb97')
VIDRO = mat('vidro', '#4f86a8', .12, .3); VIDRO2 = mat('vidro2', '#a9d3dd', .08, .2); PRETO = mat('preto', '#1b1d22', .35)
METAL = mat('metal', '#c9ced4', .2, 1); VERDE = mat('verde', '#5f8a3a'); MATA = mat('mata', '#2f5426'); MATA2 = mat('mata2', '#416b2c')
AGUA = mat('agua', '#15181b', .06); RUA = mat('rua', '#b9b2a4'); TELHA = mat('telha', '#c0623c'); VERMELHO = mat('vermelho', '#b32a22')
LARANJA = mat('laranja', '#f2742b'); TEAL = mat('teal', '#16a39a'); AZUL = mat('azul', '#2456b8'); AMARELO = mat('amarelo', '#f4c430')
ROSA = mat('rosa', '#e9a7a1'); MADEIRA = mat('madeira', '#8a5a34'); BALEIA = mat('baleia', '#3f6a86', .35); AREIA = mat('areia', '#dcc79c')
CIANO = mat('ciano', '#35e6ff', .2, 0, 6); OURO = mat('ouro', '#ffc65a', .3, 0, 3); NEON = mat('luz', '#fff1c4', .3, 0, 4)
ROXO = mat('roxo', '#6a35e0', .5); ANIL = mat('anil', '#241066', .4); VINHO = mat('vinho', '#b02a6b'); ROSADO = mat('rosado', '#ee5a5a'); TIJOLO = mat('tijolo', '#e2451f'); ROCHA = mat('rocha', '#8f8c7b', .95); ESMERALDA = mat('esmeralda', '#0a9c5a', .08, .1, .35)

def por(obj, m, base=(0, 0, 0)):
    obj.data.materials.append(m)
    if atual[0]: donos[obj.name] = atual[0]
    return obj
O = Vector((0, 0, 0))
def caixa(x, y, z, l, p, a, m, giro=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=O + Vector((x, y, z + a / 2)), rotation=(0, 0, giro)); o = bpy.context.object; o.scale = (l, p, a)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    b = o.modifiers.new('b', 'BEVEL'); b.width = min(l, p, a) * .04; b.segments = 2
    return por(o, m)
def cil(x, y, z, r, a, m, v=48, r2=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r, radius2=r if r2 is None else r2, depth=a, location=O + Vector((x, y, z + a / 2)), rotation=rot)
    o = bpy.context.object
    if v > 12: bpy.ops.object.shade_auto_smooth()
    return por(o, m)
def bola(x, y, z, r, m, esc=(1, 1, 1), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, radius=r, location=O + Vector((x, y, z)), rotation=rot); o = bpy.context.object; o.scale = esc
    bpy.ops.object.shade_smooth(); return por(o, m)
def aro(x, y, z, R, r, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=64, minor_segments=14, location=O + Vector((x, y, z)), rotation=rot)
    bpy.ops.object.shade_smooth(); return por(bpy.context.object, m)
def malha(verts, faces, m):
    d = bpy.data.meshes.new('m'); d.from_pydata([tuple(O + Vector(v)) for v in verts], [], faces); d.update()
    o = bpy.data.objects.new('m', d); cena.collection.objects.link(o); return por(o, m)
def duas_aguas(x, y, z, l, p, a, m):
    return malha([(x-l/2,y-p/2,z),(x+l/2,y-p/2,z),(x+l/2,y+p/2,z),(x-l/2,y+p/2,z),(x,y-p/2,z+a),(x,y+p/2,z+a)], [(0,1,4),(2,3,5),(1,2,5,4),(3,0,4,5),(0,3,2,1)], m)
def arvore(x, y, s, m=None):
    cil(x, y, 0, s*.12, s*.7, MADEIRA, 8); bola(x, y, s*1.05, s*.62, m or random.choice([MATA2, VERDE]), (1, 1, .9))

# ---------- um prédio por projeto (frente = -Y, virada para a câmera)
def medrado():
    caixa(0,0,0,17,12,1.2,PEDRA); caixa(0,1,1.2,14,8.6,8,BRANCO)
    for i in range(6): cil(-6.2+i*2.48,-4.4,1.2,.62,7.6,BRANCO,20)
    caixa(0,-1,8.9,16,11.6,1,BRANCO); duas_aguas(0,-1,9.9,16.4,12,3.4,BRANCO)
    for i in range(3): caixa(0,-6.6-i*.8,0,10-0*i,1,.9-i*.3,PEDRA)
def duo():
    for x, y, a in ((-4.4,1,11),(4.4,-1,8.5)):
        cil(x,y,0,5.6,a,BRANCO,64)
        for k in range(int(a//3)): cil(x,y,1.1+k*3,5.75,1.5,VIDRO,64)
        cil(x,y,a,4.6,.7,ROSA,64)
    for t in range(9): arvore(-9+t*2.2,-8+math.sin(t)*.7,1.3)
def efraim():
    caixa(0,0,0,17,9,10.5,PRETO); caixa(-4.6,0,10.5,4.6,6,2.4,PRETO); caixa(5.6,-1,10.5,2.2,2.2,1.2,VERMELHO)
    for r, a, m in ((4.6,2.2,METAL),(4.1,3.2,PRETO),(3.3,3.5,VIDRO2),(1.9,3.7,PRETO)): cil(.8,-4.5-a/2,5.2-a/2,r,a,m,64,None,(math.pi/2,0,0))
    caixa(-6.4,-4.6,7.6,2.4,.3,1.5,VIDRO2)
def portfolio():
    caixa(0,0,0,13,12,.8,PEDRA); caixa(0,0,.8,11.5,10.5,11.5,PRETO); caixa(0,-5.3,3.4,8.6,.3,1,NEON); caixa(0,-5.3,1,2.2,.4,2.3,NEON)
    for x in (-3.2,3.2): caixa(x,-5.35,6,3.2,.3,4.2,mat('quadro','#d9d2c3'))
def fichario():
    for k, m in ((0,PRETO),(1,BRANCO),(2,PRETO)): caixa(0,0,.2+k*2.4,16,12,2.2 if k!=1 else 2.2,m)
    for y in (-3.8,0,3.8): aro(-7.6,y,4,3.1,.36,METAL,(math.pi/2,0,0))
    for i, m in enumerate((AMARELO,AZUL,VERMELHO,TEAL)): caixa(8.5,-4.2+i*2.8,2.8,1.6,2.2,1.6,m)
    caixa(1,0,7.2,7,5,.25,METAL)
def faith():
    for i in range(12): caixa(0,-6+i*1.05,0,12-i*.35,1.1,1+i*1.05,CREME)
    caixa(-3,6.2,12.6,1.3,1.6,6,BRANCO); caixa(3,6.2,12.6,1.3,1.6,6,BRANCO); aro(0,6.2,18.4,3,.75,BRANCO,(math.pi/2,0,0)); bola(0,6.2,16.6,1.7,OURO)
def jornada():
    caixa(0,2.4,0,16,7,2.2,MADEIRA)
    for s in (-1,1):
        for k in range(5): malha([(0,-5,2.4+k*.55),(s*(8.8-k*.2),-5,4.6+k*.62),(s*(8.8-k*.2),6.4,4.6+k*.62),(0,6.4,2.4+k*.55)],[(0,1,2,3)],BRANCO if k<4 else CREME)
        malha([(0,-5.4,1.6),(s*9.6,-5.4,4),(s*9.6,6.8,4),(0,6.8,1.6)],[(0,1,2,3)],VERMELHO)
        malha([(0,-5,0),(s*8.4,-5,0),(s*8.4,-5,4),(0,-5,1.8)],[(0,1,2,3)],MADEIRA)
    caixa(.6,-1,4.8,.9,11,.2,AMARELO)
def eternos():
    caixa(0,2,0,8.4,10,7,BRANCO); duas_aguas(0,2,7,9,10.6,4.6,BRANCO); caixa(0,-3.8,0,3.4,3.4,12,BRANCO); cil(0,-3.8,12,2.6,5.6,ROSA,4,0); caixa(0,-5.6,0,1.7,.3,4,MADEIRA)
    aro(-1.6,-9,3.2,2.6,.32,OURO,(math.pi/2,0,0)); aro(1.6,-9.2,3.2,2.6,.32,OURO,(math.pi/2,.3,0))
    for t in range(8): bola(-7+t*2,-11.4,.8,.9,ROSA if t%2 else VERDE)
def primagnis():
    cil(0,0,0,7,2,PRETO,8); cil(0,0,2,4.2,15,PRETO,8,2.3)
    for i in range(4): cil(0,0,4+i*3.3,4.3-i*.42,.5,CIANO,8)
    cil(0,0,17,.4,3.2,CIANO,6,2.7); cil(0,0,20.2,2.7,6.4,CIANO,6,0)
    for k in range(3): a=k*2.094+.5; cil(5.6*math.cos(a),5.6*math.sin(a),2,.9,7,PRETO,6,.2)
def antioquia():
    caixa(0,1,0,12,11,7,CREME); cil(0,1,7,4.4,2.4,CREME,32); bola(0,1,9.4,4.3,TELHA,(1,1,.85)); caixa(-6.8,-3.6,0,3.6,3.6,14,CREME); cil(-6.8,-3.6,14,2.7,3.6,TELHA,4,0)
    cil(0,-4.7,0,1.6,4.6,MADEIRA,24); 
    for x in (-3.6,3.6): caixa(x,-4.6,2.6,1.2,.3,2.6,OURO)
def babel():
    for i in range(8): cil(0,0,i*2.5,9.4-i*1.08,2.5,AREIA if i%2 else PEDRA,64)
    for i in range(120): a=i*.42; h=i*20/120; r=9.7-h/2.5*1.08; caixa(r*math.cos(a),r*math.sin(a),h,1.5,1.5,.8,CREME,a)
    cil(0,0,20,.9,2.4,OURO,12)
def jonah():
    bola(0,0,1.6,7.6,BALEIA,(1.45,.8,.62)); bola(-1.6,-.5,.4,7.2,BRANCO,(1.3,.78,.5)); cil(9.6,0,1,2.6,8,BALEIA,24,.8,(0,1.05,0))
    for s in (-1,1): bola(14.6,s*2.7,6.2,2.8,BALEIA,(.7,1.15,.22),(s*.35,-.5,0))
    bola(-8.4,-4.5,2.6,.6,PRETO); cil(-2,0,6,.28,4.6,VIDRO2,16); bola(-2,0,10.8,1.7,VIDRO2,(1.3,1.3,.6))
def fazenda():
    caixa(-3.4,1,0,9,9,6,VERMELHO); duas_aguas(-3.4,1,6,10,9.6,4.4,mat('telhado','#6b4a3a')); caixa(-3.4,-3.6,0,3,.3,3.8,BRANCO); cil(3.4,4,0,2,10,METAL,32); bola(3.4,4,10,2,METAL)
    for i in range(5): caixa(6.8,-5+i*2,0,7,1.2,.6,VERDE if i%2 else AMARELO)
    cil(-10,-2,0,.9,6,MADEIRA,16); bola(-10,-2,8.4,4,VERDE,(1,1,.85))
def animal():
    cil(0,0,0,9.4,.8,VERDE,64); cores=[AMARELO,VERMELHO,AZUL,LARANJA,BRANCO,TEAL]
    for i in range(22): a=i*math.tau/22; caixa(8.2*math.cos(a),8.2*math.sin(a),.8,2,1.9,.6,cores[i%6],a)
    for i in range(12): a=i*math.tau/12; malha([(0,0,11),(5.4*math.cos(a),5.4*math.sin(a),6),(5.4*math.cos(a+math.tau/12),5.4*math.sin(a+math.tau/12),6)],[(0,1,2)],VERMELHO if i%2 else BRANCO)
    cil(0,0,.8,5,5.2,CREME,48); cil(0,0,11,.16,3,METAL,8); caixa(1,0,12.8,2,.1,1.1,AMARELO)
def brasilis():
    P=[]; 
    for i in range(10): a=i*math.tau/10+math.pi/2; r=10.6 if i%2==0 else 6.4; P.append((r*math.cos(a),r*math.sin(a)))
    n=10; malha([(x,y,0) for x,y in P]+[(x*.93,y*.93,5) for x,y in P],[tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],PEDRA)
    malha([(x*.78,y*.78,5.1) for x,y in P],[tuple(range(n))],VERDE); caixa(0,0,5,6,5,4,BRANCO); duas_aguas(0,0,9,6.8,5.8,2.4,TELHA)
    cil(4.6,-2.4,5,.18,12,METAL,8); caixa(7,-2.4,13.4,4.6,.12,3.2,VERDE); malha([(4.9,-2.5,15),(7,-2.5,16.4),(9.1,-2.5,15),(7,-2.5,13.6)],[(0,1,2,3)],AMARELO); cil(7,-2.45,14.6,.75,.2,AZUL,24,None,(math.pi/2,0,0))
def kurzgesagt(): # observatório violeta, foguete e planeta de anéis
    cil(0,0,0,8,1.2,ANIL,64); cil(0,0,1.2,6.6,6,ROXO,64); cil(0,0,7.2,7,.6,AMARELO,64); bola(0,0,7.6,6.4,ANIL); caixa(0,-4.6,8.4,1.5,4,5.4,AMARELO)
    for i in range(7): a=-math.pi/2+(i-3)*.42; cil(6.5*math.cos(a),6.5*math.sin(a),3.4,.75,.5,CIANO,24,None,(math.pi/2,0,a+math.pi/2))
    cil(0,0,13.6,.22,3,METAL,8); bola(0,0,18,2,LARANJA); aro(0,0,18,3.2,.28,AMARELO,(.45,.2,0))
    cil(9,-3,1.4,1.5,8,BRANCO,32); cil(9,-3,9.4,1.5,3,VERMELHO,32,0); cil(9,-4.45,6.4,.7,.3,CIANO,24,None,(math.pi/2,0,0))
    for k in range(3): a=k*2.094-math.pi/2; caixa(9+1.9*math.cos(a),-3+1.9*math.sin(a),0,1.8,.4,3.4,VERMELHO,a)
def direcional(): # prédio de apartamentos sendo montado pelo guindaste
    caixa(-2,0,0,12.4,8.6,.8,PEDRA); caixa(-2,0,.8,11,7.6,20,BRANCO); cores=[AZUL,AMARELO,VERMELHO,BRANCO]
    for f in range(8):
        z=2.2+f*2.4
        for x in (-6,-4.1,.1,2): caixa(x,-3.85,z,1.25,.25,1.4,VIDRO)
        for y in (-2,0,2): caixa(3.55,y,z,.25,1.2,1.4,VIDRO)
        for k in range(2): caixa(-2.55+k*1.1,-3.9,z-.5,1.05,.35,2.3,cores[(f*3+k*2+f//2)%4])
    caixa(-2,0,20.8,2.8,3,2.2,VERMELHO)
    caixa(8,1,0,1.1,1.1,25,AMARELO); caixa(3.4,1,25,20,.9,.9,AMARELO); caixa(12,1,23.6,2.4,1.6,1.8,PEDRA); caixa(8,1,25.8,.7,.7,3,AMARELO); cil(-3.6,1,24.4,.07,.8,PRETO,6); caixa(-3.6,1,23.2,4,.5,1.4,BRANCO)
def bibleproject(): # arcos de papel em camadas, como um nascer do sol, com o fio dourado
    for i,(R,m) in enumerate(((10.4,ROXO),(8.7,VINHO),(7,ROSADO),(5.3,LARANJA),(3.6,AMARELO))):
        for k in range(4): aro(0,3.4-i*1.5-k*.75,0,R,.88,m,(math.pi/2,0,0))
    cil(0,-3.4,0,2.7,1,VERDE,32); cil(0,-3.4,1,.3,2,MADEIRA,10); bola(0,-3.4,3.7,1.6,VERDE)
    for i in range(26): t=i/25; caixa(-8.6+t*17.2,-7.2+math.sin(t*7)*1.1,0,.95,.5,.5,OURO,math.cos(t*7)*.42)
def rara(): # esmeralda saindo da pedra bruta
    semente=random.getstate(); random.seed(3)
    for i in range(15): a=i*math.tau/15; r=6.4+random.random()*1.7; o=bola(r*math.cos(a),r*.86*math.sin(a),.9,1.7+random.random()*1.3,ROCHA,(1,1,.8+random.random()*.6),(random.random()*3,random.random()*3,0)); o.modifiers.new('d','DECIMATE').ratio=.03; bpy.context.view_layer.objects.active=o; bpy.ops.object.shade_flat()
    random.setstate(semente); incl=(.1,.2,.3)
    cil(0,0,0,5.6,8.6,ESMERALDA,8,5.6,incl); cil(1.35,-.7,8.35,5.6,3,ESMERALDA,8,3.4,incl)
    for i in range(10): a=i*math.tau/10+.2; bola(9.6*math.cos(a),8.6*math.sin(a),.6,.9,ROSA)
def doisdedos(): # monumento: a mão com dois dedos erguidos
    caixa(0,0,0,13,10,1,PEDRA); caixa(0,0,1,10.6,7.8,3,TIJOLO)
    for i in range(9): caixa(-4.6+i*1.15,-3.95,1.2,.55,.3,2.6,CREME)
    cil(0,0,4,2,3.6,CREME,40,2.3); caixa(0,0,7.2,6,2.7,5,CREME)
    for x,g in ((-1.7,-.13),(.25,.1)): cil(x+g*3.4,0,11.6,.98,6.8,CREME,32,.84,(0,g,0)); bola(x+g*7.3,0,18.3,.88,CREME)
    for x in (1.55,2.65): bola(x,-1.2,11.6,.85,CREME,(.85,1.2,1.1)); cil(x,-1.75,9.4,.68,2.2,CREME,24)
    cil(-1.2,-1.8,8.6,.78,4.4,CREME,24,.7,(0,1.15,.1)); bola(1.2,-1.85,11.4,.74,CREME)
def estudio():
    cil(0,0,0,16,1,PEDRA,96); cil(0,0,1,13.4,2.4,BRANCO,96); bola(0,0,3,12.6,VIDRO2,(1,1,.78))
    for i in range(12): a=i*math.pi/12; aro(0,0,3,12.75,.2,BRANCO,(math.pi/2,0,a)).scale=(1,.78,1)
    for h in (.35,.7): aro(0,0,3+12.6*.78*h,12.75*math.sqrt(1-h*h),.18,BRANCO)
    cil(0,0,1.2,3.4,9.5,NEON,48)

fora = lambda g: (73 * math.cos(math.radians(g)), 63 * math.sin(math.radians(g))) # lote no anel de fora
PREDIOS = { # id: (função, x, y). Anel de dentro, depois o de fora, e a baleia no rio
 'medrado':(medrado,-27,30),'bibleproject':(bibleproject,3,38),'duo-clinic':(duo,33,29),'efraim':(efraim,46,2),'kurzgesagt':(kurzgesagt,33,-25),'comunidade-rara':(rara,2,-35),'portfolio':(portfolio,-30,-27),'fichario':(fichario,-43,3),
 'direcional':(direcional,*fora(150)),'luzes-de-antioquia':(antioquia,*fora(122)),'faith-steps':(faith,*fora(95)),'bible-rush':(babel,*fora(67)),'primagnis':(primagnis,*fora(40)),'terra-brasilis':(brasilis,*fora(13)),
 'animal-rumble':(animal,*fora(-15)),'dois-dedos':(doisdedos,*fora(-43)),'farm-defense-saga':(fazenda,*fora(-69)),'jornada-biblia':(jornada,*fora(-97)),'eternos-planner':(eternos,*fora(-125)),'jonah':(jonah,-79,-14),
}
RIO = [(-46,130),(-62,95),(-80,62),(-86,30),(-80,-4),(-78,-34),(-90,-70),(-104,-110)]
def dist_rio(x, y):
    m = 1e9
    for (ax, ay), (bx, by) in zip(RIO, RIO[1:]):
        t = max(0, min(1, ((x-ax)*(bx-ax)+(y-ay)*(by-ay)) / ((bx-ax)**2+(by-ay)**2))); m = min(m, math.hypot(x-ax-t*(bx-ax), y-ay-t*(by-ay)))
    return m

O = Vector((0, 0, 0))
bpy.ops.mesh.primitive_plane_add(size=900, location=(0, 100, 0)); por(bpy.context.object, VERDE)
curva = bpy.data.curves.new('rio', 'CURVE'); curva.dimensions = '3D'; sp = curva.splines.new('BEZIER'); sp.bezier_points.add(len(RIO)-1)
for p, (x, y) in zip(sp.bezier_points, RIO): p.co = (x, y, 0); p.handle_left_type = p.handle_right_type = 'AUTO'
def faixa(larg, z, m):
    c = curva.copy(); c.extrude = larg; o = bpy.data.objects.new('rio', c); cena.collection.objects.link(o)
    for p in o.data.splines[0].bezier_points: p.tilt = math.pi/2; p.co.z = z
    o.data.materials.append(m)
faixa(17, .12, AREIA); faixa(14.5, .2, AGUA)
# ruas: anéis e raios até a cúpula
for r in (20, 49, 76):
    bpy.ops.mesh.primitive_circle_add(vertices=128, radius=1); bpy.data.objects.remove(bpy.context.object)
    n = 128; ex, ey = 1.12, .98
    malha([(ex*(r-1.7)*math.cos(i*math.tau/n), ey*(r-1.7)*math.sin(i*math.tau/n), .1) for i in range(n)] + [(ex*(r+1.7)*math.cos(i*math.tau/n), ey*(r+1.7)*math.sin(i*math.tau/n), .1) for i in range(n)], [(i, (i+1)%n, n+(i+1)%n, n+i) for i in range(n)], RUA)
raios = [i*math.tau/8 + math.tau/16 + .02 for i in range(8)]
for a in raios: caixa(34*math.cos(a)*1.1, 34*math.sin(a), .05, 31, 3, .1, RUA, a)

for nome, (f, x, y) in PREDIOS.items():
    O = Vector((x, y, 0)); atual[0] = nome; f()
O = Vector((0, 0, 0)); atual[0] = 'estudio'; estudio(); atual[0] = None

# casario e mata, por instância
def livre(x, y, folga):
    if math.hypot(x, y) < 18 + folga or dist_rio(x, y) < 16.5 + folga: return False
    if any(math.hypot(x-px, y-py) < 11.5 + folga for _, px, py in PREDIOS.values()): return False
    r = math.hypot(x/1.12, y/.98)
    if any(abs(r-q) < 2 + folga for q in (20, 49, 76)): return False
    return all(abs(-math.sin(a)*x/1.1 + math.cos(a)*y) > 1.8 + folga or r > 50 for a in raios)
def moldes(fs):
    out = []
    for f in fs:
        antes = set(bpy.data.objects); f(); novos = [o for o in bpy.data.objects if o not in antes]
        bpy.ops.object.select_all(action='DESELECT')
        for o in novos: o.select_set(True)
        bpy.context.view_layer.objects.active = novos[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.object
        o.data.transform(o.matrix_world); me = o.data; bpy.data.objects.remove(o); out.append(me)
    return out
casas = moldes([lambda: (caixa(0,0,0,4,3.4,2.8,BRANCO), duas_aguas(0,0,2.8,4.6,4,1.6,TELHA)), lambda: (caixa(0,0,0,5,4,2.4,CREME), duas_aguas(0,0,2.4,5.6,4.6,1.5,TELHA)), lambda: (caixa(0,0,0,4,4,5.4,BRANCO), caixa(0,-2.05,1.2,3,.1,1,VIDRO), caixa(0,-2.05,3.4,3,.1,1,VIDRO))])
arvs = moldes([lambda: bola(0,0,1.5,1.6,MATA,(1,1,.95)), lambda: bola(0,0,1.7,1.8,MATA2,(1.1,1,.9)), lambda: bola(0,0,1.2,1.3,VERDE)])
def inst(me, x, y, s, g=None):
    o = bpy.data.objects.new('i', me); o.location = (x, y, 0); o.scale = (s, s, s); o.rotation_euler = (0, 0, random.random()*6.28 if g is None else g); cena.collection.objects.link(o)
postos = []
for _ in range(9000):
    a, r = random.random()*math.tau, 20 + 66*math.sqrt(random.random()); x, y = 1.2*r*math.cos(a), r*math.sin(a)
    if len(postos) < 260 and livre(x, y, 2.6) and all(math.hypot(x-p, y-q) > 6.4 for p, q in postos): postos.append((x, y)); inst(random.choice(casas), x, y, .9+random.random()*.3, random.choice([0,.3,-.3,1.57]))
for _ in range(2600):
    a, r = random.random()*math.tau, 18 + 74*math.sqrt(random.random()); x, y = 1.25*r*math.cos(a), r*math.sin(a)
    if livre(x, y, .8) and all(math.hypot(x-p, y-q) > 3.6 for p, q in postos): inst(random.choice(arvs), x, y, .6+random.random()*.6)
for _ in range(16000): # floresta fechada em volta
    x, y = random.uniform(-260, 260), random.uniform(-120, 420)
    if math.hypot(x/1.22, y/1.05) > 86 and dist_rio(x, y) > 17: inst(random.choice(arvs[:2]), x, y, 1.6+random.random()*1.8)

# câmera e sol de fim de tarde
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cena.collection.objects.link(cam); cena.camera = cam
cam.location = (4, -150, 138); cam.rotation_euler = (Vector((1, 1, 0)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = 32.5; cam.data.clip_end = 2000
sol = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN')); cena.collection.objects.link(sol); sol.data.energy = 4.2; sol.data.angle = .02; sol.data.color = (1, .82, .6); sol.rotation_euler = (math.radians(52), 0, math.radians(-58))
w = bpy.data.worlds.new('w'); cena.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.62, .72, .95, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .65
cena.render.resolution_x, cena.render.resolution_y = 1920, 1080
cena.render.engine = 'CYCLES'; cena.cycles.samples = 48; cena.cycles.use_denoising = True
try:
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices()
    for d in pr.devices: d.use = True
    cena.cycles.device = 'GPU'
except Exception as e: print('sem GPU', e)
cena.view_settings.view_transform = 'AgX'
cena.render.filepath = os.path.join(SAIDA, 'maquete.png'); bpy.ops.render.render(write_still=True)

# máscara: cada projeto numa cor chapada; o resto preto
ordem = ['estudio'] + list(PREDIOS); caixas = {n: [9, 9, -9, -9] for n in ordem}
def chapado(cor):
    m = bpy.data.materials.new('id'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeEmission'); s = t.nodes.new('ShaderNodeOutputMaterial'); e.inputs[0].default_value = (*cor, 1); t.links.new(e.outputs[0], s.inputs[0]); return m
feitos = set(); fundo = chapado((0, 0, 0)); cores = {n: chapado(((i+1)*12/255, 0, 0)) for i, n in enumerate(ordem)}
bpy.context.view_layer.update()
for o in list(cena.collection.all_objects):
    if o.type not in ('MESH', 'CURVE'): continue
    d = donos.get(o.name)
    if d:
        for c in o.bound_box:
            v = world_to_camera_view(cena, cam, o.matrix_world @ Vector(c)); b = caixas[d]; b[0], b[1], b[2], b[3] = min(b[0], v.x), min(b[1], 1-v.y), max(b[2], v.x), max(b[3], 1-v.y)
    if o.data.name in feitos: continue # malha repetida (casas e árvores)
    feitos.add(o.data.name); o.data.materials.clear(); o.data.materials.append(cores[d] if d else fundo)
w.node_tree.nodes['Background'].inputs[1].default_value = 0
cena.cycles.samples = 1; cena.cycles.use_denoising = False; cena.cycles.pixel_filter_type = 'BOX'; cena.cycles.filter_width = .01; cena.view_settings.view_transform = 'Raw'
cena.display_settings.display_device = 'sRGB'; cena.render.image_settings.color_mode = 'RGB'
cena.render.filepath = os.path.join(SAIDA, 'ids.png'); bpy.ops.render.render(write_still=True)
json.dump({'ordem': ordem, 'caixas': {n: [round(v, 4) for v in b] for n, b in caixas.items()}}, open(os.path.join(SAIDA, 'predios.json'), 'w'), indent=1)
print('CIDADE_OK')
