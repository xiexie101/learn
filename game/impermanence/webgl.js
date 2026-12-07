// WebGL Shaders for Impermanence:
// 1. createEndingGlow: Flowing domain-warped fBm warm/cool background for the victory state.
// 2. createTrophy: Raymarched SDF + convex polyhedron total-internal-reflection crystal trophy (S / A / B / C).

const QUAD_VERT = `
attribute vec2 corner;
void main() {
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

const ENDING_FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 size;
uniform vec2 focus;
uniform float time;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(cell), hash(cell + vec2(1.0, 0.0)), u.x),
    mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float layers(vec2 p) {
  float sum = 0.0;
  float weight = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += weight * noise(p);
    p = p * 2.03 + vec2(17.3, 9.1);
    weight *= 0.5;
  }
  return sum;
}

void main() {
  vec2 p = gl_FragCoord.xy / size.y;
  float t = time * 0.035;
  vec2 bend = vec2(layers(p * 1.3 + vec2(0.0, t)), layers(p * 1.3 + vec2(5.2, -t * 0.8)));
  float warm = smoothstep(0.38, 0.86, layers(p * 1.1 + 1.6 * bend + vec2(t * 0.6, 0.0)));
  float cool = smoothstep(0.34, 0.82, layers(p * 0.9 - bend + vec2(3.7, t * 0.5)));
  vec3 color = vec3(0.91, 0.27, 0.15) * warm * 0.15 + vec3(0.35, 0.45, 0.62) * cool * 0.07;
  vec2 uv = gl_FragCoord.xy / size - focus;
  color *= 1.0 - 0.6 * exp(-dot(uv * vec2(2.0, 3.4), uv * vec2(2.0, 3.4)) * 4.0);
  color += (hash(gl_FragCoord.xy + fract(time)) - 0.5) / 160.0;
  gl_FragColor = vec4(max(color, 0.0), 1.0);
}`;

export function createEndingGlow(container, reducedMotion, focus = { x: 0.5, y: 0.5 }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'game-ending';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', {
    antialias: false,
    depth: false,
    stencil: false,
    alpha: false,
    powerPreference: 'low-power',
  });
  if (!gl) return { place() {}, stop() {} };

  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };

  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, QUAD_VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, ENDING_FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return { place() {}, stop() {} };

  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'corner');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const uSize = gl.getUniformLocation(prog, 'size');
  const uTime = gl.getUniformLocation(prog, 'time');
  const uFocus = gl.getUniformLocation(prog, 'focus');
  gl.uniform2f(uFocus, focus.x, 1 - focus.y);

  const resize = () => {
    canvas.width = Math.max(2, Math.ceil(window.innerWidth / 3));
    canvas.height = Math.max(2, Math.ceil(window.innerHeight / 3));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uSize, canvas.width, canvas.height);
  };

  const startMs = performance.now();
  const phase = Math.random() * 600;
  const draw = () => {
    gl.uniform1f(uTime, phase + (performance.now() - startMs) / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  let raf = 0;
  let tickToggle = false;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    tickToggle = !tickToggle;
    if (tickToggle) draw();
  };
  const onResize = () => { resize(); draw(); };

  resize();
  draw();
  container.append(canvas);
  window.addEventListener('resize', onResize);
  requestAnimationFrame(() => { canvas.dataset.on = 'true'; });
  if (!reducedMotion) raf = requestAnimationFrame(loop);

  return {
    place(pt) {
      gl.uniform2f(uFocus, pt.x, 1 - pt.y);
      draw();
    },
    stop() {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      canvas.dataset.on = 'false';
      window.setTimeout(() => {
        canvas.remove();
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      }, 700);
    },
  };
}

// ==================== 3D Raymarched Crystal Trophy ====================

const GRADE_THRESHOLDS = [
  ['S', 31000],
  ['A', 28000],
  ['B', 21000],
  ['C', 0],
];

export function computeTrophyGrade(score, misses) {
  const raw = (GRADE_THRESHOLDS.find(([, min]) => score >= min) ?? GRADE_THRESHOLDS[3])[0];
  if (raw === 'S') return misses > 1 ? 'A' : 'S';
  const idx = (g) => GRADE_THRESHOLDS.findIndex(([x]) => x === g);
  return misses === 0 && idx(raw) > idx('A') ? 'A' : raw;
}

const PHI = (1 + Math.sqrt(5)) / 2;

function signPermutations(v) {
  const out = [];
  for (let mask = 0; mask < 8; mask++) {
    const p = v.map((val, i) => (mask & (1 << i) ? -val : val));
    if (v.some((val, i) => val === 0 && (mask & (1 << i)))) continue;
    const len = Math.hypot(...p);
    out.push(p.map((x) => x / len));
  }
  return out;
}

const cyclic = (v) => [v, [v[2], v[0], v[1]], [v[1], v[2], v[0]]];
const CUBE_FACES = cyclic([1, 0, 0]).flatMap(signPermutations);
const OCTA_FACES = signPermutations([1, 0.76, 1]);
const ICOSA_FACES = cyclic([0, 1, PHI]).flatMap(signPermutations);

const TROPHY_MATERIALS = {
  S: {
    faces: [...signPermutations([1, 1, 1]), ...cyclic([0, 1 / PHI, PHI]).flatMap(signPermutations)],
    upright: false,
    inradius: 1.03,
    bevel: 0.05,
    letterSize: 0.8,
    letterDepth: 0.15,
    ior: 1.5,
    spread: 0.036,
    letterIor: 1.16,
    absorb: [0.02, 0.05, 0.1],
    key: [1.7, 1.66, 1.6],
    warm: [1.5, 0.62, 0.16],
    cool: [0.5, 0.75, 1.3],
    iris: 0.75,
    blur: 0,
    metal: [1, 0.74, 0.3],
    ember: [0.05, 0.02, 0],
    glow: [0.05, 0.03, 0.01],
    rim: [0.5, 0.46, 0.4],
    halo: [0.008, 0.005, 0.002],
  },
  A: {
    faces: ICOSA_FACES,
    upright: false,
    inradius: 1.03,
    bevel: 0.06,
    letterSize: 0.8,
    letterDepth: 0.15,
    ior: 1.45,
    spread: 0.02,
    letterIor: 1.14,
    absorb: [0.12, 1, 2],
    key: [1.5, 1.2, 1],
    warm: [1.6, 0.4, 0.1],
    cool: [0.9, 0.3, 0.2],
    iris: 0,
    blur: 0.16,
    metal: [1, 0.78, 0.4],
    ember: [0.2, 0.06, 0],
    glow: [0.6, 0.12, 0.02],
    rim: [0.8, 0.32, 0.16],
    halo: [0.012, 0.003, 0.001],
  },
  B: {
    faces: OCTA_FACES,
    upright: true,
    inradius: 0.72,
    bevel: 0.05,
    letterSize: 0.66,
    letterDepth: 0.13,
    ior: 1.5,
    spread: 0.025,
    letterIor: 1.06,
    absorb: [0.5, 0.36, 0.24],
    key: [1.3, 1.36, 1.5],
    warm: [0.3, 0.36, 0.5],
    cool: [0.4, 0.62, 1.1],
    iris: 0.12,
    blur: 0.02,
    metal: [0.86, 0.89, 0.95],
    ember: [0, 0, 0],
    glow: [0.01, 0.02, 0.04],
    rim: [0.3, 0.36, 0.46],
    halo: [0.002, 0.003, 0.006],
  },
  C: {
    faces: CUBE_FACES,
    upright: false,
    inradius: 0.76,
    bevel: 0.045,
    letterSize: 0.62,
    letterDepth: 0.12,
    ior: 1.5,
    spread: 0.01,
    letterIor: 1.2,
    absorb: [1.5, 1.6, 1.7],
    key: [0.6, 0.6, 0.62],
    warm: [0.5, 0.12, 0.06],
    cool: [0.2, 0.22, 0.28],
    iris: 0,
    blur: 0.1,
    metal: [0.5, 0.08, 0.05],
    ember: [1.3, 0.1, 0.05],
    glow: [0.02, 0.004, 0.002],
    rim: [0.12, 0.11, 0.11],
    halo: [0.007, 0.001, 6e-4],
  },
};

const SDF_SIZE = 256;
const SDF_HI = SDF_SIZE * 2;
const GLYPH_FIT = 300;
const INF = 1e20;

// 1D Euclidean distance transform (Felzenszwalb & Huttenlocher)
function edt1d(f, offset, stride, n, fCopy, v, z) {
  v[0] = 0;
  z[0] = -INF;
  z[1] = INF;
  fCopy[0] = f[offset];
  for (let q = 1, k = 0, s = 0; q < n; q++) {
    fCopy[q] = f[offset + q * stride];
    const q2 = q * q;
    do {
      const r = v[k];
      s = (fCopy[q] - fCopy[r] + q2 - r * r) / (q - r) / 2;
    } while (s <= z[k] && --k > -1);
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = INF;
  }
  for (let q = 0, k = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    const r = v[k];
    f[offset + q * stride] = fCopy[r] + (q - r) * (q - r);
  }
}

function buildGlyphSdfTexture(letter) {
  const c = document.createElement('canvas');
  c.width = c.height = SDF_HI;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  const fontFamily = getComputedStyle(document.body).fontFamily || 'sans-serif';
  const measure = (px) => {
    ctx.font = `600 ${px}px ${fontFamily}`;
    return ctx.measureText(letter);
  };
  let m = measure(200);
  m = measure(200 * (GLYPH_FIT / Math.max(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, m.actualBoundingBoxLeft + m.actualBoundingBoxRight)));
  ctx.fillStyle = '#fff';
  ctx.fillText(
    letter,
    SDF_HI / 2 - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2,
    SDF_HI / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2
  );

  const rgba = ctx.getImageData(0, 0, SDF_HI, SDF_HI).data;
  const outDist = new Float64Array(SDF_HI * SDF_HI);
  const inDist = new Float64Array(SDF_HI * SDF_HI);
  for (let i = 0; i < SDF_HI * SDF_HI; i++) {
    const a = rgba[i * 4 + 3] / 255;
    outDist[i] = a === 1 ? 0 : a === 0 ? INF : Math.max(0, 0.5 - a) ** 2;
    inDist[i] = a === 1 ? INF : a === 0 ? 0 : Math.max(0, a - 0.5) ** 2;
  }

  const fCopy = new Float64Array(SDF_HI);
  const v = new Uint16Array(SDF_HI);
  const z = new Float64Array(SDF_HI + 1);
  for (const buf of [outDist, inDist]) {
    for (let x = 0; x < SDF_HI; x++) edt1d(buf, x, SDF_HI, SDF_HI, fCopy, v, z);
    for (let y = 0; y < SDF_HI; y++) edt1d(buf, y * SDF_HI, 1, SDF_HI, fCopy, v, z);
  }

  let field = new Float64Array(SDF_SIZE * SDF_SIZE);
  for (let y = 0; y < SDF_SIZE; y++) {
    for (let x = 0; x < SDF_SIZE; x++) {
      let sum = 0;
      for (const idx of [
        y * 2 * SDF_HI + x * 2,
        y * 2 * SDF_HI + x * 2 + 1,
        (y * 2 + 1) * SDF_HI + x * 2,
        (y * 2 + 1) * SDF_HI + x * 2 + 1,
      ]) {
        sum += Math.sqrt(outDist[idx]) - Math.sqrt(inDist[idx]);
      }
      field[y * SDF_SIZE + x] = sum / 4;
    }
  }

  // Two-pass 3x3 binomial smooth
  for (let pass = 0; pass < 2; pass++) {
    const next = new Float64Array(SDF_SIZE * SDF_SIZE);
    for (let y = 0; y < SDF_SIZE; y++) {
      for (let x = 0; x < SDF_SIZE; x++) {
        let acc = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const sy = Math.min(255, Math.max(0, y + dy));
            const sx = Math.min(255, Math.max(0, x + dx));
            acc += field[sy * SDF_SIZE + sx] * (dx ? 1 : 2) * (dy ? 1 : 2);
          }
        }
        next[y * SDF_SIZE + x] = acc / 16;
      }
    }
    field = next;
  }

  const encoded = new Uint8Array(SDF_SIZE * SDF_SIZE * 2);
  for (let i = 0; i < SDF_SIZE * SDF_SIZE; i++) {
    const val = Math.max(0, Math.min(65535, Math.round(65535 * (0.5 - field[i] / 128))));
    encoded[i * 2] = val >> 8;
    encoded[i * 2 + 1] = val & 255;
  }
  return encoded;
}

const TROPHY_FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 size;
uniform float zoom;
uniform float shown;
uniform float lift;

uniform vec3 planes[20];
uniform int faces;
uniform float inradius;
uniform float bevelWidth;

uniform mat3 letter;
uniform float letterSize;
uniform float letterDepth;
uniform sampler2D glyph;

uniform float ior;
uniform float spread;
uniform float letterIor;
uniform vec3 absorb;
uniform vec3 key;
uniform vec3 warm;
uniform vec3 cool;
uniform float iris;
uniform float blur;
uniform vec3 metal;
uniform vec3 ember;
uniform vec3 glow;
uniform vec3 rim;
uniform vec3 halo;

float lamp(vec3 d, vec3 at, float cut, float soft) {
  return smoothstep(cut - soft, cut + soft, dot(d, normalize(at)));
}

vec3 env(vec3 d, float rough) {
  float s = 0.03 + rough;
  vec3 c = vec3(0.016, 0.016, 0.02) * (1.0 + d.y);
  c += key * lamp(d, vec3(-0.55, 0.62, 0.56), 0.8, s);
  c += key * 0.5 * lamp(d, vec3(0.78, 0.2, 0.6), 0.94, s);
  c += key * 0.9 * lamp(d, vec3(-0.62, 0.42, -0.66), 0.74, s);
  c += warm * lamp(d, vec3(0.5, -0.56, -0.66), 0.62, s + 0.1);
  c += cool * lamp(d, vec3(0.6, 0.62, -0.5), 0.8, s + 0.04);
  vec3 at = normalize(vec3(0.34, 0.0, -0.94));
  float across = abs(dot(d, normalize(cross(at, vec3(0.0, 1.0, 0.0)))));
  c += key * 1.2 * (1.0 - smoothstep(0.07 - s * 0.5, 0.07 + s * 0.5, across)) * smoothstep(0.35, 0.6, dot(d, at));
  c += warm * 0.4 * lamp(d, vec3(0.0, -1.0, 0.1), 0.72, s + 0.12);
  vec3 bands = vec3(0.6, 0.45, 0.42) + vec3(0.4, 0.35, 0.4) * cos(6.2832 * (dot(d, normalize(vec3(0.5, 0.8, -0.3))) * 1.6 + vec3(0.0, 0.15, 0.38)));
  c += iris * bands * lamp(d, vec3(-0.1, -0.15, -1.0), 0.3, 0.3);
  return c;
}

bool enter(vec3 o, vec3 d, out float tin, out vec3 n, out float tout) {
  tin = -1e9;
  tout = 1e9;
  n = vec3(0.0, 0.0, 1.0);
  for (int i = 0; i < 20; i++) {
    if (i >= faces) break;
    float along = dot(d, planes[i]);
    float t = (inradius - dot(o, planes[i])) / along;
    if (along < 0.0) {
      if (t > tin) { tin = t; n = planes[i]; }
    } else if (along > 0.0) {
      tout = min(tout, t);
    }
  }
  return tin < tout && tout > 0.0;
}

float leave(vec3 o, vec3 d, out vec3 n) {
  float tout = 1e9;
  n = vec3(0.0, 0.0, 1.0);
  for (int i = 0; i < 20; i++) {
    if (i >= faces) break;
    float along = dot(d, planes[i]);
    if (along > 1e-5) {
      float t = (inradius - dot(o, planes[i])) / along;
      if (t < tout) { tout = t; n = planes[i]; }
    }
  }
  return tout;
}

vec3 ground(vec3 q, vec3 n, out float edge) {
  float least = 1e9;
  vec3 next = n;
  for (int i = 0; i < 20; i++) {
    if (i >= faces) break;
    float gap = inradius - dot(q, planes[i]);
    if (dot(planes[i], n) < 0.999 && gap < least) {
      least = gap;
      next = planes[i];
    }
  }
  float lean = dot(n, next);
  edge = least / sqrt(max(1.0 - lean * lean, 1e-4));
  float k = smoothstep(bevelWidth, 0.0, edge);
  return normalize(n + (next - n) * 0.5 * k);
}

float outline(vec2 xy) {
  vec2 uv = vec2(xy.x, -xy.y) / letterSize * 0.5 + 0.5;
  vec2 kept = clamp(uv, 0.0, 1.0);
  vec4 cell = texture2D(glyph, kept);
  float level = (cell.r * 65280.0 + cell.a * 255.0) / 65535.0;
  return ((0.5 - level) * 0.5 + length(uv - kept) * 2.0) * letterSize;
}

float solid(vec3 q) {
  float r = 0.06 * letterSize;
  vec2 w = vec2(outline(q.xy), abs(q.z) - letterDepth) + r;
  return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - r;
}

float closest;

vec4 struck(vec3 p, vec3 d, float reach) {
  closest = 1.0;
  vec3 o = letter * p;
  vec3 v = letter * d;
  v += step(abs(v), vec3(1e-5)) * 1e-5;
  vec3 box = vec3(letterSize, letterSize, letterDepth);
  vec3 a = (-box - o) / v;
  vec3 b = (box - o) / v;
  vec3 lo = min(a, b);
  vec3 hi = max(a, b);
  float t = max(max(lo.x, lo.y), max(lo.z, 0.0));
  float end = min(min(hi.x, hi.y), min(hi.z, reach));
  if (t >= end) return vec4(0.0);
  bool hit = false;
  for (int i = 0; i < 40; i++) {
    float away = solid(o + v * t);
    closest = min(closest, away);
    if (away < 0.003) { hit = true; break; }
    t += away;
    if (t > end) break;
  }
  if (!hit) return vec4(0.0);
  vec3 q = o + v * t;
  vec2 e = vec2(0.012, 0.0);
  vec3 n = normalize(vec3(
    solid(q + e.xyy) - solid(q - e.xyy),
    solid(q + e.yxy) - solid(q - e.yxy),
    solid(q + e.yyx) - solid(q - e.yyx)
  ));
  n = normalize(n + vec3(q.xy, 0.0) * (0.3 / letterSize) * abs(n.z)) * letter;
  vec3 r = reflect(d, n);
  float facing = max(dot(-d, n), 0.0);
  vec3 mirror = metal + (1.0 - metal) * pow(1.0 - facing, 5.0);
  float sky = 0.5 + 0.5 * r.y;
  vec3 color = mirror * (env(r, 0.03) * 1.5 + 0.06 + 0.5 * sky * sky) + ember * (0.45 + 0.55 * facing);
  return vec4(color * exp(-absorb * t), 1.0);
}

vec3 within(vec3 p, vec3 d) {
  vec3 color = vec3(0.0);
  vec3 left = vec3(1.0);
  for (int bounce = 0; bounce < 3; bounce++) {
    vec3 n;
    float t = leave(p, d, n);
    if (bounce == 1) {
      vec4 met = struck(p, d, t);
      if (met.a > 0.5) return color + left * met.rgb;
    }
    vec3 q = p + d * t;
    color += left * glow * t * smoothstep(-0.5, 1.0, (p.y + d.y * t * 0.5) / inradius);
    left *= exp(-absorb * t);
    float edge;
    n = ground(q, n, edge);
    vec3 green = refract(d, -n, ior);
    if (dot(green, green) > 0.0) {
      float kept = 0.04 + 0.96 * pow(1.0 - max(dot(green, n), 0.0), 5.0);
      vec3 red = refract(d, -n, ior - spread);
      vec3 blue = refract(d, -n, ior + spread);
      vec3 seen = vec3(env(red, blur).r, env(green, blur).g, dot(blue, blue) > 0.0 ? env(blue, blur).b : 0.0);
      color += left * (1.0 - kept) * seen;
      left *= kept;
    }
    d = reflect(d, n);
    p = q;
  }
  return color + left * 0.25 * env(d, blur + 0.3);
}

vec4 look(vec2 at) {
  vec2 uv = (at * 2.0 - size) / size.y;
  float fade = smoothstep(1.0, 0.4, length(uv));
  uv.y -= lift;
  uv /= zoom;
  vec3 eye = vec3(0.0, 0.0, 6.0);
  vec3 d = normalize(vec3(uv * 0.35, -1.0));
  float tin, tout;
  vec3 face;
  if (!enter(eye, d, tin, face, tout)) return vec4(halo * exp(-dot(uv, uv) * 2.6) * fade, 0.0);
  vec3 p = eye + d * tin;
  float edge;
  vec3 n = ground(p, face, edge);
  float mirror = 0.04 + 0.96 * pow(1.0 - max(dot(-d, n), 0.0), 5.0);
  vec3 color = mirror * env(reflect(d, n), blur * 0.5);
  vec3 inside = within(p, refract(d, n, 1.0 / ior));
  vec3 toward = refract(d, face, 1.0 / letterIor);
  vec3 other;
  vec4 met = struck(p, toward, leave(p, toward, other));
  float aura = smoothstep(0.22 * letterSize, 0.0, closest);
  inside += ember * 0.35 * exp(-absorb * 0.5) * aura * aura * (1.0 - met.a);
  inside = mix(inside, met.rgb, met.a);
  color += (1.0 - mirror) * inside;
  color += rim * smoothstep(bevelWidth, 0.0, edge);
  return vec4(color, 1.0);
}

void main() {
  vec4 sum = look(gl_FragCoord.xy + vec2(-0.375, -0.125))
           + look(gl_FragCoord.xy + vec2(0.125, -0.375))
           + look(gl_FragCoord.xy + vec2(0.375, 0.125))
           + look(gl_FragCoord.xy + vec2(-0.125, 0.375));
  vec4 pixel = sum * 0.25;
  vec3 color = pow(1.0 - exp(-pixel.rgb * 1.15), vec3(1.0 / 2.2));
  gl_FragColor = vec4(color, pixel.a) * shown;
}`;

const rotX = (a) => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
const rotY = (a) => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
const rotZ = (a) => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1];

function mul3(a, b) {
  const out = Array(9);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      out[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
    }
  }
  return out;
}

const easeOutCubic = (t) => 1 - (1 - t) ** 3;
const easeOutBack = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

function createTrophyRenderer(canvas) {
  const gl = canvas.getContext('webgl', {
    antialias: false,
    depth: false,
    stencil: false,
    alpha: true,
    premultipliedAlpha: true,
    powerPreference: 'high-performance',
  });
  if (!gl) return null;

  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, QUAD_VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, TROPHY_FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;

  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'corner');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const uniforms = new Map();
  const u = (name) => {
    if (!uniforms.has(name)) uniforms.set(name, gl.getUniformLocation(prog, name));
    return uniforms.get(name);
  };

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.uniform1i(u('glyph'), 0);

  let mat = TROPHY_MATERIALS.C;
  const planesFlat = new Float32Array(60);

  return {
    set(grade) {
      mat = TROPHY_MATERIALS[grade];
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE_ALPHA, SDF_SIZE, SDF_SIZE, 0, gl.LUMINANCE_ALPHA, gl.UNSIGNED_BYTE, buildGlyphSdfTexture(grade));
      gl.uniform1i(u('faces'), mat.faces.length);
      gl.uniform1f(u('inradius'), mat.inradius);
      gl.uniform1f(u('bevelWidth'), mat.bevel);
      gl.uniform1f(u('letterSize'), mat.letterSize);
      gl.uniform1f(u('letterDepth'), mat.letterDepth);
      gl.uniform1f(u('ior'), mat.ior);
      gl.uniform1f(u('spread'), mat.spread);
      gl.uniform1f(u('letterIor'), mat.letterIor);
      gl.uniform1f(u('iris'), mat.iris);
      gl.uniform1f(u('blur'), mat.blur);
      for (const name of ['absorb', 'key', 'warm', 'cool', 'metal', 'ember', 'glow', 'rim', 'halo']) {
        gl.uniform3fv(u(name), mat[name]);
      }
    },
    draw(timeSec, reveal) {
      if (canvas.width !== gl.drawingBufferWidth || canvas.height !== gl.drawingBufferHeight) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u('size'), canvas.width, canvas.height);
      const spinIn = (1 - easeOutCubic(reveal)) * 4.5;
      gl.uniform1f(u('zoom'), 0.5 + 0.5 * easeOutBack(reveal));
      gl.uniform1f(u('shown'), Math.min(1, reveal * 3));
      gl.uniform1f(u('lift'), 0.03 * Math.sin(timeSec * 1.1));

      const stoneMat = mat.upright
        ? mul3(rotZ(0.1 * Math.sin(timeSec * 0.4)), mul3(rotX(0.22 + 0.08 * Math.sin(timeSec * 0.31)), rotY(timeSec * 0.5 + spinIn)))
        : mul3(rotY(timeSec * 0.38 + spinIn), mul3(rotX(0.5 + 0.3 * Math.sin(timeSec * 0.23)), rotZ(timeSec * 0.17)));
      mat.faces.forEach((f, idx) => {
        for (let row = 0; row < 3; row++) {
          planesFlat[idx * 3 + row] = stoneMat[row * 3] * f[0] + stoneMat[row * 3 + 1] * f[1] + stoneMat[row * 3 + 2] * f[2];
        }
      });
      gl.uniform3fv(u('planes[0]'), planesFlat);

      const mod = timeSec % 9;
      const flip = mod < 1.5 && timeSec > 9 ? Math.PI * 2 * easeInOutCubic(mod / 1.5) : 0;
      const letterMat = mul3(rotY(0.5 * Math.sin(timeSec * 0.7) + flip - spinIn * 1.4), rotX(0.12 * Math.sin(timeSec * 0.5 + 1)));
      gl.uniformMatrix3fv(u('letter'), false, letterMat);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    drop() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

export function createTrophy(container, grade, reducedMotion, placement) {
  const canvas = document.createElement('canvas');
  canvas.className = 'game-trophy';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', `${grade} tier`);
  const renderer = createTrophyRenderer(canvas);
  if (!renderer) return null;
  renderer.set(grade);

  let bufPx = 0;
  let lastPlace = placement;
  let resScale = 1;

  const place = (p) => {
    lastPlace = p;
    const size = Math.min(p.size ?? 220, (p.y - 50 - 8) / (1 - 2 * 0.19));
    canvas.style.display = size < 96 ? 'none' : '';
    if (size < 96) return;
    canvas.style.width = canvas.style.height = `${size}px`;
    canvas.style.left = `${p.centred ? p.x - size / 2 : p.x - size * 0.19}px`;
    canvas.style.top = `${p.y - 50 - size * 0.81}px`;
    const nextPx = Math.round(size * Math.min(window.devicePixelRatio || 1, 2) * resScale);
    if (nextPx !== bufPx) {
      bufPx = nextPx;
      canvas.width = canvas.height = nextPx;
    }
  };

  const t0 = performance.now();
  const phase = Math.random() * 40;
  const render = () => {
    const elapsed = (performance.now() - t0) / 1000;
    if (reducedMotion) renderer.draw(Math.PI / 0.7, 1);
    else renderer.draw(phase + elapsed, Math.min(1, elapsed / 1.9));
  };

  let raf = 0;
  let frames = 0;
  let slowFrames = 0;
  let prevFrame = 0;
  const loop = (ts) => {
    raf = requestAnimationFrame(loop);
    if (frames < 60) {
      if (prevFrame && ts - prevFrame > 30) slowFrames++;
      prevFrame = ts;
      if (++frames === 60 && slowFrames > 20) {
        resScale = 0.5;
        place(lastPlace);
      }
    }
    render();
  };

  place(placement);
  render();
  container.append(canvas);
  requestAnimationFrame(() => { canvas.dataset.on = 'true'; });
  if (!reducedMotion) raf = requestAnimationFrame(loop);

  return {
    place(p) {
      place(p);
      render();
    },
    stop() {
      cancelAnimationFrame(raf);
      canvas.dataset.on = 'false';
      window.setTimeout(() => {
        canvas.remove();
        renderer.drop();
      }, 500);
    },
  };
}
