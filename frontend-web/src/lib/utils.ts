import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { TouchEvent, WheelEvent } from "react";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Prevents wheel/touch scroll events from bubbling to react-remove-scroll
 * (used by Radix Dialog), which otherwise blocks trackpad scrolling inside
 * portaled dropdowns, popovers, and custom scroll areas.
 */
export const preventScrollLockPropagation = {
  onWheel: (e: WheelEvent) => {
    e.stopPropagation();
  },
  onTouchMove: (e: TouchEvent) => {
    e.stopPropagation();
  },
};
