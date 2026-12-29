// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: renderer.ts
// Description: Draws a shader effect on a canvas with WebGL 2. Knows nothing about Vue.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 2.0.0

import { buildFragmentShader, MAX_RIPPLES, VERTEX_SHADER } from './effects';
import type { ShaderEffect } from './effects';
import { REACTION_SECONDS } from './reactions';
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
  'uResolution', 'uTime', 'uMouse', 'uPulse', 'uIntensity', 'uRipples', 'uRippleColors', 'uBase', 'uColorA', 'uColorB', 'uColorC',
] as const;
type UniformName = (typeof UNIFORM_NAMES)[number];

const DARK_BASE: [number, number, number] = [0.02, 0.025, 0.05];
const LIGHT_BASE: [number, number, number] = [0.9, 0.93, 0.98];
const PERCENT = 100;
/** How fast the mouse position and the pulse follow, per second. */
const MOUSE_FOLLOW_RATE = 4;
const PULSE_FADE_RATE = 2.2;
const COLOR_FOLLOW_RATE = 3;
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

  return shader;
}

type Rgb = [number, number, number];

interface Ripple {
  /** 0 to 1, from the bottom left. */
  x: number;
  y: number;
  force: number;
  color: Rgb;
  seconds: number;
}

/** `onReady` is called when the effect is on screen, or can't be. */
export function createRenderer(
  canvas: HTMLCanvasElement,
  initialOptions: RendererOptions,
  onReady: () => void = () => {},
) {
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
  // Lets the graphics card prepare an effect while the app goes on.
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  let options = initialOptions;
  let program: WebGLProgram | null = null;
  let loading: {
    program: WebGLProgram;
    shaders: WebGLShader[];
  } | null = null;
  let loadRequest = 0;
  let uniforms = {} as Record<UniformName, WebGLUniformLocation | null>;
  let frameRequest = 0;
  let lastFrameAt = 0;
  let time = Math.random() * 100;
  let pulse = 0;
  let ripples: Ripple[] = [];
  let colors = initialOptions.colors.map(hexToRgb);
  const rippleValues = new Float32Array(MAX_RIPPLES * 4);
  const rippleColors = new Float32Array(MAX_RIPPLES * 3);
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
    gl.deleteProgram(loading?.program ?? null);
    loading = {
      program: newProgram,
      shaders: [vertexShader, fragmentShader],
    };
    cancelAnimationFrame(loadRequest);
    finishLoading();
  }

  /** Asking for any other result before it is complete would make the whole app wait. */
  function finishLoading() {
    if (!loading || gl.isContextLost()) {
      return;
    }

    const { program: newProgram, shaders } = loading;

    if (parallel && !gl.getProgramParameter(newProgram, parallel.COMPLETION_STATUS_KHR)) {
      loadRequest = requestAnimationFrame(finishLoading);
      return;
    }

    loading = null;

    if (!gl.getProgramParameter(newProgram, gl.LINK_STATUS)) {
      const problems = shaders.map(shader => gl.getShaderInfoLog(shader)).filter(Boolean).join('\n');
      console.error('The shader effect could not start:', problems || gl.getProgramInfoLog(newProgram));
      gl.deleteProgram(newProgram);
    }
    else {
      gl.deleteProgram(program);
      program = newProgram;
      gl.useProgram(program);
      uniforms = Object.fromEntries(
        UNIFORM_NAMES.map(name => [name, gl.getUniformLocation(newProgram, name)]),
      ) as typeof uniforms;
      draw(0);
    }

    // The program keeps what it needs.
    shaders.forEach(shader => gl.deleteShader(shader));
    onReady();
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

  function updateRipples(seconds: number) {
    ripples = ripples
      .map(ripple => ({
        ...ripple,
        seconds: ripple.seconds + seconds,
      }))
      .filter(ripple => ripple.seconds < REACTION_SECONDS);
    rippleValues.fill(-1);
    ripples.forEach(({ x, y, force, color, seconds: age }, index) => {
      // The shader measures in heights of the canvas.
      rippleValues.set([(x * canvas.width) / canvas.height, y, age / REACTION_SECONDS, force], index * 4);
      rippleColors.set(color, index * 3);
    });
    gl.uniform4fv(uniforms.uRipples, rippleValues);
    gl.uniform3fv(uniforms.uRippleColors, rippleColors);
  }

  /** While paused there are no next frames, so new colors are there at once. */
  function updateColors(seconds: number) {
    const follow = frameRequest ? 1 - Math.exp(-seconds * COLOR_FOLLOW_RATE) : 1;
    colors = options.colors.map((color, index) => (
      hexToRgb(color).map((target, channel) => {
        const now = colors[index][channel];

        return now + (target - now) * follow;
      }) as Rgb
    ));
  }

  function draw(seconds: number) {
    if (!program) {
      return;
    }

    resize();
    updateRipples(seconds);
    updateColors(seconds);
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
    gl.uniform3fv(uniforms.uColorA, colors[0]);
    gl.uniform3fv(uniforms.uColorB, colors[1]);
    gl.uniform3fv(uniforms.uColorC, colors[2]);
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
    loading = null;
    loadEffect();
  }

  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);
  loadEffect();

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
    /** 0 to 1, from the bottom left. Nothing happens while paused. */
    startRipple(x: number, y: number, force: number, color: string) {
      if (frameRequest) {
        ripples = [...ripples, {
          x,
          y,
          force,
          color: hexToRgb(color),
          seconds: 0,
        }].slice(-MAX_RIPPLES);
      }
    },
    startPulse() {
      pulse = 1;
    },
    destroy() {
      setPlaying(false);
      cancelAnimationFrame(loadRequest);
      gl.deleteProgram(loading?.program ?? null);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

export type Renderer = ReturnType<typeof createRenderer>;
