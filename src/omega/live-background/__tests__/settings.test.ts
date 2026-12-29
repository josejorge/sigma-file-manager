// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: settings.test.ts
// Description: Checks that saved live background settings are always turned into valid ones.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { describe, expect, it } from 'vitest';
import { buildFragmentShader, SHADER_EFFECTS } from '../effects';
import { liveBackgroundMessages } from '../messages';
import {
  createDefaultLiveBackground,
  hexToRgb,
  LIVE_BACKGROUND_EFFECTS,
  LIVE_BACKGROUND_PRESETS,
  parseLiveBackground,
} from '../settings';

describe('live background settings', () => {
  it.each([undefined, null, 'text', 5])('uses the defaults when %s was saved', (saved) => {
    expect(parseLiveBackground(saved)).toEqual(createDefaultLiveBackground());
  });

  it('never saves power unless asked to', () => {
    expect(createDefaultLiveBackground().pauseWhenIdle).toBe(false);
  });

  it('keeps valid values', () => {
    const saved = {
      ...createDefaultLiveBackground(),
      effect: 'media',
      speed: 40,
      colors: ['#000000', '#FFFFFF', '#123abc'],
      mediaId: 'custom:cat.gif',
      pauseWhenIdle: true,
    };

    expect(parseLiveBackground(saved)).toEqual(saved);
  });

  it('repairs broken values', () => {
    const settings = parseLiveBackground({
      effect: 'removed-effect',
      speed: 9000,
      maxFps: 0,
      softness: Number.NaN,
      colors: ['red', '#ffffff', '#ffffff'],
      enabled: 'yes',
    });

    expect(settings).toEqual({
      ...createDefaultLiveBackground(),
      speed: 300,
      maxFps: 15,
    });
  });

  it('does not share colors between default settings', () => {
    createDefaultLiveBackground().colors[0] = '#000000';
    expect(createDefaultLiveBackground().colors[0]).not.toBe('#000000');
  });

  it('converts colors for the shaders', () => {
    expect(hexToRgb('#ff0033')).toEqual([1, 0, 0.2]);
  });

  it('has a name for every effect and preset', () => {
    expect(Object.keys(liveBackgroundMessages.effects)).toEqual([...LIVE_BACKGROUND_EFFECTS]);
    expect(Object.keys(liveBackgroundMessages.presets)).toEqual(LIVE_BACKGROUND_PRESETS.map(preset => preset.id));
  });

  it('builds a shader for every effect', () => {
    for (const effect of SHADER_EFFECTS) {
      expect(buildFragmentShader(effect)).toContain('vec4 effect(vec2 uv, vec2 p)');
    }
  });
});
