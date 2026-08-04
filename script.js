const CELL_SIZE = 4;
const GRID_SIZE = Math.floor((Math.min(innerHeight, innerWidth) - 1) / CELL_SIZE);
const CANVAS_SIZE = GRID_SIZE * CELL_SIZE;
const TARGET_FRAME_RATE = 10;

const HUE_RANGE = 360;
const HUE_COLORS = Array.from(
    { length: HUE_RANGE },
    (_, hue) => `hsl(${hue}, 100%, 60%)`
);
const PLANT_GROWTH_CHANCE = 0.2;
const PLANT_MUTATION_RANGE = 4;

const BUG_START_ENERGY = 80;
const BUG_WALK_ENERGY_COST = 6;
const BUG_MAX_FOOD_ENERGY = 12;
const BUG_DIVISION_ENERGY = 160;
const BUG_MUTATION_RANGE = 10;
const BUG_INSET = Math.floor(CELL_SIZE / 4);
const BUG_SIZE = Math.floor(CELL_SIZE / 2);

// Positions are stored as row * GRID_SIZE + column, avoiding per-frame string parsing.
let plants = new Map();
let bugs = new Map();

// A bug can inspect at most eight cells. Reusing these avoids per-bug allocations.
const openNeighborPositions = new Array(8);
let canvasContext;

function getPosition(col, row) {
    return row * GRID_SIZE + col;
}

function getCol(position) {
    return position % GRID_SIZE;
}

function getRow(position) {
    return Math.floor(position / GRID_SIZE);
}

// Bug state is stored compactly as energy * 360 + hue.
function getBugHue(state) {
    return wrapHue(state % HUE_RANGE);
}

function getBugEnergy(state) {
    return Math.floor(state / HUE_RANGE);
}

function packBugState(hue, energy) {
    return energy * HUE_RANGE + hue;
}

function hueDifference(firstHue, secondHue) {
    const directDifference = Math.abs(firstHue - secondHue);

    return Math.min(directDifference, HUE_RANGE - directDifference);
}

function wrapHue(hue) {
    return (HUE_RANGE + hue) % HUE_RANGE;
}

function randomWithMax(length) {
    return Math.floor(random(length));
}

function mutateHue(hue, mutationRange) {
    return wrapHue(hue + mutationRange - Math.round(random(mutationRange * 2)));
}

function randomMapKey(map) {
    const selectedIndex = randomWithMax(map.size);
    let currentIndex = 0;

    for (const key of map.keys()) {
        if (currentIndex === selectedIndex) {
            return key;
        }

        currentIndex++;
    }
}

function isInBounds(index) {
    return index >= 0 && index < GRID_SIZE;
}

function updateBugs() {
    const nextBugs = new Map();
    const currentBugs = bugs;
    const currentPlants = plants;

    currentBugs.forEach((state, position) => {
        let energy = getBugEnergy(state) - BUG_WALK_ENERGY_COST;

        if (energy >= 0) {
            const col = getCol(position);
            const row = getRow(position);

            const hue = getBugHue(state);

            let openPositionCount = 0;
            let hasFood = false;

            let bestFoodValue = -1;
            let bestFoodPosition = -1;

            for (let colOffset = 0; colOffset < 3; colOffset++) {
                const neighborCol = col + colOffset - 1;

                if (!isInBounds(neighborCol)) {
                    continue;
                }

                for (let rowOffset = 0; rowOffset < 3; rowOffset++) {
                    if (colOffset === 1 && rowOffset === 1) {
                        continue;
                    }

                    const neighborRow = row + rowOffset - 1;

                    if (!isInBounds(neighborRow)) {
                        continue;
                    }

                    const neighborPosition = getPosition(neighborCol, neighborRow);
                    const plantHue = currentPlants.get(neighborPosition);

                    if (typeof plantHue !== 'undefined') {
                        const foodValue = 180 - hueDifference(hue, plantHue);

                        if (foodValue > bestFoodValue) {
                            bestFoodValue = foodValue;
                            bestFoodPosition = neighborPosition;
                        }

                        hasFood = true;
                    }
                    else if (!currentBugs.has(neighborPosition) && !nextBugs.has(neighborPosition)) {
                        openNeighborPositions[openPositionCount] = neighborPosition;
                        openPositionCount++;
                    }
                }
            }

            if (!hasFood) {
                if (openPositionCount > 0) {
                    const nextPosition = openNeighborPositions[randomWithMax(openPositionCount)];

                    nextBugs.set(nextPosition, packBugState(hue, energy));
                }
                else {
                    nextBugs.set(position, packBugState(hue, energy));
                }
            }
            else {
                const foodEnergy = Math.floor(BUG_MAX_FOOD_ENERGY * (bestFoodValue / 180));
                const foodPosition = bestFoodPosition;

                currentPlants.delete(foodPosition);

                energy += foodEnergy;

                if (energy >= BUG_DIVISION_ENERGY) {
                    if (energy - BUG_START_ENERGY > 0) {
                        const newBugHue = mutateHue(hue, BUG_MUTATION_RANGE);
                        const newBugState = packBugState(newBugHue, BUG_START_ENERGY);

                        energy -= BUG_START_ENERGY;

                        nextBugs.set(position, newBugState);
                    }
                }

                const bugState = packBugState(hue, energy);

                nextBugs.set(foodPosition, bugState);
            }
        }
    });

    bugs = nextBugs;
}

function updatePlants() {
    const currentBugs = bugs;

    plants.forEach((plantHue, currentPosition) => {
        if (random() < PLANT_GROWTH_CHANCE) {
            const rowOffset = Math.floor(random() * 3);
            const colOffset = Math.floor(random() * 3);

            const newCol = getCol(currentPosition) + colOffset - 1;
            const newRow = getRow(currentPosition) + rowOffset - 1;

            if (isInBounds(newCol) && isInBounds(newRow)) {
                const newPlantPosition = getPosition(newCol, newRow);

                if (!plants.has(newPlantPosition) && !currentBugs.has(newPlantPosition)) {
                    const newPlantHue = mutateHue(plantHue, PLANT_MUTATION_RANGE);

                    plants.set(newPlantPosition, newPlantHue);
                }
            }
        }
    });
}

function ensurePopulationExists() {
    if (plants.size === 0) {
        const centerPosition = getPosition(
            Math.floor(GRID_SIZE / 2),
            Math.floor(GRID_SIZE / 2)
        );

        plants.set(centerPosition, randomWithMax(HUE_RANGE));
    }
    else if (bugs.size === 0 && plants.size > 10) {
        const plantPosition = randomMapKey(plants);
        const plantHue = plants.get(plantPosition);

        plants.delete(plantPosition);
        bugs.set(plantPosition, packBugState(plantHue, BUG_START_ENERGY));
    }
}

function updateSimulation() {
    updateBugs();
    updatePlants();
    ensurePopulationExists();
}

function drawPlants() {
    plants.forEach((plantHue, position) => {
        canvasContext.fillStyle = HUE_COLORS[plantHue];
        canvasContext.fillRect(
            getCol(position) * CELL_SIZE,
            getRow(position) * CELL_SIZE,
            CELL_SIZE,
            CELL_SIZE
        );
    });
}

function drawBugs() {
    bugs.forEach((packedState, position) => {
        canvasContext.fillStyle = HUE_COLORS[getBugHue(packedState)];
        canvasContext.fillRect(
            getCol(position) * CELL_SIZE + BUG_INSET,
            getRow(position) * CELL_SIZE + BUG_INSET,
            BUG_SIZE,
            BUG_SIZE
        );
    });
}

function setup() {
    createCanvas(CANVAS_SIZE, CANVAS_SIZE);
    ellipseMode(CORNER);
    canvasContext = drawingContext;
    canvasContext.imageSmoothingEnabled = false;
    frameRate(TARGET_FRAME_RATE);
    noStroke();
}

function draw() {
    canvasContext.fillStyle = '#22272e';
    canvasContext.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    drawPlants();
    drawBugs();
    updateSimulation();
}
