// What makes one street of the wide city differ from the next: how old its asphalt is, how its pavement is laid, what colour its kerbs were painted.
// styles() decides that for each road, ground-field.js writes it into two bytes for every 1.5 m, and the shaders below draw it.
//   byte b: paving * 32 + age (0 new to 31 old)     byte a: 128 motorway, 64 stone setts, 32 stairs, 16 the street runs along the other axis, 4 * quality (0 to 2), kerb paint (0 to 3)
import { hash } from '../world.js';
import { LITE } from '../device.js';
import { streets } from '../cities/gulf.js';
import { roadZones, smooth } from './ground-zones.js';

export const FAST = 128, PAVERS = 64, STAIRS = 32, TURNED = 16;
/** Paving: 0 cement squares, 1 plain tiles, 2 interlocking blocks, 3 red and cream chequers, 4 limestone, 5 basalt, 6 bare cement. One list for each quality of street. */
// (`laid`, `poor`, `good`, `age` and `painted` of the city's streets.ground)
const num = (n) => n.toFixed(4), vec = (a) => `vec3(${a.map(num)})`;
const letters = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1000003; return h; };

/** Looks up [b, a] of a road. A street keeps its look over its whole length, because the map cuts it into pieces that share a name. */
export function styles(districts) {
  const { laid: LAID, poor: POOR, good: GOOD, age: AGE, painted: [much, little] } = streets().ground, none = /^\b$/; return sorted(districts, LAID, POOR || none, GOOD || none, AGE, much, little);
}
function sorted(districts, LAID, POOR, GOOD, AGE, much, little) {
  const known = new Map(), spots = districts.filter((d) => POOR.test(d.n) || GOOD.test(d.n)).map((d) => [d.p[0], d.p[1], POOR.test(d.n) ? 0 : 2]);
  return (r) => {
    let s = known.get(r.id); if (s) return s; const big = /motorway|trunk|primary/.test(r.kind), mid = /secondary|tertiary/.test(r.kind), m = r.pts[r.pts.length >> 1], seed = (r.latin || r.name) ? letters(r.latin || r.name) : r.id % 1e6; let q = 1, best = 1100;
    for (const [x, z, v] of spots) { const e = Math.hypot(x - m[0], z - m[1]); if (e < best) { best = e; q = v; } } if (q === 0 && big) q = 1;
    const age = AGE[big ? 0 : mid ? 1 : 2][0] + hash(seed + 1) * AGE[big ? 0 : mid ? 1 : 2][1], k = hash(seed + 3), paint = big || mid ? (k < much[0] ? 1 : k < much[1] ? 2 : k < much[2] ? 3 : 0) : k < little[0] ? 1 : k < little[1] ? 2 : k < (little[2] || 0) ? 3 : 0;
    known.set(r.id, s = [LAID[q][Math.floor(hash(seed + 2) * 10)] * 32 + Math.floor(age), q * 4 + paint]); return s;
  };
}

/** Reads the two bytes. S runs along the street in x, metres. */
export const DECODE = /* glsl */`
  vec4 st = texture2D(tD, fuv); float bA = floor(st.a*255.0+.5), bB = floor(st.b*255.0+.5), laid = floor(bB/32.0), age = mod(bB,32.0)/31.0;
  float isFast = step(127.5,bA), isPv = step(.5,mod(floor(bA/64.0),2.0)), isStair = step(.5,mod(floor(bA/32.0),2.0)), isTurn = step(.5,mod(floor(bA/16.0),2.0)), good = mod(floor(bA/4.0),4.0), kpaint = mod(bA,4.0);
  frame(street); vec2 S = mix(P, P.yx, isTurn), fS = mix(gX, gX.yx, isTurn), fT = mix(gY, gY.yx, isTurn); frame(uRot);
  float px = max(length(gX), length(gY)); vec2 fw = abs(fS)+abs(fT)+1e-5; vec4 z5 = px < .15 ? textureGrad(tZ, P/.61+.43, gX/.61, gY/.61) : vec4(.5); // finer than a pixel further away, so it is not read there
`;
/** The whole road surface outside downtown. Colours are reflectances measured against street photos: warm mid grey, dry and dull. */
export const road = (g, core) => /* glsl */DECODE + `
  vec4 z4 = px < .55 ? textureGrad(tZ, P/2.3+.21, gX/2.3, gY/2.3) : vec4(.5); float cob = smoothstep(.4,.6,fld.b), lot = fld.a, e = -d, A = 1.0-cob; float seed = bB*.37; vec2 off = mix(vec2(-street.y,street.x), street, isTurn)*1.5; float hand = step(d, texture2D(tF, fuv+off/247.5).r); // which side of the street this is; the field picture is 247.5 m wide
  // asphalt: two textures as grain only, the tone comes from the age of the street
  lay(0.0, 3.4, A*(1.0-.75*age), vec3(10.0), .7); lay(7.0, 5.3, A*.75*age, vec3(4.5), .8);${smooth(g)}
  float base = mix(${num(g.asphalt[0])}, ${num(g.asphalt[1])}, smoothstep(0.0,.9,age + (z1.r-.5)*.5)); sC = mix(vec3(1.0), sC, .75)*${vec(g.asphaltTint)}*base*(.78+.44*z2.b)*(.86+.28*z1.b)*A;
  sR = max(sR, .88);
  float nearby = 1.0-smoothstep(30.0,90.0,length(vW-cameraPosition)), sunk = 0.0, cutN = 0.0;
  { // trenches of water, power and telephone lines: one along the street, some across it, square patches in between
    float c = floor(S.x/43.0+seed), f = fract(S.x/43.0+seed)*43.0, h = h21(vec2(c,bB)), at = 1.0+2.2*h21(vec2(c,bB+5.0)), w = .24+.16*h21(vec2(c,bB+9.0)), rg = (z5.g-.5)*.05;
    float q = max(abs(e-at+(z2.g-.5)*.16)-w, abs(f-21.5)-(9.0+12.0*h21(vec2(c,bB+2.0)))) + rg, on = A*step(h, (.10+.55*age)*${num(g.patched)})*(1.0-lot)*abs(hand-step(.5,fract(h*53.0)));
    float c2 = floor(S.x/17.0+seed), f2 = fract(S.x/17.0+seed)*17.0, h2 = h21(vec2(c2,bB+31.0)), q2 = abs(f2-4.0-9.0*h21(vec2(c2,bB+3.0)))-(.2+.35*h21(vec2(c2,bB+4.0))) + rg, on2 = A*step(h2, (.06+.42*age)*${num(g.patched)});
    vec2 g = vec2(S.x/8.3+seed, S.y/4.1), id = floor(g), r = fract(g)-.5; float h3 = h21(id+bB); vec2 s3 = vec2(.12+.26*h21(id+1.0),.14+.24*h21(id+2.0)), v3 = (abs(r-.10*(vec2(h21(id+7.0),h21(id+9.0))-.5))-s3)*vec2(8.3,4.1); float q3 = max(v3.x,v3.y)+rg, on3 = A*step(h3, (.03+.20*age)*${num(g.patched)});
    for (int i = 0; i < 3; i++) { float qq = i == 0 ? q : i == 1 ? q2 : q3, oo = i == 0 ? on : i == 1 ? on2 : on3, hh = fract((i == 0 ? h : i == 1 ? h2 : h3)*37.0), ins = oo*(1.0-smoothstep(-.015-px,.015+px,qq)), seam = oo*(1.0-smoothstep(.015,.05+px,abs(qq)));
      sC *= mix(1.0, hh < .55 ? .60+.2*hh : hh < .85 ? 1.22 : 1.55, ins); sC *= 1.0-.5*seam*(1.0-smoothstep(.1,.5,px)); sunk = max(sunk, ins); sC *= 1.0-.30*oo*nearby*smoothstep(-.20,-.02,qq)*(1.0-step(0.0,qq)); }
  }
  // cracks: single long ones, and crazed patches where the ground below has given way (not on phones: nine cells for every pixel)
  float bad = smoothstep(.54,.74,z1.g*.5+z2.r*.5+(age-.5)*.24)*A*(1.0-.7*sunk)*${num(g.patched)}, wide_ = .010+px*.35;
  float c1 = abs(z2.a-.5)+.09*abs(z3.b-.5), c3 = abs(z3.a-.5)+.12*abs(z5.b-.5); sC *= 1.0-.55*A*age*${num(g.patched)}*(1.0-smoothstep(.004,.012+px*.05,c1))*(1.0-smoothstep(.1,.5,px));
  vec2 cr = P*2.7+vec2(z4.g,z4.r)*1.1, ci = floor(cr), cf = fract(cr); float n1 = ${LITE ? '0.0' : '9.0'}, n2 = 9.0; if (${LITE ? 'false' : 'bad*nearby > .02'}) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(float(i),float(j)), v = o+vec2(h21(ci+o),h21(ci+o+41.0))-cf; float l = dot(v,v); if (l < n1) { n2 = n1; n1 = l; } else if (l < n2) n2 = l; }
  sC *= 1.0-.42*bad*nearby*(1.0-smoothstep(.03,.09+px*3.0,sqrt(n2)-sqrt(n1)))*(1.0-smoothstep(.02,.08,px)); sC *= mix(1.0, .88, bad);
  sC = mix(sC, vec3(.17,.145,.11)*(.6+.8*z5.g), A*smoothstep(.74,.80,z3.r*.62+z2.r*.38+(age-.6)*.12)*${num(0.75 * g.patched)}); // worn through to the gravel
  // tyres polish two tracks in every lane, and drip oil between them
  float lane = mod(e-.35, 3.3), tr = (exp(-pow((lane-.75)/.36,2.0))+exp(-pow((lane-2.35)/.36,2.0)))*A*(1.0-lot)*smoothstep(.3,.9,e)*(.35+.9*z2.b);
  sC *= mix(1.0, mix(1.22,.80,age), tr); sR -= .10*tr;
  float drip = smoothstep(.70,.78,z5.r*.55+z3.g*.45)*exp(-pow((lane-1.55)/.45,2.0)) + .8*smoothstep(.60,.72,z4.a*.6+z3.r*.4)*smoothstep(2.6,1.6,e)*smoothstep(.5,1.0,e) + lot*smoothstep(.60,.74,z4.r*.6+z3.r*.4); sC *= 1.0-${num(0.42 * (0.35 + 0.65 * g.patched))}*A*min(1.0,drip);
  // setts and pavers: rectangular grey blocks laid across the street, only true sett keeps the rounded stones
  if (cob > .01) {
    lay(1.0, 1.7, cob*(1.0-isPv), vec3(.52,.53,.54), 1.0);
    if (isPv > .5) { vec2 u = vec2(S.x/.115, S.y/.23); u.y += .5*mod(floor(u.x),2.0); vec2 i2 = floor(u), f3 = fract(u); vec2 fd2 = 1.0-smoothstep(vec2(.45),vec2(1.3),fw/vec2(.115,.23)), dj = (.5-abs(f3-.5))*vec2(.115,.23), cv = (1.0-smoothstep(vec2(.002),vec2(.006)+fw*.75,dj))*min(vec2(1.0),.011/(fw*.75+.006)); // each axis fades by itself: seen along the street the courses go first, the joints between neighbours much later
      vec2 ig = floor(vec2(S.x/.69, S.y/.92)), fg = 1.0-smoothstep(vec2(.35),vec2(1.1),fw/vec2(.69,.92)); float h = h21(i2), fade = fd2.x*fd2.y, jt = max(cv.x*fd2.x, cv.y*fd2.x*fd2.y), lot2 = (h21(ig+bB)-.5)*fg.x*fg.y;
      vec3 c = vec3(.235,.228,.217)*mix(1.0,.78+.44*h,fade)*(1.0+.20*lot2)*(.93+.14*z2.b)*(.95+.10*z3.g); c *= mix(.955, 1.0-.62*jt, max(fade,fd2.x)); // far away: the plain average of stone and joint, with a trace of the batches they were laid in
      float fix = step(.93,h21(floor(vec2(S.x/3.1+seed,S.y/2.3)))); c = mix(c, vec3(.14,.136,.13)*(.8+.4*z5.g), fix*step(.35,z4.g)); sC += cob*c*(1.0-.20*exp(-pow((mod(e-.35,3.3)-.9)/.4,2.0))); sR += cob*.86; sN.xy += cob*fade*nearby*(vec2(h21(i2+3.0),h21(i2+8.0))-.5)*.10; }
  }
${roadZones(g.muv)}  // the edge: a cement gutter or, where walls stand right at the lane, a strip of cement up to them; dust and grit lie on both
  float strip = max(step(good,1.5)*step(.35,h21(vec2(bB,3.0)))*(1.0-smoothstep(.34-px,.34+px,e+(z4.g-.5)*.10)), 1.0-smoothstep(.42,.46+px,wallD+(z3.g-.5)*.5)); strip *= 1.0-lot*step(1.0,wallD);
  vec3 cem = vec3(.255,.245,.225)*(.66+.68*z3.b)*(.80+.40*z4.g); sC = mix(sC, cem, strip*(.55+.45*step(.30,z2.g)));
  float dust = (1.0-smoothstep(.05,.95+.5*(1.0-.5*good),min(e,wallD+.2)+(z3.g-.5)*.9))*(.75-.16*good)+.20*smoothstep(.5,.8,z2.r)*(1.0-.4*good); sC = mix(sC, ${vec(g.dust)}*(.7+.6*z5.g), clamp(dust,0.0,1.0)*.62);
  sC *= mix(.60,1.0,smoothstep(0.0,.16,e)); sC *= mix(1.0,.72,(1.0-smoothstep(0.0,.5,wallD)));
  ${core ? `// downtown was just resurfaced: its asphalt is darker and cooler, so the tone changes over a street's length, and stone streets end at a threshold
  float out_ = max(abs(vW.x),abs(vW.z))-720.0; sC = mix(sC*vec3(.44,.50,.62), sC, max(cob, smoothstep(-6.0,110.0,out_+(z1.g-.5)*30.0))); float sill = cob*(1.0-smoothstep(.55,.55+px,out_)); sC = mix(sC, vec3(.34,.32,.28)*(.75+.5*z3.b)*(1.0-.6*(1.0-smoothstep(.01,.02+px,abs(fract(S.y/.9)-.5)*.9))), sill);` : ''}
  wet = 0.0;
`;
/** Pavements outside downtown. \`walk\` and \`paved\` come from downtown's code; this lays them in the way of the street. */
export const paving = (g) => /* glsl */`
  float hood = walk+paved; if (hood > .004) {
    float seed = bB*.37, along = S.x/11.0+seed+.3*step(0.0,S.y), fr = floor(along), fh = h21(vec2(fr,bB+17.0)), kind = laid, tone = h21(vec2(bB,11.0)); // every shop owner lays the stretch in front of the door again
    if (fh < ${num(g.relaid)}) { kind = floor(fh*23.0); tone = fract(fh*91.0); if (good < .5 && kind < 6.0 && fh > .10) kind = 6.0; } if (paved > walk && kind > 1.5) kind = good < 1.5 ? 6.0 : 1.0;
    vec3 c = vec3(.27,.255,.23); vec2 sz = vec2(.2), u = S; float joint = .004, vary = .30, near_ = 0.0, id = 0.0; vec2 cell = vec2(0.0);
    lay(7.0, 3.3, hood, vec3(4.5), .5); sC = mix(vec3(1.0), sC, .7)*hood; // grain
    if (kind < .5) { sz = vec2(.4); c = vec3(.245,.23,.205)*mix(.9,1.15,tone); }
    else if (kind < 1.5) { sz = vec2(tone < .5 ? .25 : .33); c = tone < .3 ? vec3(.33,.30,.25) : tone < .6 ? vec3(.26,.255,.245) : vec3(.29,.25,.22); }
    else if (kind < 2.5) sz = vec2(.1);
    else if (kind < 3.5) { sz = vec2(.3); }
    else if (kind < 4.5) { sz = vec2(.6,.4); u.x += .3*mod(floor(u.y/.4),2.0); c = vec3(.40,.36,.295); vary = .20; }
    else if (kind < 5.5) { sz = vec2(.3,.6); u.y += .3*mod(floor(u.x/.3),2.0); c = vec3(.125,.125,.128); vary = .35; }
    else { sz = vec2(tone < .5 ? 1.9 : 2.6, 1.7); c = vec3(.285,.275,.255)*mix(.82,1.1,tone); vary = .22; joint = .007; }
    vec2 q = u/sz, f = fract(q)*sz; cell = floor(q); vec2 ff = 1.0-smoothstep(vec2(.35),vec2(1.0),fw/sz), jj = min(f,sz-f), jc = (1.0-smoothstep(vec2(joint*.6),vec2(joint)+fw*.7,jj))*min(vec2(1.0),joint*2.0/(joint+fw*.7))*ff; float j = min(jj.x,jj.y), fade = ff.x*ff.y;
    if (kind > 1.5 && kind < 2.5) { // blocks of 10 by 20 cm in herringbone; red or yellow with a border of the other colour, or grey
      float k = mod(cell.x-cell.y,4.0); vec2 b = cell-(k > .5 && k < 1.5 ? vec2(1.0,0.0) : k > 1.5 && k < 2.5 ? vec2(0.0,1.0) : vec2(0.0)), l = k < 1.5 ? vec2(2.0,1.0) : vec2(1.0,2.0), g = q-b; j = min(min(g.x,l.x-g.x),min(g.y,l.y-g.y))*.1; cell = b;
      vec3 rd = ${vec(g.blocks[0])}, yl = ${vec(g.blocks[1])}, gr_ = ${vec(g.blocks[2])}; float rim = step(d,.62)+step(1.95,d)*step(d,2.2); c = tone < .4 ? mix(rd,yl,min(rim,1.0)) : tone < .6 ? mix(yl,rd,min(rim,1.0)) : tone < .8 ? mix(gr_,rd,min(rim,1.0)) : gr_; }
    if (kind > 2.5 && kind < 3.5) c = mix(mix(vec3(.255,.115,.085),vec3(.42,.36,.28),step(.5,mod(cell.x+cell.y,2.0))), vec3(.337,.237,.182), 1.0-fade);
    float h = h21(cell+bB), ruin = z2.g*.45+z3.r*.55, jt = kind > 1.5 && kind < 2.5 ? (1.0-smoothstep(joint*.6,joint+px*.7,j))*fade*min(1.0,joint*2.0/(joint+px*.7)) : max(jc.x,jc.y); c *= mix(1.0, 1.0-vary*.5+vary*h, fade);
    if (kind < .5) { vec2 s4 = abs(fract(S/.1)-.5)*.1; jt = max(jt, .6*(1.0-smoothstep(.004,.008+px*.7,.05-max(s4.x,s4.y)))*(1.0-smoothstep(.02,.05,px))); }
    c = mix(c, c*.36, jt); c *= vec3(1.15,1.18,1.11); 
    if (kind > 5.5) c *= 1.0-.55*(1.0-smoothstep(.004,.012+px*.06,abs(z2.a-.5)+.10*abs(z3.b-.5)))*(1.0-smoothstep(.1,.4,px)); // cement only cracks
    else { float worse = .05*(1.0-good), lost = ${num(g.broken)}*step(.79-worse, ruin+h*.12)*hood, brk = ${num(g.broken)}*step(.90,fract(h*17.0))*step(.50,ruin); // tiles go missing in groups, or stay and crack or sink
      c = mix(c, vec3(.225,.20,.16)*(.6+.8*z5.g)*mix(.62,1.0,smoothstep(0.0,.03,j)), lost*fade); c *= 1.0-.30*brk*fade; float slit = abs(dot(f-sz*.5,vec2(.8,.6)*(h>.5?1.0:-1.0))+(z5.b-.5)*.02); c *= 1.0-.6*brk*fade*(1.0-smoothstep(.002,.005+px*.7,slit)); sN.xy += hood*fade*(vec2(fract(h*7.0),fract(h*13.0))-.5)*(.05+.12*brk); }
    // cement poured over a trench or a drive, and the step where two owners meet
    float dv = step(.80,h21(vec2(fr,bB+29.0))), db = abs(fract(along)*11.0-5.5)-1.6+(z4.g-.5)*.08, din = dv*(1.0-smoothstep(-px,px+.01,db)); c = mix(c, vec3(.30,.29,.265)*(.75+.5*z3.b)*(1.0-.25*step(.5,fract(S.x*6.0))*(1.0-smoothstep(.02,.08,px))), din); c *= 1.0-.5*dv*(1.0-smoothstep(.01,.03+px,abs(db)));
    float own = min(fract(along),1.0-fract(along))*11.0; c *= 1.0-.45*(1.0-smoothstep(.01,.03+px,own));
    // years of soles, tea, grease and dust
    c *= (.74+.40*z3.b)*(.86+.28*z4.g); c *= 1.0-.30*smoothstep(.60,.70,z4.a*.55+z3.g*.45); c = mix(c, vec3(.20,.18,.145), (.24-.08*good)*smoothstep(.35,.75,z2.r)); sC *= c; sR = mix(sR, kind > 3.5 && kind < 5.5 ? .72 : .90, hood);
  }
  if (path*isStair > .01) { float r = fract(vW.y/.165), py = fwidth(vW.y)/.165, rise = min(.35,.35*py/max(px,1e-4)*.165), fine_ = (1.0-smoothstep(.25,.8,py))*smoothstep(.01,.03,rise); vec3 c = vec3(.30,.285,.255)*(.7+.6*z3.b); c *= mix(.86, mix(1.12, .42, 1.0-smoothstep(rise,rise*1.2+py,r)), fine_); sC += path*isStair*c; sR += path*isStair*.9; } // stairs: risers follow the height lines
`;
/** Colours of painted kerbs: black with white or yellow, and red with white. Most kerbs are bare. */
export const kerb = ({ paint: p, worn, piece }) => `float pt = firm*m*step(.5,kpaint)*smoothstep(.36,.42,z1.a*.6+z2.r*.4+${num(0.4 * (1 - worn))})*(1.0-${num(0.9 * worn)}*smoothstep(.44,.60,z3.a*.5+z3.r*.5)); vec3 bw = mix(kpaint > 2.5 ? ${vec(p[2][0])} : kpaint > 1.5 ? ${vec(p[1][0])} : ${vec(p[0][0])}, kpaint > 2.5 ? ${vec(p[2][1])} : kpaint > 1.5 ? ${vec(p[1][1])} : ${vec(p[0][1])}, smoothstep(-fa,fa,abs(fract(al*${num(0.5 / piece)})-.5)-.25));`;
