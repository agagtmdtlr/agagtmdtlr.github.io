// 첫 화면의 보스전. 스크롤 위치 s가 장면의 시간입니다. s가 정수일 때 카메라가 한 지점에 멈춥니다.
//   0 달리기  1 마법사(숄더 샷)  2 궁수(측면)  3 전사(측면 아래)  4 보스  5 보스의 어깨 너머  6 셋이 함께 달려드는 와이드
// 동작, 투사체, 체력이 모두 s의 함수라서 위로 스크롤하면 전투가 거꾸로 갑니다.
// 캐릭터는 면을 칠하지 않고 테두리 선만 그립니다. 선은 노멀, 깊이, 무늬를 그린 버퍼에서 찾습니다.
import * as T from './vendor/three.bundle.js';

// 클래스마다 다른 테두리 색
export const LINES = { mage: '#62b6ff', archer: '#4fe08d', warrior: '#ffc93c', boss: '#ff4f36' };

// 색을 변환 없이 화면에 그대로 씁니다.
const raw = (hex) => new T.Color().setHex(parseInt(hex.slice(1), 16), 'srgb-linear');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
// [[s, 값…], …]에서 s 자리의 값을 잇습니다.
function keyed(keys, s) {
  let i = 0;
  while (i < keys.length - 1 && keys[i + 1][0] <= s) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
  const t = a === b ? 0 : clamp((s - a[0]) / (b[0] - a[0]));
  return a.slice(1).map((v, n) => lerp(v, b[n + 1], t));
}

// 지점마다 하늘 아래, 하늘 위, 바닥, 해의 색. 선이 잘 보이게 어둡게 두고 그 지점 주인공의 색조를 씁니다.
const MOODS = [
  ['#3b211a', '#150d0c', '#2a1814', '#7a3420'],
  ['#1b2f52', '#0b1122', '#14213a', '#2f5f9a'],
  ['#143b31', '#08170f', '#102a23', '#1f7355'],
  ['#4a3312', '#170f07', '#33230e', '#94661a'],
  ['#4a1610', '#160706', '#331009', '#9a2a1a'],
  ['#2b1b33', '#0f0a14', '#1f1526', '#5a2f58'],
  ['#4a2417', '#160d0b', '#301a13', '#a14a22'],
];

// 걸어가는 길: [s, 보스와의 거리, 각도]
const PATHS = {
  warrior: [[0, 19.4, 0.045], [1, 15.5, 0.02], [2, 10, 0], [2.74, 7.4, -0.04], [3, 5.2, -0.04], [3.1, 4.2, -0.04], [3.32, 4.3, -0.04], [3.75, 13.5, 0], [4.35, 13.5, 0], [5, 11, -0.1], [5.72, 7.6, 0], [6, 5.6, 0]],
  mage: [[0, 21.6, -0.065], [0.55, 14, -0.4], [1.35, 14, -0.4], [2, 12, -0.5], [2.8, 10, -0.75], [3.32, 10, -0.75], [3.8, 15, -0.26], [4.35, 15, -0.26], [5, 12.2, -0.3], [6, 7.8, -0.5]],
  archer: [[0, 21.8, 0.15], [1, 15.5, 0.42], [1.5, 12, 0.5], [2.35, 12, 0.5], [2.8, 10.5, 0.7], [3.32, 10.5, 0.7], [3.8, 15.5, 0.26], [4.35, 15.5, 0.26], [5, 13.6, 0.1], [6, 8.4, 0.5]],
};

// 동작: [시작 s, 클립, 시간 키 또는 'loop' 또는 'run', 다리는 달리기로 둘지]
const ACTS = {
  warrior: [[0, 'Running_A', 'run'], [2.72, '1H_Melee_Attack_Jump_Chop', [[2.72, 0.1], [3, 0.66], [3.1, 0.92], [3.3, 1.3]]], [3.3, 'Blocking', 'loop'], [4.35, 'Running_A', 'run'], [5.72, '1H_Melee_Attack_Jump_Chop', [[5.72, 0.1], [6, 0.64]]]],
  mage: [[0, 'Running_A', 'run'], [0.58, 'Spellcast_Shoot', [[0.58, 0], [0.9, 0.3], [1, 0.4], [1.15, 0.55], [1.4, 0.93]]], [1.4, 'Running_A', 'run'], [2.8, '2H_Melee_Idle', 'loop'], [4.35, 'Running_A', 'run'], [5.6, 'Spellcast_Shoot', [[5.6, 0], [5.9, 0.3], [6, 0.4]], true]],
  archer: [[0, 'Running_A', 'run'], [1.52, '1H_Ranged_Shoot', [[1.52, 0], [1.72, 0.2], [2, 0.21], [2.1, 0.32], [2.35, 1]]], [2.38, 'Running_A', 'run'], [2.8, '2H_Melee_Idle', 'loop'], [4.35, 'Running_A', 'run'], [5.6, '1H_Ranged_Shoot', [[5.6, 0], [5.8, 0.2], [6, 0.21]], true]],
  boss: [[0, 'Idle_Combat', 'loop'], [1.15, 'Hit_A', [[1.15, 0], [1.4, 0.66]]], [1.42, 'Taunt', [[1.42, 0], [1.9, 1.03]]], [1.86, 'Idle_Combat', 'loop'], [2.12, 'Hit_B', [[2.12, 0], [2.4, 0.66]]], [2.46, '2H_Melee_Attack_Chop', [[2.46, 0], [3, 0.52], [3.12, 0.56], [3.34, 0.95], [3.6, 1.6]]], [3.62, 'Taunt_Longer', 'loop'], [4.45, 'Idle_Combat', 'loop'], [5.5, '2H_Melee_Attack_Chop', [[5.5, 0], [6, 0.54]]]],
};
const HITS = [1.15, 2.12, 3.1];
const HP = [[0, 1], [1.15, 1], [1.2, 0.76], [2.12, 0.76], [2.17, 0.54], [3.1, 0.54], [3.15, 0.3]];

// 카메라 자리와 보는 곳. at(이름, s)는 그때 캐릭터 자리, 앞쪽, 오른쪽 방향입니다.
// tall은 세로로 긴 화면에서 [시야를 넓히는 배율, 장면을 오른쪽으로 옮기는 비율]입니다.
const SHOTS = [
  () => ({ p: [5.2, 2.3, 34], t: [-1.7, 3.9, 0], fov: 33, tall: [1.6, 0.2] }),
  (at) => { const { o, f, r } = at('mage', 1); return { p: add(o, f, -6.4, r, 2.7, 2.5), t: add(o, f, 6, r, 0.5, 2.3), fov: 41, tall: [1.4, 0.2] }; },
  (at) => { const { o, f, r } = at('archer', 2); return { p: add(o, f, -4.6, r, 5.0, 1.6), t: add(o, f, 2.2, r, 0.3, 2.4), fov: 48, tall: [1.35, 0.18] }; },
  (at) => { const { o, f, r } = at('warrior', 3); return { p: add(o, f, -3.4, r, -5.4, 1.0), t: add(o, f, 1.4, r, 0, 3.2), fov: 50, tall: [1.2, 0] }; },
  () => ({ p: [3.4, 1.3, 9.6], t: [0, 5.3, 0], fov: 46, tall: [1.3, 0] }),
  () => ({ p: [-7.6, 10.6, -5.6], t: [0.7, 0.2, 9.5], fov: 44, tall: [1.35, -0.12] }),
  () => ({ p: [9.8, 5.8, 24.5], t: [-1.3, 3.9, 1.5], fov: 39, tall: [1.45, 0.07] }),
];
function add(o, f, df, r, dr, y) { return [o.x + f.x * df + r.x * dr, y, o.z + f.z * df + r.z * dr]; }
function spot(name, s) {
  const [d, a] = keyed(PATHS[name], s);
  const f = new T.Vector3(-Math.sin(a), 0, -Math.cos(a));
  return { o: new T.Vector3(Math.sin(a) * d, 0, Math.cos(a) * d), f, r: new T.Vector3(-f.z, 0, f.x), a, d };
}

const NOISE = `
float hash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float noise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z); }`;

// 캐릭터 버퍼: [노멀 xy, 깊이, 무늬 밝기]와 [선 색]
function lineMaterial(map, color) {
  map?.updateMatrix();
  return new T.ShaderMaterial({
    glslVersion: T.GLSL3, side: T.DoubleSide, blending: T.NoBlending,
    uniforms: { uMap: { value: map ?? null }, uMapAt: { value: map?.matrix ?? [1, 0, 0, 0, 1, 0, 0, 0, 1] }, uHasMap: { value: map ? 1 : 0 }, uLine: { value: color } },
    vertexShader: `#include <common>
      #include <skinning_pars_vertex>
      out vec3 vN; out vec2 vAt; out float vZ;
      void main(){ vAt = uv;
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <defaultnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        #include <project_vertex>
        vN = transformedNormal; vZ = -mvPosition.z; }`,
    fragmentShader: `layout(location = 0) out vec4 shape; layout(location = 1) out vec4 line;
      uniform sampler2D uMap; uniform mat3 uMapAt; uniform float uHasMap; uniform vec3 uLine;
      in vec3 vN; in vec2 vAt; in float vZ;
      void main(){ vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
        vec3 c = uHasMap > 0.5 ? texture(uMap, (uMapAt * vec3(vAt, 1.0)).xy).rgb : vec3(0.5);
        shape = vec4(n.xy, vZ, dot(c, vec3(0.35, 0.5, 0.15))); line = vec4(uLine, 1.0); }`,
  });
}
function dress(root, color) {
  const made = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    const map = o.material.map ?? null;
    if (!made.has(map)) made.set(map, lineMaterial(map, color));
    o.material = made.get(map);
  });
}

// 버퍼에서 테두리를 찾아 선으로 그리고, 흐리게 번진 빛을 더합니다.
function lineArt(renderer) {
  const view = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2));
  const flat = new T.Scene(); flat.add(quad);
  const pass = (uniforms, fragment, more = {}) => new T.ShaderMaterial({
    depthTest: false, depthWrite: false, blending: T.NoBlending, uniforms,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 vUv; ${fragment}`, ...more,
  });
  const shape = new T.WebGLRenderTarget(1, 1, { count: 2, type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  const soft = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false };
  const lines = new T.WebGLRenderTarget(1, 1, soft), blurA = new T.WebGLRenderTarget(1, 1, soft), blurB = new T.WebGLRenderTarget(1, 1, soft);
  const find = pass({ uShape: { value: shape.textures[0] }, uLine: { value: shape.textures[1] }, uPx: { value: new T.Vector2() }, uWide: { value: 1 } }, `
    uniform sampler2D uShape, uLine; uniform vec2 uPx; uniform float uWide;
    void main(){
      vec4 s = texture2D(uShape, vUv), l = texture2D(uLine, vUv);
      vec3 color = l.rgb; float near = l.a > 0.5 ? s.z : 1e4, edge = 0.0, inner = 0.0;
      for (int i = 0; i < 8; i++) {
        float a = float(i) * 0.7853982; vec2 d = vec2(cos(a), sin(a)) * uPx;
        vec4 lo = texture2D(uLine, vUv + d * uWide), so = texture2D(uShape, vUv + d * uWide);
        float cross = step(0.02, distance(lo, l));
        edge = max(edge, cross);
        if (cross > 0.5 && lo.a > 0.5 && so.z < near) { near = so.z; color = lo.rgb; }
        if (l.a > 0.5) {
          vec4 li = texture2D(uLine, vUv + d * uWide * 0.55), q = texture2D(uShape, vUv + d * uWide * 0.55);
          if (li.a > 0.5) {
            float gap = smoothstep(0.05, 0.09, (q.z - s.z) / (0.6 + 0.12 * s.z));
            inner = max(inner, max(gap, max(0.6 * smoothstep(0.45, 0.8, distance(q.xy, s.xy)), 0.7 * smoothstep(0.06, 0.12, abs(q.w - s.w)))));
          }
        }
      }
      float k = max(edge, inner);
      gl_FragColor = vec4(color * k, l.a > 0.5 ? max(k, 0.45) : k);
    }`);
  const blur = pass({ uFrom: { value: null }, uStep: { value: new T.Vector2() } }, `uniform sampler2D uFrom; uniform vec2 uStep;
    void main(){ vec3 c = vec3(0.0); float w = 0.0; for (int i = -6; i <= 6; i++) { float k = exp(-float(i * i) / 14.0); c += texture2D(uFrom, vUv + uStep * float(i)).rgb * k; w += k; } gl_FragColor = vec4(c / w, 1.0); }`);
  const merge = pass({ uLines: { value: lines.texture }, uGlow: { value: blurA.texture } }, `uniform sampler2D uLines, uGlow;
    void main(){ vec4 l = texture2D(uLines, vUv); gl_FragColor = vec4(l.rgb + texture2D(uGlow, vUv).rgb * 0.95, l.a); }`,
    { transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor });
  const run = (material, target) => { quad.material = material; renderer.setRenderTarget(target); renderer.render(flat, view); };
  return {
    resize(w, h, ratio) {
      // 1배 화면에서는 버퍼를 두 배로 그려 선의 계단을 줄입니다.
      const k = ratio < 1.5 ? 2 : 1, x = Math.round(w * ratio * k), y = Math.round(h * ratio * k);
      shape.setSize(x, y); lines.setSize(x, y);
      blurA.setSize(x >> (k + 1), y >> (k + 1)); blurB.setSize(x >> (k + 1), y >> (k + 1));
      find.uniforms.uPx.value.set(1 / x, 1 / y); find.uniforms.uWide.value = Math.max(1.2, 1.35 * ratio * k * (w < 860 ? 0.85 : 1));
    },
    draw(cast, camera) {
      renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(shape); renderer.clear(); renderer.render(cast, camera);
      run(find, lines);
      blur.uniforms.uFrom.value = lines.texture; blur.uniforms.uStep.value.set(1 / blurA.width, 0); run(blur, blurB);
      blur.uniforms.uFrom.value = blurB.texture; blur.uniforms.uStep.value.set(0, 1 / blurA.height); run(blur, blurA);
      renderer.setRenderTarget(null);
    },
    merge() { run(merge, null); },
  };
}

class Actor {
  constructor(name, scene, clips, scale = 1) {
    this.acts = ACTS[name];
    this.root = scene;
    this.root.scale.setScalar(scale);
    this.mixer = new T.AnimationMixer(scene);
    this.color = raw(LINES[name]); this.line = this.color.clone();
    this.actions = new Map();
    const find = (clip) => T.AnimationClip.findByName(clips, clip);
    // 달리면서 쏘는 동작: 다리는 달리기, 상체는 공격 클립에서 가져옵니다.
    const LEGS = /^(root|hips|\w*leg[lr]|foot|toes|knee|control|heel|IK)/;
    const only = (clip, legs) => { const c = find(clip).clone(); c.tracks = c.tracks.filter((t) => LEGS.test(t.name) === legs); return c; };
    const put = (key, clip) => { if (this.actions.has(key)) return; const a = this.mixer.clipAction(clip); a.play(); a.setEffectiveWeight(0); this.actions.set(key, a); };
    for (const [, clip, , legs] of this.acts) {
      if (legs) { put(`${clip}/상체`, only(clip, false)); put('Running_A/다리', only('Running_A', true)); } else put(clip, find(clip));
    }
    dress(scene, this.line);
  }
  bone(name) { return this.root.getObjectByName(name); }
  // 이어지는 두 동작을 짧게 겹칩니다. 같은 클립이 두 번 나오면 무게가 큰 쪽의 시간을 씁니다.
  pose(s, clock, stride) {
    const weights = new Map();
    let i = this.acts.length - 1;
    while (i > 0 && this.acts[i][0] > s) i--;
    const mixIn = i === 0 ? 1 : ease(this.acts[i][0], this.acts[i][0] + 0.07, s);
    for (const [n, w] of [[i - 1, 1 - mixIn], [i, mixIn]]) {
      if (n < 0 || w <= 0) continue;
      const [, name, time, legs] = this.acts[n], clip = legs ? `${name}/상체` : name;
      const action = this.actions.get(clip), length = action.getClip().duration;
      const t = time === 'loop' ? clock % length
        : time === 'run' ? (((stride % length) + length) % length)
          // 멈춘 순간에도 아주 느리게 움직여서 시간이 늘어진 것처럼 보입니다.
          : clamp(keyed(time, s)[0] + 0.02 * Math.sin(clock * 0.9), 0, length - 0.001);
      const old = weights.get(clip);
      if (!old || w > old.w) weights.set(clip, { w: w + (old?.w ?? 0), t });
      if (legs) weights.set('Running_A/다리', { w, t: ((stride % 0.8) + 0.8) % 0.8 });
    }
    for (const [clip, action] of this.actions) {
      const now = weights.get(clip);
      action.setEffectiveWeight(now ? now.w : 0);
      if (now) action.time = now.t;
    }
    this.mixer.update(0);
  }
}

const random = (() => { let n = 11; return () => { n = (n * 16807) % 2147483647; return n / 2147483647; }; })();

// 점 이펙트. 자리는 버텍스 셰이더가 uAge로 계산하므로 되감아도 같은 모양입니다.
function points(count, vertex, { color = '#ffb13d', color2 = '#ff4a1a', additive = true, size = 1 } = {}) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute('seed', new T.BufferAttribute(Float32Array.from({ length: count * 4 }, random), 4));
  const m = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: additive ? T.AdditiveBlending : 1,
    uniforms: { uAge: { value: 0 }, uTime: { value: 0 }, uPower: { value: 1 }, uScale: { value: 1 }, uSize: { value: size }, uDir: { value: new T.Vector3(0, 0, 1) }, uA: { value: raw(color) }, uB: { value: raw(color2) } },
    vertexShader: `attribute vec4 seed; uniform float uAge, uTime, uScale, uSize, uPower; uniform vec3 uDir; varying float vLife; varying float vSeed;
      void main(){ vec3 p; float life, size; vSeed = seed.w; ${vertex} vLife = life;
        vec4 v = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = size * uSize * uScale / max(-v.z, 0.1); }`,
    fragmentShader: `uniform vec3 uA, uB; uniform float uPower; varying float vLife, vSeed;
      void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.1, d) * vLife * uPower; if (a < 0.01) discard;
        gl_FragColor = vec4(mix(uB, uA, clamp(vLife * 1.2 - d * 0.5, 0.0, 1.0)), a); }`,
  });
  const o = new T.Points(g, m);
  o.frustumCulled = false;
  return o;
}
const BALL = 'vec3 dir = normalize(vec3(seed.x - 0.5, seed.y - 0.5, seed.z - 0.5) + 1e-4);';

function plate(size, uniforms, fragment) {
  const m = new T.Mesh(new T.PlaneGeometry(size, size), new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; ${fragment}`,
  }));
  return m;
}

function label(text, color) {
  const c = document.createElement('canvas').getContext('2d');
  const font = '120px "Do Hyeon", sans-serif';
  c.font = font;
  c.canvas.width = Math.ceil(c.measureText(text).width) + 48; c.canvas.height = 168;
  c.font = font; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.lineWidth = 26; c.strokeStyle = '#201715'; c.strokeText(text, 24, 90);
  c.fillStyle = color; c.fillText(text, 24, 90);
  const map = new T.CanvasTexture(c.canvas);
  const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthTest: false, fog: false }));
  s.userData.ratio = c.canvas.width / c.canvas.height;
  return s;
}

function buildArena(scene) {
  const uniforms = { uGround: { value: new T.Color() }, uSlide: { value: 0 } };
  const ground = new T.Mesh(new T.CircleGeometry(90, 64), new T.MeshLambertMaterial());
  ground.rotation.x = -Math.PI / 2;
  ground.material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt; uniform vec3 uGround; uniform float uSlide;${NOISE}`)
      .replace('#include <color_fragment>', `
        // 가운데는 둥글게 깐 돌바닥, 바깥은 흙길
        float r = length(vAt.xz), a = atan(vAt.x, vAt.z);
        float ring = r / 1.55, row = floor(ring), n = max(6.0, floor(row * 5.0));
        float cell = a / 6.2831853 * n + row * 0.37;
        vec2 e = abs(fract(vec2(ring, cell)) - 0.5);
        float gap = max(smoothstep(0.455, 0.485, e.x), smoothstep(0.5 - 0.05 * n / (6.28 * r), 0.5 - 0.025 * n / (6.28 * r), e.y));
        float stone = 0.82 + 0.3 * hash(vec3(row, mod(floor(cell), n), 1.0));
        vec3 q = vec3(vAt.x, 0.0, vAt.z - uSlide);
        float dirt = 0.72 + 0.4 * noise(q * 0.45) + 0.18 * noise(q * 2.2) - 0.14 * smoothstep(0.62, 0.7, noise(q * vec3(1.6, 1.0, 0.5)));
        float inside = 1.0 - smoothstep(12.2, 12.5, r);
        diffuseColor.rgb = uGround * mix(dirt, stone + 1.1 * gap, inside);`);
  };
  scene.add(ground);

  const rock = new T.MeshLambertMaterial({ flatShading: true });
  const dummy = new T.Object3D();
  // 돌기둥: 경기장 둘레. 카메라가 지나는 앞쪽은 비워 둡니다.
  const pillars = new T.InstancedMesh(new T.CylinderGeometry(0.75, 0.9, 1, 9), rock, 33);
  for (let i = 0; i < 11; i++) {
    const a = 0.95 + (i / 10) * (2 * Math.PI - 1.9), h = [7.5, 3.2, 8.6, 5.4, 2.4, 8, 4.2, 9, 3, 6.6, 7.8][i];
    [[0.5, h, 1], [0.25, 0.5, 1.5], [h, 0.55, 1.35]].forEach(([y, hh, w], k) => {
      dummy.position.set(Math.sin(a) * 15.5, k === 0 ? h / 2 : k === 1 ? 0.25 : h, Math.cos(a) * 15.5);
      dummy.scale.set(w, hh, w); dummy.rotation.set(0, i, 0); dummy.updateMatrix();
      pillars.setMatrixAt(i * 3 + k, dummy.matrix);
    });
  }
  // 먼 산
  const far = new T.InstancedMesh(new T.ConeGeometry(1, 1, 5), new T.MeshLambertMaterial({ flatShading: true }), 26);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * 2 * Math.PI + random() * 0.15, h = 9 + random() * 15;
    dummy.position.set(Math.sin(a) * 62, h / 2 - 1, Math.cos(a) * 62); dummy.scale.set(9 + random() * 7, h, 9 + random() * 7);
    dummy.rotation.set(0, random() * 6, 0); dummy.updateMatrix(); far.setMatrixAt(i, dummy.matrix);
  }
  // 달리는 길가의 돌. 첫 지점에서 뒤로 흘러갑니다.
  const pebbles = new T.InstancedMesh(new T.DodecahedronGeometry(0.5), rock, 60);
  pebbles.frustumCulled = false;
  const spots = Array.from({ length: 60 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (3.4 + random() * 15), z: random() * 30, s: 0.25 + random() ** 3 * 2.2, r: random() * 6 }));
  scene.add(pillars, far, pebbles);

  const sky = new T.Mesh(new T.SphereGeometry(85, 32, 16), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    uniforms: { uLow: { value: new T.Color() }, uHigh: { value: new T.Color() }, uSun: { value: new T.Color() }, uDir: { value: new T.Vector3() } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vDir; uniform vec3 uLow, uHigh, uSun, uDir;
      void main(){ vec3 d = normalize(vDir); vec3 c = mix(uLow, uHigh, smoothstep(0.02, 0.55, d.y));
        // 해는 보스 뒤에 있습니다. 보스의 어깨 너머로 볼 때도 보이게 반대쪽에도 둡니다.
        float a = acos(clamp(dot(vec3(d.xy, -abs(d.z)), normalize(uDir)), -1.0, 1.0));
        c = mix(c, uSun, 0.45 * smoothstep(0.8, 0.2, a)); c = mix(c, uSun, 0.75 * smoothstep(0.236, 0.231, a));
        gl_FragColor = vec4(c, 1.0); }`,
  }));
  scene.add(sky);
  return {
    update({ low, high, ground: base, sun }, slide, camera, sunDir) {
      uniforms.uGround.value.copy(base); uniforms.uSlide.value = slide;
      rock.color.copy(base).lerp(low, 0.25); far.material.color.copy(base).lerp(low, 0.55);
      sky.material.uniforms.uLow.value.copy(low); sky.material.uniforms.uHigh.value.copy(high);
      sky.material.uniforms.uSun.value.copy(sun); sky.material.uniforms.uDir.value.copy(sunDir);
      sky.position.copy(camera.position);
      spots.forEach((p, i) => {
        const z = 13 + ((p.z + slide) % 30);
        dummy.position.set(p.x, 0.1, z); dummy.scale.setScalar(p.s * ease(13, 14.5, z)); dummy.rotation.set(p.r, p.r * 2, 0);
        dummy.updateMatrix(); pebbles.setMatrixAt(i, dummy.matrix);
      });
      pebbles.instanceMatrix.needsUpdate = true;
    },
  };
}

function buildBow(color) {
  const ink = lineMaterial(null, color);
  const bow = new T.Group();
  const curve = new T.CatmullRomCurve3([[0, 0.95, -0.02], [0, 0.82, -0.12], [0, 0.45, 0.14], [0, 0, 0.2], [0, -0.45, 0.14], [0, -0.82, -0.12], [0, -0.95, -0.02]].map((p) => new T.Vector3(...p)));
  const limb = new T.Mesh(new T.TubeGeometry(curve, 40, 0.045, 7), ink);
  const grip = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 0.34, 9), ink);
  grip.position.z = 0.2;
  const strings = [1, -1].map(() => new T.Mesh(new T.CylinderGeometry(0.011, 0.011, 1, 5), ink));
  bow.add(limb, grip, ...strings);
  const up = new T.Vector3(0, 1, 0), tip = new T.Vector3(), mid = new T.Vector3(), d = new T.Vector3();
  bow.nock = new T.Vector3();
  bow.pull = (amount) => {
    mid.set(0, 0, -0.04 - amount * 0.62); bow.nock.copy(mid);
    strings.forEach((m, i) => {
      tip.set(0, i ? -0.95 : 0.95, -0.02); d.copy(tip).sub(mid);
      m.position.copy(mid).addScaledVector(d, 0.5); m.scale.y = d.length(); m.quaternion.setFromUnitVectors(up, d.normalize());
    });
  };
  bow.pull(0);
  return bow;
}

function buildArrow(color) {
  const ink = lineMaterial(null, color);
  const g = new T.Group();
  const shaft = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 1.15, 6), ink);
  const head = new T.Mesh(new T.ConeGeometry(0.07, 0.22, 4), ink);
  shaft.rotation.x = head.rotation.x = Math.PI / 2; shaft.position.z = 0.55; head.position.z = 1.2;
  g.add(shaft, head);
  for (let i = 0; i < 3; i++) {
    const f = new T.Mesh(new T.BoxGeometry(0.012, 0.16, 0.24), ink);
    f.position.set(0, 0, 0.12); f.rotation.z = (i / 3) * Math.PI; g.add(f);
  }
  return g;
}

// 어깨와 팔꿈치만 돌려 손을 목표에 닿게 합니다(CCD).
function reach(chain, hand, target, weight) {
  const j = new T.Vector3(), h = new T.Vector3(), q = new T.Quaternion(), pw = new T.Quaternion(), id = new T.Quaternion();
  for (let n = 0; n < 5; n++) for (const bone of chain) {
    bone.getWorldPosition(j); hand.getWorldPosition(h);
    q.setFromUnitVectors(h.sub(j).normalize(), target.clone().sub(j).normalize());
    q.copy(id.clone().slerp(q, weight));
    bone.parent.getWorldQuaternion(pw);
    bone.quaternion.premultiply(pw.clone().invert().multiply(q).multiply(pw));
    bone.updateWorldMatrix(false, true);
  }
}

/**
 * chapters: 지점마다 { node, side }. side는 PC에서 글이 놓이는 쪽(-1 왼쪽, 1 오른쪽)입니다.
 * tags: 맞을 때 튀어나오는 글자. onFrame({ s, hp, sky })로 화면 글이 장면을 따라오게 합니다.
 */
export async function startBattle({ stage, chapters, tags = [], onFrame }) {
  const loader = new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder);
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  let assets;
  try {
    [assets] = await Promise.all([
      Promise.all(['warrior', 'mage', 'archer', 'boss', 'axe'].map((n) => loader.loadAsync(`assets/models/battle-${n}.glb`))),
      document.fonts.load('100px "Do Hyeon"', tags.join('')).catch(() => {}),
    ]);
  } catch (error) { renderer.dispose(); throw error; }

  const small = Math.min(innerWidth, innerHeight) < 600;
  let ratio = Math.min(devicePixelRatio || 1, small ? 1.6 : 1.75);
  renderer.outputColorSpace = 'srgb-linear';
  renderer.autoClear = false;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');

  // 배경, 캐릭터, 이펙트를 따로 그려서 겹칩니다.
  const scene = new T.Scene(), figures = new T.Scene(), effects = new T.Scene();
  const art = lineArt(renderer);
  scene.fog = new T.Fog('#000000', 18, 70);
  const camera = new T.PerspectiveCamera(40, 1, 0.1, 200);
  const hemi = new T.HemisphereLight('#ffffff', '#555555', 2.6);
  const key = new T.DirectionalLight('#ffffff', 1.4);
  key.position.set(-13, 24, 12);
  scene.add(hemi, key);
  const arena = buildArena(scene);

  const [warriorG, mageG, archerG, bossG, axeG] = assets;
  const cast = {
    warrior: new Actor('warrior', warriorG.scene, [...warriorG.animations, ...bossG.animations]),
    mage: new Actor('mage', mageG.scene, mageG.animations),
    archer: new Actor('archer', archerG.scene, archerG.animations),
  };
  axeG.scene.scale.setScalar(1.35);
  bossG.scene.getObjectByName('handslotr').add(axeG.scene);
  const boss = new Actor('boss', bossG.scene, bossG.animations, 4.3);
  const everyone = { ...cast, boss };
  for (const a of Object.values(everyone)) figures.add(a.root);

  // 이펙트
  const bow = buildBow(cast.archer.line), arrow = buildArrow(cast.archer.line);
  const fireball = new T.Mesh(new T.SphereGeometry(0.42, 32, 24), new T.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `uniform float uTime; varying float vN; varying vec3 vNo, vV; ${NOISE}
      void main(){ vN = noise(position * 5.0 + vec3(0.0, 0.0, uTime * 3.0)); vec3 p = position * (0.85 + 0.45 * vN);
        vec4 v = modelViewMatrix * vec4(p, 1.0); vNo = normalMatrix * normal; vV = -v.xyz; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `varying float vN; varying vec3 vNo, vV; void main(){ float f = max(dot(normalize(vNo), normalize(vV)), 0.0);
        vec3 c = mix(vec3(0.10, 0.36, 0.95), vec3(0.38, 0.78, 1.0), smoothstep(0.25, 0.65, vN)); gl_FragColor = vec4(mix(c, vec3(0.93, 0.98, 1.0), f * f * 0.75), 1.0); }`,
  }));
  const trail = (count, opt) => points(count, `${BALL}
    life = fract(seed.w - uTime * (0.9 + seed.x)); float k = 1.0 - life;
    p = -uDir * k * 3.6 + dir * (0.18 + 0.55 * k) * uSize * 0.8; size = (0.25 + 0.75 * life) * 0.46; life *= life * 0.6;`, opt);
  const fireTrail = trail(small ? 90 : 180, { color: '#9fd8ff', color2: '#2f7cf0', size: 1 });
  const arrowTrail = trail(70, { color: '#d3ffe4', color2: '#22b866', size: 0.42 });
  const halo = plate(3.4, { uPower: { value: 1 } }, 'uniform float uPower; void main(){ float d = length(vUv); float a = pow(max(0.0, 1.0 - d), 2.2) * uPower; gl_FragColor = vec4(0.22, 0.55, 1.0, a * 0.8); }');
  const circle = plate(5.4, { uTime: { value: 0 }, uPower: { value: 0 } }, `uniform float uTime, uPower;
    float line(float d, float r, float w){ return smoothstep(w, 0.0, abs(d - r)); }
    void main(){ float d = length(vUv), a = atan(vUv.y, vUv.x); float t = a + uTime * 0.6, u = a - uTime * 0.4;
      float v = line(d, 0.94, 0.015) + line(d, 0.80, 0.01) + line(d, 0.42, 0.012);
      v += step(0.82, d) * step(d, 0.92) * step(0.45, fract(t * 24.0 / 6.2831853)) * 0.8;
      for (int i = 0; i < 2; i++) { float k = 6.2831853 / 3.0, b = mod(u + float(i) * k * 0.5, k) - k * 0.5; v += line(cos(b) * d, 0.40, 0.012) * step(d, 0.81); }
      gl_FragColor = vec4(0.42, 0.74, 1.0, clamp(v, 0.0, 1.0) * uPower * smoothstep(1.0 - uPower * 1.05, 1.0 - uPower * 1.05 + 0.1, 1.0 - d + 0.1)); }`);
  circle.rotation.x = -Math.PI / 2; circle.position.y = 0.04;
  const ring = plate(24, { uAge: { value: 0 } }, `uniform float uAge; void main(){ float d = length(vUv), r = 0.12 + 0.85 * uAge;
      float a = smoothstep(0.14, 0.0, abs(d - r)) * (1.0 - uAge); gl_FragColor = vec4(1.0, 0.35, 0.22, a); }`);
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06;
  const slash = plate(5.2, { uAge: { value: 0 } }, `uniform float uAge; void main(){ float d = length(vUv), a = atan(vUv.x, vUv.y) + 1.1;
      float head = mix(-0.3, 2.9, uAge), tail = head - 2.0; float s = clamp((a - tail) / 2.0, 0.0, 1.0) * step(a, head) * step(tail, a); s *= 1.0 - smoothstep(0.82, 1.0, s);
      float w = smoothstep(0.98, 0.93, d) * smoothstep(0.93 - 0.30 * s, 0.97, d);
      float fade = smoothstep(0.0, 0.12, uAge) * smoothstep(1.0, 0.7, uAge); gl_FragColor = vec4(mix(vec3(1.0, 0.58, 0.10), vec3(1.0, 0.96, 0.78), s * s), w * s * fade * 1.4); }`);
  const burst = () => points(small ? 90 : 160, `${BALL} float k = 1.0 - pow(1.0 - uAge, 2.5);
    p = dir * (1.2 + 5.5 * seed.w) * k; p.y -= uAge * uAge * 3.0; life = 1.0 - uAge; size = (0.25 + seed.x * 0.75) * (1.0 - uAge * 0.6);`, { size: 1 });
  const bursts = HITS.map(burst);
  [['#c9e8ff', '#3b8cf5'], ['#d3ffe4', '#22b866'], ['#fff0c0', '#ff9a1f']].forEach(([a, b], i) => { bursts[i].material.uniforms.uA.value.copy(raw(a)); bursts[i].material.uniforms.uB.value.copy(raw(b)); });
  const embers = points(small ? 90 : 200, `float t = fract(seed.w + uTime * (0.03 + 0.05 * seed.y));
    p = vec3((seed.x - 0.5) * 44.0 + sin(uTime * 0.7 + seed.y * 20.0) * 0.7, t * 13.0, (seed.z - 0.5) * 46.0 + 4.0); life = sin(t * 3.14159) * 0.9; size = 0.10 + 0.14 * seed.y;`, { color: '#ffe9a8', color2: '#ff7a2a' });
  const dust = Object.fromEntries(Object.keys(cast).map((n) => [n, points(26, `float t = fract(seed.w + uAge);
    p = -uDir * (0.2 + t * 2.6) + vec3((seed.x - 0.5) * (0.5 + t), 0.08 + t * (0.25 + 0.6 * seed.y), (seed.z - 0.5) * 0.4); life = (1.0 - t) * 0.5; size = 0.35 + t * 1.1;`, { additive: false, size: 1 })]));
  figures.add(bow, arrow);
  scene.add(circle, ring);
  effects.add(fireball, fireTrail, arrowTrail, halo, slash, embers, ...bursts, ...Object.values(dust));
  const particles = [fireTrail, arrowTrail, embers, ...bursts, ...Object.values(dust)];
  const labels = tags.slice(0, HITS.length).map((t, i) => { const l = label(t, LINES[['mage', 'archer', 'warrior'][i]]); effects.add(l); return l; });

  // 스크롤 위치 → s. 글이 화면에 자리 잡은 동안 s는 정수로 머뭅니다.
  let width = 0, height = 0, holds = [];
  function layout() {
    width = stage.clientWidth; height = stage.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    art.resize(width, height, ratio);
    holds = chapters.map(({ node }) => {
      const panel = node.querySelector('.panel');
      node.classList.remove('flow');
      if (panel.offsetHeight > height * (width < 860 ? 0.56 : 0.98) - 84) node.classList.add('flow');
      const r = node.getBoundingClientRect(), top = r.top + scrollY;
      if (!node.classList.contains('flow')) return [top, top + r.height - height];
      const p = panel.getBoundingClientRect(), y = p.top + scrollY;
      const from = y - height * 0.55;
      return [from, Math.max(from + 1, y + p.height - height * 0.6)];
    });
  }
  function progress() {
    const y = scrollY;
    for (let i = 0; i < holds.length; i++) {
      if (y < holds[i][0]) return i === 0 ? 0 : i - 1 + clamp((y - holds[i - 1][1]) / (holds[i][0] - holds[i - 1][1]));
      if (y <= holds[i][1]) return i;
    }
    return holds.length - 1;
  }

  const moods = MOODS.map((m) => m.map(raw));
  const mood = { low: new T.Color(), high: new T.Color(), ground: new T.Color(), sun: new T.Color() };
  const v = Object.fromEntries(['from', 'to', 'tip', 'chest', 'hand', 'dir', 'q', 'sun', 'pos', 'look'].map((n) => [n, new T.Vector3()]));
  v.white = raw('#ffffff');
  const quat = new T.Quaternion(), aim = new T.Object3D();
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let slide = 0, stride = 0, clock = 0;

  function flight(s, release, hold, hit, at) {
    if (s < release || s > hit) return -1;
    return s < hold ? lerp(0, at, (s - release) / (hold - release)) : lerp(at, 1, (s - hold) / (hit - hold));
  }

  function render(s, dt) {
    clock += dt;
    const running = 1 - ease(0, 0.08, s);
    slide += running * dt * 6.5; stride += running * dt;

    // 분위기: 다음 지점으로 가는 길의 가운데에서 바뀝니다.
    const i = Math.min(Math.floor(s), moods.length - 1), n = Math.min(i + 1, moods.length - 1), k = ease(0.2, 0.75, s - i);
    ['low', 'high', 'ground', 'sun'].forEach((name, c) => mood[name].copy(moods[i][c]).lerp(moods[n][c], k));
    scene.fog.color.copy(mood.low);

    // 카메라: 보스를 중심으로 돌면서 다음 지점으로 갑니다.
    const e = ease(0, 1, s - i);
    const a = SHOTS[i](spot), b = SHOTS[n](spot);
    const polar = (p) => [Math.atan2(p[0], p[2]), Math.hypot(p[0], p[2]), p[1]];
    const pa = polar(a.p), pb = polar(b.p), m = pa.map((x, c) => lerp(x, pb[c], e));
    m[2] += Math.sin(Math.PI * e) * 1.3;
    v.pos.set(Math.sin(m[0]) * m[1], m[2], Math.cos(m[0]) * m[1]);
    v.look.set(...a.t.map((x, c) => lerp(x, b.t[c], e)));
    const blow = HITS.reduce((sum, h) => sum + (s > h ? Math.max(0, 1 - (s - h) / 0.14) : 0), 0) + (s > 3.3 ? Math.max(0, 1 - (s - 3.3) / 0.16) : 0);
    v.pos.x += Math.sin(clock * 61) * blow * 0.05; v.pos.y += Math.sin(clock * 73) * blow * 0.05;
    pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-5 * dt)); pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-5 * dt));
    camera.position.copy(v.pos);
    camera.lookAt(v.look);
    camera.translateX(pointer.x * 0.35); camera.translateY(-pointer.y * 0.18);
    camera.lookAt(v.look);
    const tall = width < 860, narrow = tall ? clamp((1 - width / height) / 0.45) : 0;
    camera.fov = lerp(a.fov, b.fov, e) * lerp(1, lerp(a.tall[0], b.tall[0], e), narrow);
    // 글이 없는 쪽 가운데로 장면을 옮깁니다. 좁은 화면에서는 위쪽으로 옮깁니다.
    const side = lerp(chapters[i].side ?? 0, (chapters[n] ?? chapters[i]).side ?? 0, e);
    const flip = lerp(i === 0 ? -1 : 1, n === 0 ? -1 : 1, e);
    camera.setViewOffset(width, height, tall ? -narrow * lerp(a.tall[1], b.tall[1], e) * width : side * width * 0.19, tall ? flip * height * 0.2 : 0, width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    // 캐릭터
    for (const [name, actor] of Object.entries(cast)) {
      const p = spot(name, s);
      actor.root.position.copy(p.o);
      // 마지막에는 셋 다 뛰어오르고, 전사는 자기 차례에도 높이 뜹니다.
      actor.root.position.y = name === 'warrior'
        ? 1.5 * Math.max(ease(2.74, 2.98, s) * (1 - ease(3.02, 3.1, s)), ease(5.74, 6, s))
        : 0.7 * ease(5.7, 6, s);
      actor.root.rotation.y = p.a + Math.PI;
      const gone = PATHS[name][0][1] - p.d;
      actor.pose(s, clock + name.length, stride + gone * 0.17 + name.length * 0.21 + (s >= 1 ? 0.012 * Math.sin(clock) : 0));
      const d = dust[name].material.uniforms, clip = actor.acts.findLast(([from]) => from <= s);
      const moving = clip[2] === 'run' ? 1 : 0;
      dust[name].visible = moving > 0;
      dust[name].position.copy(p.o); d.uDir.value.copy(p.f); d.uAge.value = stride * 1.3 + gone * 0.3; d.uPower.value = 0.55;
      d.uA.value.copy(actor.color); d.uB.value.copy(actor.color); d.uPower.value = 0.3;
    }
    boss.root.rotation.y = 0.08 * Math.sin(clock * 0.4) + ease(2.2, 2.8, s) * -0.12;
    boss.pose(s, clock, 0);
    const flash = HITS.reduce((f, h) => Math.max(f, s >= h ? 1 - (s - h) / 0.09 : 0), 0);
    boss.line.copy(boss.color).lerp(v.white, clamp(flash));
    for (const actor of Object.values(everyone)) actor.root.updateMatrixWorld(true);

    boss.bone('chest').getWorldPosition(v.chest); v.chest.y += 0.6; v.chest.z += 1.1;

    // 마법사: 마법진과 화염구
    mageG.scene.getObjectByName('2H_Staff').getWorldPosition(v.tip);
    v.dir.copy(v.chest).sub(v.tip).normalize();
    v.tip.addScaledVector(v.dir, 1.15);
    const fly = Math.max(flight(s, 0.86, 1, 1.15, 0.2), flight(s, 5.86, 6, 6.2, 0.3));
    const grow = Math.max(ease(0.66, 0.9, s) * (s < 1.15 ? 1 : 0), ease(5.66, 5.9, s));
    fireball.visible = fireTrail.visible = halo.visible = grow > 0;
    if (grow > 0) {
      const f = Math.max(fly, 0);
      fireball.position.copy(v.tip).lerp(v.chest, f); fireball.position.y += Math.sin(f * Math.PI) * 0.8;
      fireball.scale.setScalar(grow * (1 + f * 0.7)); fireball.lookAt(v.chest);
      fireball.material.uniforms.uTime.value = clock;
      halo.position.copy(fireball.position); halo.quaternion.copy(camera.quaternion); halo.scale.setScalar(grow * (1 + 0.06 * Math.sin(clock * 9)));
      fireTrail.position.copy(fireball.position); fireTrail.material.uniforms.uDir.value.copy(v.dir); fireTrail.material.uniforms.uPower.value = grow * (0.25 + 0.75 * ease(0, 0.12, f));
    }
    circle.visible = s > 0.5 && s < 1.35;
    circle.position.x = cast.mage.root.position.x; circle.position.z = cast.mage.root.position.z;
    circle.material.uniforms.uTime.value = clock; circle.material.uniforms.uPower.value = ease(0.6, 0.85, s) * (1 - ease(1.15, 1.35, s));

    // 궁수: 활은 오른손에, 왼손은 시위에 닿게 합니다.
    const shot = s < 4 ? [1.6, 1.72, 1.955, 2, 2.12, 2.35] : [5.62, 5.8, 5.955, 6, 6.2, 6.5];
    const aiming = ease(shot[0], shot[1], s) * (1 - ease(shot[4] + 0.06, shot[5], s));
    const drawn = ease(shot[1] - 0.02, shot[2] - 0.03, s) * (s < shot[2] ? 1 : 1 - ease(shot[2], shot[2] + 0.015, s));
    const grip = cast.archer.bone('handslotr');
    grip.getWorldPosition(v.hand); grip.getWorldQuaternion(quat);
    aim.position.copy(v.hand); aim.lookAt(v.chest); aim.rotateZ(-0.22);
    bow.quaternion.copy(quat).slerp(aim.quaternion, aiming);
    bow.position.copy(v.hand).addScaledVector(v.dir.set(0, 0, 1).applyQuaternion(bow.quaternion), -0.18);
    const quiver = drawn * 1 + (s >= shot[2] ? 0.035 * Math.sin(clock * 30) * (1 - ease(shot[2], shot[4], s)) : 0);
    bow.pull(quiver); bow.updateMatrixWorld(true);
    v.from.copy(bow.nock).applyMatrix4(bow.matrixWorld);
    if (aiming > 0) reach([cast.archer.bone('lowerarml'), cast.archer.bone('upperarml')], cast.archer.bone('handslotl'), v.from, aiming * (s < shot[2] ? 1 : 0.55));
    const loosed = flight(s, shot[2], shot[3], shot[4], s < 4 ? 0.2 : 0.45);
    arrow.visible = (aiming > 0.6 && s < shot[2]) || loosed >= 0;
    arrowTrail.visible = loosed > 0.01;
    arrow.position.copy(v.from).lerp(v.chest, Math.max(loosed, 0));
    arrow.lookAt(v.chest); arrow.rotateZ(clock * (loosed > 0 ? 5 : 0));
    arrowTrail.position.copy(arrow.position); arrowTrail.material.uniforms.uDir.value.copy(v.chest).sub(v.from).normalize();
    arrowTrail.material.uniforms.uPower.value = 0.9;

    // 전사: 검격
    const cut = s < 4 ? (s - 2.9) / 0.27 : (s - 5.88) / 0.27;
    slash.visible = cut > 0 && cut < 1;
    if (slash.visible) {
      const w = spot('warrior', s);
      cast.warrior.bone('chest').getWorldPosition(slash.position); slash.position.addScaledVector(w.f, 0.7);
      slash.rotation.set(0, w.a + Math.PI / 2, s < 4 ? 0 : 0.9, 'YXZ');
      slash.material.uniforms.uAge.value = cut;
    }
    // 보스의 도끼가 땅을 칠 때 충격파
    const quake = (s - 3.3) / 0.3;
    ring.visible = quake > 0 && quake < 1; ring.position.z = 3.6; ring.material.uniforms.uAge.value = clamp(quake);

    bursts.forEach((o, h) => {
      const age = (s - HITS[h]) / 0.34;
      o.visible = age > 0 && age < 1;
      o.position.copy(v.chest); if (h === 2) o.position.set(-0.3, 2.6, 2.6);
      o.material.uniforms.uAge.value = clamp(age);
      const l = labels[h];
      if (!l) return;
      l.visible = o.visible;
      l.position.set((h % 2 ? -1 : 1) * 1.6, 5.6 + age * 3.2, 3);
      const size = 1.9 * ease(0, 0.12, age); l.scale.set(size * l.userData.ratio, size, 1); l.material.opacity = 1 - ease(0.65, 1, age);
    });
    embers.material.uniforms.uPower.value = 0.8;
    const px = height * ratio / (2 * Math.tan(camera.fov * Math.PI / 360));
    for (const o of particles) { o.material.uniforms.uTime.value = clock; o.material.uniforms.uScale.value = px; }

    v.sun.set(-0.18, 0.17, -1);
    arena.update(mood, slide, camera, v.sun);
    art.draw(figures, camera);
    renderer.clear(); renderer.render(scene, camera);
    art.merge();
    renderer.render(effects, camera);
    onFrame?.({ s, hp: keyed(HP, s)[0], sky: mood.high });
  }

  const life = new AbortController();
  const { signal } = life;
  addEventListener('pointermove', (ev) => {
    if (ev.pointerType === 'touch') return;
    pointer.tx = (ev.clientX / innerWidth) * 2 - 1; pointer.ty = (ev.clientY / innerHeight) * 2 - 1;
  }, { signal, passive: true });

  let raf = 0, last = 0, shown = null, slow = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const gap = now - last, dt = Math.min(gap / 1000, 0.05);
    last = now;
    // 느린 기기에서는 해상도를 낮춥니다.
    slow = gap > 30 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 40 && ratio > 0.8) { ratio = Math.max(0.8, ratio * 0.78); slow = 0; layout(); }
    const target = progress();
    shown = shown === null ? target : shown + (target - shown) * (1 - Math.exp(-7 * dt));
    if (Math.abs(target - shown) < 0.0004) shown = target;
    if (height) render(shown, dt);
  }
  const watchSize = new ResizeObserver(() => layout());
  // 화면 밖이거나 다른 탭을 볼 때는 그리지 않습니다.
  const watchView = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(raf);
    if (entry.isIntersecting) raf = requestAnimationFrame((now) => { last = now; frame(now); });
  });

  function stop() {
    life.abort(); cancelAnimationFrame(raf); watchSize.disconnect(); watchView.disconnect();
    for (const { node } of chapters) node.classList.remove('flow');
    canvas.remove(); renderer.dispose(); renderer.forceContextLoss();
  }

  stage.append(canvas);
  layout();
  render(progress(), 0);
  watchSize.observe(stage);
  for (const { node } of chapters) watchSize.observe(node.querySelector('.panel'));
  watchView.observe(stage);
  return {
    stop, canvas,
    // 점검용: 그리기를 멈추고 원하는 s만 그립니다.
    seek(s, seconds = 0) { cancelAnimationFrame(raf); watchView.disconnect(); clock = seconds; render(s, 0.016); },
  };
}
