/* Материалы лаборатории. Один шейдер на всё «железо»: параметры берутся из вершин,
   поэтому программ мало, а деталей много. */
import { Color, CustomBlending, DataTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, OneFactor, OneMinusSrcAlphaFactor, RepeatWrapping, RGBAFormat, ShaderChunk, ShaderMaterial, UnsignedByteType, Vector2, Vector3, Vector4 } from 'three';
import { rng } from './build.js';

/* цветовая кривая одна и та же для живой картинки и для «проявленной» */
ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', /* glsl */`
vec3 CustomToneMapping( vec3 c ) {
  c = max( c * toneMappingExposure, 0. );
  vec3 y = ( c * ( 2.51 * c + .03 ) ) / ( c * ( 2.43 * c + .59 ) + .14 );
  float l = dot( y, vec3( .2126, .7152, .0722 ) );
  y = mix( vec3( l ), y, 1.06 ) + vec3( -.002, .0005, .003 ) * ( 1. - l ) * ( 1. - l );
  return clamp( y, 0., 1. );
}`);

export const COL = { blue: new Color('#2f7dff'), teal: new Color('#22d3c0'), amber: new Color('#ff9a3c'), fog: new Color('#07090c'), white: new Color('#e9f1f7') };
/* общие для всех материалов величины */
export const U = {
  uTime: { value: 0 }, uNoise: { value: null }, uFog: { value: new Vector4(COL.fog.r, COL.fog.g, COL.fog.b, 0) }, uFogD: { value: new Vector2(24, 78) },
  uScan: { value: new Vector4(0, .02, 0, 0) }, uScanAx: { value: new Vector3(1, 0, 0) }, uScanC: { value: COL.teal.clone() },
  uTeal: { value: COL.teal }, uBlue: { value: COL.blue }, uAmber: { value: COL.amber }, uDim: { value: 1 }, uPool: { value: new Vector4(0, 0, 9, 22) }, uFar: { value: .34 }, uHall: { value: 5.2 }, uSplit: { value: new Vector2(1e5, 1) },
};
/* мелкий шум: зерно анодировки, следы шлифовки, лёгкие разводы */
export function noiseTexture(n = 256) { const r = rng(7), a = new Float32Array(n * n), out = new Uint8Array(n * n * 4), blur = (s, k) => { const o = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let q = 0; for (let j = -k; j <= k; j++) for (let i = -k; i <= k; i++) q += s[((y + j + n) % n) * n + (x + i + n) % n]; o[y * n + x] = q; } let lo = 1e9, hi = -1e9; for (const v of o) { lo = Math.min(lo, v); hi = Math.max(hi, v); } return o.map(v => (v - lo) / (hi - lo)); };
  for (let i = 0; i < a.length; i++) a[i] = r(); const b = blur(a, 1), g = a.map(() => r()), h = blur(blur(g, 6), 5), q = blur(a.map(() => r()), 1);
  for (let i = 0; i < a.length; i++) { out[i * 4] = b[i] * 255; out[i * 4 + 1] = q[i] * 255; out[i * 4 + 2] = h[i] * 255; out[i * 4 + 3] = a[i] * 255; }
  const t = new DataTexture(out, n, n, RGBAFormat, UnsignedByteType); t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }

const VP = /* glsl */`
attribute vec4 aColor; attribute vec4 aSurf;
varying vec4 vCol; varying vec2 vRM; flat varying vec2 vPK; varying vec3 vO; varying vec3 vON; varying vec3 vW;
`, VM = /* glsl */`
#include <begin_vertex>
vCol = aColor; vRM = aSurf.xy; vPK = floor( aSurf.zw * 255. + .5 ); vO = position; vON = normal; vW = ( modelMatrix * vec4( position, 1. ) ).xyz;
`, FP = /* glsl */`
varying vec4 vCol; varying vec2 vRM; flat varying vec2 vPK; varying vec3 vO; varying vec3 vON; varying vec3 vW;
uniform sampler2D uNoise; uniform vec4 uFog; uniform vec2 uFogD; uniform vec4 uScan; uniform vec3 uScanAx, uScanC, uTeal, uBlue, uAmber; uniform float uTime, uDim, uFar, uHall; uniform vec4 uPool; uniform vec2 uSplit;
uniform vec4 uPart[ PARTS ];
#ifndef USE_NORMALMAP_OBJECTSPACE
uniform mat3 normalMatrix;
#endif
vec3 nrmO( vec3 v ) { return ( normalMatrix * v ) / length( normalMatrix[ 0 ] ); }
float pool() { return smoothstep( uPool.w, uPool.z, length( ( vW.xz - uPool.xy ) * vec2( 1., .8 ) ) ); }
/* бесконечная линия света вдоль зала: освещённость ~ cos / r */
float lineLit( vec3 n, float y, float z ) { vec2 l = vec2( y, z ) - vW.yz; float r = length( l ); return max( 0., dot( n.yz, l / r ) ) / max( r, .6 ); }
vec3 labFinish( vec3 c, vec3 N, vec3 base ) {
  vec4 pt = uPart[ int( vPK.x ) ];
  vec3 V = normalize( vViewPosition ); float fr = 1. - saturate( dot( N, V ) ); fr *= fr;
  c *= pt.x * uDim * mix( uFar, 1., pool() ) * mix( 1., uSplit.y, smoothstep( -.035, .035, vW.x - uSplit.x ) );
  c += ( uTeal * pt.y + uBlue * pt.z + uAmber * pt.w ) * ( .035 + .16 * base + fr * .55 );
  float s = dot( vW, uScanAx ) - uScan.x, q = exp( -s * s / ( uScan.y * uScan.y ) ), tr = smoothstep( -3.2, 0., s ) * step( s, 0. );
  c += uScanC * ( q * uScan.z * ( .25 + 1.6 * base + fr * .6 ) + tr * tr * uScan.w * ( .02 + .3 * base ) );
  float f = smoothstep( uFogD.x, uFogD.y, length( vViewPosition ) );
  return mix( c, uFog.rgb, f );
}
`;
const AO = k => /* glsl */`
float ambientOcclusion = ${k};
reflectedLight.indirectDiffuse *= computeMultiBounceOcclusion( ambientOcclusion, material.diffuseContribution );
{ float dotNV = saturate( dot( geometryNormal, geometryViewDir ) ); reflectedLight.indirectSpecular *= computeMultiBounceOcclusion( computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness ), material.specularColorBlended ); }
reflectedLight.directSpecular *= .45 + .55 * ambientOcclusion;
`;
const DETAIL = /* glsl */`
{ vec3 an = abs( vON ); vec2 q; vec3 tA, tB;
  if ( an.y >= an.x && an.y >= an.z ) { q = vO.xz; tA = vec3( 1., 0., 0. ); tB = vec3( 0., 0., 1. ); } else if ( an.x > an.z ) { q = vO.zy; tA = vec3( 0., 0., 1. ); tB = vec3( 0., 1., 0. ); } else { q = vO.xy; tA = vec3( 1., 0., 0. ); tB = vec3( 0., 1., 0. ); }
  if ( vPK.y > 2.5 ) { vec2 n = texture2D( uNoise, q * .021 ).rg - .5; normal = normalize( normal + nrmO( tA * n.x + tB * n.y ) * .14 ); roughnessFactor += ( texture2D( uNoise, q * .0031 ).b - .5 ) * .12; }
  else if ( vPK.y > 1.5 ) { float n = texture2D( uNoise, q * vec2( .0011, .085 ) ).r - .5; normal = normalize( normal + nrmO( tB ) * n * .075 ); roughnessFactor += n * .10 + ( texture2D( uNoise, q * .0027 ).b - .5 ) * .08; }
  else if ( vPK.y > .5 ) { vec2 n = texture2D( uNoise, q * .012 ).rg - .5; normal = normalize( normal + nrmO( tA * n.x + tB * n.y ) * .09 ); roughnessFactor += ( texture2D( uNoise, q * .0024 ).b - .5 ) * .14; }
  roughnessFactor = clamp( roughnessFactor, .05, 1. ); }
`;
/* собирает материал: куски шейдера Three.js заменяются своими */
export function patch(m, { key, parts = 1, vert = '', vmain = '', frag = '', color = 'diffuseColor.rgb = vCol.rgb * vCol.rgb;', rough = 'float roughnessFactor = vRM.x;', metal = 'float metalnessFactor = vRM.y;', detail = DETAIL, ao = 'vCol.a', emit = '', finish = 'outgoingLight = labFinish( outgoingLight, normal, diffuseColor.rgb );', uniforms = {} }) {
  const up = { value: Array.from({ length: parts }, () => new Vector4(1, 0, 0, 0)) }; m.userData.parts = up.value; m.userData.uniforms = uniforms;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U, uniforms, { uPart: up });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + VP + vert).replace('#include <begin_vertex>', VM + vmain);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n#define PARTS ' + parts).replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>' + FP + frag)
      .replace('#include <color_fragment>', color).replace('#include <roughnessmap_fragment>', rough).replace('#include <metalnessmap_fragment>', metal).replace('#include <normal_fragment_maps>', detail).replace('#include <emissivemap_fragment>', emit).replace('#include <aomap_fragment>', AO(ao)).replace('#include <lights_fragment_begin>', ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= pool();')).replace('#include <opaque_fragment>', finish + '\n#include <opaque_fragment>').replace('#include <fog_fragment>', ''); };
  m.customProgramCacheKey = () => key + parts; m.dithering = true; return m; }

export const bodyMat = (parts = 1, o = {}) => patch(new MeshStandardMaterial({ side: o.double ? DoubleSide : 0 }), { key: 'body' + (o.double ? 'd' : ''), parts });
/* надписи и наклейки из общего листа */
export const decalMat = (map, parts = 1) => patch(new MeshStandardMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), { key: 'decal', parts, color: 'diffuseColor.rgb *= vCol.rgb * vCol.rgb;', detail: '' });
/* стекло: отражения не гаснут вместе с прозрачностью */
export const glassMat = ({ tint = '#0a1116', base = .1, rough = .04, parts = 1 } = {}) => patch(new MeshStandardMaterial({ transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, roughness: rough, metalness: 0, color: tint }), { key: 'glass', parts, color: '', rough: 'float roughnessFactor = roughness;', metal: 'float metalnessFactor = 0.;', detail: '', uniforms: { uBase: { value: base } }, frag: 'uniform float uBase;', finish: 'float gF = pow( 1. - saturate( dot( normal, normalize( vViewPosition ) ) ), 4. ); outgoingLight = labFinish( totalSpecular * 1.15 + totalDiffuse * uBase, normal, vec3( 0. ) ); diffuseColor.a = saturate( uBase + gF * .55 );' });
/* оптический стол: резьбовые отверстия М6 с шагом 25 мм и фаской, считаются аналитически и не рябят вдали */
export const tableMat = () => patch(new MeshStandardMaterial({ envMapIntensity: .72 }), { key: 'table', color: /* glsl */`diffuseColor.rgb = vCol.rgb * vCol.rgb; float hA = 0., hC = 0.; vec2 hG = vec2( 0. );
  if ( vPK.y > 3.5 && vON.y > .9 ) { vec2 g = ( fract( vO.xz / 25. ) - .5 ) * 25.; float d = length( g ), aa = max( .03, length( fwidth( vO.xz ) ) * .75 ), kp = 1. - smoothstep( 2.6, 8., aa ); hA = mix( .046, 1. - smoothstep( 3.05 - aa, 3.05 + aa, d ), kp ); hC = mix( .03, ( 1. - smoothstep( 4.2 - aa, 4.2 + aa, d ) ) * ( 1. - hA ), kp ); hG = g / max( d, .01 ) * kp; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .20, .22, .24 ), hC * .7 ); }`,
  rough: 'float roughnessFactor = mix( vRM.x, .30, hC );', detail: '{ vec2 n = texture2D( uNoise, vO.xz * .019 ).rg - .5; float m = texture2D( uNoise, vO.xz * .0009 ).b, s = texture2D( uNoise, vO.zx * vec2( .0004, .004 ) ).r; if ( vON.y > .9 ) { roughnessFactor += ( m - .5 ) * .16 + ( s - .5 ) * .06; normal = normalize( normal + nrmO( vec3( n.x * .05 - hG.x * hC * .95, 0., n.y * .05 - hG.y * hC * .95 ) ) ); } }',
  finish: 'outgoingLight *= 1. - hA * .94; outgoingLight = labFinish( outgoingLight, normal, diffuseColor.rgb );' });
/* стены, пол и шкафы зала: только рассеянный свет линейных светильников, без отражений - это половина экрана, поэтому шейдер лёгкий */
export const hallMat = () => { const m = new ShaderMaterial({ uniforms: Object.fromEntries(['uFog', 'uFogD', 'uPool', 'uFar', 'uHall', 'uDim'].map(k => [k, U[k]])), vertexShader: /* glsl */`attribute vec4 aColor; varying vec4 c; varying vec3 vW, n; varying float z; void main(){ c = vec4( aColor.rgb * aColor.rgb, aColor.a ); n = normal; vW = ( modelMatrix * vec4( position, 1. ) ).xyz; vec4 p = viewMatrix * vec4( vW, 1. ); z = length( p.xyz ); gl_Position = projectionMatrix * p; }`, fragmentShader: /* glsl */`uniform vec4 uFog, uPool; uniform vec2 uFogD; uniform float uFar, uHall, uDim; varying vec4 c; varying vec3 vW, n; varying float z;
  float lineLit( vec3 n, float y, float z ) { vec2 l = vec2( y, z ) - vW.yz; float r = length( l ); return max( 0., dot( n.yz, l / r ) ) / max( r, .6 ); }
  void main(){ vec3 N = normalize( n ); float h = lineLit( N, 21., -7. ) * 6. + lineLit( N, 21., 9. ) * 3.6 + lineLit( N, 8.2, -21.6 ) * 2.6; vec3 o = c.rgb * ( h * uHall * vec3( .86, .95, 1. ) + vec3( .40, .45, .50 ) * ( .7 + .3 * N.y + .25 * N.z ) ) * c.a * uDim; gl_FragColor = vec4( mix( o, uFog.rgb, smoothstep( uFogD.x, uFogD.y, z ) ), 1. );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` }); m.userData.parts = [new Vector4(1, 0, 0, 0)]; return m; };
/* светящиеся детали: лампы, индикаторы, лазер; цвет задаётся вершинами, сила - узлом */
export const glowMat = (k = 1, o = {}) => new ShaderMaterial({ uniforms: { k: { value: k }, uFog: U.uFog, uFogD: U.uFogD }, transparent: !!o.add, depthWrite: !o.add, blending: o.add ? 2 : 1, side: o.double ? DoubleSide : 0, vertexShader: 'attribute vec4 aColor; varying vec3 c; varying float z; void main(){ c = aColor.rgb * aColor.rgb; vec4 p = modelViewMatrix * vec4( position, 1. ); z = length( p.xyz ); gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform float k; uniform vec4 uFog; uniform vec2 uFogD; varying vec3 c; varying float z; void main(){ float f = smoothstep( uFogD.x, uFogD.y, z ); gl_FragColor = vec4( mix( c * k, uFog.rgb, f * .8 ), 1. );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
