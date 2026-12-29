// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: renderer.ts
// Description: Draws a shader effect on a canvas with WebGL 2. Knows nothing about Vue.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { VERTEX_SHADER, buildFragmentShader } from './effects';
import type { ShaderEffect } from './effects';
import { hexToRgb } from './settings';
import type { LiveBackgroundColors } from './settings';

export type RendererOptions = {
  effect: ShaderEffect;
  colors: LiveBackgroundColors;
  speed: number;
  intensity: number;
  quality: number;
  maxFps: number;
  isDark: boolean;
};

const UNIFORM_NAMES = [
  'uResolution', 'uTime', 'uMouse', 'uPulse', 'uIntensity', 'uBase', 'uColorA', 'uColorB', 'uColorC',
] as const;
type UniformName = (typeof UNIFORM_NAMES)[number];

const DARK_BASE: [number, number, number] = [0.02, 0.025, 0.05];
const LIGHT_BASE: [number, number, number] = [0.9, 0.93, 0.98];
const PERCENT = 100;
/** How fast the mouse position and the pulse follow, per second. */
const MOUSE_FOLLOW_RATE = 4;
const PULSE_FADE_RATE = 2.2;
/** A long gap, such as after a pause, must not make the animation jump. */
const MAX_FRAME_SECONDS = 0.1;
/** Screens rarely hit their frame times exactly. Without this, a 60 fps limit would skip frames. */
const FRAME_TOLERANCE_MS = 2;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);

  if (!shader) {
    throw new Error('Could not create a shader');
  }

  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
    throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader error');
  }

  return shader;
}

export function createRenderer(canvas: HTMLCanvasElement, initialOptions: RendererOptions) {
  const context = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: 'high-performance',
  });

  if (!context) {
    throw new Error('WebGL 2 is not available');
  }

  const gl = context;
  let options = initialOptions;
  let program: WebGLProgram | null = null;
  let uniforms = {} as Record<UniformName, WebGLUniformLocation | null>;
  let frameRequest = 0;
  let lastFrameAt = 0;
  let time = Math.random() * 100;
  let pulse = 0;
  const mouse = {
    x: 0.5,
    y: 0.5,
  };
  const mouseTarget = {
    x: 0.5,
    y: 0.5,
  };

  function loadEffect() {
    const vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, buildFragmentShader(options.effect));
    const newProgram = gl.createProgram();
    gl.attachShader(newProgram, vertexShader);
    gl.attachShader(newProgram, fragmentShader);
    gl.linkProgram(newProgram);
    // The program keeps what it needs.
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    gl.deleteProgram(program);
    program = newProgram;
    gl.useProgram(program);
    uniforms = Object.fromEntries(
      UNIFORM_NAMES.map(name => [name, gl.getUniformLocation(newProgram, name)]),
    ) as typeof uniforms;
  }

  function resize() {
    const scale = (window.devicePixelRatio * options.quality) / PERCENT;
    const width = Math.max(1, Math.round(canvas.clientWidth * scale));
    const height = Math.max(1, Math.round(canvas.clientHeight * scale));

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
  }

  function draw(seconds: number) {
    resize();
    time += (seconds * options.speed) / PERCENT;
    pulse *= Math.exp(-seconds * PULSE_FADE_RATE);
    const follow = 1 - Math.exp(-seconds * MOUSE_FOLLOW_RATE);
    mouse.x += (mouseTarget.x - mouse.x) * follow;
    mouse.y += (mouseTarget.y - mouse.y) * follow;

    gl.uniform2f(uniforms.uResolution, canvas.width, canvas.height);
    gl.uniform1f(uniforms.uTime, time);
    gl.uniform2f(uniforms.uMouse, mouse.x, mouse.y);
    gl.uniform1f(uniforms.uPulse, pulse);
    gl.uniform1f(uniforms.uIntensity, options.intensity / PERCENT);
    gl.uniform3fv(uniforms.uBase, options.isDark ? DARK_BASE : LIGHT_BASE);
    gl.uniform3fv(uniforms.uColorA, hexToRgb(options.colors[0]));
    gl.uniform3fv(uniforms.uColorB, hexToRgb(options.colors[1]));
    gl.uniform3fv(uniforms.uColorC, hexToRgb(options.colors[2]));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function onFrame(now: number) {
    frameRequest = requestAnimationFrame(onFrame);
    const elapsedMs = now - lastFrameAt;

    if (elapsedMs + FRAME_TOLERANCE_MS < 1000 / options.maxFps) {
      return;
    }

    lastFrameAt = now;
    draw(Math.min(elapsedMs / 1000, MAX_FRAME_SECONDS));
  }

  function setPlaying(isPlaying: boolean) {
    cancelAnimationFrame(frameRequest);
    frameRequest = isPlaying ? requestAnimationFrame(onFrame) : 0;
  }

  // The graphics driver can drop the context, for example after sleep.
  function onContextLost(event: Event) {
    event.preventDefault();
  }

  function onContextRestored() {
    program = null;
    loadEffect();
  }

  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);
  loadEffect();
  draw(0);

  return {
    setPlaying,
    setOptions(newOptions: RendererOptions) {
      const hasNewEffect = newOptions.effect !== options.effect;
      options = newOptions;

      if (hasNewEffect) {
        loadEffect();
      }

      // Shows the change even while paused.
      draw(0);
    },
    /** 0 to 1, from the bottom left. */
    setMouse(x: number, y: number) {
      mouseTarget.x = x;
      mouseTarget.y = y;
    },
    startPulse() {
      pulse = 1;
    },
    destroy() {
      setPlaying(false);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

export type Renderer = ReturnType<typeof createRenderer>;
