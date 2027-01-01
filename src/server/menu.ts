const STEADY = 6;
const MOST_LOOKS = 60;

/**
 * Looks every `everyMs` whether Figma's menu offers the plugin, until it has six times in a row; false when it never settles.
 * A file that opens shows the last file's menu for a moment and none while it loads. A click then starts the plugin in a file
 * that isn't ready, and the next one leaves Figma unable to start it there again ("Cannot create two CppVm objects").
 */
export async function untilSteady(offered: () => Promise<boolean>, everyMs: number): Promise<boolean> {
  for (let looks = 0, seen = 0; looks < MOST_LOOKS; looks += 1) {
    seen = (await offered()) ? seen + 1 : 0;
    if (seen === STEADY) return true;
    await new Promise((resolve) => setTimeout(resolve, everyMs));
  }
  return false;
}

/**
 * Waits until nobody has touched keyboard or mouse for `stillMs`, at most `mostMs`. What is typed while Figma is in front
 * lands in the design, and the plugin may not start.
 */
export async function untilStill(idleMs: () => Promise<number>, { stillMs, mostMs, everyMs }: { stillMs: number; mostMs: number; everyMs: number }): Promise<void> {
  for (const end = Date.now() + mostMs; (await idleMs()) < stillMs && Date.now() < end; ) await new Promise((resolve) => setTimeout(resolve, everyMs));
}
