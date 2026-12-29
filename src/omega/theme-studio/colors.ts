// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: colors.ts
// Description: Color math of the Theme studio: accents, tinted surfaces and the main colors of a picture.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

/** Hue in degrees, saturation and lightness in percent. */
export type Hsl = [hue: number, saturation: number, lightness: number];

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function rgbToHsl(red: number, green: number, blue: number): Hsl {
  const [r, g, b] = [red / 255, green / 255, blue / 255];
  const max = Math.max(r, g, b);
  const range = max - Math.min(r, g, b);
  const lightness = max - range / 2;

  if (range === 0) {
    return [0, 0, lightness * 100];
  }

  let hue = (r - g) / range + 4;

  if (max === r) {
    hue = ((g - b) / range + 6) % 6;
  }
  else if (max === g) {
    hue = (b - r) / range + 2;
  }

  return [hue * 60, range / (1 - Math.abs(2 * lightness - 1)) * 100, lightness * 100];
}

export function hexToHsl(hex: string): Hsl {
  const value = Number.parseInt(hex.slice(1), 16);

  return rgbToHsl(value >> 16, (value >> 8) & 255, value & 255);
}

export function hslToHex([hue, saturation, lightness]: Hsl): string {
  const amplitude = saturation / 100 * Math.min(lightness / 100, 1 - lightness / 100);

  function channel(offset: number) {
    const position = (offset + hue / 30) % 12;
    const value = lightness / 100 - amplitude * Math.max(-1, Math.min(position - 3, 9 - position, 1));

    return Math.round(value * 255).toString(16).padStart(2, '0');
  }

  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

function formatHsl([hue, saturation, lightness]: Hsl): string {
  return `${Math.round(hue)} ${Math.round(saturation)}% ${Math.round(lightness)}%`;
}

const THEME_COLOR = /^\s*([\d.]+)(?:deg)?\s+([\d.]+)%\s+([\d.]+)%\s*(\/.*)?$/;
const TINTED_SATURATION = 46;

/**
 * Gives a theme's surface color the hue of the accent. Both numbers are percentages. Colors in
 * a form that is not known are left as they are, as undefined.
 */
export function tintSurface(color: string, accentHue: number, tint: number, brightness: number): string | undefined {
  const match = THEME_COLOR.exec(color);

  if (!match) {
    return undefined;
  }

  const [hue, saturation, lightness] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const newColor = formatHsl([
    tint > 0 ? accentHue : hue,
    saturation + (TINTED_SATURATION - saturation) * tint / 100,
    clamp(lightness + brightness, 0, 100),
  ]);

  return match[4] ? `${newColor} ${match[4].trim()}` : newColor;
}

/** Keeps the accent readable as text and as a button color, whatever color was picked. */
export function getAccentVariables(hex: string, isDark: boolean): Record<string, string> {
  const [hue, saturation, lightness] = hexToHsl(hex);
  const accent: Hsl = [hue, saturation, isDark ? clamp(lightness, 58, 72) : clamp(lightness, 28, 42)];

  return {
    '--primary': formatHsl(accent),
    // Dark text on the light accents of the dark theme, and the other way around.
    '--primary-foreground': formatHsl([hue, Math.min(saturation, 40), isDark ? 8 : 98]),
    '--ring': formatHsl([hue, saturation, isDark ? 75 : 40]),
  };
}

const HUE_BUCKETS = 24;

/** The most striking colors of a picture, strongest first. Undefined when it has hardly any color. */
export function pickPalette(pixels: Uint8ClampedArray): [string, string, string] | undefined {
  const buckets = Array.from({ length: HUE_BUCKETS }, () => ({
    weight: 0,
    saturation: 0,
    lightness: 0,
  }));

  for (let index = 0; index < pixels.length; index += 4) {
    const [hue, saturation, lightness] = rgbToHsl(pixels[index], pixels[index + 1], pixels[index + 2]);
    // Vivid colors of medium lightness count most. Black, white and gray don't count.
    const weight = saturation / 100 * (1 - Math.abs(lightness - 50) / 50) * (pixels[index + 3] / 255);
    const bucket = buckets[Math.floor(hue / 360 * HUE_BUCKETS) % HUE_BUCKETS];
    bucket.weight += weight;
    bucket.saturation += saturation * weight;
    bucket.lightness += lightness * weight;
  }

  const pixelCount = pixels.length / 4;
  const colors = buckets
    .map((bucket, index) => ({
      ...bucket,
      hue: (index + 0.5) / HUE_BUCKETS * 360,
    }))
    .filter(({ weight }) => weight > pixelCount * 0.004)
    .sort((left, right) => right.weight - left.weight)
    .slice(0, 3)
    .map(({ hue, weight, saturation, lightness }) => hslToHex([
      hue,
      clamp(saturation / weight, 45, 95),
      clamp(lightness / weight, 45, 70),
    ]));

  return colors.length === 0
    ? undefined
    : [colors[0], colors[1] ?? colors[0], colors[2] ?? colors[1] ?? colors[0]];
}
