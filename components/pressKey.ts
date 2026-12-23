import type { KeyboardEvent } from 'react';

/** for elements with role="button": Enter and Space do what a click does */
export function pressKey(e: KeyboardEvent<HTMLElement>) {
  // a real button inside handles its own keys
  if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
  e.preventDefault();
  e.currentTarget.click();
}
