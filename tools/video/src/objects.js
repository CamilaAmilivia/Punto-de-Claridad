import * as THREE from 'three';
import { rng, drawCard, CW, CH } from './cards.js';

export const TAU = Math.PI * 2;

// Tema de la escena que se está armando. Se define antes de crear los objetos.
export const theme = { day: false };

const NOISE = /* glsl */ `
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s;}
`;

// ---------- Cartas ----------
const tex = (cv) => {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
};
export const art = {};
export function loadArt() {
  art.dorso = drawCard('dorso');
  art.sol = drawCard('sol', 'EL SOL', 'XIX');
  art.luna = drawCard('luna', 'LA LUNA', 'XVIII');
  art.estrella = drawCard('estrella', 'LA ESTRELLA', 'XVII');
  for (const k of Object.keys(art)) {
    art[k].map = tex(art[k].color);
    art[k].glowMap = tex(art[k].glow);
  }
}

// Carta ilustrada: se ilumina con su propio color para que las luces violetas no la tiñan.
export function addArt(kind, canvas) {
  const map = tex(canvas);
  art[kind] = { color: canvas, map, glowMap: map, illustrated: true };
}

export function makeCard(kind, glow = 0.75) {
  const w = 1;
  const h = CH / CW;
  const rad = 0.055;
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + rad, -h / 2);
  s.lineTo(w / 2 - rad, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + rad);
  s.lineTo(w / 2, h / 2 - rad);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - rad, h / 2);
  s.lineTo(-w / 2 + rad, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - rad);
  s.lineTo(-w / 2, -h / 2 + rad);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + rad, -h / 2);
  const depth = 0.022;
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 });
  geo.translate(0, 0, -depth / 2);
  const uv = geo.attributes.uv;
  const p = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  const front = new THREE.MeshPhysicalMaterial({
    map: art[kind].map,
    color: art[kind].illustrated ? 0x777777 : 0xffffff,
    emissiveMap: art[kind].glowMap,
    emissive: art[kind].illustrated ? new THREE.Color(0.62, 0.58, 0.6) : new THREE.Color(0.62, 0.5, 1),
    emissiveIntensity: art[kind].illustrated && theme.day ? glow * 1.75 : glow,
    roughness: 0.38,
    metalness: 0.35,
    clearcoat: 0.7,
    clearcoatRoughness: 0.25,
  });
  const edge = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.7, 0.4, 1.9) });
  return new THREE.Mesh(geo, [front, edge]);
}

// ---------- Polvo de estrellas (loop perfecto: vueltas enteras + fundido) ----------
export function makeDust(seed, count, box, size, bright = 1) {
  const r = rng(seed);
  const pos = new Float32Array(count * 3);
  const dat = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    pos.set([(r() - 0.5) * box[0], (r() - 0.5) * box[1], (r() - 0.5) * box[2]], i * 3);
    dat.set([r(), r(), r(), r() ** 9], i * 4);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aD', new THREE.BufferAttribute(dat, 4));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: theme.day ? THREE.NormalBlending : THREE.AdditiveBlending,
    uniforms: { uDay: { value: theme.day ? 1 : 0 }, uT: { value: 0 }, uS: { value: size }, uB: { value: bright } },
    vertexShader: /* glsl */ `
      attribute vec4 aD; uniform float uT,uS; varying float vA; varying float vK;
      void main(){ float l=fract(aD.x+uT); vec3 p=position;
        p.y+=(l-.5)*1.1; p.x+=sin((uT+aD.y)*6.2832)*.16*aD.z;
        vA=sin(l*3.14159)*(.55+.45*sin((uT*3.+aD.z)*6.2832)); vK=aD.w;
        vec4 m=modelViewMatrix*vec4(p,1.);
        gl_PointSize=uS*(.35+aD.w*3.4)/-m.z; gl_Position=projectionMatrix*m; }`,
    fragmentShader: /* glsl */ `
      uniform float uB,uDay; varying float vA; varying float vK;
      void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard;
        float a=mix(pow(1.-d,2.2),smoothstep(1.,.75,d)*.22,smoothstep(.35,.8,vK));
        gl_FragColor=vec4(mix(mix(vec3(.42,.3,1.),vec3(.95,.9,1.),fract(vK*31.)),mix(vec3(.16,.05,.62),vec3(1.),fract(vK*31.)),uDay),a*vA*uB*.8); }`,
  });
  const points = new THREE.Points(geo, mat);
  points.renderOrder = 5;
  return points;
}

// ---------- Fondo de nebulosa ----------
export function makeNebula(cfg) {
  const mat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uT: { value: 0 },
      uDay: { value: theme.day ? 1 : 0 },
      uC: { value: new THREE.Vector2(...cfg.center) },
      uA: { value: 1 },
      uP: { value: cfg.power ?? 1 },
      uR: { value: cfg.radius ?? 1 },
    },
    vertexShader: 'varying vec2 vU; void main(){vU=uv; gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec2 vU; uniform float uT,uA,uP,uR,uDay; uniform vec2 uC;
      void main(){
        vec2 p=(vU-uC)*vec2(uA,1.);
        vec3 o=vec3(cos(uT*6.2832),sin(uT*6.2832),0.)*.09;
        float n=fbm(vec3(p*2.2,1.)+o); float q=fbm(vec3(p*3.6+n*1.7,4.)-o);
        float fall=exp(-dot(p,p)*3.2/(uR*uR));
        vec3 c=vec3(.0012,.0006,.006);
        c+=vec3(.07,.035,.42)*pow(q,2.6)*fall*1.5;
        c+=vec3(.30,.09,.75)*pow(n*q,2.8)*fall*2.6;
        c+=vec3(.05,.03,.3)*fall*.05;
        c*=uP;
        if(uDay>.5){
          c=mix(vec3(.90,.86,1.),vec3(.44,.31,.95),fall*(.25+.75*smoothstep(.25,.7,q)));
          c=mix(c,vec3(1.),smoothstep(.45,.75,n)*.5);
        }
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return mesh;
}

// ---------- Luna con cráteres ----------
export function makeMoon(phase, detail = 160) {
  return new THREE.Mesh(
    new THREE.SphereGeometry(1, detail, Math.round(detail * 0.75)),
    new THREE.ShaderMaterial({
      uniforms: { uDay: { value: theme.day ? 1 : 0 }, uL: { value: new THREE.Vector3(...phase).normalize() } },
      vertexShader: 'varying vec3 vN; varying vec3 vO; void main(){vO=position; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: /* glsl */ `
        ${NOISE}
        uniform float uDay; uniform vec3 uL; varying vec3 vN; varying vec3 vO;
        float crater(vec3 p,float s){ p*=s; vec3 i=floor(p),f=fract(p); float h=0.;
          for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){
            vec3 g=vec3(x,y,z); vec3 o=vec3(hash(i+g),hash(i+g+17.),hash(i+g+31.));
            float r=.18+.3*hash(i+g+53.); float d=length(g+o-f)/r;
            h+=smoothstep(1.,.55,d)*-.7+smoothstep(.3,0.,abs(d-1.))*.45; }
          return h; }
        float H(vec3 p){ return fbm(p*5.)*.35+crater(p,2.6)*.05+crater(p,5.5)*.05+crater(p,12.)*.03+crater(p,26.)*.014; }
        // Cráter joven con rayos claros, como Tycho.
        float raysAt(vec3 o,vec3 c,float s){ float d=acos(clamp(dot(o,c),-1.,1.));
          vec3 u=normalize(cross(c,vec3(.3,1.,.1))); vec3 v=cross(c,u); float a=atan(dot(o,v),dot(o,u));
          float r=pow(max(1e-4,noise(vec3(cos(a)*7.,sin(a)*7.,s*9.))),2.5)*1.7;
          return exp(-d*3.2/s)*r+smoothstep(.09*s,.03*s,d)*.8; }
        void main(){
          vec3 o=normalize(vO); float e=.0035; float h=H(o);
          vec3 a=normalize(cross(o,vec3(.01,1.,.02))); vec3 b=cross(o,a);
          vec3 gr=a*(H(normalize(o+a*e))-h)/e+b*(H(normalize(o+b*e))-h)/e;
          vec3 n=normalize(vN-gr*.075);
          float lit=smoothstep(-.06,.22,dot(vN,uL));
          float l=pow(max(dot(n,uL),1e-4),.62)*lit;
          vec3 q=o+.22*vec3(fbm(o*2.6),fbm(o*2.6+9.),fbm(o*2.6+17.));
          float mare=smoothstep(.47,.60,fbm(q*1.55+4.2));
          float tone=mix(.94,.50,mare)*(.84+.32*fbm(o*11.))+crater(o,5.5)*.035+crater(o,12.)*.03;
          tone+=raysAt(o,normalize(vec3(-.25,-.72,-.62)),1.)*.30+raysAt(o,normalize(vec3(.62,.18,-.70)),.6)*.22;
          tone+=raysAt(o,normalize(vec3(-.55,.25,-.78)),.5)*.2;
          vec3 alb=tone*mix(vec3(.88,.86,1.),vec3(1.,.965,.90),smoothstep(.4,.95,tone));
          l=clamp(l,0.,1.); vec3 c=pow(max(alb,0.),vec3(2.1))*l*.62;
          c+=vec3(.05,.035,.12)*(1.-lit)*(.35+.65*tone);
          c+=vec3(.5,.4,1.)*pow(clamp(1.-vN.z,0.,1.),3.5)*.22*(.25+lit);
          c=mix(c,mix(vec3(.17,.11,.42),vec3(1.,.985,.97),clamp(l*tone*1.12,0.,1.)),uDay);
          gl_FragColor=vec4(c,1.);
        }`,
    }),
  );
}
