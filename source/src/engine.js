/* Рендер. В движении - обычный кадр со сглаживанием. Когда всё остановилось, кадры со сдвигом
   камеры, света и диафрагмы складываются: появляются мягкие тени и глубина резкости,
   после чего видеокарта отдыхает. */
import { AdditiveBlending, CustomToneMapping, DirectionalLight, FloatType, HalfFloatType, LinearFilter, Mesh, MeshBasicMaterial, NearestFilter, OrthographicCamera, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget } from 'three';
import { COL, noiseTexture, U } from './material.js';
import { studioEnv } from './studio.js';

const R = Math.PI / 180, A169 = 16 / 9, v1 = new Vector3(), v2 = new Vector3(), v3 = new Vector3();
const r2 = i => [(.5 + i * .7548776662466927) % 1, (.5 + i * .5698402909980532) % 1];
const quad = (frag, uniforms, o = {}) => new ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = vec4( position.xy, 0., 1. ); }', fragmentShader: 'varying vec2 q;' + frag, ...o });

export class Engine {
  constructor(canvas, o = {}) {
    const r = this.r = new WebGLRenderer({ canvas, antialias: true, alpha: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.keep });
    r.toneMapping = CustomToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = PCFShadowMap; r.shadowMap.autoUpdate = false; r.setClearColor(COL.fog, 1); r.autoClear = false; r.info.autoReset = false;
    this.scene = new Scene(); this.live = new Scene(); this.scene.background = null; U.uNoise.value = noiseTexture();
    this.scene.environment = this.live.environment = studioEnv(r); this.scene.environmentIntensity = this.live.environmentIntensity = 1;
    this.cam = new PerspectiveCamera(30, A169, .08, 260); this.cam.layers.enable(1);
    const k = this.key = new DirectionalLight('#f4f9ff', 2.6); k.castShadow = true; k.shadow.mapSize.set(o.shadow || 2048, o.shadow || 2048); k.shadow.radius = 3; k.shadow.bias = -.0006; k.shadow.normalBias = .012; k.layers.enable(1); this.scene.add(k, k.target);
    this.keyState = { x: 0, y: 0, z: 0, az: 35, el: 58, r: 3.4, k: 2.6 }; this.pose = { px: 6, py: 4, pz: 8, tx: 0, ty: .5, tz: 0, fov: 28, sx: 0, sy: 0, f: 0, a: 0 }; this.orbit = { az: 0, el: 0 };
    this.fsCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1); this.fs = new Mesh(new PlaneGeometry(2, 2)); this.fs.frustumCulled = false; this.fsScene = new Scene(); this.fsScene.add(this.fs);
    const g = r.getContext(); this.float = !!g.getExtension('EXT_color_buffer_float') && !!g.getExtension('EXT_float_blend');
    this.mAdd = quad('uniform sampler2D t; void main(){ vec4 c = texture2D( t, q ); gl_FragColor = vec4( min( c.rgb, vec3( 40. ) ), 1. ); }', { t: { value: null } }, { blending: AdditiveBlending, transparent: true, toneMapped: false });
    this.mAdd.blending = 5; this.mAdd.blendSrc = 201; this.mAdd.blendDst = 201; this.mAdd.blendEquation = 100;
    this.mOut = quad(/* glsl */`uniform sampler2D t; uniform float k, o; float h( vec2 p ){ return fract( 52.9829189 * fract( dot( p, vec2( .06711056, .00583715 ) ) ) ); }
      void main(){ gl_FragColor = vec4( texture2D( t, q ).rgb * k, o );
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb += ( h( gl_FragCoord.xy ) - .5 ) / 255.; }`, { t: { value: null }, k: { value: 1 }, o: { value: 1 } }, { transparent: true });
    /* вывод кадра движения: растягивание со сглаживанием кромок */
    this.mBlit = quad(/* glsl */`uniform sampler2D t; uniform vec2 px; float L( vec3 c ){ float l = dot( c, vec3( .299, .587, .114 ) ); return sqrt( l / ( 1. + l ) ); }
      void main(){ vec3 m = texture2D( t, q ).rgb; float M = L( m ), a = L( texture2D( t, q + vec2( -px.x, px.y ) ).rgb ), b = L( texture2D( t, q + px ).rgb ), c = L( texture2D( t, q - px ).rgb ), d = L( texture2D( t, q + vec2( px.x, -px.y ) ).rgb ), lo = min( M, min( min( a, b ), min( c, d ) ) ), hi = max( M, max( max( a, b ), max( c, d ) ) ); vec3 o = m;
      if ( hi - lo > .035 ) { vec2 e = vec2( c + d - a - b, a + c - b - d ); e = clamp( e / ( min( abs( e.x ), abs( e.y ) ) + max( ( a + b + c + d ) * .03125, .0078 ) ), -8., 8. ) * px; vec3 A = .5 * ( texture2D( t, q - e / 6. ).rgb + texture2D( t, q + e / 6. ).rgb ), B = A * .5 + .25 * ( texture2D( t, q - e * .5 ).rgb + texture2D( t, q + e * .5 ).rgb ); float l = L( B ); o = l < lo || l > hi ? A : B; }
      gl_FragColor = vec4( o, 1. );
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb += ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) - .5 ) / 255.; }`, { t: { value: null }, px: { value: new Vector2() } });
    this.mDepth = new MeshBasicMaterial({ colorWrite: false }); this.n = 0; this.max = o.samples ?? 72; this.touched = true; this.settle = o.settle ?? true; this.pre = []; this.q = .78; this.held = false; this.dof = 1; this.soft = 1; this.size(o.w || 1280, o.h || 720, o.dpr || 1); }

  size(w, h, dpr = 1) { this.w = w; this.h = h; this.dpr = dpr; this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); const W = this.W = Math.floor(w * dpr), H = this.H = Math.floor(h * dpr); this.rtS?.dispose(); this.rtA?.dispose();
    this.rtS = new WebGLRenderTarget(W, H, { type: HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter }); this.rtA = new WebGLRenderTarget(W, H, { type: this.float ? FloatType : HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false });
    this.mAdd.uniforms.t.value = this.rtS.texture; this.quality(this.q); }
  /* в движении сцена рисуется в уменьшенный буфер и растягивается; остановившийся кадр всегда в полном размере */
  quality(q) { this.q = q; this.rtM?.dispose(); this.rtM = new WebGLRenderTarget(Math.round(this.W * q), Math.round(this.H * q), { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter }); this.mBlit.uniforms.t.value = this.rtM.texture; this.mBlit.uniforms.px.value.set(1 / this.rtM.width, 1 / this.rtM.height); this.touch(); }
  touch() { this.touched = true; }

  aim() { const p = this.pose, c = this.cam, a = this.w / this.h; c.aspect = a; const t = Math.tan(p.fov * R / 2); c.fov = 2 * Math.atan(a < A169 ? t * A169 / a : t) / R; this.kx = a < A169 ? 1 : A169 / a; this.ky = a < A169 ? a / A169 : 1;
    v1.set(p.px - p.tx, p.py - p.ty, p.pz - p.tz); const d = v1.length(), az = Math.atan2(v1.x, v1.z) + this.orbit.az, el = Math.max(-.05, Math.min(1.553, Math.asin(v1.y / d) + this.orbit.el)); c.position.set(p.tx + Math.sin(az) * Math.cos(el) * d, p.ty + Math.sin(el) * d, p.tz + Math.cos(az) * Math.cos(el) * d); c.up.set(0, 1, 0); if (el > 1.5) c.up.set(-Math.sin(az), 0, -Math.cos(az)); c.lookAt(p.tx, p.ty, p.tz); c.updateMatrixWorld(true); this.focus = p.f || d; this.proj(0, 0, 0, 0);
    const k = this.keyState, L = this.key; L.intensity = k.k; L.target.position.set(k.x, k.y, k.z); this.lx = k.az * R; this.le = k.el * R; this.light(0, 0); }
  proj(jx, jy, ox, oy) { const c = this.cam, p = this.pose; c.updateProjectionMatrix(); const e = c.projectionMatrix.elements; e[8] += -p.sx * this.kx + 2 * jx / this.W - e[0] * ox / this.focus; e[9] += -p.sy * this.ky + 2 * jy / this.H - e[5] * oy / this.focus; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); }
  light(u, v) { const k = this.keyState, L = this.key, D = 14; v1.set(Math.sin(this.lx) * Math.cos(this.le), Math.sin(this.le), Math.cos(this.lx) * Math.cos(this.le)); v2.set(0, 1, 0).cross(v1).normalize(); v3.crossVectors(v1, v2); L.position.copy(L.target.position).addScaledVector(v1, D).addScaledVector(v2, u).addScaledVector(v3, v); const s = L.shadow.camera; if (s.right !== k.r) { s.left = s.bottom = -k.r; s.right = s.top = k.r; s.near = 1; s.far = D * 2; s.updateProjectionMatrix(); } L.updateMatrixWorld(); L.target.updateMatrixWorld(); }

  pass(rt) { const r = this.r; for (const f of this.pre) f(this); r.setRenderTarget(rt); r.clear(); r.render(this.scene, this.cam); }
  full(m) { this.fs.material = m; this.r.render(this.fsScene, this.fsCam); }
  /* один кадр; возвращает true, если нужно рисовать дальше */
  frame() { const r = this.r, live = this.live.children.some(o => o.visible); r.info.reset();
    if (this.touched || !this.settle) { this.touched = false; this.aim(); r.shadowMap.needsUpdate = true; this.key.shadow.radius = 3; this.pass(this.rtM); if (live) r.render(this.live, this.cam); r.setRenderTarget(null); this.full(this.mBlit); this.n = 0; this.held = !live; return true; }
    if (!this.held) { this.held = true; this.aim(); this.pass(this.rtM); }
    if (this.n < this.max) this.sample();
    const o = Math.min(1, Math.max(0, (this.n - 10) / 26)); r.setRenderTarget(null); r.clear(); if (o < 1) this.full(this.mBlit); if (o > 0) this.show(o);
    if (live) { this.proj(0, 0, 0, 0); this.cam.layers.set(0); this.scene.overrideMaterial = this.mDepth; r.render(this.scene, this.cam); this.scene.overrideMaterial = null; this.cam.layers.enable(1); r.render(this.live, this.cam); }
    return this.n < this.max || live; }
  sample() { const r = this.r, i = this.n, c = this.cam, [a, b] = r2(i), [e, f] = r2(i * 3 + 7), [g, h] = r2(i * 5 + 3); this.aim(); const q = Math.sqrt(e) * this.pose.a * this.dof, w = f * Math.PI * 2, ox = Math.cos(w) * q, oy = Math.sin(w) * q; c.position.addScaledVector(v1.setFromMatrixColumn(c.matrixWorld, 0), ox).addScaledVector(v2.setFromMatrixColumn(c.matrixWorld, 1), oy); c.updateMatrixWorld(true); const tent = x => { x = x * 2 - 1; return Math.sign(x) * (1 - Math.sqrt(1 - Math.abs(x))) * .8; }; this.proj(tent(a), tent(b), ox, oy);
    const s = Math.sqrt(g) * .95 * this.soft, t = h * Math.PI * 2; this.light(Math.cos(t) * s, Math.sin(t) * s); this.key.shadow.radius = 1.2; r.shadowMap.needsUpdate = true; this.pass(this.rtS); r.setRenderTarget(this.rtA); if (!i) { r.setClearColor(0, 1); r.clear(); r.setClearColor(COL.fog, 1); } this.full(this.mAdd); this.n++; }
  show(o = 1, t = this.rtA.texture, k = 1 / Math.max(1, this.n)) { const u = this.mOut.uniforms; u.t.value = t; u.k.value = k; u.o.value = o; this.full(this.mOut); }
  /* проявить кадр до конца за один вызов: для PDF и снимков */
  develop(n = 160) { this.touched = false; this.n = 0; for (let i = 0; i < n; i++) this.sample(); this.r.setRenderTarget(null); this.r.clear(); this.show(1); const live = this.live.children.some(o => o.visible); if (live) { this.aim(); this.cam.layers.set(0); this.scene.overrideMaterial = this.mDepth; this.r.render(this.scene, this.cam); this.scene.overrideMaterial = null; this.cam.layers.enable(1); this.r.render(this.live, this.cam); } }
  /* точка сцены в координатах слайда 1920 x 1080 */
  screen(p, out = new Vector2()) { v1.copy(p).project(this.cam); const W = 1920 / this.kx, H = 1080 / this.ky; return out.set(960 + v1.x * W / 2, 540 - v1.y * H / 2); }
}
