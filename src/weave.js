/**
 * The weave: the mathematics of a sikku kolam.
 *
 * Dots (pulli) sit at odd coordinates of a half-unit grid. Between every two neighbouring dots is a
 * node. The line travels diagonally from node to node, and each node decides what happens there:
 *
 *   CROSS  the line goes straight on and crosses itself
 *   VERT   a vertical mirror: the line bounces left/right
 *   HORZ   a horizontal mirror: the line bounces up/down
 *
 * The border always reflects, so the line can never leave. Every weave is therefore a set of closed
 * loops, and the whole picture is described by one small array of node states.
 */

export const CROSS = 0;
export const VERT = 1;
export const HORZ = 2;

/** @typedef {{ x: number, y: number }} Point */

export class Weave {
  /** @param {number} cols dots across @param {number} rows dots down */
  constructor(cols, rows) {
    if (!Number.isInteger(cols) || !Number.isInteger(rows) || cols < 1 || rows < 1) {
      throw new RangeError('a weave needs at least one dot in each direction');
    }
    this.cols = cols;
    this.rows = rows;
    this.width = 2 * cols;
    this.height = 2 * rows;
    this.state = new Uint8Array((this.width + 1) * (this.height + 1));
  }

  /** @param {number} x @param {number} y */
  index(x, y) {
    return y * (this.width + 1) + x;
  }

  /** @param {number} x @param {number} y */
  isBorder(x, y) {
    return x === 0 || y === 0 || x === this.width || y === this.height;
  }

  /** @param {number} x @param {number} y */
  get(x, y) {
    if (x === 0 || x === this.width) return VERT;
    if (y === 0 || y === this.height) return HORZ;
    return this.state[this.index(x, y)];
  }

  /** @param {number} x @param {number} y @param {number} state */
  set(x, y, state) {
    if ((x + y) % 2 === 0 || this.isBorder(x, y)) throw new RangeError(`(${x}, ${y}) is not an inner node`);
    this.state[this.index(x, y)] = state;
  }

  /** Inner nodes, row by row. @returns {Point[]} */
  nodes() {
    const out = [];
    for (let y = 1; y < this.height; y++) {
      for (let x = 1 + (y % 2); x < this.width; x += 2) out.push({ x, y });
    }
    return out;
  }

  /** The mirror that stands between the two dots beside this node. @param {Point} node */
  separator({ x }) {
    return x % 2 === 0 ? VERT : HORZ;
  }

  /**
   * Follow the line until every strand is used. Each unit step between two nodes is a strand, named
   * by the unit square it crosses, and each square holds exactly one strand.
   *
   * @returns {{ loops: Point[][], owner: Int32Array }} the loops, and which loop owns each square
   */
  trace() {
    const owner = new Int32Array(this.width * this.height).fill(-1);
    /** @type {Point[][]} */
    const loops = [];
    for (let sy = 0; sy < this.height; sy++) {
      for (let sx = 0; sx < this.width; sx++) {
        if (owner[sy * this.width + sx] !== -1) continue;
        const id = loops.length;
        /** @type {Point[]} */
        const loop = [];
        // The strand in a square joins the two corners whose coordinates have an odd sum.
        let x = sx;
        let y = (sx + sy) % 2 === 1 ? sy : sy + 1;
        let dx = 1;
        let dy = y === sy ? 1 : -1;
        for (;;) {
          const square = Math.min(y, y + dy) * this.width + Math.min(x, x + dx);
          if (owner[square] !== -1) break;
          owner[square] = id;
          loop.push({ x, y });
          x += dx;
          y += dy;
          const node = this.get(x, y);
          if (node === VERT) dx = -dx;
          else if (node === HORZ) dy = -dy;
        }
        loops.push(loop);
      }
    }
    return { loops, owner };
  }

  /** The loops owning the four strands that meet at a node: NW, NE, SW, SE. @param {Point} node @param {Int32Array} owner */
  strandsAt({ x, y }, owner) {
    const w = this.width;
    return [
      owner[(y - 1) * w + x - 1], owner[(y - 1) * w + x],
      owner[y * w + x - 1], owner[y * w + x],
    ];
  }
}
