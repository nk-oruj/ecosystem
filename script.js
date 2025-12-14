////////
const cell_size = 8; // 4n number
const side_size = ((Math.min(innerHeight, innerWidth) - 1) / cell_size) >> 0;
const canv_size = side_size * cell_size;

let essen_list = new Map();
let jeager_list = new Map();

const ij_parse = (s) => s.split(' ').map((a) => Number(a));
const jg_parse = (v) => [v % 360, (v / 360) >> 0];
const rad_diff = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

const essen_growth_rate = 0.2; // <= 0.2; better performance ?
const essen_mutate_rate = 4;

const jeager_start_energy = 80;
const jeager_walk_energy = 6;
const jeager_eat_max_energy = 12;
const jeager_div_energy = 160;
const jeager_mutate_rate = 10;
////////

////////
const _m = (s, i) => (s + i) % s;

const cycle = (s, f) => {
    for (let i = 0; i < s; i++) {
        for (let j = 0; j < s; j++) {
            f(i, j);
        }
    }
};
////////

////////
function setup() {
    createCanvas(canv_size, canv_size);
    ellipseMode(CORNER);
    frameRate(4);
    noStroke();
}
////////

////////
function change() {
    let jeager_temp = new Map();

    jeager_list.forEach((value, coords) => {
        coords = ij_parse(coords);
        value = jg_parse(value);

        value[1] -= jeager_walk_energy;

        if (value[1] < 0) return;

        let food_max = -1;

        let free_space = [];
        let best_food = [];

        cycle(3, (k, l) => {
            if (k == l && k == 1) return;

            let a = coords[0] + k - 1;
            let b = coords[1] + l - 1;

            if (a < 0 || a >= side_size) return;
            if (b < 0 || b >= side_size) return;

            let essen = essen_list.get(`${a} ${b}`);
            let jeager =
                !jeager_list.has(`${a} ${b}`) && !jeager_temp.has(`${a} ${b}`);

            let food = 180 - rad_diff(value[0], essen);

            if (typeof essen !== 'undefined') {
                if (food > food_max) {
                    best_food.length = 0;
                    food_max = food;
                }

                best_food.push(`${a} ${b}`);
            } else if (jeager) {
                free_space.push(`${a} ${b}`);
            }
        });

        if (!best_food.length) {
            if (free_space.length) {
                let new_coords = free_space[random(free_space.length) >> 0];

                jeager_temp.set(new_coords, 360 * value[1] + value[0]);
            } else {
                jeager_temp.set(
                    `${coords[0]} ${coords[1]}`,
                    360 * value[1] + value[0]
                );
            }
        } else {
            let energy = ((jeager_eat_max_energy * food_max) / 180) >> 0;
            let new_coords = best_food[random(best_food.length) >> 0];

            essen_list.delete(new_coords);

            value[1] += energy;

            if (value[1] >= jeager_div_energy) {
                value[1] -= jeager_start_energy;

                let new_col = _m(
                    360,
                    value[0] +
                        jeager_mutate_rate -
                        Math.round(random(jeager_mutate_rate * 2))
                );

                jeager_temp.set(
                    `${coords[0]} ${coords[1]}`,
                    360 * jeager_start_energy + new_col
                );
            }

            jeager_temp.set(new_coords, 360 * value[1] + value[0]);
        }
    });

    jeager_list = new Map(jeager_temp);

    ////////
    essen_list.forEach((color, coords) => {
        const r0 = random();
        const essen_growth_rate = 0.2;

        if (r0 > essen_growth_rate) return;

        const a = ((r0 / essen_growth_rate) * 9) >> 0;

        const l = (a / 3) >> 0;
        const k = a - l * 3; // a % 3

        coords = ij_parse(coords);

        const i = coords[0] + k - 1;
        const j = coords[1] + l - 1;

        if (i < 0 || i >= side_size) return;
        if (j < 0 || j >= side_size) return;

        if (essen_list.has(`${i} ${j}`)) return;
        if (jeager_list.has(`${i} ${j}`)) return;

        const m = essen_mutate_rate;

        essen_list.set(
            `${i} ${j}`,
            _m(360, color + m - Math.round(random(m * 2)))
        );
    });
    ////////

    ////////
    if (!essen_list.size) {
        let c = random(360) >> 0;
        let i = (side_size / 2) >> 0;
        let j = (side_size / 2) >> 0;

        essen_list.set(`${i} ${j}`, c);
    }

    if (!jeager_list.size) {
        if (essen_list.size > 10) {
            let coords = [...essen_list.keys()][random(essen_list.size) >> 0];
            let color = essen_list.get(coords);

            essen_list.delete(coords);
            jeager_list.set(coords, color + 360 * jeager_start_energy);
        }
    }
    ////////
}
////////

////////
function draw() {
    clear();
    background('#22272e');

    essen_list.forEach((color, coords) => {
        coords = ij_parse(coords);

        fill(`hsl(${color}, 100%, 60%)`);
        rect(
            coords[0] * cell_size,
            coords[1] * cell_size,
            cell_size,
            cell_size
        );
    });

    jeager_list.forEach((value, coords) => {
        coords = ij_parse(coords);
        value = jg_parse(value);

        fill(`hsl(${value[0]}, 100%, 60%)`);
        rect(
            (coords[0] * cell_size + cell_size / 4) >> 0,
            (coords[1] * cell_size + cell_size / 4) >> 0,
            (cell_size / 2) >> 0,
            (cell_size / 2) >> 0
        );
    });

    change();
}
////////
