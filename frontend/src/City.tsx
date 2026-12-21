// Original skyline drawn from simple architectural shapes.
export function City(){
  return <svg aria-hidden="true" className="city" viewBox="0 0 580 250" fill="none">
    <defs>
      <linearGradient id="sun" x2="0" y2="1">
        <stop stopColor="#ffe3a1"/><stop offset="1" stopColor="#ff9967"/>
      </linearGradient>
      <pattern id="windows" width="13" height="15" patternUnits="userSpaceOnUse">
        <path fill="#a0ded0" d="M3 3h4v7H3z"/>
      </pattern>
      <g id="tree">
        <path d="M-14 0q-13-18 4-47q10-20 20 0Q28-18 14 0Q0 12-14 0" fill="#54c6a3"/>
        <path d="M0 18v-52m0 21-9-10m9 4 9-11" stroke="#174b51" strokeWidth="2.5"/>
      </g>
      <g id="tower">
        <path fill="#fac995" d="M-8 0H8v-66H-8Z"/>
        <path fill="#da8266" d="M2 0h6v-66H2z"/>
        <path d="M-10-66h20m-20 19h20m-20 14h20" stroke="#ffdfae" strokeWidth="5"/>
        <path fill="#fb9d74" d="M-9-69q-5-8 9-19 14 11 9 19Z"/>
        <path d="M0-84v-10" stroke="#ffcc96" strokeWidth="2"/>
        <path d="M0-60v7m0 13v4" stroke="#704c52" strokeWidth="4"/>
      </g>
    </defs>
    <circle cx="367" cy="139" r="103" fill="url(#sun)"/>
    <path d="M94 86h110m-80-8h49m196 25h146m-98-9h67" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".45"/>
    <path d="M211 52q9-3 14 7 4-10 13-10m-52 17q7-2 10 4 4-6 10-6m258-13q9-1 13 6 5-8 13-8" stroke="#99caba" strokeWidth="2.5" strokeLinecap="round"/>
    <path d="M0 213q120-114 269-48Q462 62 580 108v142H0" fill="#22606b"/>
    {[[85,162,51],[129,130,38],[166,106,39],[210,155,32],[272,135,55],[390,147,86],[462,116,32],[501,80,49],[552,117,42]].map(([x,y,w],i)=>
      <g key={x}><path fill={i%2?'#40888a':'#377681'} d={'M'+x+' '+y+'h'+w+'v130h-'+w+'Z'}/>
        <rect x={x+5} y={y+8} width={w-10} height={214-y} fill="url(#windows)" opacity=".5"/></g>)}
    <path fill="#e3946b" d="M291 213v-85h92v85h-25v-27q0-18-21-27-21 9-21 27v27Z"/>
    <path fill="#ffd399" d="M291 128h92v18h-92zm0 24h92v4h-92z"/>
    {Array.from({length:7},(_,i)=><path key={i} d={'M'+(302+i*11)+' 142v-6q3-7 6 0v6Z'} fill="#824f4a"/>)}
    <use href="#tower" x="291" y="172"/><use href="#tower" x="383" y="172"/>
    <path d="M282 161h18v52h-18zm92 0h18v52h-18z" fill="#f9bf88"/>
    <path d="M0 241Q108 179 220 199T420 196Q505 175 580 188v65H0" fill="#133c4b"/>
    {[88,122,187,248,412,441,515,562].map((x,i)=><use key={x} href="#tree" transform={'translate('+x+' '+(202+i%3*4)+') scale('+(0.68+i%4*0.19)+')'}/>)}
    <path d="M130 250q80-36 187-23 142 13 263-23v46" fill="#338b88"/>
    <path d="M203 246h76m76-5h44m100-12h45" stroke="#8bd4b9" strokeWidth="3" strokeLinecap="round"/>
    <path d="M7 250q56-48 168-23l68 23M580 250v-39q-60 3-104 39" fill="#0b303d"/>
    <g transform="translate(242 110)">
      <path d="M0 30q-23-24-23-40a23 23 0 1 1 46 0Q23 6 0 30" fill="#aff5ce"/>
      <path d="m-9-10 6 6 12-12" stroke="#006d58" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
    </g>
  </svg>
}
