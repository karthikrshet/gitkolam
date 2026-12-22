# How one line does it

## The grid

Dots sit in a grid. Halfway between every two neighbouring dots is a **node**. The line runs diagonally from node to node, and each node does one of three things:

| Node | What the line does |
| --- | --- |
| Crossing | goes straight on, over itself |
| Wall | bounces, keeping the two dots apart |
| Opening | bounces the other way, running around both dots together |

The edge of the grid always bounces the line back. It can never leave, so every drawing is made of closed loops.

With only crossings, a grid of *c* by *r* dots has exactly gcd(*c*, *r*) loops, a known result about mirror curves. The tests check it for all 81 grids up to 9 by 9.

## From days to nodes

Between two busy days: a crossing. Anywhere else: a wall. A busy month becomes a dense weave and a quiet day sits in its own ring.

Busy is measured against your own year. Normally any activity counts. If you are active nearly every day, that would draw a plain grid, so the bar rises until at most 65% of your days pass it.

At this point there are usually many separate loops.

## Why it can always become one line

Take a node where two *different* loops meet.

- If it is a wall, make it a crossing. The strands swap ends, and the two loops become one.
- If it is a crossing, make it a wall. Again the strands swap ends, and the two loops become one.

So each change removes exactly one loop. And while at least two loops remain, some node must touch both, because the grid is connected: walk from any strand to any other through shared nodes, and somewhere on the way the loop changes. So the process ends only when one loop is left. ∎

gitkolam opens walls first, so the woven, busy parts stay as they are. The order is shuffled by a hash of your name: the same person and the same year always give the same drawing.

The tests check this on 280 years, from completely empty to active every day, and on 300 random grids.

## The medallion

A 15 by 15 grid has 420 inner nodes. The turns and mirrors of a square sort them into 56 groups, and each week controls one group. Changing whole groups keeps the symmetry, but symmetry and a single line rarely fit together, so a medallion usually has several.
