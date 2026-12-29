// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: flight.ts
// Description: Lets the picture of a file fly to a folder, and a ring light up where something happened.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 2.0.0

import type { CurrentMotion } from './current-motion';
import type { Box } from './entry-changes';
import { getCenter } from './flight-targets';
import { getFlightKeyframes } from './keyframes';

const PICTURE_SELECTOR = '.omega-visual, .file-browser-grid-card__preview, svg, img';
/** More files than this fly as a group, so the last ones don't keep anyone waiting. */
export const MAX_FLIGHTS = 12;
/** A flight is longer than the other movements, because the eye has to follow it. */
const FLIGHT_FACTOR = 2.4;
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
      duration: current.duration * FLIGHT_FACTOR * (current.flight.time ?? 1),
      fill: 'both',
    };
    rise.append(element.cloneNode(true));
    flyer.append(rise);
    showAbove(flyer, box, 'omega-flight');
    const { sideways, upAndDown } = getFlightKeyframes(current.flight, {
      x: goal.x - start.x,
      y: goal.y - start.y,
    }, size);
    flyer.animate(sideways, options);

    try {
      await rise.animate(upAndDown, options).finished;
    }
    finally {
      flyer.remove();
    }
  }));
}

export function lightUp(box: Box, current: CurrentMotion) {
  const ring = document.createElement('div');
  showAbove(ring, box, 'omega-ring');
  current.play(ring, 'arrive')?.finished.catch(() => {}).finally(() => ring.remove());
}
