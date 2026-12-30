#!/bin/bash
# Emenda as 9 cenas num filme só, na ordem do roteiro. Embaixo de cada quadro vai o recorte da arara, em meia
# resolução: é o que deixa ela passar na frente das letras. uso: scripts/montar-filme.sh
set -e
cd "$(dirname "$0")/.."; A=assets-fonte/flow2; N=assets-fonte/flow3; T=${TMPDIR:-/tmp}/filme; rm -rf "$T"; mkdir -p "$T/q" "$T/m" public/filme
# as cenas de papel usam o original em 720p: a versão melhorada do Flow (-1080) inventa ranhuras no papel
# cena e quadro em que ela começa (a arara nasce já com o papel rachado, onde a cena da luz termina)
CENAS=("$A/c1.mp4 0" "$N/n1.mp4 0" "$N/n2.mp4 0" "$N/n3.mp4 0" "$N/n4.mp4 0" "$A/c2.mp4 42" "$A/c3-1080.mp4 0" "$A/c4-1080.mp4 0" "$A/c5-1080.mp4 0")
read -r VOO TOTAL < <(node -e "import('./src/roteiro.js').then(r=>console.log(r.VOO*24, r.DURACAO*24))")
swiftc -O scripts/recorte.swift -o "$T/recorte"
# recorte: floresta e nuvens inteiras e o comecinho da cidade (nas outras não há letra atrás de nada)
ffmpeg -loglevel error -y -i $A/c3.mp4 -i $A/c4.mp4 -t 17.6 -i $A/c5.mp4 -filter_complex "[0:v][1:v][2:v]concat=n=3:v=1:a=0" -t 17.6 "$T/q/%04d.jpg" -q:v 2
"$T/recorte" "$T/q" "$T/m"
ENTRA=(); CORTA=""; JUNTA=""; k=0
for c in "${CENAS[@]}"; do set -- $c; ENTRA+=(-i "$1"); CORTA+="[$k:v]trim=start_frame=$2:end_frame=192,setpts=PTS-STARTPTS,scale=1920:1080:flags=lanczos,setsar=1,fps=24[s$k];"; JUNTA+="[s$k]"; k=$((k+1)); done
monta() { # largura altura crf saída filtro-de-corte
  W=$1; H=$2; MW=$((W/2)); MH=$((H/2)); C=$5
  ffmpeg -loglevel error -y "${ENTRA[@]}" -framerate 24 -i "$T/m/%04d.png" \
   -filter_complex "${CORTA}${JUNTA}concat=n=$k:v=1:a=0,${C}scale=$W:$H:flags=lanczos,setsar=1,fps=24,format=yuv420p[cor];[$k:v]scale=1920:1080,tpad=start=$VOO:color=black:stop_mode=add:stop=$TOTAL:stop_duration=60,trim=end_frame=$TOTAL,setpts=N/24/TB,${C}scale=$MW:$MH,setsar=1,gblur=sigma=.8,pad=$W:$MH:0:0:black,format=yuv420p,fps=24[mate];[cor][mate]vstack[v]" \
   -map "[v]" -frames:v $TOTAL -c:v libx264 -preset slow -crf $3 -g 12 -keyint_min 12 -sc_threshold 0 -profile:v high -pix_fmt yuv420p -movflags +faststart -an "$4"
}
monta 1600 900 30 public/filme/filme.mp4 ""
# celular: janela de 720 px que segue a lista FOCO do roteiro
X=$(node -e "import('./src/roteiro.js').then(({FOCO})=>{let e=String(FOCO.at(-1)[1]);for(let i=FOCO.length-1;i>0;i--){const[a,x]=FOCO[i-1],[b,y]=FOCO[i];e='if(lt(t,'+b+'),'+x+'+('+(y-x).toFixed(4)+')*(t-'+a+')/'+(b-a).toFixed(3)+','+e+')'}console.log(e)})")
monta 720 1080 29 public/filme/filme-em-pe.mp4 "crop=w=720:h=1080:x='clip(1920*($X)-360,0,1200)':y=0,"
ls -la public/filme
