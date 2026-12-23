// E8, worked out from first principles. Plain arithmetic, no browser parts.
//
// E8 is a shape in eight dimensions. Its 240 "roots" are 240 points, all
// equally far from the middle. This file makes those points and looks at
// them from the directions the egg uses:
//
//   - One special turn of the eight dimensions (the Coxeter element) takes
//     the 240 points to themselves, and comes back to the start after 30
//     steps. Seen flat, along the right plane, the points lie in 8 rings of
//     30: "the perfect view".
//   - That turn has four such planes. Two of them (here called "one" and
//     "eleven", after how far the turn turns each) span four of the eight
//     dimensions, and in those four dimensions the 240 points are two
//     copies of one shape, 120 points each, the one larger than the other
//     by the golden ratio: the inner and the outer shape.
//   - A point of each shape is given here by two flat pictures of it, each
//     a pair of numbers (across, up). A view tilted by an angle t is
//     cos(t) of the first picture plus sin(t) of the second. With the
//     pictures `ten`, every such view keeps ten-fold order; with the
//     pictures `six`, six-fold order; and all of them mirror left to right.

const ORDER = 30; // the special turn comes back to the start after this many steps

// The 240 roots: every way of putting two 1s or -1s among eight places
// (112 points), and every way of putting eight halves, each plus or minus,
// with an even number of minuses (128 points).
export function e8Roots() {
  const roots = [];
  for (let i = 0; i < 8; i += 1) {
    for (let j = i + 1; j < 8; j += 1) {
      for (const a of [1, -1]) {
        for (const b of [1, -1]) {
          const root = new Array(8).fill(0);
          root[i] = a;
          root[j] = b;
          roots.push(root);
        }
      }
    }
  }
  for (let bits = 0; bits < 256; bits += 1) {
    let minuses = 0;
    const root = [];
    for (let i = 0; i < 8; i += 1) {
      const minus = (bits >> i) & 1;
      minuses += minus;
      root.push(minus ? -0.5 : 0.5);
    }
    if (minuses % 2 === 0) roots.push(root);
  }
  return roots;
}

// Eight roots from which all the others are made (the simple roots).
export const SIMPLE_ROOTS = [
  [0.5, -0.5, -0.5, -0.5, -0.5, -0.5, -0.5, 0.5],
  [1, 1, 0, 0, 0, 0, 0, 0],
  [-1, 1, 0, 0, 0, 0, 0, 0],
  [0, -1, 1, 0, 0, 0, 0, 0],
  [0, 0, -1, 1, 0, 0, 0, 0],
  [0, 0, 0, -1, 1, 0, 0, 0],
  [0, 0, 0, 0, -1, 1, 0, 0],
  [0, 0, 0, 0, 0, -1, 1, 0],
];

const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);

// The mirror through the middle, square to a root: where it sends a point.
function reflect(point, root) {
  const along = (2 * dot(point, root)) / dot(root, root);
  return point.map((value, i) => value - along * root[i]);
}

// The special turn (the Coxeter element): the eight mirrors of the simple
// roots, one after the other.
export function coxeterTurn(point) {
  let turned = point;
  for (const root of SIMPLE_ROOTS) turned = reflect(turned, root);
  return turned;
}

// The plane that the special turn turns by `steps` thirtieths of a full
// turn: two directions { re, im } in the eight dimensions, each of length
// one and square to the other. It is found by turning a direction 30 times
// and adding the results up, each turned back by the angle it should have
// gained; everything outside the plane cancels.
export function turnPlane(steps) {
  const start = [0.3, -0.7, 0.2, 0.9, -0.4, 0.6, 0.1, -0.8]; // any direction that is not special
  const re = new Array(8).fill(0);
  const im = new Array(8).fill(0);
  let point = start;
  for (let k = 0; k < ORDER; k += 1) {
    const angle = (-2 * Math.PI * steps * k) / ORDER;
    for (let i = 0; i < 8; i += 1) {
      re[i] += Math.cos(angle) * point[i];
      im[i] += Math.sin(angle) * point[i];
    }
    point = coxeterTurn(point);
  }
  const length = Math.sqrt(dot(re, re));
  return { re: re.map((value) => value / length), im: im.map((value) => value / length) };
}

// The flat picture of the roots in a plane: [across, up] for each.
function picture(roots, plane) {
  return roots.map((root) => [dot(root, plane.re), dot(root, plane.im)]);
}

const turned = (pair, angle) => [
  pair[0] * Math.cos(angle) - pair[1] * Math.sin(angle),
  pair[0] * Math.sin(angle) + pair[1] * Math.cos(angle),
];
const flipped = (pair) => [pair[0], -pair[1]];

// Whether a set of flat points is its own mirror image, left to right.
export function mirrorsLeftToRight(points, within = 1e-6) {
  const key = (x, y) => `${Math.round(x / within / 4)},${Math.round(y / within / 4)}`;
  const seen = new Set();
  for (const [x, y] of points) {
    // A point may sit near the edge of a square of the net: it is found in
    // any of the squares round it.
    for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) seen.add(key(x + dx * within * 2, y + dy * within * 2));
  }
  return points.every(([x, y]) => seen.has(key(-x, y)));
}

// A tilted view: cos(tilt) of the first picture plus sin(tilt) of the second.
export function tiltedView(first, second, tilt) {
  const c = Math.cos(tilt);
  const s = Math.sin(tilt);
  return first.map((pair, i) => [c * pair[0] + s * second[i][0], c * pair[1] + s * second[i][1]]);
}

// Two pictures, each turned in its own plane until the chosen root lies
// straight up in it. Every tilted view of the two then mirrors left to
// right, whichever root is chosen (the tests check all 240). The choice
// does change the views: there are four different families of them.
function uprightPair(first, second, chosen) {
  const a = first[chosen];
  const b = second[chosen];
  return {
    first: first.map((pair) => turned(pair, Math.PI / 2 - Math.atan2(a[1], a[0]))),
    second: second.map((pair) => turned(pair, Math.PI / 2 - Math.atan2(b[1], b[0]))),
  };
}

// Which root is put upright for each way of tilting. These two give the
// figures of the sketches the release was designed from.
export const UPRIGHT = { ten: 1, six: 21 };

// Everything the egg needs of E8.
//   count      240
//   inner      for each point, whether it belongs to the inner shape
//   size       for each point, the square of how far its shape reaches from
//              the middle (one value for the inner shape, one for the outer)
//   largest    the larger of those two values
//   ten, six   { first, second }: the two pictures for the ten-fold and the
//              six-fold way of tilting (see tiltedView)
//   links      the pairs of neighbouring points, as [i, j] with i < j: in
//              each of the two shapes every point has 12 nearest
//              neighbours, which makes 720 links a shape and 1,440 in all
export function createE8(upright = UPRIGHT) {
  const roots = e8Roots();
  const one = picture(roots, turnPlane(1));
  const eleven = picture(roots, turnPlane(11));
  const size = roots.map((root, i) => one[i][0] ** 2 + one[i][1] ** 2 + eleven[i][0] ** 2 + eleven[i][1] ** 2);
  const largest = Math.max(...size);
  const smallest = Math.min(...size);
  const inner = size.map((value) => value < (largest + smallest) / 2);
  // How far apart two points are in the four dimensions of the two
  // pictures, squared.
  const apart = (i, j) =>
    (one[i][0] - one[j][0]) ** 2 + (one[i][1] - one[j][1]) ** 2 + (eleven[i][0] - eleven[j][0]) ** 2 + (eleven[i][1] - eleven[j][1]) ** 2;
  const links = [];
  for (const which of [true, false]) {
    const own = [];
    for (let i = 0; i < roots.length; i += 1) if (inner[i] === which) own.push(i);
    let nearest = Infinity;
    for (const i of own) for (const j of own) if (i < j) nearest = Math.min(nearest, apart(i, j));
    for (const i of own) for (const j of own) if (i < j && apart(i, j) < nearest * 1.001) links.push([i, j]);
  }
  return {
    count: roots.length,
    inner,
    size,
    largest,
    links,
    ten: uprightPair(one, eleven, upright.ten),
    six: uprightPair(one, eleven.map(flipped), upright.six),
  };
}
