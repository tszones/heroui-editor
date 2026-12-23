/** Below a header of the page, a little before the heading touches it. */
const REACH = 48;

const topOf = (id: string): number | undefined =>
  document.getElementById(id)?.getBoundingClientRect().top;

/** Follows the heading at the top of a page without an editor. */
export class ReadingPosition {
  /** The headings of the page, in order. */
  ids: readonly string[] = [];
  private id: string | null = null;
  /** A heading near the end cannot reach the top, so remember the choice. */
  private chosen: string | null = null;
  private frame = 0;
  private notify = () => {};

  getSnapshot = () => this.id;
  getServerSnapshot = () => null;

  subscribe = (notify: () => void) => {
    this.notify = notify;
    const events = new AbortController();
    const options = { signal: events.signal, capture: true, passive: true };
    for (const type of ['scroll', 'resize'])
      window.addEventListener(type, this.schedule, options);
    for (const type of ['wheel', 'touchmove', 'pointerdown', 'keydown'])
      window.addEventListener(type, this.release, options);
    this.schedule();
    return () => {
      events.abort();
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      this.notify = () => {};
    };
  };

  choose = (id: string) => {
    this.chosen = id;
    this.publish(id);
  };

  private release = () => {
    this.chosen = null;
  };

  private schedule = () => {
    this.frame ||= requestAnimationFrame(() => {
      this.frame = 0;
      this.publish(this.chosen ?? this.read());
    });
  };

  /** The headings lie one below the other, so halving finds it. */
  private read(): string | null {
    const { ids } = this;
    const first = ids[0] && document.getElementById(ids[0]);
    if (!first) return null;
    const room = [
      getComputedStyle(first).scrollMarginTop,
      getComputedStyle(document.documentElement).scrollPaddingTop,
    ].map((size) => Number.parseFloat(size) || 0);
    const line = room[0] + room[1] + REACH;
    let reached = 0;
    let below = ids.length;
    while (reached < below) {
      const middle = Math.floor((reached + below) / 2);
      if ((topOf(ids[middle]) ?? Number.POSITIVE_INFINITY) <= line)
        reached = middle + 1;
      else below = middle;
    }
    return ids[Math.max(reached - 1, 0)];
  }

  private publish(id: string | null) {
    if (id === this.id) return;
    this.id = id;
    this.notify();
  }
}
