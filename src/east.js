// Vector backdrops are shared by the automatic and free layouts.
const AP_EAST = (() => {
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const gradient=(id,...colors)=>`<linearGradient id="${id}" x2="0" y2="1">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const light=(id,color)=>`<radialGradient id="${id}"><stop stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
  const view=(defs,art)=>`<svg class="vista" viewBox="0 0 800 360" preserveAspectRatio="none" aria-hidden="true"><defs>${defs}</defs>${art}</svg>`;
  const cactus=(x,y,k)=>`<g transform="translate(${x} ${y})scale(${k})" fill="none" stroke="#382333" stroke-linecap="round">
    <path d="M0 0V-116" stroke-width="12"/><path d="M0-57Q-22-57-22-70V-89M0-35Q22-35 22-53V-74" stroke-width="9"/></g>`;
  const valley=view(
    gradient('ap26sky','#513969','#ce5e57','#ff9f56','#ffeb98')+
    gradient('ap26road','#543039','#281b28','#211a24')+light('ap26sun','#fff189'),`
    <path fill="url(#ap26sky)" d="M0 0H800V246H0z"/>
    <circle cx="480" cy="118" r="151" fill="url(#ap26sun)"/><circle cx="480" cy="118" r="53" fill="#fff4b1"/>
    <path fill="#ffe991" opacity=".58" d="M193 65l209-10-47 7zm114 14 130-4-44 4zM505 95l134-4-31 6zM0 115l176-8 71 3L0 120zM534 114l184-5-67 6z"/>
    <path fill="#e47743" d="M38 221l134-36 25-42 6-16 33-1 6 28 47 35 33 4 25-13 6-55 14-7 6 12 4 30 39 21 93-15 17-28 4-21 52-3 5 31 12 8 8 19 131 25v53H38z"/>
    <path fill="#be4633" d="M0 123l91 38 107 34 68-7 21-40 6-65 4-2 1-13 23 2 3 39 5 2 3 35 19 32 112 39 141-41 19-44 3-76 6-9 5 4 3-9 33 3 6 16 3 37 8 2 2-17 10 1 4 48 53 24 61-5v99H0z"/>
    <path fill="#ff9146" d="M321 72l3 37 5 2 3 35 19 32-27-27-4-15-9 3 3-26-3-24 6 5zm305-16 17-3-3 53-6-8-4 43-38 49 22-42 8-21z"/>
    <path fill="#883039" d="M0 46l71 18 2 18 25 4 1 37 12 8 2-29 12 3 3 43 23 20 15 21 132 31 165-9 120-6 164-61 53-42v139H0z"/>
    <path fill="#ec6c31" d="M71 64l2 18 25 4 1 37 12 8 2-29 12 3 3 43 23 20 15 21-34-12-11-18-9 1-2-9-28-13-3-19-9 1z"/>
    <path fill="#5a2835" d="M0 178l67 13 71 27 43-4 103 11 151-3 86-15 66 6 103-34 46-23 64-14v123H0z"/>
    <path fill="#41212d" d="M0 209l54 11 72 3 33 18 142-5 159 1 186-14 40-30 70-12 44-1v87H0z"/>
    ${cactus(81,246,.95)}${cactus(129,245,.5)}${cactus(722,242,1.08)}${cactus(767,244,.56)}
    <path fill="#ed7540" d="M0 241l431 9 369-12v30H0z"/>
    <path fill="url(#ap26road)" d="M0 247h800v113H0z"/>
    <path stroke="#ffa759" stroke-width="3" opacity=".8" d="M0 259h800"/>
    <path stroke="#ffd88d" stroke-width="5" stroke-dasharray="107 83" d="M-32 331h872" opacity=".65"/>
    <path fill="#36202c" d="M0 238l21-22-9 19 21-15-6 16 36 7-63 2zm800-16-26 7-25 12 51 3z"/>`);

  const marram=(x,y,s)=>`<path transform="translate(${x} ${y})scale(${s})" fill="#756731" d="M-7 0q1-24-20-42 17 6 23 29l-7-51Q0-45 0-22q3-24 29-34Q10-38 7-15q9-15 21-16L8 0Z"/>`;
  const coast=view(
    gradient('ap27sky','#65b6db','#9cd8ed','#f9f8df')+gradient('ap27sea','#398eaa','#73c6c1','#fffdda')+
    gradient('ap27sand','#dac18b','#fff1c8','#f5eee1')+light('ap27sun','#fffecd'),`
    <path fill="url(#ap27sky)" d="M0 0H800V202H0z"/>
    <circle cx="196" cy="128" r="181" fill="url(#ap27sun)"/>
    <path fill="#fffdf2" opacity=".84" d="M0 107Q32 92 64 96Q90 62 137 77Q150 72 169 91L252 108zm379-60q28-6 50-6 47-42 104-10 48-5 73 13l72 1zm254 76q50-5 56-23 23 2 33-8 36-32 70-6h8v36z"/>
    <g fill="none" stroke="#315567" stroke-width="2.8" stroke-linecap="round">
      <path d="M321 83q13-4 23 7 11-17 26-15m-82-18q7 1 13 8 6-12 14-12m71 11q6-3 15 5 6-11 13-11"/>
    </g>
    <path fill="url(#ap27sea)" d="M0 188h800v82H0z"/>
    <path stroke="#fff9db" opacity=".82" stroke-width="2" d="M12 195h132m-55 9h70m-23 6h128m-67 6h78M484 198h158m-76 8h125m-661 13h143"/>
    <path d="M109 197h37l-7 5h-25zm392-8h23l-5 4h-13z" fill="#276e81"/>
    <path d="M129 150l-21 44h21zm3 10v34h12zm382 5-11 22h11z" fill="#ffffec"/>
    <path fill="#fcf1d0" d="M0 226l282 6 266-2 183-11 69 37v96H0z"/>
    <path fill="#c1b86d" d="M504 234q30-42 110-38l100-36 86 11v99z"/>
    <g transform="translate(665 185)scale(.74 .68)">
      <path fill="#fbf8dc" d="M-33 0l17-115h32L31 0z"/><path fill="#83999b" d="M4-115h12L31 0H10z"/>
      <path fill="#d85331" d="M-21-84h42l4 27h-50zm-3-31v-9h8v-19l16-12 16 12v19h8v9z"/>
      <path fill="#30505e" d="M-13-141h26v14h-26zM-6-106h5v9h-5zm-4 69h6v10h-6zM-2-125v-17H2v17z"/>
      <path fill="#fff5be" d="M-8-139h11v10H-8z"/><path stroke="#414f56" stroke-width="2" d="M0-155v-11m-23 47v-13h46v13" fill="none"/>
      <path fill="#e9b64d" d="M-100 11v-28h63v28z"/><path fill="#b64527" d="M-108-17l19-16h43l17 16z"/>
      <path fill="#fffdea" d="M-91-12h11v12h-11zm23 0h11v12h-11z"/>
    </g>
    <path fill="#9a994d" d="M493 267l90-45 40-9 39-38 43-3 29-17 31 4 35-8v112zM0 179l35 8 38 34 35 12 24 28H0z"/>
    ${marram(55,241,1.4)}${marram(22,225,.85)}${marram(741,210,1.2)}${marram(686,234,.9)}${marram(779,190,.86)}
    <path fill="url(#ap27sand)" d="M0 222l78 20 106 11 413-3 86-28 58-19 59 13v144H0z"/>
    <path stroke="#fef9dd" d="M604 251h70m-56-3 74-11 82-6M43 248l73 6m-65 1 92 8m-129 43h108m572-20h83" stroke-width="3"/>
    <ellipse cx="371" cy="300" rx="232" ry="15" fill="#3e3a32" opacity=".15"/>`);

  const garage=view(
    gradient('ap28shutter','#2a3039','#60636c','#222632')+
    gradient('ap28floor','#2d303c','#595867','#17191e')+light('ap28lamp','#fffdf8')+
    `<pattern id="ap28flag" patternUnits="userSpaceOnUse" patternTransform="skewX(-19)" width="60" height="60">
       <path fill="#f2f1e9" d="M0 0h30v30H0zm30 30h30v30H30z"/></pattern>
     <pattern id="ap28lines" patternUnits="userSpaceOnUse" width="4" height="10"><path stroke="#151925" stroke-width="2" d="M0 0h4"/></pattern>`,`
    <path d="M0 0h800v360H0z" fill="#141620"/>
    <path d="M65 70h663v166H65z" fill="url(#ap28shutter)"/>
    <path d="M65 70h663v166H65z" fill="url(#ap28lines)"/>
    <path d="M0 90h800v86H0z" fill="#e52b26"/>
    <path d="M270 90h387l-30 86H239z" fill="#ff502e"/>
    <path d="M0 90h800v86H0z" fill="url(#ap28flag)" opacity=".74"/>
    <path d="M47 58h43v180H47zm657 0h37v180h-37z" fill="#272b37"/>
    <path d="M63 63h10v163H63zm653 0h9v163h-9zM0 174h46v59H0zm741 0h59v59h-59z" fill="#11151d"/>
    <path fill="#3c3e48" d="M93 0h579l-33 48H133zM0 0h29l82 66H89zm786 0h14v14l-91 51h-34z"/>
    <path fill="#0c0f17" d="M125 0h499l-14 40H168zM0 50h800v20H0z"/>
    <g fill="#fffdf7">
      <path d="M118 7h30l37 33h-20zm507 0h28l-24 33h-20zM77 73h611v3H77zM14 76h4v84h-4zm757 0h4v84h-4z"/>
      <path d="M0 235h800" stroke="#fe512b" stroke-width="12"/>
    </g>
    <ellipse cx="517" cy="72" rx="310" ry="49" fill="url(#ap28lamp)" opacity=".57"/>
    <path fill="#f04b31" d="M250 13h285l-9 19H238zM735 195h65v38h-65z"/>
    <path fill="#fff6e8" d="M548 13h11l-9 19h-11zm19 0h11l-9 19h-11zm19 0h11l-9 19h-11z"/>
    <path stroke="#33191b" stroke-width="3" d="M742 204h58m-58 10h58m-58 10h58"/>
    <path fill="url(#ap28floor)" d="M0 238h800v122H0z"/>
    <path fill="#0a0e17" opacity=".58" d="M0 241h800v4H0zM0 311h800v2H0zm540-70h1l118 119h-4zM248 240h1L90 360h-6z"/>
    <path fill="#f34327" d="M0 316h800v15H0z"/><path fill="#fff" d="M0 333h800v4H0z"/>
    <path fill="#fff4e7" d="M0 261l74-1-63 49H0zm800-1h-57l57 56z" opacity=".47"/>`);

  const scope=view(
    gradient('ap29air','#030c19','#003b50','#095262','#031823')+light('ap29halo','#1fdbdf')+
    `<pattern id="ap29grid" width="34" height="34" patternUnits="userSpaceOnUse">
       <path fill="none" stroke="#5adff5" opacity=".14" d="M34 0H0V34"/><path d="M3 0H0V3" stroke="#63faff" fill="none"/></pattern>`,`
    <path fill="url(#ap29air)" d="M0 0h800v360H0z"/>
    <ellipse cx="400" cy="204" rx="326" ry="150" fill="url(#ap29halo)" opacity=".6"/>
    <path fill="url(#ap29grid)" d="M0 0h800v236H0z"/>
    <g stroke="#48f5f4" fill="none">
      <path opacity=".23" d="${repeat(27,i=>`M${205+i*15} 234L${-900+100*i} 360`)}${repeat(10,i=>`M0 ${234+i*i*1.35}h800`)}"/>
      <path opacity=".63" d="M16 104V77h53m-53 93v32h55m713-98V77h-53m53 93v32h-55"/>
      <path d="M39 92v94m722-94v94" stroke-width="9" stroke-dasharray="1 9"/>
      <path stroke-width="2" d="M26 114v42m748-42v42"/>
      <path d="M65 122l9 9m-9 0 9-9m662 0-9 9m9 0-9-9M80 233h-80m800 0h-80"/>
      <g transform="translate(400 276) scale(1 .18)">
        <circle r="338" stroke-dasharray="1 6" stroke-width="11"/><circle r="314" stroke-width="3"/>
        <circle class="ap29-sweep" r="299" opacity=".45" stroke-width="18" stroke-dasharray="240 55 120 50"/>
        <circle r="270" stroke-width="5"/><circle r="251" stroke-width="14" stroke-dasharray="2 13"/>
      </g>
      <path fill="#38ffff" opacity=".7" d="M54 263l21 8-21 8zm692 0-21 8 21 8z"/>
      <path d="M94 88h611" stroke-dasharray="2 5" opacity=".7"/>
    </g>
    <ellipse cx="400" cy="273" rx="306" ry="38" fill="url(#ap29halo)"/>`);

  const atrium=view(
    gradient('ap30wall','#c2966e','#f3dab0','#d3ac85')+gradient('ap30floor','#b88560','#f2d5a5','#c6966b')+
    gradient('ap30door','#8dc3c5','#f8eab9','#b59050')+light('ap30sun','#fff7cc')+
    `<pattern id="ap30oak" patternUnits="userSpaceOnUse" width="14" height="250">
      <path d="M0 0h14v250H0z" fill="#4a2d24"/><path d="M0 0h8v250H0z" fill="#916047"/><path d="M0 0h2v250H0z" fill="#c38e59"/></pattern>`,`
    <path fill="url(#ap30wall)" d="M0 0H800V245H0z"/>
    <path fill="url(#ap30oak)" d="M0 0h117v244H0zM614 0h186v244H614z"/>
    <path fill="#34251d" d="M111 0h13v244h-13zm490 0h14v244h-14z"/>
    <path d="M163 246V139a101 101 0 01202 0v107z" fill="#8f6749"/>
    <path d="M176 246V139a96 96 0 01192 0v107z" fill="url(#ap30door)"/>
    <path d="M176 174l56-44 30 18 42-22 64 47v53H176z" fill="#a88a50"/>
    <path d="M176 141l62 39 83-24 47 16v53H176z" fill="#766a44"/>
    <circle cx="280" cy="126" r="75" fill="url(#ap30sun)"/>
    <path d="M176 181h192v60H176z" fill="#8bada1"/>
    <path d="M176 196h192m-132-7h105" stroke="#fff6ce" stroke-width="3"/>
    <path d="M121 0h490L381 168V87H120z" fill="#8c512c" opacity=".19"/>
    <path d="M0 237h800V360H0z" fill="url(#ap30floor)"/>
    <path d="M176 237h191l179 123H98z" fill="#fff4cf" opacity=".5"/>
    <path d="M0 285h800M0 321h800M231 237L72 360m331-123 21 123m153-123 168 123" stroke="#815838" opacity=".35"/>
    <path d="M0 12h800v12H0z" fill="#30231d"/><path d="M0 24h800v3H0z" fill="#fff0b0"/>
    <ellipse cx="145" cy="262" rx="80" ry="6" fill="#512f1b" opacity=".35"/>
    <path stroke="#583e26" fill="none" stroke-width="5" d="M113 223q17-77-17-114m26 72q-5-41 31-87m-35 77-68-51"/>
    <g fill="#4a5231" transform="translate(-18 -10)">
      ${repeat(33,i=>`<ellipse cx="0" cy="0" rx="17" ry="6" opacity=".${5+i%5}" transform="translate(${Math.round(108+Math.sin(i*1.8)*47)} ${Math.round(115+Math.cos(i*1.35)*24+i*.8)}) rotate(${(i%9)*11-51})"/>`)}
    </g>
    <path d="M82 187h65l-10 73H91z" fill="#c27246"/><path d="M82 187h32l8 73H91z" fill="#803f28"/>
    <path d="M82 188h65" stroke="#fac078" stroke-width="2"/>`);

  return [
    {name:'Ørkenvejen',palette:['#211a24','#fff5dc','#ffb96a','#ffe2a6','#f4ac98'],scene:valley},
    {name:'Skagen',palette:['#f5eee1','#133d51','#086785','#00695f','#986126'],scene:coast},
    {name:'Pitstop',palette:['#17191e','#fffdf9','#ff725a','#ff694f','#c4cbd7'],scene:garage},
    {name:'Pulsscanner',palette:['#031823','#e0ffff','#44f5f1','#58fbd8','#70cffd'],scene:scope},
    {name:'Atrium',palette:['#30241e','#fff7e6','#ffce8a','#f7daac','#dfb496'],scene:atrium}
  ];
})();

function apEast(d,{stage,box,line,big,badge,odo,across,rest,powerbar,keys,controls,scene}) {
  switch(d){
    case 26:
      return stage(line(big('range')+badge('soc'))+odo,scene)+rest+keys(controls,4);
    case 27:
      return stage('',scene)+across()+rest+keys();
    case 28:
      return stage(box(big('soc')+powerbar('blocks')+badge('range')+odo),scene)+rest+keys();
    case 29:
      return stage(line(badge('soc')+big('range')+odo),scene)+rest+keys(controls,4);
    case 30:
      return stage(box(big('range',true)+badge('soc')+powerbar()+odo),scene)+rest+keys();
  }
}
