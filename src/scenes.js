// The landscapes are vector layers inside the vehicle card.
function landscape(sunset) {
  let n = 276;
  const rand = () => (n=n*16807%2147483647)/2147483647;
  const many = (k,f) => Array.from({length:k},(_,i)=>f(i)).join('');
  const stops = colors => colors.map((v,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+v+'"/>').join('');
  const vertical = (id,colors)=>'<linearGradient id="'+id+'" x2="0" y2="1">'+stops(colors)+'</linearGradient>';
  const glow = (id,color)=>'<radialGradient id="'+id+'"><stop stop-color="'+color+'"/><stop offset="1" stop-color="'+color+'" stop-opacity="0"/></radialGradient>';
  function ridge(points,a,fill) {
    return '<path fill="'+fill+'" d="M0 '+points[0]+many(160,i=>{
      const t=(i+1)/160*(points.length-1),k=Math.floor(t);
      const h=points[k]+((points[k+1]??points[k])-points[k])*(t-k)+a*(rand()-.5);
      return 'L'+(i+1)*5+' '+Math.round(h);
    })+' V490H0Z"/>';
  }
  const sky=sunset?['#3a2951','#b45069','#fd935b','#ffca78','#e4705e']:['#081224','#10314a','#176479','#50b7a5','#244853'];
  const ground=sunset?['#883e48','#482736','#291c2c','#201924']:['#294557','#132838','#0d1a26','#0a151f'];
  const mountains=sunset?['#cf6360','#a3495a','#702f49','#472039','#2f192e']:['#3f7b84','#255161','#143849','#102739','#0b1c29'];
  const color=sunset?'#ffbf6a':'#5cffc6';
  const pine=(x,y,w,col)=>'<path fill="'+col+'" transform="translate('+Math.round(x)+' '+Math.round(y)+')scale('+w.toFixed(2)+')" d="M0 0 L-12 0 -7 -12 -11 -11 -5 -22 -8 -21 -3 -32 -6 -30 0 -52 6 -30 3 -32 8 -21 5 -22 11 -11 7 -12 12 0Z"/>';
  const aurora='<g class="aurora"><g filter="url(#haze)"><path d="M-25 225 Q200 41 346 147 T661 86 T865 30" fill="none" stroke="#1effbc" stroke-width="37" opacity=".54"/><path d="M-64 132 Q130 0 310 113 T840 -12" fill="none" stroke="#46baff" stroke-width="39" opacity=".31"/></g>'+
    '<g transform="skewX(-19)">'+many(205,i=>{
      const x=i*4.5;
      const y=151-48*Math.sin(x/107)+35*Math.sin(x/186)-Math.pow((x-440)/550,2)*113;
      return '<rect width="6" x="'+x+'" y="'+(y-224).toFixed(1)+'" height="'+Math.round(215+rand()*11)+'" fill="url(#beam)" opacity="'+(.05+.22*rand()+.14*Math.sin(x/125)**2).toFixed(2)+'"/>';
    })+'</g></g>';
  return '<svg class="scene" viewBox="0 0 800 490" preserveAspectRatio="none" aria-hidden="true"><defs>'+
    vertical('sky',sky)+vertical('ground',ground)+glow('glow',color)+glow('warm','#fff5a8')+
    '<linearGradient id="beam" x2="0" y2="1"><stop stop-color="#5a65f3" stop-opacity="0"/><stop offset=".45" stop-color="#42deee" stop-opacity=".16"/><stop offset=".9" stop-color="#4ef4c9" stop-opacity=".84"/><stop offset="1" stop-color="#c5ffb3" stop-opacity="0"/></linearGradient>'+
    '<filter id="haze" x="-35%" y="-70%" width="170%" height="240%"><feGaussianBlur stdDeviation="25"/></filter></defs>'+
    '<rect width="800" height="355" fill="url(#sky)"/>'+
    (sunset?'<circle cx="580" cy="189" r="220" fill="url(#glow)"/><circle cx="580" cy="189" r="70" fill="#ffdb8d"/><circle cx="580" cy="189" r="128" fill="url(#warm)"/>'+
     many(24,i=>'<path d="M'+Math.round(rand()*680)+' '+Math.round(94+rand()*122)+'l'+Math.round(47+rand()*176)+' -4 -36 5Z" fill="#ffcc9e" opacity=".25"/>'):
     '<ellipse cx="433" cy="210" rx="454" ry="196" fill="url(#glow)" opacity=".4"/>'+aurora+
     many(135,i=>'<circle fill="white" opacity="'+(.2+.73*rand()).toFixed(1)+'" cx="'+Math.round(rand()*800)+'" cy="'+Math.round(rand()*206)+'" r="'+(.39+1.05*rand()).toFixed(2)+'"/>'))+
    ridge([164,195,175,206,194,228,198,195,230,200,189,147,180],11,mountains[0])+
    ridge([195,180,213,215,230,207,250,231,214,220,192,196,155],7,mountains[1])+
    ridge([185,217,227,234,242,257,253,237,222,230,210,190,195],6,mountains[2])+
    ridge([220,246,253,270,276,268,266,259,253,222,207],4,mountains[3])+
    many(200,i=>{let x=rand()*800,z=Math.abs(x-400)/400;return pine(x,302-51*z*z,.24+rand()*.32+rand()*z**3*1.5,mountains[4])})+
    '<path d="M0 236 Q145 293 405 282 T800 228 V490H0Z" fill="'+mountains[4]+'"/>'+
    '<rect y="319" width="800" height="171" fill="url(#ground)"/><ellipse cx="437" cy="342" rx="405" ry="34" fill="url(#glow)" opacity=".22"/>'+
    many(39,i=>'<rect x="'+Math.round(rand()*800)+'" y="'+Math.round(322+rand()*93)+'" width="'+Math.round(42+rand()*120)+'" height="1" fill="'+color+'" opacity=".08"/>')+
    '</svg>';
}
const apScenes=[landscape(false),landscape(true)];
