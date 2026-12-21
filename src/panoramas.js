// Fixed geometry keeps the view identical when the vehicle state changes.
const AP_PANORAMAS = (() => {
  const many = (n, fn) => Array.from({length:n}, (_, i) => fn(i)).join('');
  const gradient = (id, ...colors) => '<linearGradient id="'+id+'" x2="0" y2="1">'+many(colors.length,i=>'<stop offset="'+(i/(colors.length-1)).toFixed(2)+'" stop-color="'+colors[i]+'"/>')+'</linearGradient>';
  const light = (id, c) => '<radialGradient id="'+id+'"><stop stop-color="'+c+'"/><stop offset="1" stop-color="'+c+'" stop-opacity="0"/></radialGradient>';
  const fade = (id, c, start, end) => '<linearGradient id="'+id+'" x1="'+start+'" x2="'+end+'"><stop stop-color="'+c+'" stop-opacity="0"/><stop offset=".68" stop-color="'+c+'" stop-opacity=".8"/><stop offset="1" stop-color="'+c+'"/></linearGradient>';
  const svg = '<svg class="scene" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 1000 300" preserveAspectRatio="none"><defs>';
  let seed = 1933;
  const rand = n => Math.floor(n*((seed=seed*16807%2147483647)/2147483647));
  const streak = (x,y,w) => 'M'+x+' '+y+'h'+w;
  const passage = svg+
    gradient('apNsky','#070d24','#123c60','#1c7792','#6ed5cc')+
    gradient('apNsea','#114665','#082d46','#0c192c')+
    gradient('apNroad','#265165','#112e46','#0d192e','#090e1e')+
    light('apNa','#40f7e1')+light('apNb','#dbfbff')+fade('apNf','#080f21',.555,.655)+
    '<g id="apNarch"><path fill="#102442" stroke="#76e5ea" stroke-width=".75" d="M-15 0h5v9H8V0h5l4 164H8v-47H-9v47h-9zm5 13v79H8V13zm0 84v15H8V97z" fill-rule="evenodd"/>'+
    '<path d="M-11 0l-2 163M12 0l2 163" stroke="#47b9d1" stroke-width="2"/><path d="M-19 165h38" stroke="#051e32" stroke-width="7"/>'+
    '<ellipse cy="10" rx="35" ry="29" fill="url(#apNa)" opacity=".34"/><path d="M-13 0h1M10 0h1" stroke="#ff9a89" stroke-width="3" stroke-linecap="round"/></g>'+
    '</defs><path d="M0 0H690V188H0Z" fill="url(#apNsky)"/><ellipse cx="474" cy="169" rx="311" ry="159" fill="url(#apNa)" opacity=".33"/>'+
    '<path d="'+many(44,()=>streak(rand(625),rand(90),.5))+'" stroke="#bce6ff" opacity=".7" stroke-linecap="round" stroke-width="1.5"/>'+
    '<circle cx="87" cy="49" r="52" fill="url(#apNb)" opacity=".19"/><path d="M93 29a19 19 0 1 0 12 27A17 17 0 0 1 93 29Z" fill="#ecffff"/>'+
    '<path d="M0 164l34-5 72 11 62-8 43 2 42 10 126-8 53 5 102-7 58-5 87 7v25H0Z" fill="#14485b"/>'+
    '<path d="'+many(45,()=>streak(rand(640),173+rand(5),1+rand(4)))+'" stroke="#ffdc9b" stroke-width="2"/>'+
    '<path d="M0 180H690V232H0Z" fill="url(#apNsea)"/><ellipse cx="504" cy="180" rx="154" ry="57" fill="url(#apNa)" opacity=".43"/>'+
    '<path d="'+many(94,()=>streak(rand(630),181+rand(50),5+rand(39)))+'" stroke="#1b7793" opacity=".5"/>'+
    '<path d="'+many(48,i=>streak((i%2?591:551)+rand(32)-15,181+rand(46),3+rand(15)))+'" stroke="#84ffdf" opacity=".48"/>'+
    '<use href="#apNarch" x="320" y="16"/><use href="#apNarch" x="595" y="16"/>'+
    '<g fill="none" stroke="#8beaff"><path d="M0 126Q190 114 309 20Q446 172 585 20Q638 69 680 75M0 126Q198 118 331 20Q469 172 606 20Q663 61 680 72" stroke-width="1.5"/>'+
    '<path stroke-width=".9" opacity=".75" d="'+many(55,i=>{
      const x=12*i, t=(x-309)/276, y=x<309 ? 126-106*(x/309)**2.4 : x<585 ? 20+304*t*(1-t) : 20+.8*(x-585);
      return 'M'+x+' '+Math.round(y)+'V127';
    })+'"/></g>'+
    '<path stroke="#071a33" stroke-width="7" d="M0 129H680M116 130v50m98-50v50m448-50v50"/>'+
    '<path stroke="#61f7ed" stroke-width="2" d="M0 125H681"/><path stroke="#ecfffe" stroke-linecap="round" stroke-width="3" stroke-dasharray="1 13" d="M0 123H665"/>'+
    '<path d="M0 229H680V300H0Z" fill="url(#apNroad)"/><path stroke="#6bcae5" stroke-width="2" d="M0 230H670" opacity=".68"/>'+
    '<ellipse cx="285" cy="246" rx="332" ry="21" fill="url(#apNa)" opacity=".33"/><path stroke="#76ccff" opacity=".1" d="'+many(27,()=>streak(rand(626)-33,234+rand(60),12+rand(140)))+'"/>'+
    '<rect width="1000" height="300" fill="url(#apNf)"/></svg>';

  const dusk = svg+
    gradient('apDsky','#933e50','#ff8b4e','#ffd592','#ffedb9')+
    gradient('apDground','#914038','#492430','#291929','#190f21')+
    light('apDlight','#ffda7c')+light('apDmist','#fff2ab')+fade('apDf','#1e1325',.59,.37)+
    '<path id="apDpine" d="M0 0l-6 28 3-2-9 22 6-2-10 21 7-2-11 22 8-2-12 17 20-5-1 15h9L3 97l19 5-9-17 6 2-11-23 8 3-11-22 6 3-8-22 4 2z"/>'+
    '</defs><path d="M335 0H1000V245H335Z" fill="url(#apDsky)"/>'+
    '<ellipse cx="832" cy="69" rx="275" ry="132" fill="url(#apDlight)" opacity=".9"/><circle cx="855" cy="48" r="80" fill="url(#apDmist)" opacity=".94"/>'+
    '<circle cx="855" cy="48" r="25" fill="#fff9cd"/>'+
    '<path d="M397 55l103-10 126 2-90 4-28 4zm167 23 71-9 51 3 102-9-119 15zm184-48 61-2-17 4zm36 35 128-7 62 2-85 2-75 7zm145-41 71-11v8Z" fill="#fff0b8" opacity=".42"/>'+
    '<path d="M330 97L417 58 469 73 529 95 556 87 581 96 658 74 680 78 698 74 745 101 777 92 816 109 869 91 923 86 1000 55V245H330Z" fill="#e8814d"/>'+
    '<path d="M340 119l65-51 88 34 63 14 65-10 37-3 116 25 86-5 78-31 62-6v151H340Z" fill="#c85a41"/>'+
    '<ellipse cx="790" cy="130" rx="264" ry="64" fill="url(#apDlight)" opacity=".68"/>'+
    '<path d="M354 127l67-25 79 5 86 36 96-3 74 13 61-5 56-23 30-3 97-31v158H354Z" fill="#8f3941"/>'+
    '<path d="M350 131q50-22 126 10t146 29l149 14 146-41 83-24v128H350Z" fill="#61243a"/>'+
    '<g fill="#592239">'+many(43,i=>{
      const x=397+i*14, d=Math.abs(x-700)/300, k=.14+rand(33)/100*d;
      return '<use href="#apDpine" transform="translate('+x+' '+Math.round(198-62*d-98*k)+')scale('+k.toFixed(2)+')"/>';
    })+'</g>'+
    '<path d="M340 119l74-6q77 34 114 42 225 62 472-37v125H340Z" fill="#401d32"/>'+
    '<g fill="#30182b">'+[[416,28,1.42],[449,78,.97],[477,108,.8],[510,118,.72],[546,151,.55],[904,125,.53],[933,76,.99],[961,96,.74],[992,9,1.58]].map(([x,y,k])=>'<use href="#apDpine" transform="translate('+x+' '+y+')scale('+k+')"/>').join('')+'</g>'+
    '<path d="M330 162l97-15 173 51 253-18 126-33 21-1v87H330Z" fill="#2a162a"/>'+
    '<path d="M332 224H1000V300H332Z" fill="url(#apDground)"/><ellipse cx="758" cy="235" rx="304" ry="20" fill="url(#apDlight)" opacity=".4"/>'+
    '<path d="'+many(34,()=>streak(410+rand(590),226+rand(60),7+rand(126)))+'" stroke="#ffb988" opacity=".12"/>'+
    '<rect width="1000" height="300" fill="url(#apDf)"/></svg>';
  return [passage,dusk];
})();
