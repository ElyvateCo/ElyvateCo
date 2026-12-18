'use client'

import { useEffect, useRef, useState } from 'react'
import { getDeviceTier, prefersReducedMotion } from '@/lib/deviceTier'
import { playJelly } from '@/lib/jellySound'

// Elyvate's interactive jelly friend for the /welcome hero.
//
// It is drawn live with one WebGL 2 shader: each pixel sends a ray into a
// small distance field (one big blob + up to six pulled-off pieces + a
// stretchy strand + a press dent), then lights it like soft translucent jelly
// with crisp studio reflections and a glassy rim.
// There are no models, images or videos.
//
// What you can do:
//  - move the pointer: the eyes follow, and brushing past nudges the body
//  - press: a finger-shaped dent opens, then relaxes
//  - tap: hop, and change role: Shopkeeper, Rider, Cashier, Marketer
//  - pull: the body stretches toward your pointer and a long gooey strand
//    with a thin neck reaches out of it
//  - pull far enough: a piece tears off (up to six). Drag it around, fling
//    it, or drop it back on him to watch it melt back in. A merged piece
//    frees its slot, so you can pull new pieces again and again
//  - tap: he hops
//
// It stays light on phones:
//  - the canvas is small and its pixel count is capped
//  - resolution steps down automatically when frames get slow
//  - the loop stops when the hero is off screen or the tab is hidden
//  - when idle it draws every other frame
//  - weak phones, reduced-motion visitors and browsers without WebGL 2 get a
//    simple CSS blob that still squishes when pressed

const FOCAL = 3.6
const CAM_Z = 4.4
const PLANE = CAM_Z / FOCAL // world units per NDC unit at z = 0
const CORE_R = 0.95
const PIECES = 6
const FORMS = 5
// A piece tears off when the pulled tip gets this far from the jelly centre
// (about one and a half body radii), so the strand shows outside the body
// before it snaps.
const DETACH_R = 1.6
const MAX_PULL = 2.4
// The five states on the form ring: four role props, then the plain jelly.
const FORM_NAMES = ['Shopkeeper', 'Rider', 'Cashier', 'Marketer', 'Just Jelly'] as const

const VERT = `#version 300 es
layout(location = 0) in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;

uniform vec2 uRes;
uniform float uTime;
uniform int uSteps;
uniform float uAspect;
uniform vec4 uCore;        // xyz position, w radius
uniform vec3 uSq;          // squash / stretch
uniform vec3 uJelly;
uniform vec3 uLight;
uniform vec3 uDeep;
uniform vec4 uTouch;       // xyz centre, w radius (0 = off)
uniform vec4 uPullA;       // anchor xyz, radius
uniform vec4 uPullB;       // tip xyz, radius (0 = off)
uniform vec4 uPieces[6];   // xyz position, w radius (0 = off)
uniform vec3 uLook;        // x, y look (-1..1), z blink (0..1)
uniform vec4 uFormW;       // shop, rider, cashier, marketer weights
uniform vec3 uStretch;     // xy pull direction, z stretch amount
uniform vec2 uStage;       // stage centre in viewport NDC
uniform vec2 uVFix;        // viewport NDC -> stage NDC scale

float smin(float a, float b, float k) {
  k = max(k, 1e-4);
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float sdEllipsoid(vec3 p, vec3 r) {
  float k0 = length(p / r);
  float k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-4);
}

float sdCone(vec3 p, vec3 a, vec3 b, float ra, float rb) {
  vec3 pa = p - a;
  vec3 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h) - mix(ra, rb, h);
}

float sdRoundBox(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

vec2 rot2(vec2 p, float a) {
  float c = cos(a), s = sin(a);
  return vec2(c * p.x + s * p.y, -s * p.x + c * p.y);
}

// ── Role props for the four forms ──────────────────────────────────────
// They live in the body's own space, so they squash, wobble and stretch
// with the jelly.

// Shopkeeper: a striped shop awning with five scalloped flaps.
float sdAwning(vec3 q) {
  vec3 a = q - vec3(0.0, 0.90, 0.10);
  a.zy = rot2(a.zy, -0.30);
  float roof = sdRoundBox(a, vec3(0.62, 0.085, 0.30), 0.06);
  float lip = 1e3;
  for (int i = -2; i <= 2; i++) {
    lip = min(lip, length(q - vec3(float(i) * 0.245, 0.725, 0.29)) - 0.12);
  }
  return smin(roof, lip, 0.05);
}

// Rider: a rounded helmet with a small peak at the front.
float sdHelmet(vec3 q) {
  float shell = max(sdEllipsoid(q, vec3(1.0, 0.94, 0.98)), 0.30 - q.y);
  float peak = sdRoundBox(q - vec3(0.0, 0.33, 0.72), vec3(0.46, 0.05, 0.16), 0.05);
  return smin(shell, peak, 0.04);
}

// Cashier: a banknote held in front of the body.
float sdNote(vec3 q) {
  vec3 a = q - vec3(0.06, -0.42, 0.80);
  a.xy = rot2(a.xy, 0.20);
  return sdRoundBox(a, vec3(0.34, 0.19, 0.045), 0.05);
}

// Marketer: a megaphone on the right side.
float sdMega(vec3 q) {
  float horn = sdCone(q, vec3(0.46, 0.00, 0.62), vec3(1.10, 0.34, 0.46), 0.075, 0.30);
  float grip = sdCone(q, vec3(0.55, -0.02, 0.63), vec3(0.68, -0.32, 0.62), 0.065, 0.055);
  return smin(horn, grip, 0.04);
}

// Paints the active prop on top of the body colour.
vec3 accColour(vec3 q, out float mask) {
  vec3 col = vec3(0.0);
  mask = 0.0;
  if (uFormW.x > 0.0005) {
    float d = sdAwning(q);
    float m = uFormW.x * (1.0 - smoothstep(0.0, 0.035, d));
    if (m > 0.001) {
      float stripe = smoothstep(-0.35, 0.35, sin(q.x * 26.0));
      col += m * mix(uDeep, vec3(0.97, 0.98, 1.0), stripe);
      mask += m;
    }
  }
  if (uFormW.y > 0.0005) {
    float d = sdHelmet(q);
    float m = uFormW.y * (1.0 - smoothstep(0.0, 0.035, d));
    if (m > 0.001) {
      vec3 shell = mix(vec3(0.12, 0.16, 0.34), vec3(0.93, 0.96, 1.0), smoothstep(0.11, 0.06, abs(q.x)));
      col += m * shell;
      mask += m;
    }
  }
  if (uFormW.z > 0.0005) {
    float d = sdNote(q);
    float m = uFormW.z * (1.0 - smoothstep(0.0, 0.035, d));
    if (m > 0.001) {
      vec2 a = rot2((q - vec3(0.06, -0.42, 0.80)).xy, 0.20);
      float edge = min(0.34 - abs(a.x), 0.19 - abs(a.y));
      vec3 c = mix(vec3(0.42, 0.74, 0.56), vec3(0.80, 0.95, 0.84), smoothstep(0.015, 0.08, edge));
      float rd = length(a);
      c = mix(vec3(0.10, 0.44, 0.32), c, smoothstep(0.012, 0.038, abs(rd - 0.105)));
      c = mix(c, vec3(0.10, 0.44, 0.32), smoothstep(0.060, 0.040, rd));
      col += m * c;
      mask += m;
    }
  }
  if (uFormW.w > 0.0005) {
    float d = sdMega(q);
    float m = uFormW.w * (1.0 - smoothstep(0.0, 0.035, d));
    if (m > 0.001) {
      vec3 A = vec3(0.46, 0.00, 0.62);
      vec3 B = vec3(1.10, 0.34, 0.46);
      float t = clamp(dot(q - A, B - A) / dot(B - A, B - A), 0.0, 1.0);
      vec3 c = mix(vec3(0.97, 0.50, 0.10), vec3(1.0, 0.80, 0.30), t);
      c = mix(c, vec3(0.97, 0.98, 1.0), 0.85 * smoothstep(0.13, 0.07, length(q - (A + (B - A) * 0.93))));
      c = mix(c, uDeep, smoothstep(0.16, 0.06, length(q - vec3(0.62, -0.20, 0.63))) * 0.9);
      col += m * c;
      mask += m;
    }
  }
  return col;
}

float map(vec3 p) {
  vec3 q = p - uCore.xyz;
  // stretch the body toward a pulled tip so the whole blob leans and necks
  if (uStretch.z > 0.0005) {
    q.xy -= uStretch.xy * dot(q.xy, uStretch.xy) * uStretch.z;
  }
  vec3 qs = q / max(uSq, vec3(0.55));
  vec3 rr = vec3(1.0, 0.87, 0.92) * uCore.w;
  float d = sdEllipsoid(qs, rr);
  // soft ripples travelling over the skin
  d += 0.011 * sin(qs.x * 5.0 + uTime * 1.7) * sin(qs.y * 4.2 - uTime * 1.25);
  // role props ride on the body; weights blend the four shapes smoothly
  float aw = clamp(uFormW.x + uFormW.y + uFormW.z + uFormW.w, 0.0, 1.0);
  if (aw > 0.002) {
    float dA = 0.0;
    if (uFormW.x > 0.0005) dA += uFormW.x * sdAwning(qs);
    if (uFormW.y > 0.0005) dA += uFormW.y * sdHelmet(qs);
    if (uFormW.z > 0.0005) dA += uFormW.z * sdNote(qs);
    if (uFormW.w > 0.0005) dA += uFormW.w * sdMega(qs);
    d = mix(d, smin(d, dA / max(aw, 1e-4), 0.08), aw);
  }
  // gooey strand while pulling: two cones meet in a thin neck, so the
  // jelly pulls out long like melted cheese before a piece tears off
  if (uPullB.w > 0.0005) {
    vec3 A = uPullA.xyz;
    vec3 B = uPullB.xyz;
    float len = length(B - A);
    vec3 M = mix(A, B, 0.5);
    M.y -= 0.035 * min(len, 2.0);
    float rm = min(uPullA.w, uPullB.w) * 0.44;
    float strand = smin(sdCone(p, A, M, uPullA.w, rm), sdCone(p, M, B, rm, uPullB.w), 0.12);
    d = smin(d, strand, 0.20);
  }
  // pulled-off pieces
  for (int i = 0; i < 6; i++) {
    if (uPieces[i].w > 0.0005) {
      float dp = sdEllipsoid(p - uPieces[i].xyz, vec3(1.0, 0.9, 0.94) * uPieces[i].w);
      d = smin(d, dp, 0.14);
    }
  }
  // press dent (smooth subtraction)
  if (uTouch.w > 0.0005) {
    d = -smin(-d, length(p - uTouch.xyz) - uTouch.w, 0.16);
  }
  return d;
}

vec3 normalAt(vec3 p) {
  vec2 e = vec2(1.0, -1.0) * 0.0016;
  return normalize(
    e.xyy * map(p + e.xyy) +
    e.yyx * map(p + e.yyx) +
    e.yxy * map(p + e.yxy) +
    e.xxx * map(p + e.xxx)
  );
}

float box(vec2 p, vec2 b, float s) {
  vec2 d = 1.0 - smoothstep(b - s, b + s, abs(p));
  return d.x * d.y;
}

// A bright studio caught in the jelly's skin: a soft room, one big lamp
// up and to the left, a tall strip light on the right and a small lamp low
// down. The lamp is very bright so it still shows as a crisp white patch
// through the weak Fresnel mirror in the middle of the blob.
vec3 studio(vec3 r, float blur) {
  vec3 c = mix(vec3(0.55, 0.63, 0.93), vec3(0.86, 0.92, 1.0), smoothstep(-0.7, 0.85, r.y));
  if (r.y > 0.02) {
    vec2 q = r.xz / r.y - vec2(-0.64, 0.46);
    float m = box(q, vec2(0.30, 0.23), 0.045 + 1.1 * blur);
    c += vec3(30.0, 29.0, 28.0) * mix(1.0, 0.08, blur) * m;
  }
  vec2 s = vec2(atan(r.x, r.z), r.y);
  c += vec3(9.5, 10.0, 11.0) * mix(1.0, 0.10, blur) * box(s - vec2(1.18, 0.16), vec2(0.055, 0.40), 0.025 + 0.4 * blur);
  c += vec3(4.0, 4.0, 4.2) * mix(1.0, 0.20, blur) * box(s - vec2(-2.0, -0.42), vec2(0.30, 0.16), 0.12 + 0.4 * blur);
  return c;
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

// Entry and exit distance of a ray through a sphere. y < 0 means a miss.
vec2 raySphere(vec3 ro, vec3 rd, vec3 c, float r) {
  vec3 oc = ro - c;
  float b = dot(oc, rd);
  float cc = dot(oc, oc) - r * r;
  float h = b * b - cc;
  if (h < 0.0) return vec2(1.0, -1.0);
  h = sqrt(h);
  return vec2(-b - h, -b + h);
}

void main() {
  // The canvas covers the whole screen so pieces can be dragged anywhere.
  // Shift and scale viewport NDC into the small stage frame around the jelly.
  vec2 p = (vUv - uStage) * uVFix;
  vec3 ro = vec3(0.0, 0.0, 4.4);
  vec3 rd = normalize(vec3(p.x * uAspect, p.y, -3.6));

  // quick skip: only rays that pass near the jelly, a pulled tip or a piece
  // need marching. Cheap analytic spheres keep the rest of the screen free.
  float tStart = 1e9;
  float tEnd = -1.0;
  vec2 sCore = raySphere(ro, rd, uCore.xyz, 3.8);
  if (sCore.y > 0.0) {
    tStart = min(tStart, max(sCore.x, 0.0));
    tEnd = max(tEnd, sCore.y);
  }
  if (uPullB.w > 0.0005) {
    vec2 sTip = raySphere(ro, rd, uPullB.xyz, 0.6);
    if (sTip.y > 0.0) {
      tStart = min(tStart, max(sTip.x, 0.0));
      tEnd = max(tEnd, sTip.y);
    }
  }
  for (int i = 0; i < 6; i++) {
    if (uPieces[i].w > 0.0005) {
      vec2 sP = raySphere(ro, rd, uPieces[i].xyz, uPieces[i].w * 1.1 + 0.45);
      if (sP.y > 0.0) {
        tStart = min(tStart, max(sP.x, 0.0));
        tEnd = max(tEnd, sP.y);
      }
    }
  }
  if (tEnd <= tStart) {
    outColor = vec4(0.0);
    return;
  }
  float t = tStart;
  float tMax = tEnd;
  float px = 2.0 * uVFix.y / (uRes.y * 3.6);
  float best = 1e5;
  float tBest = t;
  bool hit = false;

  for (int i = 0; i < 64; i++) {
    if (i >= uSteps) break;
    vec3 pos = ro + rd * t;
    float d = map(pos);
    float ratio = d / (t * px);
    if (ratio < best) {
      best = ratio;
      tBest = t;
    }
    if (d < 0.0012 * t) {
      hit = true;
      break;
    }
    t += d * 0.88;
    if (t > tMax) break;
  }

  float cover = 1.0;
  if (!hit) {
    // near miss: keep a soft anti-aliased outline
    cover = 1.0 - smoothstep(0.0, 1.5, best);
    if (cover < 0.004) {
      outColor = vec4(0.0);
      return;
    }
    t = tBest;
  }

  vec3 P = ro + rd * t;
  vec3 N = normalAt(P);
  // fine surface ripple: makes the highlights bend like soft jelly
  N = normalize(N + (sin(P.yzx * vec3(5.3, 6.1, 4.9) * 2.2 + vec3(0.0, 2.0, 4.0))
                   + 0.5 * sin(P.zxy * vec3(11.0, 9.0, 13.0) * 2.2)) * 0.017);
  vec3 V = -rd;
  float ndv = clamp(dot(N, V), 0.0, 1.0);

  float F = 0.04 + 0.96 * pow(1.0 - ndv, 5.0);
  vec3 R = reflect(rd, N);
  vec3 L1 = normalize(vec3(-0.45, 0.68, 0.58));
  float wrap = clamp(dot(N, L1) * 0.5 + 0.5, 0.0, 1.0);
  float back = pow(clamp(dot(V, -L1) * 0.5 + 0.5, 0.0, 1.0), 2.2);

  // translucent body: a vivid jelly gradient (deep at the lower right, glossy
  // pale at the upper left) with a deeper rim, like the intro blob
  float grad = clamp(dot(N.xy, normalize(vec2(-0.62, 0.78))) * 0.5 + 0.5, 0.0, 1.0);
  vec3 edgeTint = mix(uJelly, uDeep, 0.55);
  vec3 base = mix(mix(uJelly, uDeep, 0.40), mix(uJelly, uLight, 0.22), grad);
  vec3 body = mix(edgeTint, base, smoothstep(0.0, 0.62, ndv));
  body = mix(body, mix(uJelly, uLight, 0.62), 0.22 * pow(ndv, 2.2) * grad);
  body += uLight * 0.09 * pow(wrap, 1.8);
  body += uLight * back * 0.16;

  // body-space coordinates (with the same pull stretch and squash as map)
  vec3 q = P - uCore.xyz;
  if (uStretch.z > 0.0005) q.xy -= uStretch.xy * dot(q.xy, uStretch.xy) * uStretch.z;
  vec3 qs = q / max(uSq, vec3(0.55));

  // role props painted on the body
  float fm;
  vec3 fc = accColour(qs, fm);
  if (fm > 0.001) {
    fc *= 0.80 + 0.28 * wrap;
    body = mix(body, fc, clamp(fm, 0.0, 1.0));
  }

  // crisp glassy rim and a caustic bounce on the far side from the lamp
  float rim = pow(1.0 - ndv, 2.4);
  body += mix(uLight, vec3(1.0), 0.55) * rim * 0.6;
  float caust = pow(clamp(dot(N, normalize(vec3(0.55, -0.58, 0.60))), 0.0, 1.0), 2.8);
  body += mix(uLight, vec3(1.0), 0.35) * caust * 0.35;

  // mirror the studio in the skin (the bright lamp reads as a sharp white
  // patch), then add two tight glints for sparkle
  vec3 refl = studio(R, 0.0);
  vec3 col = body * (1.0 - F) + min(refl * F, vec3(1.6));
  col += vec3(1.0, 0.99, 0.97) * pow(max(dot(R, L1), 0.0), 180.0) * 0.8;
  col += vec3(0.92, 0.96, 1.0) * pow(max(dot(R, normalize(vec3(0.80, 0.30, 0.52))), 0.0), 110.0) * 0.55;

  // soft shoulder: keep body colour exact, roll only the brightest light
  col = mix(col, 0.9 + 0.1 * tanh((col - 0.9) * 10.0), step(vec3(0.9), col));

  // eyes, only on the main blob (not on pieces or strands)
  vec3 qn = qs / max(uCore.w, 0.001);
  qn /= vec3(1.0, 0.87, 0.92);
  vec3 rr = vec3(1.0, 0.87, 0.92) * uCore.w;
  float isCore = 1.0 - smoothstep(0.03, 0.10, abs(sdEllipsoid(qs, rr)));
  float face = isCore * smoothstep(0.25, 0.5, qn.z);
  float open = 1.0 - uLook.z * 0.88;
  vec2 lookOff = uLook.xy * 0.085;

  for (int k = 0; k < 2; k++) {
    float side = k == 0 ? -1.0 : 1.0;
    vec2 ec = vec2(side * 0.30 + lookOff.x, 0.07 + lookOff.y);
    vec2 e = (qn.xy - ec) / vec2(0.105, 0.150 * max(open, 0.08));
    float ed = length(e);
    float mask = (1.0 - smoothstep(0.90, 1.12, ed)) * face;
    col = mix(col, vec3(0.045, 0.028, 0.12), mask * 0.96);
    float hl = 1.0 - smoothstep(0.24, 0.42, length(e - vec2(-0.38, 0.40)));
    col = mix(col, vec3(1.0), hl * mask * 0.95);
  }

  // soft edge tint on the anti-aliased outline
  col = mix(col, mix(uLight, vec3(1.0), 0.28), 0.36 * (1.0 - cover));
  col = max(col, vec3(0.0));
  col = col / (1.0 + col * 0.16);
  col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  outColor = vec4(col, cover);
}`

type Piece = {
  active: boolean
  x: number
  y: number
  vx: number
  vy: number
  r: number
  grow: number
  growV: number
  wob: number
  wobV: number
  offX: number
  offY: number
  held: boolean
  absorb: boolean
}

type Pull = {
  id: number
  ax: number // anchor offset from the blob centre
  ay: number
  tipX: number
  tipY: number
  tipVX: number
  tipVY: number
  targetX: number
  targetY: number
  startX: number
  startY: number
  started: number
  moved: number
  dist: number
}

type Dent = {
  hitX: number
  hitY: number
  hitZ: number
  dirX: number
  dirY: number
  dirZ: number
  amt: number
  target: number
}

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v)

// Small flat icon shown on the CSS blob for each role form (weak phones and
// reduced motion). The WebGL jelly draws its props in the shader instead.
function FormIcon({ form }: { form: number }) {
  if (form === 0) {
    return (
      <svg className="jelly-dom__badge jelly-dom__badge--awning" viewBox="0 0 64 40" aria-hidden="true">
        <path d="M3 24 L8 6 Q32 0 56 6 L61 24 Z" style={{ fill: 'rgb(var(--color-brand-600))' }} />
        <path d="M13 7 Q22 4 32 3 L32 24 L8 24 Z" fill="#fff" opacity=".92" />
        <path d="M39 4 Q48 5 55 7 L59 24 L39 24 Z" fill="#fff" opacity=".92" />
        <g style={{ fill: 'rgb(var(--color-brand-600))' }}>
          <circle cx="8" cy="26" r="6" /><circle cx="20" cy="26" r="6" /><circle cx="32" cy="26" r="6" /><circle cx="44" cy="26" r="6" /><circle cx="56" cy="26" r="6" />
        </g>
      </svg>
    )
  }
  if (form === 1) {
    return (
      <svg className="jelly-dom__badge jelly-dom__badge--helmet" viewBox="0 0 64 44" aria-hidden="true">
        <path d="M8 38 Q8 6 32 6 Q56 6 56 38 Z" fill="#1f274f" />
        <rect x="28" y="5" width="8" height="30" fill="#eef2ff" opacity=".95" />
        <rect x="4" y="34" width="56" height="7" rx="3.5" fill="#dfe6ff" />
      </svg>
    )
  }
  if (form === 2) {
    return (
      <svg className="jelly-dom__badge jelly-dom__badge--note" viewBox="0 0 64 44" aria-hidden="true">
        <rect x="4" y="8" width="56" height="30" rx="6" fill="#c8ecd6" stroke="#1c6f52" strokeWidth="3.5" />
        <circle cx="32" cy="23" r="8.5" fill="#1c6f52" />
        <circle cx="32" cy="23" r="3.2" fill="#c8ecd6" />
      </svg>
    )
  }
  if (form === 3) {
    return (
      <svg className="jelly-dom__badge jelly-dom__badge--mega" viewBox="0 0 64 48" aria-hidden="true">
        <path d="M8 20 L40 6 L40 36 L8 26 Z" fill="#ffb03a" />
        <rect x="3" y="18" width="9" height="12" rx="2.5" fill="#d97a12" />
        <path d="M24 35 L33 35 L38 46 L30 46 Z" style={{ fill: 'rgb(var(--color-brand-600))' }} />
        <path d="M46 12 Q55 21 46 30" fill="none" stroke="#ffb03a" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    )
  }
  return null
}

export interface JellyHeroProps {
  /** Slot height in px (overrides the CSS clamp). Used when the jelly is
   *  repositioned/scaled by a parent (e.g. the scroll-transforming agent). */
  size?: number
  /** Controlled role form index (0-4). When provided, the jelly no longer
   *  cycles forms on tap; the parent drives the morph. */
  formIndex?: number
  /** Called on a quick tap when the jelly is controlled. */
  onTap?: () => void
  /** Hide the caption (label + hint) below the jelly. */
  compact?: boolean
  /** Keep the render loop running even when the slot leaves the viewport. */
  alwaysOn?: boolean
  className?: string
}

export default function JellyHero({ size, formIndex, onTap, compact, alwaysOn, className }: JellyHeroProps = {}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const slotRef = useRef<HTMLDivElement>(null)
  const [fallback, setFallback] = useState(false)
  const [calm, setCalm] = useState(false)
  const [formIdx, setFormIdx] = useState(formIndex ?? 4)

  useEffect(() => {
    if (formIndex !== undefined) setFormIdx(formIndex)
  }, [formIndex])

  const formIndexRef = useRef(formIndex)
  formIndexRef.current = formIndex
  const onTapRef = useRef(onTap)
  onTapRef.current = onTap

  const cycleFormFallback = () => setFormIdx((i) => (i + 1) % FORMS)

  useEffect(() => {
    const wrap = wrapRef.current
    const slot = slotRef.current
    if (!wrap || !slot) return

    // Reduced motion: a still CSS blob, no WebGL, no loop.
    if (prefersReducedMotion()) {
      setCalm(true)
      setFallback(true)
      return
    }
    // Very weak phones / data saver: the light CSS blob.
    if (getDeviceTier() === 'low') {
      setFallback(true)
      return
    }
    const high = getDeviceTier() === 'high'

    // The WebGL canvas sits on top of the whole viewport (pointer-transparent)
    // so a pulled piece can follow the pointer anywhere on the page.
    const canvas = document.createElement('canvas')
    canvas.className = 'jelly-canvas'
    canvas.setAttribute('aria-hidden', 'true')
    document.body.appendChild(canvas)
    const dropCanvas = () => {
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas)
    }

    const gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: true,
      premultipliedAlpha: false,
      powerPreference: 'high-performance',
      failIfMajorPerformanceCaveat: false,
    })
    if (!gl) {
      dropCanvas()
      setFallback(true)
      return
    }

    // Software renderers (no real GPU) would crawl: use the CSS blob instead.
    try {
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
      if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name)) {
        dropCanvas()
        setFallback(true)
        return
      }
    } catch {
      /* ignore */
    }

    // ── Build the shader program ──────────────────────────────────────────
    let program: WebGLProgram
    try {
      const compile = (type: number, src: string) => {
        const sh = gl.createShader(type)
        if (!sh) throw new Error('shader')
        gl.shaderSource(sh, src)
        gl.compileShader(sh)
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
          throw new Error(gl.getShaderInfoLog(sh) || 'shader compile failed')
        }
        return sh
      }
      const vs = compile(gl.VERTEX_SHADER, VERT)
      const fs = compile(gl.FRAGMENT_SHADER, FRAG)
      const prog = gl.createProgram()
      if (!prog) throw new Error('program')
      gl.attachShader(prog, vs)
      gl.attachShader(prog, fs)
      gl.linkProgram(prog)
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(prog) || 'link failed')
      }
      gl.deleteShader(vs)
      gl.deleteShader(fs)
      program = prog
    } catch (err) {
      console.warn('JellyHero: falling back to the simple blob', err)
      dropCanvas()
      setFallback(true)
      return
    }

    const vao = gl.createVertexArray()
    const buf = gl.createBuffer()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.bindVertexArray(null)

    const names = [
      'uRes', 'uTime', 'uSteps', 'uAspect', 'uCore', 'uSq', 'uJelly', 'uLight', 'uDeep',
      'uTouch', 'uPullA', 'uPullB', 'uLook', 'uFormW', 'uStretch', 'uStage', 'uVFix',
      'uPieces[0]', 'uPieces[1]', 'uPieces[2]', 'uPieces[3]', 'uPieces[4]', 'uPieces[5]',
    ] as const
    const u: Record<string, WebGLUniformLocation | null> = {}
    for (const n of names) u[n] = gl.getUniformLocation(program, n)

    // Colours follow the site's accent (set in the admin panel), so the jelly
    // always matches the brand.
    const styles = getComputedStyle(document.documentElement)
    const readRgb = (name: string, fb: [number, number, number]) => {
      const raw = styles.getPropertyValue(name).trim().split(/\s+/).map(Number)
      if (raw.length === 3 && raw.every((n) => Number.isFinite(n))) {
        return raw.map((n) => n / 255) as [number, number, number]
      }
      return fb
    }
    const colJelly = readRgb('--color-brand-500', [97 / 255, 114 / 255, 243 / 255])
    const colLight = readRgb('--color-brand-300', [165 / 255, 188 / 255, 252 / 255])
    const colDeep = readRgb('--color-brand-600', [74 / 255, 77 / 255, 222 / 255])

    // ── Simulation state ──────────────────────────────────────────────────
    const state = {
      t: 0,
      core: { x: 0, y: 0.03, vx: 0, vy: 0 },
      wob: 0,
      wobV: 0,
      look: { x: 0, y: 0 },
      blink: 0,
      blinkIn: 2.4,
      blinkT: 0,
      dent: { hitX: 0, hitY: 0, hitZ: 0.34, dirX: 0, dirY: 0, dirZ: 1, amt: 0, target: 0 } as Dent,
      pull: null as Pull | null,
      drag: null as { id: number; index: number } | null,
      formPos: formIndexRef.current ?? 4,
      formTarget: formIndexRef.current ?? 4,
      formMoving: false,
      pieces: Array.from(
        { length: PIECES },
        (): Piece => ({
          active: false, x: 0, y: 0, vx: 0, vy: 0, r: 0.28,
          grow: 1, growV: 0, wob: 0, wobV: 0, offX: 0, offY: 0, held: false, absorb: false,
        }),
      ),
    }
    const ptr = { x: 0, y: 0, vx: 0, vy: 0, t: 0, seen: -99, down: false }

    let aspect = 1
    let rect = slot.getBoundingClientRect()
    let quality = 1
    const fadeEl = wrap.closest('[data-water-content]') as HTMLElement | null
    let running = false
    let visible = true
    let raf = 0
    let lastNow = 0
    let frameNo = 0
    let adaptFrames = 0
    let adaptTime = 0
    let lastCursor = ''

    const steps = high ? 56 : 40

    const updateRect = () => {
      rect = slot.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) aspect = rect.width / rect.height
    }

    // World space is anchored to the jelly's slot, so pieces stay on the page
    // as you scroll. One world unit is rect.height / (2 * PLANE) pixels.
    const toWorld = (clientX: number, clientY: number) => {
      const cx = rect.left + rect.width * 0.5
      const cy = rect.top + rect.height * 0.5
      const k = (2 * PLANE) / Math.max(1, rect.height)
      return { x: (clientX - cx) * k, y: (cy - clientY) * k }
    }

    const setCursor = (want: string) => {
      if (want === lastCursor) return
      lastCursor = want
      document.body.style.cursor = want
    }

    const hitsCore = (wx: number, wy: number) => {
      const c = state.core
      const dx = (wx - c.x) / (CORE_R * 1.03)
      const dy = (wy - c.y) / (CORE_R * 0.9)
      return dx * dx + dy * dy <= 1.15
    }

    const hitPiece = (wx: number, wy: number) => {
      for (let i = 0; i < PIECES; i++) {
        const pc = state.pieces[i]
        if (!pc.active || pc.absorb) continue
        const r = pc.r * Math.max(0.5, pc.grow)
        const dx = (wx - pc.x) / (r * 1.08)
        const dy = (wy - pc.y) / (r * 0.98)
        if (dx * dx + dy * dy <= 1.3) return i
      }
      return -1
    }

    // ── Resize / DPR budget ───────────────────────────────────────────────
    const resize = () => {
      rect = slot.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      aspect = rect.width / rect.height
      const vw = Math.max(1, window.innerWidth)
      const vh = Math.max(1, window.innerHeight)
      // The canvas covers the whole screen, but only the pixels around the
      // jelly are shaded (see the scissor box in draw). So it can render at
      // full screen density and stay as crisp as the CSS intro jelly.
      const dpr = Math.min(window.devicePixelRatio || 1, high ? 2 : 1.6)
      let scale = dpr * quality
      const budget = high ? 4200000 : 1400000
      const total = vw * vh
      if (total * scale * scale > budget) scale = Math.sqrt(budget / total)
      const W = Math.max(2, Math.round(vw * scale))
      const H = Math.max(2, Math.round(vh * scale))
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W
        canvas.height = H
      }
      gl.viewport(0, 0, canvas.width, canvas.height)
    }

    // ── Draw one frame ────────────────────────────────────────────────────
    const draw = () => {
      const c = state.core
      // Read the slot again every frame: web fonts, the waterfall's sink or a
      // scaled pinned hero can move it after mount.
      updateRect()
      gl.useProgram(program)
      const vw = Math.max(1, window.innerWidth)
      const vh = Math.max(1, window.innerHeight)
      const sw = Math.max(1, rect.width)
      const sh = Math.max(1, rect.height)
      const W = canvas.width
      const H = canvas.height
      const stageX = ((rect.left + rect.width * 0.5) / vw) * 2 - 1
      const stageY = 1 - ((rect.top + rect.height * 0.5) / vh) * 2
      // Fade out with the hero copy when the page's waterfall floods the screen.
      if (fadeEl) {
        const o = fadeEl.style.opacity
        const v = o === '' ? '1' : o
        if (canvas.style.opacity !== v) canvas.style.opacity = v
      }
      gl.uniform2f(u.uRes, W, H)
      gl.uniform2f(u.uStage, stageX, stageY)
      gl.uniform2f(u.uVFix, vw / sw, vh / sh)
      gl.uniform1f(u.uTime, state.t % 600)
      gl.uniform1i(u.uSteps, steps)
      gl.uniform1f(u.uAspect, aspect)
      gl.uniform4f(u.uCore, c.x, c.y, 0, CORE_R)
      const sxs = Math.max(0.55, 1 - state.wob * 0.42)
      const sys = Math.max(0.55, 1 + state.wob)
      gl.uniform3f(u.uSq, sxs, sys, sxs)
      gl.uniform3f(u.uJelly, colJelly[0], colJelly[1], colJelly[2])
      gl.uniform3f(u.uLight, colLight[0], colLight[1], colLight[2])
      gl.uniform3f(u.uDeep, colDeep[0], colDeep[1], colDeep[2])
      gl.uniform3f(u.uLook, state.look.x, state.look.y, Math.min(1, Math.max(0, state.blink)))

      // role prop weights: triangular peaks on a ring of five states
      const fp = ((state.formPos % FORMS) + FORMS) % FORMS
      const fw = [0, 0, 0, 0]
      for (let k = 0; k < 4; k++) {
        const ringD = Math.abs(fp - k)
        fw[k] = Math.max(0, 1 - Math.min(ringD, FORMS - ringD))
      }
      gl.uniform4f(u.uFormW, fw[0], fw[1], fw[2], fw[3])

      const dent = state.dent
      const amt = clamp(dent.amt, 0, 1)
      if (amt > 0.02) {
        const rd = 0.27
        gl.uniform4f(
          u.uTouch,
          dent.hitX - dent.dirX * rd * 0.5,
          dent.hitY - dent.dirY * rd * 0.5,
          dent.hitZ - dent.dirZ * rd * 0.5,
          rd * amt,
        )
      } else {
        gl.uniform4f(u.uTouch, 0, 0, 0, 0)
      }

      const pull = state.pull
      if (pull) {
        const tipFromCore = Math.hypot(pull.tipX - c.x, pull.tipY - c.y)
        const st = Math.min(1, tipFromCore / 2.0)
        gl.uniform4f(
          u.uPullA,
          c.x + pull.ax,
          c.y + pull.ay,
          0.3,
          0.3 - 0.08 * st,
        )
        gl.uniform4f(u.uPullB, pull.tipX, pull.tipY, 0.1, 0.06 + 0.05 * st)
        // stretch the body toward the tip (longest at full pull)
        const ddx = pull.tipX - c.x
        const ddy = pull.tipY - c.y
        const dl = Math.hypot(ddx, ddy) || 1
        const L = 1 + 0.24 * st
        gl.uniform3f(u.uStretch, ddx / dl, ddy / dl, 1 - 1 / L)
      } else {
        gl.uniform4f(u.uPullA, 0, 0, 0, 0)
        gl.uniform4f(u.uPullB, 0, 0, 0, 0)
        gl.uniform3f(u.uStretch, 0, 0, 0)
      }

      for (let i = 0; i < PIECES; i++) {
        const pc = state.pieces[i]
        const loc = u[`uPieces[${i}]`]
        if (pc.active && pc.grow > 0.01) {
          gl.uniform4f(loc, pc.x, pc.y, 0.08, pc.r * pc.grow)
        } else {
          gl.uniform4f(loc, 0, 0, 0, 0)
        }
      }

      // Scissor box around the jelly, any pull and every piece. Clearing is
      // always done on the whole canvas so nothing old is left behind.
      const projX = (wx: number) => {
        const nx = (wx / (aspect * PLANE)) * (sw / vw) + stageX
        return ((nx + 1) * 0.5) * W
      }
      const projY = (wy: number) => {
        const ny = (wy / PLANE) * (sh / vh) + stageY
        return ((1 - ny) * 0.5) * H
      }
      let x0 = Infinity
      let y0 = Infinity
      let x1 = -Infinity
      let y1 = -Infinity
      const addBall = (wx: number, wy: number, r: number) => {
        const ax = projX(wx - r)
        const bx = projX(wx + r)
        const ay = projY(wy + r)
        const by = projY(wy - r)
        if (ax < x0) x0 = ax
        if (bx > x1) x1 = bx
        if (ay < y0) y0 = ay
        if (by > y1) y1 = by
      }
      addBall(c.x, c.y, CORE_R * 1.55 + 0.3)
      if (pull) {
        const ax = c.x + pull.ax
        const ay = c.y + pull.ay
        addBall(ax, ay, 0.7)
        addBall(pull.tipX, pull.tipY, 0.75)
        addBall((ax + pull.tipX) * 0.5, (ay + pull.tipY) * 0.5 - 0.12, 0.6)
      }
      for (let i = 0; i < PIECES; i++) {
        const pc = state.pieces[i]
        if (pc.active && pc.grow > 0.01) {
          addBall(pc.x, pc.y, pc.r * Math.max(0.5, pc.grow) * 1.25 + 0.4)
        }
      }

      gl.bindVertexArray(vao)
      gl.disable(gl.SCISSOR_TEST)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      if (Number.isFinite(x0)) {
        const pad = 12
        const left = Math.max(0, Math.floor(x0 - pad))
        const top = Math.max(0, Math.floor(y0 - pad))
        const right = Math.min(W, Math.ceil(x1 + pad))
        const bottom = Math.min(H, Math.ceil(y1 + pad))
        const gw = right - left
        const gh = bottom - top
        if (gw > 0 && gh > 0) {
          gl.enable(gl.SCISSOR_TEST)
          gl.scissor(left, H - bottom, gw, gh)
          gl.drawArrays(gl.TRIANGLES, 0, 3)
          gl.disable(gl.SCISSOR_TEST)
        }
      }
      gl.bindVertexArray(null)
    }

    // ── Physics step ──────────────────────────────────────────────────────
    const step = (dt: number) => {
      const s = state
      s.t += dt
      const c = s.core

      // role form ring: ease toward the chosen form the short way round
      let fdelta = (((s.formTarget - s.formPos) % FORMS) + FORMS) % FORMS
      if (fdelta > FORMS / 2) fdelta -= FORMS
      if (Math.abs(fdelta) > 0.0005) {
        s.formPos += fdelta * Math.min(1, dt * 8)
        s.formPos = ((s.formPos % FORMS) + FORMS) % FORMS
        s.formMoving = true
      } else {
        s.formPos = s.formTarget
        s.formMoving = false
      }

      // When a parent controls the form, follow it instead of cycling on tap.
      const controlled = formIndexRef.current
      if (controlled !== undefined) {
        s.formTarget = controlled
      }

      // core springs toward its home; it leans toward a pulled tip
      let homeX = 0
      let homeY = 0.03 + Math.sin(s.t * 0.9) * 0.045
      if (s.pull) {
        homeX += clamp(s.pull.tipX * 0.17, -0.3, 0.3)
        homeY += clamp((s.pull.tipY - 0.03) * 0.14, -0.2, 0.2)
      }
      c.vx += ((homeX - c.x) * 150 - c.vx * 13) * dt
      c.vy += ((homeY - c.y) * 150 - c.vy * 13) * dt
      c.x += c.vx * dt
      c.y += c.vy * dt

      // jelly wobble: vertical squash with opposite sides
      s.wobV += (-s.wob * 170 - s.wobV * 8.5) * dt
      s.wob += s.wobV * dt
      if (s.wob > 0.3) {
        s.wob = 0.3
        s.wobV *= -0.4
      } else if (s.wob < -0.3) {
        s.wob = -0.3
        s.wobV *= -0.4
      }

      // press dent opens fast and relaxes slowly
      const dentTarget = s.dent.target
      s.dent.amt += (dentTarget - s.dent.amt) * Math.min(1, dt * (dentTarget > s.dent.amt ? 26 : 9))

      // pulling: the tip chases the pointer on a spring
      const pull = s.pull
      if (pull) {
        const ax = c.x + pull.ax
        const ay = c.y + pull.ay
        let tx = pull.targetX
        let ty = pull.targetY
        const dx = tx - ax
        const dy = ty - ay
        const d = Math.hypot(dx, dy) || 1
        if (d > MAX_PULL) {
          tx = ax + (dx / d) * MAX_PULL
          ty = ay + (dy / d) * MAX_PULL
        }
        pull.tipVX += ((tx - pull.tipX) * 420 - pull.tipVX * 26) * dt
        pull.tipVY += ((ty - pull.tipY) * 420 - pull.tipVY * 26) * dt
        pull.tipX += pull.tipVX * dt
        pull.tipY += pull.tipVY * dt
        pull.dist = Math.hypot(pull.tipX - ax, pull.tipY - ay)
        const tipFromCore = Math.hypot(pull.tipX - c.x, pull.tipY - c.y)

        // far enough: a piece tears off and stays in your hand
        if (tipFromCore > DETACH_R) {
          const free = s.pieces.findIndex((p) => !p.active)
          if (free >= 0) {
            const pc = s.pieces[free]
            pc.active = true
            pc.absorb = false
            pc.held = true
            pc.x = pull.tipX
            pc.y = pull.tipY
            pc.vx = pull.tipVX * 0.4
            pc.vy = pull.tipVY * 0.4
            pc.r = 0.28
            pc.grow = 0.4
            pc.growV = 3.2
            pc.wob = 0
            pc.wobV = 1.4
            pc.offX = 0
            pc.offY = 0
            s.drag = { id: pull.id, index: free }
            s.pull = null
            s.dent.target = 0
            s.wob += 0.09
            s.wobV += 1.8
            c.vx -= pull.tipVX * 0.03
            playJelly('pop')
          }
        }
      }

      // pieces
      for (let i = 0; i < PIECES; i++) {
        const pc = s.pieces[i]
        if (!pc.active) continue

        // A piece that is melting back must not run the growth spring: the
        // spring would push it back to full size and it would never finish
        // merging, so its slot would never be freed for the next pull.
        if (pc.absorb) {
          pc.x += (c.x - pc.x) * Math.min(1, dt * 11)
          pc.y += (c.y - pc.y) * Math.min(1, dt * 11)
          pc.grow = Math.max(0, pc.grow - dt * 3.4)
          pc.wobV += (-pc.wob * 150 - pc.wobV * 9) * dt
          pc.wob += pc.wobV * dt
          if (pc.grow <= 0.03) {
            // fully merged: free the slot so a new piece can be pulled
            pc.active = false
            pc.absorb = false
            pc.held = false
            pc.grow = 0
            pc.wob = 0
            pc.wobV = 0
            pc.vx = 0
            pc.vy = 0
            pc.offX = 0
            pc.offY = 0
            s.wob += 0.08
            s.wobV += 1.6
          }
          continue
        }

        if (pc.grow < 1) {
          pc.growV += ((1 - pc.grow) * 90 - pc.growV * 12) * dt
          pc.grow += pc.growV * dt
          if (pc.grow > 1.2) {
            pc.grow = 1.2
            pc.growV = 0
          }
        }

        if (pc.held && s.drag) {
          // free drag: a held piece can go anywhere on the page
          const tx = ptr.x
          const ty = ptr.y
          pc.vx += ((tx - pc.x) * 300 - pc.vx * 24) * dt
          pc.vy += ((ty - pc.y) * 300 - pc.vy * 24) * dt
          pc.x += pc.vx * dt
          pc.y += pc.vy * dt
        } else {
          const tx = c.x + pc.offX
          const ty = c.y + pc.offY + Math.sin(s.t * 1.1 + i * 2.1) * 0.035
          pc.vx += ((tx - pc.x) * 14 - pc.vx * 5.5) * dt
          pc.vy += ((ty - pc.y) * 14 - pc.vy * 5.5) * dt
          pc.x += pc.vx * dt
          pc.y += pc.vy * dt
        }
        pc.wobV += (-pc.wob * 150 - pc.wobV * 9) * dt
        pc.wob += pc.wobV * dt
      }

      // hover nudge: brushing past pushes the body a little
      if (!s.pull && !s.drag && s.t - ptr.seen < 0.25) {
        const dx = (ptr.x - c.x) / (CORE_R * 1.1)
        const dy = (ptr.y - c.y) / CORE_R
        const near = 1.25 - Math.hypot(dx, dy)
        if (near > 0) {
          const k = Math.min(1, near * 2.2)
          c.vx += ptr.vx * 0.6 * k * dt
          c.vy += ptr.vy * 0.6 * k * dt
          s.wobV += -ptr.vy * 0.9 * k * dt
        }
      }

      // blink
      if (s.blinkT > 0) {
        s.blinkT += dt
        s.blink = Math.sin(Math.min(1, s.blinkT / 0.17) * Math.PI)
        if (s.blinkT >= 0.17) {
          s.blinkT = 0
          s.blink = 0
          s.blinkIn = 2.2 + Math.random() * 3.4
        }
      } else {
        s.blink *= Math.max(0, 1 - dt * 12)
        s.blinkIn -= dt
        if (s.blinkIn <= 0) s.blinkT = 0.0001
      }

      // eyes: follow the pointer, or wander when nobody has touched the page
      let lx: number
      let ly: number
      if (s.t - ptr.seen > 2.8) {
        lx = Math.sin(s.t * 0.55) * 0.55 + Math.sin(s.t * 0.23 + 1.3) * 0.28
        ly = Math.sin(s.t * 0.8 + 0.4) * 0.32
      } else {
        const dx = ptr.x - c.x
        const dy = ptr.y - c.y
        const l = Math.hypot(dx, dy) || 1
        const gain = Math.min(1, l / 0.45)
        lx = clamp((dx / 1.5) * gain, -1, 1)
        ly = clamp((dy / 1.1) * gain, -1, 1)
      }
      const lookK = Math.min(1, dt * 8)
      s.look.x += (lx - s.look.x) * lookK
      s.look.y += (ly - s.look.y) * lookK
    }

    // ── Pointer handlers ──────────────────────────────────────────────────
    const onMove = (e: PointerEvent) => {
      const w = toWorld(e.clientX, e.clientY)
      const dt = clamp(state.t - ptr.t, 0.008, 0.05)
      if (ptr.seen > -50) {
        const vx = clamp((w.x - ptr.x) / dt, -7, 7)
        const vy = clamp((w.y - ptr.y) / dt, -7, 7)
        ptr.vx += (vx - ptr.vx) * 0.35
        ptr.vy += (vy - ptr.vy) * 0.35
      }
      ptr.x = w.x
      ptr.y = w.y
      ptr.t = state.t
      ptr.seen = state.t

      if (state.pull && e.pointerId === state.pull.id) {
        state.pull.targetX = w.x
        state.pull.targetY = w.y
        state.pull.moved = Math.max(
          state.pull.moved,
          Math.hypot(w.x - state.pull.startX, w.y - state.pull.startY),
        )
      }
      if (!ptr.down) {
        const over = hitsCore(w.x, w.y) || hitPiece(w.x, w.y) >= 0
        setCursor(over ? 'grab' : '')
      }
    }

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      if (document.documentElement.classList.contains('ji-on')) return
      const w = toWorld(e.clientX, e.clientY)
      ptr.x = w.x
      ptr.y = w.y
      ptr.t = state.t
      ptr.seen = state.t
      ptr.vx = 0
      ptr.vy = 0

      const pi = hitPiece(w.x, w.y)
      if (pi >= 0) {
        const pc = state.pieces[pi]
        state.drag = { id: e.pointerId, index: pi }
        pc.held = true
        ptr.down = true
        canvas.style.pointerEvents = 'auto'
        try {
          canvas.setPointerCapture(e.pointerId)
        } catch {
          /* ignore */
        }
        setCursor('grabbing')
        e.preventDefault()
        pc.wobV -= 1.0
        playJelly('poke')
        return
      }

      if (hitsCore(w.x, w.y)) {
        const c = state.core
        const dx = w.x - c.x
        const dy = w.y - c.y
        const len = Math.hypot(dx / (CORE_R * 0.98), dy / (CORE_R * 0.86)) || 1
        const ux = dx / (CORE_R * 0.98) / len
        const uy = dy / (CORE_R * 0.86) / len
        const hx = c.x + ux * CORE_R * 0.92
        const hy = c.y + uy * CORE_R * 0.8
        const dl = Math.hypot(ux, uy, 0.35) || 1
        state.dent = {
          hitX: hx, hitY: hy, hitZ: 0.34,
          dirX: ux / dl, dirY: uy / dl, dirZ: 0.35 / dl,
          amt: 0, target: 1,
        }
        state.pull = {
          id: e.pointerId,
          ax: hx - c.x,
          ay: hy - c.y,
          tipX: w.x, tipY: w.y, tipVX: 0, tipVY: 0,
          targetX: w.x, targetY: w.y,
          startX: w.x, startY: w.y,
          started: state.t, moved: 0, dist: 0,
        }
        ptr.down = true
        canvas.style.pointerEvents = 'auto'
        try {
          canvas.setPointerCapture(e.pointerId)
        } catch {
          /* ignore */
        }
        setCursor('grabbing')
        e.preventDefault()
        state.wobV -= 1.4
        playJelly('poke')
      }
    }

    const onUp = (e: PointerEvent) => {
      if (state.pull && state.pull.id === e.pointerId) {
        const pull = state.pull
        const c = state.core
        state.pull = null
        state.dent.target = 0
        const quick = state.t - pull.started < 0.42 && pull.moved < 0.14
        if (quick) {
          // tap: hop (and, when controlled, notify the parent)
          c.vy += 2.8
          state.wob += 0.15
          state.wobV -= 2.2
          if (formIndexRef.current === undefined) {
            state.formTarget = (state.formTarget + 1) % FORMS
            setFormIdx(state.formTarget)
          } else {
            onTapRef.current?.()
          }
          playJelly('boing')
        } else if (pull.dist > 0.2) {
          // let go: snap back with a boing
          state.wob += 0.08
          state.wobV -= 1.2
          c.vx -= (pull.tipX - (c.x + pull.ax)) * 0.8
          c.vy -= (pull.tipY - (c.y + pull.ay)) * 0.8
          playJelly('boing')
        }
        ptr.down = false
        canvas.style.pointerEvents = 'none'
        setCursor('')
        return
      }

      if (state.drag && state.drag.id === e.pointerId) {
        const idx = state.drag.index
        const pc = state.pieces[idx]
        state.drag = null
        pc.held = false
        ptr.down = false
        const c = state.core
        // dropped on or near the body: melt back in. The reach covers the
        // whole blob plus its soft edge, so any drop that looks like a hit
        // counts, not only a drop on the exact centre.
        const reach = CORE_R + pc.r * 1.2 + 0.18
        const onCore = Math.hypot(ptr.x - c.x, ptr.y - c.y) < CORE_R * 1.05
        if (Math.hypot(pc.x - c.x, pc.y - c.y) < reach || onCore) {
          pc.absorb = true
          state.wob += 0.06
          state.wobV += 1.2
          playJelly('gulp')
        } else {
          // stays where it was dropped, anywhere on the page
          pc.offX = pc.x - c.x
          pc.offY = pc.y - c.y
          pc.vx = clamp(ptr.vx * 0.55, -4, 4)
          pc.vy = clamp(ptr.vy * 0.55, -4, 4)
          pc.wobV += 1.6
          playJelly('pop')
        }
        canvas.style.pointerEvents = 'none'
        setCursor('')
      }
    }

    const onLeave = () => {
      if (!ptr.down) setCursor('')
    }

    // ── Frame loop ────────────────────────────────────────────────────────
    const frame = (now: number) => {
      if (!running) return
      raf = requestAnimationFrame(frame)
      const raw = lastNow ? now - lastNow : 16.7
      lastNow = now
      const dtMs = Math.min(raw, 50)
      const dt = Math.min(dtMs / 1000, 1 / 30)

      step(dt)
      frameNo++

      // auto-tune resolution on real frame times
      adaptFrames++
      adaptTime += raw
      if (adaptFrames >= 40) {
        const avg = adaptTime / adaptFrames
        adaptFrames = 0
        adaptTime = 0
        if (avg > 24 && quality > 0.6) {
          quality = Math.max(0.6, quality * 0.85)
          resize()
        } else if (avg < 15 && quality < 1) {
          quality = Math.min(1, quality * 1.08)
          resize()
        }
      }

      const busy =
        !!state.pull ||
        !!state.drag ||
        Math.abs(state.wobV) > 0.08 ||
        Math.abs(state.wob) > 0.004 ||
        Math.abs(state.core.vx) > 0.03 ||
        Math.abs(state.core.vy) > 0.03 ||
        state.formMoving ||
        state.t - ptr.seen < 1.2 ||
        state.blink > 0.01
      if (!busy && (frameNo & 1)) return
      draw()
    }

    const start = () => {
      if (running) return
      running = true
      lastNow = 0
      raf = requestAnimationFrame(frame)
    }
    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
    }

    // ── Lifecycle ─────────────────────────────────────────────────────────
    resize()
    draw()

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    window.addEventListener('pointercancel', onUp, { passive: true })
    window.addEventListener('scroll', updateRect, { passive: true })
    window.addEventListener('resize', updateRect, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: false })
    window.addEventListener('blur', onLeave)

    const ro = new ResizeObserver(() => {
      resize()
      if (!running) draw()
    })
    ro.observe(slot)

    let io: IntersectionObserver | null = null
    if (!alwaysOn) {
      io = new IntersectionObserver(
        (entries) => {
          visible = entries[0]?.isIntersecting ?? true
          if (visible && !document.hidden) start()
          else stop()
        },
        { threshold: 0.01 },
      )
      io.observe(wrap)
    } else {
      visible = true
    }

    const onVis = () => {
      if (document.hidden) stop()
      else if (visible) start()
    }
    document.addEventListener('visibilitychange', onVis)

    start()

    return () => {
      stop()
      ro.disconnect()
      if (io) io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      window.removeEventListener('scroll', updateRect)
      window.removeEventListener('resize', updateRect)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('blur', onLeave)
      setCursor('')
      dropCanvas()
      try {
        gl.deleteProgram(program)
        gl.deleteBuffer(buf)
        gl.deleteVertexArray(vao)
      } catch {
        /* context already gone */
      }
    }
  }, [])

  return (
    <div
      ref={wrapRef}
      className={`jelly-stage${calm ? ' jelly-stage--calm' : ''}${className ? ' ' + className : ''}`}
      role="group"
      aria-label="Interactive jelly friend. Tap it to change its role, pull a piece off, or drop pieces back to merge."
    >
      <div ref={slotRef} className="jelly-slot" style={size ? { height: size } : undefined}>
        {!fallback && <span className="jelly-shadow" aria-hidden="true" />}
        {fallback ? (
          <div
            className="jelly-dom"
            role="button"
            tabIndex={0}
            aria-label={`Change jelly form. Now ${FORM_NAMES[formIdx]}.`}
            onClick={cycleFormFallback}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                cycleFormFallback()
              }
            }}
          >
            <div className="jelly-dom__body">
              <FormIcon form={formIdx} />
              <span className="jelly-dom__shine" />
              <span className="jelly-dom__eye jelly-dom__eye--l" />
              <span className="jelly-dom__eye jelly-dom__eye--r" />
            </div>
          </div>
        ) : null}
      </div>
      {!compact && (
        <div className="jelly-caption">
          <p className="jelly-label" aria-live="polite">{FORM_NAMES[formIdx]}</p>
          <p className="jelly-hint" aria-hidden="true">
            Tap for next form · pull pieces off · drop to merge
          </p>
        </div>
      )}
    </div>
  )
}
