// Estabilizador: reproyecta el cuadro anterior según la cámara y la profundidad, y lo promedia con el actual.
// Con pocas muestras por cuadro, el ruido se cancela a lo largo del tiempo en lugar de titilar.
import * as THREE from 'three';

export class Steady {
  constructor(gl, w, h) {
    this.gl = gl; this.first = true;
    const rt = () => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false });
    this.a = rt(); this.b = rt();
    this.depth = new THREE.WebGLRenderTarget(w, h, { depthTexture: new THREE.DepthTexture(w, h, THREE.FloatType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.flat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    this.prevVP = new THREE.Matrix4(); this.prevPos = new THREE.Vector3();
    const u = this.u = { cur: { value: null }, hist: { value: null }, depth: { value: this.depth.depthTexture }, inv: { value: new THREE.Matrix4() }, prev: { value: this.prevVP }, prevPos: { value: this.prevPos }, pos: { value: new THREE.Vector3() }, px: { value: new THREE.Vector2(1 / w, 1 / h) }, reset: { value: 1 }, k: { value: 0.13 } };
    const vert = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
    this.mix = new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: vert, fragmentShader: `
      varying vec2 v; uniform sampler2D cur,hist,depth; uniform mat4 inv,prev; uniform vec3 prevPos,pos; uniform vec2 px; uniform float reset,k;
      vec4 sharp(sampler2D s, vec2 uv){ vec2 p=uv/px; vec2 c=floor(p-.5)+.5; vec2 f=p-c; vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f);
        vec2 w12=w1+w2; vec2 a=(c-1.)*px,b=(c+w2/w12)*px,d=(c+2.)*px;
        vec4 r=texture2D(s,vec2(b.x,a.y))*w12.x*w0.y+texture2D(s,vec2(a.x,b.y))*w0.x*w12.y+texture2D(s,b)*w12.x*w12.y+texture2D(s,vec2(d.x,b.y))*w3.x*w12.y+texture2D(s,vec2(b.x,d.y))*w12.x*w3.y;
        return r/(w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y); }
      void main(){
        vec3 c=texture2D(cur,v).rgb; vec4 q=inv*vec4(vec3(v,texture2D(depth,v).r)*2.-1.,1.); vec3 P=q.xyz/q.w; float now=distance(P,pos);
        vec4 z=prev*vec4(P,1.); vec2 h=z.xy/z.w*.5+.5; float want=distance(P,prevPos);
        vec3 m=vec3(0.),s=vec3(0.); for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++){ vec3 t=texture2D(cur,v+vec2(i,j)*px*1.5).rgb; m+=t; s+=t*t; } m/=25.; s=sqrt(max(s/25.-m*m,0.))*1.6+.012;
        float ok=step(0.,h.x)*step(h.x,1.)*step(0.,h.y)*step(h.y,1.)*(1.-reset); float d=texture2D(hist,h).a; ok*=1.-smoothstep(.02,.06,abs(d-want)/want);
        vec3 o=clamp(sharp(hist,h).rgb,m-s,m+s); gl_FragColor=vec4(mix(c,o,ok*(1.-k)),now); }` });
    this.copy = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, depthTest: false, depthWrite: false, vertexShader: vert, fragmentShader: 'varying vec2 v; uniform sampler2D t; void main(){ gl_FragColor=vec4(texture2D(t,v).rgb,1.); }' });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mix); this.quad.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.quad); this.cam = new THREE.Camera();
  }
  /** Lee el lienzo recién trazado y deja el resultado estable en el lienzo de `gl`. */
  run(canvas, scene, camera) {
    const { gl, u } = this;
    this.input ??= Object.assign(new THREE.CanvasTexture(canvas), { generateMipmaps: false, minFilter: THREE.LinearFilter }); this.input.needsUpdate = true;
    const bg = scene.background; const env = scene.environment; scene.background = null; scene.environment = null; scene.overrideMaterial = this.flat;
    gl.setRenderTarget(this.depth); gl.clear(); gl.render(scene, camera); scene.overrideMaterial = null; scene.background = bg; scene.environment = env;
    const vp = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); u.inv.value.copy(vp).invert(); u.pos.value.copy(camera.position);
    if (this.first) { this.prevVP.copy(vp); this.prevPos.copy(camera.position); }
    u.cur.value = this.input; u.hist.value = this.a.texture; u.reset.value = this.first ? 1 : 0; this.first = false;
    this.quad.material = this.mix; gl.setRenderTarget(this.b); gl.render(this.scene, this.cam);
    this.quad.material = this.copy; this.copy.uniforms.t.value = this.b.texture; gl.setRenderTarget(null); gl.render(this.scene, this.cam);
    [this.a, this.b] = [this.b, this.a]; this.prevVP.copy(vp); this.prevPos.copy(camera.position);
  }
}
