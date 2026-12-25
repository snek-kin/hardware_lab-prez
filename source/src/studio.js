/* Студийный свет. Главный приём предметной съёмки: большой мягкий софтбокс позади и выше предмета,
   его отражение ложится на тёмные плоскости градиентом. Остальное - узкие холодные полосы для рёбер. */
import { BackSide, Mesh, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry } from 'three';
const SKY = /* glsl */`
varying vec3 d;
/* мягкий прямоугольник в угловых координатах вокруг направления */
float box( vec3 n, vec3 c, vec2 h, float f ) { c = normalize( c ); vec3 r = normalize( cross( vec3( 0., 1., 0. ), c ) ), u = cross( c, r ); float k = dot( n, c ); if ( k <= .02 ) return 0.; vec2 p = vec2( dot( n, r ), dot( n, u ) ) / k; vec2 q = smoothstep( h + f, h - f, abs( p ) ); return q.x * q.y; }
void main() { vec3 n = normalize( d ); float u = n.y;
  vec3 c = mix( vec3( .020, .023, .027 ), vec3( .075, .083, .092 ), smoothstep( -.1, .9, u ) ); c = mix( c, vec3( .009, .0095, .011 ), smoothstep( .03, -.22, u ) );
  c += vec3( .91, .96, 1. ) * 1.32 * box( n, vec3( -.12, .60, -1. ), vec2( .95, .30 ), .24 );
  c += vec3( .92, .97, 1. ) * 9. * box( n, vec3( 0., 1., -.16 ), vec2( 1.5, .085 ), .02 );
  c += vec3( .88, .95, 1. ) * 7. * box( n, vec3( 0., 1., .52 ), vec2( 1.5, .04 ), .012 );
  c += vec3( .52, .74, 1. ) * 5.5 * box( n, vec3( -1., .34, -.12 ), vec2( .07, .52 ), .03 );
  c += vec3( .55, 1., .93 ) * 3.6 * box( n, vec3( 1., .30, -.34 ), vec2( .05, .46 ), .025 );
  c += vec3( .95, .98, 1. ) * .95 * box( n, vec3( .35, .42, 1. ), vec2( .55, .30 ), .24 );
  c += vec3( .80, .90, 1. ) * 2.6 * box( n, vec3( -.75, .16, 1. ), vec2( .05, .42 ), .03 );
  gl_FragColor = vec4( c, 1. ); }`;
export function studioEnv(renderer) { const s = new Scene(), m = new Mesh(new SphereGeometry(50, 64, 40), new ShaderMaterial({ side: BackSide, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: SKY })); s.add(m); const g = new PMREMGenerator(renderer), t = g.fromScene(s, 0, .1, 100); g.dispose(); m.geometry.dispose(); m.material.dispose(); return t.texture; }
