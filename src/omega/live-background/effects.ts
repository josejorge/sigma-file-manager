// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: effects.ts
// Description: Shader source of every live background effect.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.2.0

/** Effects drawn by a shader. Each one has a `vec4 effect(vec2 uv, vec2 p)` function below. */
export const SHADER_EFFECTS = ['aurora', 'nebula', 'particles', 'waves', 'matrix', 'silk'] as const;
export type ShaderEffect = (typeof SHADER_EFFECTS)[number];

/** Rings on screen at the same time. */
export const MAX_RIPPLES = 4;

export const VERTEX_SHADER = `#version 300 es
// One triangle that covers the whole screen. Needs no vertex data.
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

/** Shared by all effects: inputs, noise and the final mix with the theme's color. */
const FRAGMENT_HEADER = `#version 300 es
precision highp float;
#define MAX_RIPPLES ${MAX_RIPPLES}
uniform vec2 uResolution;
uniform float uTime;      // Seconds, already multiplied by the speed.
uniform vec2 uMouse;      // 0 to 1, already smoothed.
uniform float uPulse;     // Jumps to 1 on navigation, then fades to 0.
uniform vec4 uRipples[MAX_RIPPLES];      // Position, progress from 0 to 1 (below 0 when unused) and force.
uniform vec3 uRippleColors[MAX_RIPPLES];
uniform float uIntensity;
uniform vec3 uBase;       // Follows the light or dark theme.
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;
out vec4 outColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y);
}

float fbm(vec2 p) {
  float sum = 0.0;
  float amplitude = 0.5;
  for (int octave = 0; octave < 5; octave++) {
    sum += amplitude * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    amplitude *= 0.5;
  }
  return sum;
}

// Blends the three colors along 0 to 1.
vec3 palette(float t) {
  t = clamp(t, 0.0, 1.0);
  return t < 0.5 ? mix(uColorA, uColorB, t * 2.0) : mix(uColorB, uColorC, t * 2.0 - 1.0);
}

float stars(vec2 p, float density) {
  vec2 cell = floor(p);
  float seed = hash(cell);
  vec2 center = vec2(hash(cell + 7.1), hash(cell + 3.7)) * 0.6 + 0.2;
  float twinkle = 0.6 + 0.4 * sin(uTime * (1.0 + seed * 3.0) + seed * 40.0);
  return step(1.0 - density, seed) * smoothstep(0.09, 0.0, length(fract(p) - center)) * twinkle;
}
`;

/** Returns the color in rgb and how strongly it covers the base color in a. */
const EFFECT_SOURCES: Record<ShaderEffect, string> = {
  // Curtains of light that hang from wavy lines, over a field of stars.
  aurora: `
vec4 effect(vec2 uv, vec2 p) {
  vec3 color = vec3(0.0);
  float amount = 0.0;
  for (int i = 0; i < 4; i++) {
    float layer = float(i);
    float drift = uTime * (0.05 + layer * 0.018);
    float sway = fbm(vec2(p.x * (0.7 + layer * 0.25) + drift, layer * 4.0 + uTime * 0.04));
    float line = 0.12 + layer * 0.13 + sway * 0.62 + (uMouse.y - 0.5) * 0.08 * (layer + 1.0);
    float height = uv.y - line;
    // Sharp at the bottom edge, fading upwards.
    float curtain = smoothstep(-0.035, 0.015, height) * exp(-max(height, 0.0) * (4.2 - layer * 0.5));
    float rays = 0.5 + 0.5 * fbm(vec2(p.x * 9.0 + drift * 6.0 + layer * 9.0, uv.y * 0.6 - uTime * 0.08));
    float near = 1.0 + 0.6 * exp(-abs(uv.x - uMouse.x) * 5.0);
    float light = curtain * rays * near * (0.75 + uPulse * 0.6);
    color += palette(sway * 0.6 + layer * 0.2 + height * 0.5) * light;
    amount += light;
  }
  float star = stars(p * 26.0, 0.10) * (1.0 - clamp(amount, 0.0, 1.0));
  color += vec3(star);
  amount += star;
  return vec4(color / max(amount, 0.001), amount);
}`,

  // Clouds folded into each other, with two layers of stars that follow the mouse.
  nebula: `
vec4 effect(vec2 uv, vec2 p) {
  vec2 view = p * 1.25 + (uMouse - 0.5) * 0.25;
  float t = uTime * 0.045;
  vec2 fold = vec2(fbm(view + t), fbm(view + vec2(5.2, 1.3) - t));
  vec2 swirl = vec2(fbm(view + 3.0 * fold + vec2(1.7, 9.2) + t * 1.4), fbm(view + 3.0 * fold + vec2(8.3, 2.8) - t));
  float cloud = fbm(view + 3.2 * swirl);
  float amount = smoothstep(0.28, 0.85, cloud) * (1.0 + uPulse * 0.7);
  vec3 color = palette(clamp(length(swirl) * 0.85 + cloud * 0.35 - 0.2, 0.0, 1.0));
  color += uColorC * pow(max(swirl.x, 0.0), 4.0) * 0.8;
  float star = stars(view * 18.0, 0.12) + stars(view * 34.0 + (uMouse - 0.5) * 2.0, 0.08);
  return vec4(mix(color, vec3(1.0), clamp(star, 0.0, 1.0)), amount + star);
}`,

  // Glowing dust at several depths. The mouse lights up and moves the closest dots.
  particles: `
vec4 effect(vec2 uv, vec2 p) {
  vec3 color = vec3(0.0);
  float amount = 0.0;
  vec2 mouse = vec2(uMouse.x * uResolution.x / uResolution.y, uMouse.y);
  for (int i = 0; i < 6; i++) {
    float depth = float(i) / 6.0;
    float scale = mix(11.0, 3.0, depth);
    vec2 q = p + (uMouse - 0.5) * depth * 0.18;
    q += vec2(uTime * 0.012 * (1.0 + depth), uTime * 0.022 * (0.6 + depth));
    q *= scale;
    vec2 cell = floor(q);
    float seed = hash(cell + float(i) * 17.0);
    if (seed < 0.35) continue;
    vec2 wander = vec2(sin(uTime * seed + seed * 30.0), cos(uTime * 0.8 * seed + seed * 70.0)) * 0.24;
    float d = length(fract(q) - 0.5 - wander);
    float size = mix(0.035, 0.11, depth) * (0.6 + seed * 0.7);
    float glow = smoothstep(size, 0.0, d) + 0.35 * exp(-d * 11.0) * smoothstep(0.5, 0.2, d);
    float lit = 0.55 + 1.1 * exp(-length(p - mouse) * 3.2) + uPulse * 0.9;
    float light = glow * lit * (0.6 + 0.4 * sin(uTime * (0.5 + seed) + seed * 50.0));
    color += palette(seed * 1.5 - 0.5) * light;
    amount += light;
  }
  float haze = 0.22 * fbm(p * 1.4 + uTime * 0.03);
  color += palette(uv.x) * haze;
  amount += haze;
  return vec4(color / max(amount, 0.001), amount);
}`,

  // Neon lines that ripple across the screen and rise near the mouse.
  waves: `
vec4 effect(vec2 uv, vec2 p) {
  vec3 color = vec3(0.0);
  float amount = 0.0;
  for (int i = 0; i < 14; i++) {
    float line = float(i) / 13.0;
    float bend = sin(p.x * (1.4 + line) + uTime * (0.22 + line * 0.15) + line * 4.0) * 0.13
      + sin(p.x * 3.1 - uTime * 0.31 + line * 7.0) * 0.045;
    bend += exp(-pow((uv.x - uMouse.x) * 3.5, 2.0)) * (uMouse.y - 0.5) * 0.35 * line;
    bend *= 1.0 + uPulse * 0.5;
    float d = abs(uv.y - (0.16 + line * 0.66 + bend));
    float light = 0.0016 / (d + 0.0016) + 0.16 * exp(-d * 22.0);
    light *= 0.5 + 0.5 * sin(line * 9.0 + uTime * 0.35 + p.x);
    color += palette(line + sin(uTime * 0.1 + p.x * 0.5) * 0.2) * light;
    amount += light;
  }
  return vec4(color / max(amount, 0.001), amount * 0.8);
}`,

  // Liquid folds of shiny fabric. Also the default home page banner.
  silk: `
float folds(vec2 q, float t) {
  // Each step bends the coordinates of the next one, which makes the folds flow into each other.
  for (int i = 1; i < 5; i++) {
    float n = float(i);
    q.x += 0.55 / n * sin(n * 1.7 * q.y + t + n * 0.9);
    q.y += 0.42 / n * cos(n * 1.4 * q.x - t * 0.8 + n * 1.7);
  }
  return sin(q.x * 1.6 + q.y * 1.9);
}

vec4 effect(vec2 uv, vec2 p) {
  float t = uTime * 0.16;
  vec2 q = p * 1.5 + (uMouse - 0.5) * 0.35;
  float height = folds(q, t);
  // The slope of the folds decides where the light catches them.
  vec2 e = vec2(0.012, 0.0);
  vec2 slope = vec2(folds(q + e, t) - height, folds(q + e.yx, t) - height) / e.x;
  vec3 normal = normalize(vec3(-slope * 0.42, 1.0));
  vec3 lamp = normalize(vec3((uMouse - 0.5) * 1.4 + vec2(-0.35, 0.5), 0.85));
  float diffuse = max(dot(normal, lamp), 0.0);
  float shine = pow(max(dot(normal, normalize(lamp + vec3(0.0, 0.0, 1.0))), 0.0), 38.0);
  float rim = pow(1.0 - normal.z, 2.0);
  vec3 color = palette(0.5 + 0.42 * height + 0.18 * sin(p.x * 1.3 - t)) * (0.12 + 0.95 * diffuse * diffuse);
  color += palette(0.5 - 0.5 * height) * rim * 0.45;
  color += vec3(1.0) * shine * (0.35 + uPulse * 0.4);
  return vec4(color, 1.0);
}`,

  // Falling columns of made-up characters, each a random 4 by 6 dot pattern.
  matrix: `
vec4 effect(vec2 uv, vec2 p) {
  float amount = 0.0;
  vec3 color = vec3(0.0);
  for (int i = 0; i < 2; i++) {
    float layer = float(i);
    vec2 grid = vec2(1.0, 0.62) * mix(96.0, 60.0, layer);
    vec2 q = (p + (uMouse - 0.5) * 0.04 * layer) * grid;
    vec2 cell = floor(q);
    float column = hash(vec2(cell.x, layer * 9.0 + 1.0));
    float rows = grid.y;
    float head = fract(column * 7.0 - uTime * (0.035 + column * 0.07)) * 1.5 - 0.25;
    float behind = cell.y / rows - head;
    float trail = step(0.0, behind) * exp(-behind * (4.0 + column * 5.0));
    float change = floor(uTime * (1.5 + column * 3.0) + hash(cell) * 9.0);
    vec2 dotCell = floor(fract(q) * vec2(5.0, 7.0));
    float inside = step(dotCell.x, 3.5) * step(dotCell.y, 5.5);
    float on = step(0.5, hash(dotCell + cell * 3.1 + change)) * inside;
    float first = step(0.0, behind) * step(behind, 1.0 / rows);
    float near = 1.0 + 0.9 * exp(-length(uv - uMouse) * 5.0) + uPulse * 0.8;
    float light = on * (trail * 0.8 + first) * near * mix(0.45, 1.0, layer);
    color += mix(palette(column), vec3(1.0), first * 0.4) * light;
    amount += light;
  }
  return vec4(color / max(amount, 0.001), amount);
}`,
};

export function buildFragmentShader(effect: ShaderEffect): string {
  return `${FRAGMENT_HEADER}${EFFECT_SOURCES[effect]}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec2 p = gl_FragCoord.xy / uResolution.y;
  // Rings from file operations bend the effect like a lens and leave some of their color.
  vec2 push = vec2(0.0);
  vec4 glow = vec4(0.0);
  for (int i = 0; i < MAX_RIPPLES; i++) {
    vec4 ripple = uRipples[i];
    if (ripple.z < 0.0) continue;
    vec2 away = p - ripple.xy;
    float distance = length(away);
    float rest = 1.0 - ripple.z;
    // Growing rings start fast and closing ones end fast.
    float radius = ripple.w > 0.0 ? (1.0 - rest * rest) * 1.5 : (1.0 - ripple.z * ripple.z) * 0.8;
    float fade = smoothstep(0.0, 0.12, ripple.z) * smoothstep(1.0, 0.55, ripple.z);
    float ring = exp(-pow((distance - radius) * 9.0, 2.0)) * fade;
    push -= away / max(distance, 0.001) * ring * 0.07 * ripple.w;
    float strength = ring * (0.5 + 0.12 * abs(ripple.w));
    glow += vec4(uRippleColors[i] * strength, strength);
  }
  vec4 light = effect(uv + push * vec2(uResolution.y / uResolution.x, 1.0), p + push);
  vec3 color = mix(uBase, light.rgb, clamp(light.a * uIntensity, 0.0, 1.0));
  color = mix(color, glow.rgb / max(glow.a, 0.001), min(glow.a, 0.7));
  // A little grain hides the color bands of smooth gradients.
  outColor = vec4(color + (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 128.0, 1.0);
}`;
}
