// Scenery is decorative. All live readings stay in real focusable buttons.
const AP_WEST = (() => {
  const repeat = (count, draw) => Array.from({length:count}, (_,i) => draw(i)).join('');
  const gradient = (id, ...colors) =>
    `<linearGradient id="${id}" x2="0" y2="1">${colors.map((c,i) =>
      `<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const glow = (id, c) =>
    `<radialGradient id="${id}"><stop stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
  const vista = (defs, layers) =>
    `<svg class="vista" viewBox="0 0 1000 450" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${defs}</defs>${layers}</svg>`;
  // Fixed sequences prevent the reflections and stars from jumping on HA updates.
  let seed = 31051;
  const rand = limit => Math.floor(limit * ((seed = seed * 16807 % 2147483647) / 2147483647));
  const flecks = (n,y,h,w) => repeat(n,()=>`M${rand(1000)} ${y+rand(h)}h${rand(w)+2}`);

  function amalfi() {
    const houses = [[18,89,51],[57,112,36],[92,146,38],[43,153,43],[85,182,52],[8,186,68],
      [126,156,24],[154,183,34],[145,218,58],[71,231,53],[42,229,33],[203,242,31]];
    return vista(
      gradient('w21sky','#47bbc8','#9ce4dc','#fff4cc')+
      gradient('w21bay','#309bae','#03aeac','#5cdabe')+
      gradient('w21stone','#ebc796','#ffdda4','#bd8e67')+
      glow('w21sun','#fff7cc')+
      `<g id="w21villa">
        <path d="M0 0h44v55H0Z"/><path fill="#9d4b44" opacity=".53" d="M0 0h12v55H0Z"/>
        <path fill="#be5440" d="M-3 1l14-10h24L47 1Z"/><path fill="#f69764" d="M10 1l9-10h16L47 1Z"/>
        <path fill="#175369" d="M16 9h6v10h-6zm14 0h6v10h-6zM17 29h5v9h-5zm11 0h8v17h-8z"/>
        <path stroke="#fff4cc" stroke-width="2" d="M11 22h34m-34 19h34"/>
      </g>
      <g id="w21sail"><path fill="#fffce1" d="M0 0v48h-25zm4 10v38h13zM-28 52h49l-8 5h-36z"/><path stroke="#fff" opacity=".6" d="M-21 61h30m-21 4h13"/></g>`,
      `<path fill="url(#w21sky)" d="M0 0H1000V254H0Z"/>
      <ellipse cx="689" cy="147" rx="253" ry="199" fill="url(#w21sun)"/>
      <circle cx="733" cy="132" r="48" fill="#fffbd8"/>
      <path fill="#fffedf" opacity=".73" d="M56 103q62-12 104-9c23-26 82-33 113-7q33-7 56 6l123 10zm460 23 119-8q25-13 47 1l86 7zM690 62q78-7 133-3q32-23 71-9l71 11z"/>
      <path stroke="#235c69" stroke-linecap="round" stroke-width="3" fill="none" d="M353 139q9-2 16 6 4-8 12-10m23-12q12-4 20 7 3-10 16-11m-2 41q5 1 11 5 2-6 10-7"/>
      <path fill="#84c5c6" d="M0 143l217 33 60 29 89 5 89 24 179-7 89-32 43-7 126-71 108-3v138H0z"/>
      <path fill="url(#w21bay)" d="M0 237H1000V346H0Z"/>
      <path stroke="#dbfff6" stroke-width="2" opacity=".42" d="${flecks(64,239,90,67)}"/>
      <path fill="#418da2" d="M1000 126l-135 35-18 25-29 8-11 20-34 22-50 13h277Z"/>
      <path fill="#157789" d="M1000 136l-99 54-14 40-57 28-35 5h205Z"/>
      <use href="#w21sail" x="844" y="238"/><use href="#w21sail" transform="translate(790 244)scale(.42)"/>
      <path fill="#136565" d="M0 39l59 38 12 23 47 14 29 32 40 12 3 26 37 19 41 35 113 35L0 306Z"/>
      <path fill="#76a765" d="M0 76l104 33-14 5 40 10 5 12 25 6 10 16-73-1 35-6-14-12-47 4z"/>
      ${houses.map(([x,y,width],i)=>`<use href="#w21villa" transform="translate(${x} ${y}) scale(${(width/44).toFixed(2)})" fill="${['#ffe9b7','#fba880','#ffdb71','#fff5dc'][i%4]}"/>`).join('')}
      <path fill="#095654" d="M0 303v-74l59-1 5 6 28-12 26 2 17 20 61-1 27 19 29-8 12 9 23 8 52 3-56 8-88 5-78 16z"/>
      <path fill="#09606a" d="M0 305l34-29-65-143 43 23 9 73 37-6 24 22 53 24 32 8 21 24-74 26-114 9z"/>
      <path fill="url(#w21stone)" d="M0 333H1000V450H0Z"/>
      <path stroke="#ffd99f" stroke-width="5" d="M0 334H1000"/>
      <path stroke="#9e7051" opacity=".34" d="M0 357H1000M0 393H1000M0 428H1000M28 331l-64 118M126 331 74 450M264 331l-40 118M819 331l45 118M950 331l59 118"/>
      <path fill="#095052" d="M1000 66q-61 7-99 42l40-6q-42 24-61 71l69-48q-21 25-29 64l26-38-4 23 33-63q-35 99-12 228h25q-23-122-3-220l15 47Z"/>
      <path fill="#063e42" d="M997 65q-86 2-118 38l64-19-8 12 50-16q-15 33-10 91l9-20 1 32 15-54z"/>
      <path opacity=".24" fill="#075a61" d="M1000 338H948l-90 22 141 56z"/>`);
  }

  function neon() {
    const towers = [[0,0,85],[87,119,57],[142,153,23],[166,36,53],[228,89,61],[412,139,49],
      [570,130,46],[649,68,63],[718,108,38],[783,32,70],[845,100,82],[909,-10,108]];
    return vista(
      gradient('w22sky','#0a072b','#4a1975','#ed3980','#b1d6fc')+
      gradient('w22street','#180d2c','#302357','#100e22')+
      glow('w22pink','#ff379c')+glow('w22blue','#24fffa')+
      `<pattern id="w22tiles" width="22" height="28" patternUnits="userSpaceOnUse">
        <path stroke="#f567e2" stroke-width="3" d="M1 4h18M1 12h7"/><path stroke="#65dcff" stroke-width="3" d="M1 22h7m3-10h8"/>
      </pattern>
      <pattern id="w22drops" width="151" height="235" patternUnits="userSpaceOnUse" patternTransform="skewX(-11)">
        <path stroke="#e6c8fe" d="${repeat(17,()=>`M${rand(151)} ${rand(218)}v${4+rand(18)}`)}"/>
      </pattern>`,
      `<path fill="url(#w22sky)" d="M0 0H1000V330H0Z"/>
      <circle cx="560" cy="142" r="118" fill="url(#w22pink)"/>
      <path fill="#fdaa98" d="M464 130a82 82 0 0 1 164 0zm0 4h164l-1 12H465zm3 18h158l-3 9H470zm7 16h144l-4 8H478zm13 17h118l-6 6H493z"/>
      <path fill="#391d67" d="${repeat(31,i=>`M${i*33} 322v-${rand(111)+51}h37V322Z`)}"/>
      <path fill="#1b123b" d="M331 318V97h7V67h21V8h4v59h21v30h8v221zM556 316V171h54v145Z"/>
      <path stroke="#ffd4cb" stroke-width="2" d="M337 115h50m-50 9h50m-50 8h50m-50 8h50m-49-69h47"/>
      <g fill="#0c0b22">${towers.map(([x,y,w],i)=>`<path d="M${x} 326V${y}h${w}V326Z"/>
        <path fill="url(#w22tiles)" opacity="${i%2?.54:.27}" d="M${x+6} 315V${y+9}h${w-18}V315Z"/>
        <path fill="none" stroke-width="3" stroke="${i%2?'#e833ad':'#38edff'}" d="M${x+1} 216V${y}h${w}"/>`).join('')}</g>
      <path fill="#08091d" d="M0 160Q364 238 762 128l238-94v35L768 155Q355 269 0 190Z"/>
      <path stroke="#24ffeb" fill="none" stroke-width="4" d="M0 162Q367 240 762 130l238-94"/>
      <path stroke="#f13cb0" fill="none" stroke-width="4" d="M0 185Q366 264 762 151l238-92"/>
      <ellipse cx="151" cy="179" rx="150" ry="176" fill="url(#w22pink)" opacity=".7"/>
      <ellipse cx="875" cy="150" rx="181" ry="216" fill="url(#w22blue)" opacity=".5"/>
      <g stroke-width="5" fill="#190c32"><path stroke="#e746be" d="M87 71h57v172H87Z"/>
        <path stroke="#ffe0ef" fill="none" d="M131 94l-29 26 29 28m0 11-29 26 29 28"/>
        <path stroke="#7cf9f8" d="M859 72h51v188h-51Z"/>
        <path stroke="#ceffe6" d="M868 102h33m-33 12h33m-33 12h33m-33 31h33m-33 12h33m-33 12h33m-33 31h33m-33 12h33"/>
      </g>
      <path fill="url(#w22street)" d="M0 317H1000V450H0Z"/>
      <path stroke="#fd2193" stroke-width="4" d="M0 301H1000"/><path stroke="#3af1fc" stroke-width="3" d="M0 314H1000"/>
      <ellipse cx="116" cy="362" rx="105" ry="112" fill="url(#w22pink)"/><ellipse cx="887" cy="353" rx="136" ry="94" fill="url(#w22blue)" opacity=".88"/>
      <path opacity=".6" stroke="#181332" stroke-width="3" d="${flecks(92,317,120,74)}"/>
      <path opacity=".48" stroke="#f8d3ff" stroke-width="2" d="${flecks(73,316,72,29)}"/>
      <path class="w22rain" fill="url(#w22drops)" opacity=".37" d="M0 -235H1000V312H0Z"/>`);
  }

  function fuji() {
    return vista(
      gradient('w23paper','#e8d4bc','#f9efd6','#fee7ce')+
      gradient('w23peak','#204354','#527284','#aac2b8')+
      `<g id="w23petal" fill="#e58d8d">
        <circle cy="-9" r="7"/><circle cx="-8" cy="-2" r="7"/><circle cx="8" cy="-2" r="7"/>
        <circle cx="-5" cy="7" r="7"/><circle cx="5" cy="7" r="7"/><circle r="4" fill="#962d46"/>
      </g>`,
      `<path fill="url(#w23paper)" d="M0 0H1000V450H0Z"/>
      <circle cx="389" cy="147" r="114" fill="#d94236"/>
      <path fill="#fff5da" d="M0 97l91 2 120-9 220 9-182 6 53 6-188 6-114-2zM313 171l146-12 121 4-23 13-162 3z"/>
      <path fill="url(#w23peak)" d="M137 303Q406 215 524 85l32-2 17 4 25-2 9 5Q751 250 1000 271v73H137Z"/>
      <path fill="#fdf1d9" d="M382 195Q477 134 524 85l32-2 17 4 25-2 9 5 64 62 43 33-51-28 25 27-65-43 21 29-34-36 19 39-41-48 18 42-38-48-18 25 3-24-26 44 14-50-34 51-26 30 18-31-32 31 52-74-37 34 8-14-38 30z"/>
      <path fill="#3c5965" d="M383 234l126-91-53 54 34-18-49 61zm223-105 77 99 55 27-40-45 82 44-123-86 8 19z"/>
      <path fill="#fff1d2" d="M0 213l149 7 87-10 202 11-128 8 18 7-215 13H0zm630-57 187-12 183 8v22l-58-6-207 1z"/>
      <path fill="#679093" d="M0 214l173 22 107 52 214-20 126 27 136-32 136-38 108 2v166H0Z"/>
      <path fill="#274855" d="M0 248l174 26 180 65 134-13 212 17 144-59 156-37v159H0Z"/>
      <path fill="#152f36" d="M0 298l147 40 158 15 219 8 149-4 201-48 126-38v99H0Z"/>
      <path fill="#f3e7d0" d="M0 361H1000V450H0Z"/>
      <path stroke="#70594c" opacity=".21" stroke-width="2" d="${flecks(38,366,57,168)}"/>
      <path fill="#182932" d="M0 12q84 20 157 12l54-21 4 4-36 20 78 7 39-17-28 19 28 2 52 22-54-16-93-3-47 8-29 41-77 31 21-15 33-19 20-34-66-1L0 41Zm0 105 53-27 21-29 4 3-18 33-60 39Z"/>
      ${repeat(54,i=>`<use href="#w23petal" opacity="${i%2?.94:.65}" transform="translate(${rand(299)} ${rand(i%4?65:134)})scale(${(rand(87)+31)/100})"/>`)}
      <g fill="#c54132"><path d="M80 193h103v17H80Zm7 28h89v9H87Zm11-18h12l-3 155H94zm55 0h12l4 155h-13zm-26 0h8v20h-8z"/>
        <path fill="#112636" d="M63 180q65 12 135 0l-7 12q-62 8-121 0ZM94 330h15v32H94zm61 0h15v32h-15z"/></g>
      <path fill="#19313c" d="M997 178q-21-12-52 4 17-28 51-11l4 7zm-65-65q-31-25-66-12 30-28 66 8 12-29 39-24-23 5-36 31zm-98 8q-8-17-31-18 18-6 34 11 15-12 28-5-16-2-31 12z"/>`);
  }

  function lake() {
    const forest = (n,y,size,color) => `<g fill="${color}">${repeat(n,i=>{
      const x=Math.round(1000*i/(n-1)), height=Math.round(size*(.6+rand(45)/100)*(.14+Math.abs(x-464)/530));
      return `<use href="#w24fir" transform="translate(${x} ${y-height})scale(${height/100})"/>`;
    })}</g>`;
    return vista(
      gradient('w24air','#419696','#cee2b3','#ffdf94')+
      gradient('w24lake','#a9cab5','#1e645d','#063d40')+glow('w24warm','#fff7a4')+
      `<path id="w24fir" d="M0 0l-7 29 4-2-10 17 6-1-11 20 8-4-10 21 9-4-16 20 25-5v10h4V91l25 5-15-20 9 4-11-20 8 3-10-19 6 2-11-19 5 2Z"/>`,
      `<path fill="url(#w24air)" d="M0 0H1000V260H0Z"/>
      <path fill="#76aba0" d="M0 5l124 19 45 37 84 14 92 62 127-47 120 62 110-23 139-93 76 1 83-26v266H0Z"/>
      <path fill="#558e84" d="M0 51l75 32 78 8 113 22 66 48 53 8 126 56 105-71 55-4 97-40 96-36 136 7v184H0Z"/>
      <path fill="#36756b" d="M0 106l127 21 135 50 53 36 83 11 130-31 73-3 153-59 112-9 134-41v190H0Z"/>
      <ellipse cx="372" cy="132" rx="454" ry="265" fill="url(#w24warm)"/>
      <circle cx="377" cy="111" r="41" fill="#fffdca"/>
      <path fill="#fff5bf" opacity=".36" d="M0 109q189-5 321 36l172-6 156 14-288 2-112-24-140 2zm500 78 215-43 209-2-115 30z"/>
      ${forest(61,251,154,'#2d7267')}
      <path fill="url(#w24lake)" d="M0 246H1000V360H0Z"/>
      <ellipse cx="377" cy="249" rx="115" ry="131" fill="url(#w24warm)" opacity=".83"/>
      <path stroke="#ddffdc" opacity=".46" stroke-width="2" d="${flecks(58,251,77,65)}"/>
      ${forest(41,265,231,'#18584e')}
      <path fill="#23403a" d="M144 216l47-47 50 45v46h-97Z"/>
      <path fill="#9e5537" d="M128 219l57-60h73l54 62-67-2-55-49-45 49Z"/>
      <path fill="#453e30" d="M242 219h59v41h-59Z"/>
      <path fill="#ffc169" d="M161 219h23v26h-23zm37 0h22v26h-22zm57 4h13v17h-13zm20 0h13v17h-13z"/>
      <ellipse cx="203" cy="236" rx="100" ry="64" fill="url(#w24warm)" opacity=".52"/>
      <path fill="#103b35" d="M0 249l275 4 48 15-323 29z"/>
      <path fill="#082c2a" d="M0 248l221 75 188 52 540-107 51-32v214H0Z"/>
      <path stroke="#618b64" opacity=".5" stroke-width="2" d="${flecks(54,349,94,72)}"/>
      <ellipse cx="442" cy="365" rx="441" ry="69" fill="url(#w24warm)" opacity=".21"/>
      <g fill="#0b3632"><use href="#w24fir" transform="translate(63 31)scale(3.2)"/><use href="#w24fir" transform="translate(135 147)scale(1.9)"/><use href="#w24fir" transform="translate(926 11)scale(3.2)"/></g>
      <g fill="#062522"><use href="#w24fir" transform="translate(6 -111)scale(5)"/><use href="#w24fir" transform="translate(998 -86)scale(4.4)"/></g>`);
  }

  function lunar() {
    return vista(
      gradient('w25horizon','#020716','#0c1932','#275188')+
      gradient('w25dust','#b0bfd8','#606f8a','#1e334d')+glow('w25halo','#82d8ff')+
      `<radialGradient id="w25world" cx=".28" cy=".38" r=".72">
        <stop stop-color="#478bc3"/><stop offset=".81" stop-color="#1b447d"/>
        <stop offset=".94" stop-color="#6bdeff"/><stop offset="1" stop-color="#fff"/>
      </radialGradient>
      <clipPath id="w25clip"><circle cx="667" cy="169" r="127"/></clipPath>
      <path id="w25star" d="M0-12 1-1 8 0 1 1 0 12-1 1-8 0-1-1Z" fill="#fff3cd"/>`,
      `<path fill="url(#w25horizon)" d="M0 0H1000V340H0Z"/>
      <path stroke="#e8f4ff" stroke-width="2.5" stroke-linecap="round" opacity=".77" d="${repeat(103,()=>`M${rand(1000)} ${rand(263)}h.2`)}"/>
      <g class="w25stars"><use href="#w25star" x="897" y="115"/><use href="#w25star" x="483" y="56"/><use href="#w25star" x="177" y="91"/></g>
      <g transform="translate(-61 -14)">
      <circle cx="667" cy="169" r="199" fill="url(#w25halo)"/>
      <circle cx="667" cy="169" r="128" fill="url(#w25world)"/>
      <g clip-path="url(#w25clip)">
        <path fill="#9ad0cb" d="M603 37l55 26 32-1 10 5 38 1-9 22-33 10-28-4 3 12-41 5-7 12 9 9 23 3 5-12 7-14 3 19-2 15-12-2-2 13-9 1-12-7 12 16 24-2 13 10 30 3 6 22 17-11 13-21 7 11 22 2 3 19-57 71-35 33-14-55-15-6-12-31-28 1-12-11-3-31 16-9-11-14-15-7-17-44Z"/>
        <path fill="#fff" opacity=".53" d="M563 56q74 52 174 7l-51 8 47-22-81-13zm42 58q44 20 68-3l29-10 46-2-60 12 14-1-36 19-68-8zm-50 35 33 31 39 5 49-20-10 11 14 2-17 7-41 5-38-3zm182 25q42-23 45-78-11 71-35 82zm-77 42q45 37 98-18l-16 23-25 8-64-4z"/>
        <circle cx="592" cy="131" r="157" fill="#09152c" opacity=".82"/>
      </g>
      <path stroke="#d8efff" opacity=".56" stroke-width="1.5" fill="none" d="M557 207Q907-27 978 18Q1020 61 781 177"/>
      <circle cx="865" cy="29" r="4" fill="#ffb965"/></g>
      <path fill="#6b83a6" d="M0 247l100-31 67 21 24-6 28 9 77-46 69 14 137 69 135-39 49-3 83 21 38-31 43-14 71-7 79-46v181H0Z"/>
      <path fill="#2b405e" d="M0 202l93 44 185-30 92 14 100 59 164-12 189-26 52-14 76-5 49-17v119H0Z"/>
      <g transform="translate(470 139)scale(.55)">
      <path fill="#cad4e3" d="M714 294a91 71 0 0 1 182 0zm-106-1a55 40 0 0 1 110 0z"/>
      <path stroke="#475778" stroke-width="4" fill="none" d="M719 278h171m-157-29h146m-117 43q12-69 45-69t44 70"/>
      <path stroke="#ffba59" stroke-width="7" stroke-dasharray="14 6" d="M623 282H893"/>
      <path stroke="#c3e6fb" stroke-width="4" d="M914 293V150m-20 142v-99m4 8h26m-26 16h26"/>
      <circle cx="914" cy="151" r="6" fill="#ff9479"/></g>
      <path fill="url(#w25dust)" d="M0 296l87-11 30 4 214-15 162 25 113-7 128 8 206-11 60 6v155H0Z"/>
      <path stroke="#2e3c56" opacity=".55" stroke-width="3" d="${flecks(92,310,134,41)}"/>
      <path stroke="#f8f6dd" opacity=".3" stroke-width="1.4" d="${flecks(96,305,122,85)}"/>
      <path fill="#1c2a43" d="M0 352l38-10 64 32 164-6 72 22-91-6-83 40-164-5zm907 3 22-27 50-16 21 4v68l-64-6zm-221 91 61-28 71 1 78-32 78 22 26-1v42H686Z"/>`);
  }

  return [
    {name:'Amalfi',palette:['#073a45','#f4f9ef','#ffcd88','#9efae6','#b7edff'],scene:amalfi()},
    {name:'Neonregn',palette:['#100e22','#faf2ff','#ff83ce','#67f6f7','#cfabff'],scene:neon()},
    {name:'Fuji',palette:['#f3e7d0','#142f3b','#af392c','#116356','#775640'],scene:fuji()},
    {name:'Skovsø',palette:['#092a24','#fff9e5','#dfea9e','#b3f5b0','#ffe3aa'],scene:lake()},
    {name:'Månebase',palette:['#0b1425','#ecf6ff','#ffbe75','#9edcff','#acc4f1'],scene:lunar()}
  ];
})();

function apWest(d,{stage,scene,big,badge,dial,metrics,across,odo,rest,powerbar,keys,controls}) {
  switch(d) {
    case 21:
      return stage(across(),scene)+rest+keys(controls,4);
    case 22:
      return stage('',scene)+`<div class="w22strip">${badge('soc')}${powerbar('blocks')}${badge('range')}${odo}</div>`+rest+keys();
    case 23:
      return stage('',scene)+metrics('soc','range','odometer')+rest+keys(controls,4);
    case 24:
      return stage(`<div class="w24gauge">${dial('soc',true)}${badge('range')}${odo}</div>`,scene)+rest+keys();
    case 25:
      return stage(`<div class="w25data">${big('range',true)}<div class="inline">${badge('soc')}${powerbar()}</div>${odo}</div>`,scene)+rest+keys(controls,4);
  }
}
