# Ecosystem

A small, real-time ecosystem simulation made with [p5.js](https://p5js.org/).
Open `index.html` in a browser to watch it run.

## What you see

- Large colored squares are **plants**.
- Smaller colored squares are **bugs**.
- Color is a hue value and represents a simple genetic trait shared by plants and bugs.

## Simulation rules

Each frame draws the current ecosystem, then updates it:

1. Each bug spends energy to move.
2. A bug looks at its eight neighboring cells. If it finds plants, it eats the plant with the closest hue. Closer the hue, more the energy that it consumes. Otherwise, it moves to a random empty neighboring cell.
3. A bug that runs out of energy dies.
4. A bug with enough energy divides: a mutated child stays in its old cell and the parent moves to the eaten plant.
5. Plants occasionally grow to an empty neighboring cell and new stems mutate their hue slightly.

If all plants die, a new plant appears at the center. If bugs die out and enough plants exist, a new bug is created from a plant.
