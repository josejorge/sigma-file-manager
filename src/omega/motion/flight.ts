// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: flight.ts
// Description: Lets the picture of a file fly to a folder, and a ring light up where something happened.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import type { getCurrentMotion } from './current-motion';
import type { Box } from './entry-changes';
import { getCenter } from './flight-targets';

type CurrentMotion = NonNullable<ReturnType<typeof getCurrentMotion>>;

const PICTURE_SELECTOR = '.omega-visual, .file-browser-grid-card__preview, svg, img';
/** More files than this fly as a group, so the last ones don't keep anyone waiting. */
export const MAX_FLIGHTS = 12;
/** A flight is longer than the other movements, because the eye has to follow it. */
const FLIGHT_FACTOR = 2.4;
/** Pixels that a file jumps up before it flies away. */
const JUMP = 46;
/** Large previews fly as something that can be told apart from its folder. */
const MAX_PICTURE_SIZE = 96;

export interface Picture {
  element: Element;
  box: Box;
}

export function getPicture(entryElement: HTMLElement): Picture | null {
  const element = entryElement.querySelector(PICTURE_SELECTOR);

  return element && {
    element,
    box: element.getBoundingClientRect(),
  };
}

/** Puts something above the page for as long as its animation takes. */
function showAbove(element: HTMLElement, box: Box, className: string) {
  element.className = className;
  element.inert = true;
  Object.assign(element.style, {
    left: `${box.left}px`,
    top: `${box.top}px`,
    width: `${box.width}px`,
    height: `${box.height}px`,
  });
  document.body.append(element);
}

/** Resolves when all of them arrived. */
export async function flyTo(pictures: Picture[], target: Box, current: CurrentMotion) {
  const goal = getCenter(target);

  await Promise.all(pictures.slice(0, MAX_FLIGHTS).map(async ({ element, box }, index) => {
    const start = getCenter(box);
    const rise = document.createElement('div');
    const flyer = document.createElement('div');
    const size = Math.min(1, MAX_PICTURE_SIZE / Math.max(box.width, box.height));
    const options: KeyframeAnimationOptions = {
      delay: index * current.stagger * 2,
      duration: current.duration * FLIGHT_FACTOR,
      fill: 'both',
    };
    rise.append(element.cloneNode(true));
    flyer.append(rise);
    showAbove(flyer, box, 'omega-flight');
    // Sideways and downwards have their own speed, which bends the path.
    flyer.animate([{}, { transform: `translateX(${goal.x - start.x}px)` }], {
      ...options,
      easing: 'cubic-bezier(0.45, 0, 0.75, 0.75)',
    });

    try {
      await rise.animate([
        {
          opacity: 1,
          transform: `scale(${size})`,
          easing: 'ease-out',
        },
        {
          offset: 0.3,
          opacity: 1,
          transform: `translateY(${-JUMP}px) scale(${size * 1.15}) rotate(-6deg)`,
          easing: 'cubic-bezier(0.5, 0, 0.8, 0.6)',
        },
        {
          opacity: 0.35,
          transform: `translateY(${goal.y - start.y}px) scale(${size * 0.25}) rotate(10deg)`,
        },
      ], options).finished;
    }
    finally {
      flyer.remove();
    }
  }));
}

export function lightUp(box: Box, current: CurrentMotion) {
  const ring = document.createElement('div');
  showAbove(ring, box, 'omega-ring');
  ring.animate([
    {
      opacity: 0,
      transform: 'scale(0.97)',
    },
    {
      offset: 0.3,
      opacity: 1,
      transform: 'none',
    },
    { opacity: 0 },
  ], {
    duration: current.duration * FLIGHT_FACTOR,
    easing: 'ease-out',
  }).finished.catch(() => {}).finally(() => ring.remove());
}
