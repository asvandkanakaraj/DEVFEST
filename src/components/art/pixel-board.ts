/** Pictures for the board beside the questions, 13 by 13. The first shows while no question is open. */
const PICTURES = [
  "....#####....|...#######...|..###...###..|..##.....##..|.........##..|........###..|......####...|.....###.....|.....##......|.....##......|.............|.....##......|.....##......",
  ".............|.............|#############|#...#.......#|#...#.###.#.#|....#........|....#.#####..|....#........|#...#.###.#.#|#...#.......#|#############|.............|.............",
  "..##.....##..|..##.....##..|#############|#############|#############|#...........#|#.##.##.##..#|#.##.##.##..#|#...........#|#.##.##.....#|#.##.##.....#|#...........#|#############",
  ".............|.............|..####.####..|.###########.|###.#####.###|##...###.#.##|###.#####.###|#############|#############|####.....####|###.......###|.#.........#.|.............",
  ".............|...##...##...|..####.####..|..####.####..|...##...##...|.............|..####.####..|.###########.|#############|#############|#############|.............|.............",
  "....#####....|..###...###..|.##.......##.|.##.......##.|.##..#.#..##.|.##..###..##.|..##..#..##..|...##.#.##...|....##.##....|....#####....|.............|....#####....|.....###.....",
  ".##..........|.###########.|.############|.############|.############|.###########.|.##..........|.##..........|.##..........|.##..........|.##..........|.##..........|####.........",
  "......#......|.....###.....|...#######...|..#########..|..#########..|..#########..|..#########..|..#########..|.###########.|#############|.............|.....###.....|......#......",
].map((p) => p.split("|"));
const N = 17, PAD = 2;

/** A wall of square lamps. Changing the picture runs across it from a corner; a slow ripple keeps it alive. */
export class PixelBoard {
  private lit = new Float32Array(N * N);
  private pic = 0;
  private since = 99;
  private time = 0;
  private last = 0;
  private raf = 0;
  private c: CanvasRenderingContext2D;
  constructor(private cv: HTMLCanvasElement, private pink: string) {
    this.c = cv.getContext("2d")!;
    for (let i = 0; i < N * N; i++) this.lit[i] = this.want(i);
  }
  private want(i: number) {
    const x = (i % N) - PAD, y = Math.floor(i / N) - PAD;
    return PICTURES[this.pic][y]?.[x] === "#" ? 1 : 0;
  }
  show(k: number) {
    if (k === this.pic) return;
    this.pic = k;
    this.since = 0;
    if (!this.raf) {
      for (let i = 0; i < N * N; i++) this.lit[i] = this.want(i);
      this.draw(0);
    }
  }
  resize(px: number) {
    const d = Math.min(devicePixelRatio || 1, 2);
    this.cv.width = this.cv.height = Math.round(px * d);
    this.draw(0);
  }
  private draw(dt: number) {
    const { c, cv, lit } = this;
    this.time += dt;
    this.since += dt;
    const u = cv.width / N, e = 1 - Math.exp(-dt * 13);
    c.clearRect(0, 0, cv.width, cv.height);
    for (let i = 0; i < N * N; i++) {
      const x = i % N, y = Math.floor(i / N);
      if (this.since > (x + y) * 0.018) lit[i] += (this.want(i) - lit[i]) * e;
      const wave = Math.sin(this.time * 1.7 - Math.hypot(x - N / 2, y - N / 2) * 0.75);
      const s = u * (0.15 + 0.04 * wave + lit[i] * (0.67 + 0.06 * wave));
      c.fillStyle = lit[i] > 0.12 ? this.pink : "rgb(255 255 255 / 0.3)";
      c.fillRect((x + 0.5) * u - s / 2, (y + 0.5) * u - s / 2, s, s);
    }
  }
  start() {
    if (this.raf) return;
    this.last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.draw(dt);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
}
