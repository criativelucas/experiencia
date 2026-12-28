#!/bin/bash
# Emenda as 5 cenas (assets-fonte/flow2/cN-1080.mp4) num filme só. Embaixo de cada quadro vai o recorte da arara,
# em meia resolução: é o que deixa ela passar na frente das letras. uso: scripts/montar-filme.sh
set -e
cd "$(dirname "$0")/.."; F=assets-fonte/flow2; T=${TMPDIR:-/tmp}/filme; rm -rf "$T"; mkdir -p "$T/q" "$T/m" public/filme
swiftc -O scripts/recorte.swift -o "$T/recorte"
# recorte: cenas 3 e 4 inteiras e o comecinho da 5 (nas outras não há letra atrás da arara)
ffmpeg -loglevel error -y -i $F/c3.mp4 -i $F/c4.mp4 -t 17.6 -i $F/c5.mp4 -filter_complex "[0:v][1:v][2:v]concat=n=3:v=1:a=0" -t 17.6 "$T/q/%04d.jpg" -q:v 2
"$T/recorte" "$T/q" "$T/m"
N=$(ls "$T/m" | wc -l | tr -d ' ')
monta() { # largura altura crf saída filtro-de-corte
  W=$1; H=$2; MW=$((W/2)); MH=$((H/2)); C=$5
  ffmpeg -loglevel error -y -i $F/c1-1080.mp4 -i $F/c2-1080.mp4 -i $F/c3-1080.mp4 -i $F/c4-1080.mp4 -i $F/c5-1080.mp4 -framerate 24 -i "$T/m/%04d.png" \
   -filter_complex "[0:v]trim=end_frame=192,setpts=PTS-STARTPTS[a];[1:v]trim=end_frame=192,setpts=PTS-STARTPTS[b];[2:v]trim=end_frame=192,setpts=PTS-STARTPTS[c];[3:v]trim=end_frame=192,setpts=PTS-STARTPTS[d];[4:v]trim=end_frame=192,setpts=PTS-STARTPTS[e];[a][b][c][d][e]concat=n=5:v=1:a=0,${C}scale=$W:$H:flags=lanczos,setsar=1,fps=24,format=yuv420p[cor];[5:v]scale=1920:1080,tpad=start=384:color=black:stop_mode=add:stop=960:stop_duration=60,trim=end_frame=960,setpts=N/24/TB,${C}scale=$MW:$MH,setsar=1,gblur=sigma=.8,pad=$W:$MH:0:0:black,format=yuv420p,fps=24[mate];[cor][mate]vstack[v]" \
   -map "[v]" -frames:v 960 -c:v libx264 -preset slow -crf $3 -g 12 -keyint_min 12 -sc_threshold 0 -profile:v high -pix_fmt yuv420p -movflags +faststart -an "$4"
}
monta 1600 900 28 public/filme/filme.mp4 ""
# celular: janela de 720 px que segue a lista FOCO do roteiro
X=$(node -e "import('./src/roteiro.js').then(({FOCO})=>{let e=String(FOCO.at(-1)[1]);for(let i=FOCO.length-1;i>0;i--){const[a,x]=FOCO[i-1],[b,y]=FOCO[i];e='if(lt(t,'+b+'),'+x+'+('+(y-x).toFixed(4)+')*(t-'+a+')/'+(b-a).toFixed(3)+','+e+')'}console.log(e)})")
monta 720 1080 28 public/filme/filme-em-pe.mp4 "crop=w=720:h=1080:x='clip(1920*($X)-360,0,1200)':y=0,"
ls -la public/filme; echo "recortes: $N"
