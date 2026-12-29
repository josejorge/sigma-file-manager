// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: background-media.test.ts
// Description: Checks Lottie detection, pausing animated pictures, and converting videos.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { mount } from '@vue/test-utils';
import {
  beforeEach, describe, expect, it, vi,
} from 'vitest';
import { nextTick } from 'vue';
import { invoke } from '@tauri-apps/api/core';
import MediaCrossfadeLayer from '@/components/ui/media-crossfade/media-crossfade-layer.vue';
import { canConvert, conversions, convertVideo, getConversionErrorKey } from '../convert-video';
import { isLottie } from '../lottie';

vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(),
  Channel: class {
    onmessage?: (value: number) => void;
  },
}));
vi.mock('@tauri-apps/plugin-os', () => ({ platform: () => 'windows' }));

it.each([
  ['C:/media/a.json', true],
  ['http://asset.localhost/C%3A%2Fmedia%2Fa.LOTTIE?v=2', true],
  ['//?/D:/media\\a.json', true],
  ['C:/media/a.gif', false],
  ['C:/a.json/b.png', false],
  ['', false],
])('knows whether %s is a Lottie animation', (path, expected) => {
  expect(isLottie(path)).toBe(expected);
});

describe('pausing a picture', () => {
  const drawImage = vi.fn();

  beforeEach(() => {
    drawImage.mockClear();
    HTMLImageElement.prototype.decode = () => Promise.resolve();
    vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true);
    vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(40);
    vi.spyOn(HTMLImageElement.prototype, 'naturalHeight', 'get').mockReturnValue(30);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage } as never);
  });

  function isShown(wrapper: ReturnType<typeof mount>, tag: string) {
    return (wrapper.get(tag).element as HTMLElement).style.display !== 'none';
  }

  it('shows a still copy while paused, and the picture again afterwards', async () => {
    const wrapper = mount(MediaCrossfadeLayer, {
      props: {
        src: 'a.gif',
        type: 'image',
      },
    });
    expect(isShown(wrapper, 'canvas')).toBe(false);

    await wrapper.setProps({ paused: true });
    await nextTick();
    expect([isShown(wrapper, 'img'), isShown(wrapper, 'canvas')]).toEqual([false, true]);
    expect(wrapper.get('canvas').element).toMatchObject({
      width: 40,
      height: 30,
    });

    await wrapper.setProps({ paused: false });
    await nextTick();
    expect([isShown(wrapper, 'img'), isShown(wrapper, 'canvas')]).toEqual([true, false]);
    expect(drawImage).toHaveBeenCalledOnce();
  });
});

describe('converting a video', () => {
  it('is offered for videos only', () => {
    expect(canConvert('C:/a.MKV')).toBe(true);
    expect(canConvert('C:/a.png')).toBe(false);
  });

  it('reports the progress, and does not start twice', async () => {
    let finish!: (path: string) => void;
    vi.mocked(invoke).mockReturnValue(new Promise(resolve => (finish = resolve)));
    const result = convertVideo('C:/a.avi');
    const { onProgress } = vi.mocked(invoke).mock.calls[0][1] as { onProgress: { onmessage: (value: number) => void } };
    onProgress.onmessage(41.6);

    expect(conversions.get('C:/a.avi')).toBe(42);
    await expect(convertVideo('C:/a.avi')).resolves.toBeNull();
    finish('C:/a.mp4');
    await expect(result).resolves.toBe('C:/a.mp4');
    expect(conversions.size).toBe(0);
  });

  it('can be tried again after an error', async () => {
    vi.mocked(invoke).mockRejectedValue('no-codec');
    await expect(convertVideo('C:/b.avi')).rejects.toBe('no-codec');
    expect(conversions.size).toBe(0);
    expect(getConversionErrorKey('no-codec')).toBe('omega.backgroundMedia.noCodec');
    expect(getConversionErrorKey('disk full')).toBeNull();
  });
});

it('treats a video without a picture as one that can not be played', async () => {
  HTMLMediaElement.prototype.play = () => Promise.resolve();

  HTMLMediaElement.prototype.pause = () => {};

  HTMLMediaElement.prototype.load = () => {};

  const width = vi.spyOn(HTMLVideoElement.prototype, 'videoWidth', 'get').mockReturnValue(0);
  const wrapper = mount(MediaCrossfadeLayer, {
    props: {
      src: 'a.mp4',
      type: 'video',
    },
  });
  await wrapper.get('video').trigger('loadeddata');
  expect(wrapper.emitted()).toMatchObject({ error: [[]] });
  expect(wrapper.emitted('ready')).toBeUndefined();

  width.mockReturnValue(640);
  await wrapper.get('video').trigger('loadeddata');
  expect(wrapper.emitted('ready')).toHaveLength(1);
});
