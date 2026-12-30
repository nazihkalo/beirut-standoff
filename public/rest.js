// Short pauses while the city is built, so that the browser can draw, answer and tidy its memory.
/** Lets everything that waits have its turn, and comes back at once. Unlike a timer it is not slowed down in a tab that nobody looks at. */
export const soon = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
/** Waits until what was just changed is on the screen. A hidden tab draws nothing, so there it does not wait; the timer is for a tab that is hidden right now. */
export const paint = () => (document.hidden ? soon() : new Promise((r) => { const t = setTimeout(r, 250); requestAnimationFrame(() => { clearTimeout(t); soon().then(r); }); }));
