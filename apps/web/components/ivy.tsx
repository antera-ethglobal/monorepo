"use client";

import { useEffect, useRef } from "react";

// The hero's ivy: a vine grown with space colonization. Attraction points are scattered over a band
// along the bottom (taller at the sides, low in the middle); stems grow toward them with strong
// momentum and branch rarely, so they run long and wind like a vine rather than bush out. Three
// depth planes are drawn back to front. The growth order is the entrance; afterwards the front
// planes sway like hinged chains and the tendrils coil and uncoil.

type Node = {
  x: number;
  y: number;
  parent: number;
  step: number; // segments from the root
  root: number;
  t: number;
  desc: number;
  length: number; // to the parent
  angle: number; // from the parent
  kids: number;
  since: number; // segments since the last fork on the way here
};
type Leaf = {
  node: number;
  angle: number;
  size: number;
  tilt: number;
  color: string;
  phase: number;
  shape: Path2D; // every leaf is drawn by hand: its own, slightly lopsided outline
  vein: Path2D;
};
type Tendril = { node: number; side: number; length: number; curl: number; phase: number };
type Vine = {
  nodes: Node[];
  leaves: Leaf[];
  tendrils: Tendril[];
  phases: number[];
  wobble: Float32Array; // hand tremor per node, x then y
  pressure: Float32Array; // pen pressure per node
};

const INFLUENCE = 70;
const KILL = 12;
const SEG = 4;
const FORK_GAP = 20; // segments a stem runs before it may fork again
const GROW_TIME = 1.5;
const LEAF_OPEN = 0.3;
const SWAY = 0.0014; // radians added per segment, so tips sway most

// One depth plane of the plant. Back planes are lighter, smaller-leaved and taller; the front
// plane is dark, sparse, low and larger-leaved, so the whole reads with depth.
type Layer = {
  seed: number;
  density: number;
  reach: number;
  leafScale: number;
  leafColor: (r: () => number) => string;
  stem: string;
  still: boolean; // drawn once when grown and then reused, no sway
  delay: number;
};

function grow(width: number, height: number, layer: Layer): Vine {
  const r = mulberry32(layer.seed);
  const narrow = width < 640;
  // Each side gets its own uneven skyline instead of a mirrored curve.
  const skyline = (x: number) => 0.55 + 0.9 * noise(x * 0.006 + layer.seed * 7.1);

  const attractors: { x: number; y: number; alive: boolean }[] = [];
  const target = Math.round(width * (narrow ? 0.2 : 0.28) * layer.density);
  for (let tries = 0; attractors.length < target && tries < target * 8; tries++) {
    const x = r() * width;
    const edge = Math.abs((2 * x) / width - 1);
    if (r() > 0.15 + 0.85 * edge ** 1.2) continue;
    const reach = Math.min(
      height *
        ((narrow ? 0.05 : 0.08) + (narrow ? 0.22 : 0.5) * edge ** 2.2) *
        layer.reach *
        skyline(x),
      height - 30,
    );
    attractors.push({ x, y: height - reach * r() ** 1.2, alive: true });
  }

  const nodes: Node[] = [];
  const grid = new Map<string, number[]>();
  const key = (x: number, y: number) => `${Math.floor(x / INFLUENCE)},${Math.floor(y / INFLUENCE)}`;
  const add = (node: Node) => {
    nodes.push(node);
    const k = key(node.x, node.y);
    const list = grid.get(k);
    if (list) list.push(nodes.length - 1);
    else grid.set(k, [nodes.length - 1]);
  };
  const near = (x: number, y: number) => {
    const cx = Math.floor(x / INFLUENCE);
    const cy = Math.floor(y / INFLUENCE);
    const found: number[] = [];
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++) found.push(...(grid.get(`${cx + dx},${cy + dy}`) ?? []));
    return found;
  };
  const root = (x: number) =>
    add({
      x,
      y: height + 4,
      parent: -1,
      step: 0,
      root: nodes.length,
      t: 0,
      desc: 0,
      length: 0,
      angle: -Math.PI / 2,
      kids: 0,
      since: FORK_GAP,
    });

  const roots = Math.max(2, Math.round(width / 260));
  for (let i = 0; i < roots; i++) root(((i + 0.5) / roots) * width + (r() - 0.5) * 80);
  root(6);
  root(width - 6);

  let iteration = 0;
  for (; iteration < 600; iteration++) {
    const pulls = new Map<number, { x: number; y: number }>();
    for (const a of attractors) {
      if (!a.alive) continue;
      let best = -1;
      let bestDistance = INFLUENCE;
      for (const i of near(a.x, a.y)) {
        const d = Math.hypot(nodes[i]!.x - a.x, nodes[i]!.y - a.y);
        if (d < bestDistance) {
          best = i;
          bestDistance = d;
        }
      }
      if (best < 0) continue;
      const pull = pulls.get(best) ?? { x: 0, y: 0 };
      pull.x += (a.x - nodes[best]!.x) / bestDistance;
      pull.y += (a.y - nodes[best]!.y) / bestDistance;
      pulls.set(best, pull);
    }
    if (pulls.size === 0) break;

    let grew = false;
    for (const [i, pull] of pulls) {
      const from = nodes[i]!;
      // A vine forks rarely: a node that already has a shoot may add one more only after a
      // long unbranched run.
      if (from.kids >= 2 || (from.kids === 1 && from.since < FORK_GAP)) continue;
      // Strong momentum keeps the stem on its course, so it winds in long curves.
      const pullLength = Math.hypot(pull.x, pull.y) || 1;
      const dx = pull.x / pullLength + Math.cos(from.angle) * 2.2;
      const dy = pull.y / pullLength + Math.sin(from.angle) * 2.2 - 0.05;
      const angle = Math.atan2(dy, dx) + (r() - 0.5) * 0.35;
      const x = from.x + Math.cos(angle) * SEG;
      const y = from.y + Math.sin(angle) * SEG;
      // Two pulls in opposite directions can keep a node growing in place; skip crowded spots.
      if (
        near(x, y).some((j) => j !== i && Math.hypot(nodes[j]!.x - x, nodes[j]!.y - y) < SEG * 0.6)
      ) {
        continue;
      }
      add({
        x,
        y,
        parent: i,
        step: from.step + 1,
        root: from.root,
        t: iteration,
        desc: 0,
        length: SEG,
        angle,
        kids: 0,
        since: from.kids === 0 ? from.since + 1 : 0,
      });
      from.kids++;
      grew = true;
      for (const a of attractors) {
        if (
          a.alive &&
          Math.abs(a.x - x) < KILL &&
          Math.abs(a.y - y) < KILL &&
          Math.hypot(a.x - x, a.y - y) < KILL
        ) {
          a.alive = false;
        }
      }
    }
    if (!grew) break;
  }

  const children: number[][] = nodes.map(() => []);
  for (let i = nodes.length - 1; i >= 0; i--) {
    const parent = nodes[i]!.parent;
    if (parent < 0) continue;
    nodes[parent]!.desc += nodes[i]!.desc + 1;
    children[parent]!.push(i);
  }
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i]!;
      const kids = children[i]!;
      if (node.parent < 0 || kids.length !== 1) continue;
      const parent = nodes[node.parent]!;
      const child = nodes[kids[0]!]!;
      node.x = node.x * 0.5 + (parent.x + child.x) * 0.25;
      node.y = node.y * 0.5 + (parent.y + child.y) * 0.25;
    }
  }
  // Store each segment as a length and angle, so the sway can bend the chain each frame.
  for (const node of nodes) {
    if (node.parent >= 0) {
      const parent = nodes[node.parent]!;
      node.length = Math.hypot(node.x - parent.x, node.y - parent.y);
      node.angle = Math.atan2(node.y - parent.y, node.x - parent.x);
    }
    node.t = layer.delay + (node.t / Math.max(iteration, 1)) * GROW_TIME;
  }

  const leaves: Leaf[] = [];
  const tendrils: Tendril[] = [];
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i]!;
    if (node.parent < 0) continue;
    const tip = children[i]!.length === 0;
    if (tip || (node.desc < 50 && r() < 0.03)) {
      tendrils.push({
        node: i,
        side: r() < 0.5 ? -1 : 1,
        length: 12 + r() * 16,
        curl: r() < 0.5 ? -1 : 1,
        phase: r() * Math.PI * 2,
      });
    }
    // Leaves come in clusters with bare stretches between, not at an even beat.
    const cluster = 1.9 * noise(node.step * 0.06 + node.root * 3.7 + layer.seed);
    if (node.desc > 90 || r() > cluster / 3) continue;
    const side = r() < 0.5 ? 1 : -1;
    let angle = node.angle + side * (0.8 + r() * 0.5);
    angle += turn(angle, -Math.PI / 2) * 0.4;
    const grown = Math.min(node.desc / 30, 1);
    leaves.push({
      node: i,
      angle,
      size: (6 + grown * 7 + r() * 4) * layer.leafScale,
      tilt: 0.7 + r() * 0.3,
      color: layer.leafColor(r),
      phase: r() * Math.PI * 2,
      shape: new Path2D(leafShape(r)),
      vein: new Path2D(veinShape(r)),
    });
  }

  // A slow wander along each stem, like a hand that is not quite steady.
  const wobble = new Float32Array(nodes.length * 2);
  const pressure = new Float32Array(nodes.length);
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i]!;
    const n = noise(node.step * 0.12 + node.root * 17.3);
    const m = noise(node.step * 0.12 + node.root * 17.3 + 100);
    wobble[i * 2] = (n - 0.5) * 1.6;
    wobble[i * 2 + 1] = (m - 0.5) * 1.6;
    pressure[i] = 0.75 + 0.5 * noise(node.step * 0.08 + node.root * 5.1 + 50);
  }
  return { nodes, leaves, tendrils, phases: nodes.map(() => r() * Math.PI * 2), wobble, pressure };
}

function draw(
  ctx: CanvasRenderingContext2D,
  vine: Vine,
  now: number,
  colors: { stem: string; paper: string },
  sway: boolean,
) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Positions for this frame: each segment turns a little more than its parent.
  const { nodes } = vine;
  const settle = sway ? Math.min(Math.max((now - GROW_TIME) / 1.5, 0), 1) : 0;
  const xs = new Float32Array(nodes.length);
  const ys = new Float32Array(nodes.length);
  const bend = new Float32Array(nodes.length);
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i]!;
    if (node.parent < 0) {
      xs[i] = node.x;
      ys[i] = node.y;
      continue;
    }
    const p = node.parent;
    bend[i] =
      bend[p]! + SWAY * settle * Math.sin(now * 0.7 + vine.phases[node.root]! - node.step * 0.03);
    const angle = node.angle + bend[i]!;
    xs[i] = xs[p]! + Math.cos(angle) * node.length;
    ys[i] = ys[p]! + Math.sin(angle) * node.length;
  }

  const px = (i: number) => xs[i]! + vine.wobble[i * 2]!;
  const py = (i: number) => ys[i]! + vine.wobble[i * 2 + 1]!;

  // Stems: width follows the load and the pen pressure, in fine steps so the taper is smooth.
  const paths = new Map<number, Path2D>();
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i]!;
    if (node.parent < 0 || node.t > now) continue;
    const w =
      Math.round(Math.min(2.6, 0.5 + 0.24 * Math.sqrt(node.desc)) * vine.pressure[i]! * 10) / 10;
    let path = paths.get(w);
    if (!path) paths.set(w, (path = new Path2D()));
    path.moveTo(px(node.parent), py(node.parent));
    path.lineTo(px(i), py(i));
  }

  // Tendrils unroll after their node appears, thin toward the tip, and slowly coil and uncoil.
  const tendrilParts = [new Path2D(), new Path2D(), new Path2D()];
  for (const tendril of vine.tendrils) {
    const node = nodes[tendril.node]!;
    const age = (now - node.t - 0.1) / 0.5;
    if (age <= 0) continue;
    let x = px(tendril.node);
    let y = py(tendril.node);
    let angle = node.angle + bend[tendril.node]! + tendril.side * 0.5;
    const tighten = 0.014 * (1 + 0.3 * settle * Math.sin(now * 0.9 + tendril.phase));
    const steps = Math.min(age, 1) * tendril.length;
    for (let i = 0; i < steps; i++) {
      const part = tendrilParts[Math.min(2, Math.floor((i / tendril.length) * 3))]!;
      part.moveTo(x, y);
      angle += tendril.curl * (0.05 + i * tighten);
      x += Math.cos(angle) * 1.3;
      y += Math.sin(angle) * 1.3;
      part.lineTo(x, y);
    }
  }

  ctx.strokeStyle = colors.stem;
  // A faint second pass beside each stem, like a sketch line that was drawn over.
  ctx.save();
  ctx.translate(0.8, -0.5);
  ctx.globalAlpha = 0.2;
  for (const [w, path] of paths) {
    ctx.lineWidth = w * 0.5;
    ctx.stroke(path);
  }
  ctx.restore();
  ctx.globalAlpha = 0.92;
  for (const [w, path] of paths) {
    ctx.lineWidth = w;
    ctx.stroke(path);
  }
  tendrilParts.forEach((part, i) => {
    ctx.lineWidth = 0.9 - i * 0.25;
    ctx.stroke(part);
  });

  for (const leaf of vine.leaves) {
    const node = nodes[leaf.node]!;
    const age = (now - node.t) / LEAF_OPEN;
    if (age <= 0) continue;
    const open = 1 - (1 - Math.min(age, 1)) ** 3;
    const size = leaf.size * (0.3 + 0.7 * open);
    const flutter = settle * Math.sin(now * 1.6 + leaf.phase) * 0.05;

    ctx.save();
    ctx.globalAlpha = open;
    ctx.translate(px(leaf.node), py(leaf.node));
    ctx.rotate(leaf.angle + bend[leaf.node]! + flutter + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(size * 0.04, -size * 0.12, 0, -size * 0.25);
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.translate(0, -size * 0.23);
    ctx.scale(size * leaf.tilt, size);
    ctx.globalAlpha = open * 0.93;
    ctx.fillStyle = leaf.color;
    ctx.fill(leaf.shape);
    // Ink outline in the stem colour, and a pale midrib.
    ctx.globalAlpha = open * 0.5;
    ctx.lineWidth = 0.9 / size;
    ctx.stroke(leaf.shape);
    if (size > 8) {
      ctx.globalAlpha = open * 0.35;
      ctx.strokeStyle = colors.paper;
      ctx.lineWidth = 0.8 / size;
      ctx.stroke(leaf.vein);
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// A rounded, heart-based ivy leaf one unit tall, base at the origin, pointing up: round base
// lobes and a soft point, between a fig leaf and a full ivy leaf. Written as the left half's
// curves from base to tip, then mirrored back down.
const LEAF_LEFT = [
  [-0.12, 0.07, -0.42, 0.07, -0.5, -0.2],
  [-0.57, -0.45, -0.36, -0.72, -0.14, -0.88],
  [-0.08, -0.93, -0.03, -0.98, 0, -1],
] as const;

// Each half is nudged on its own, so no two leaves match and none is quite symmetric.
function leafShape(r: () => number) {
  const j = () => (r() - 0.5) * 0.12;
  const left = LEAF_LEFT.map((seg) => seg.map((v) => v + j()));
  const right = LEAF_LEFT.map((seg) => seg.map((v) => v + j()));
  const last = LEAF_LEFT.length - 1;
  left[last]![4] = 0;
  left[last]![5] = -1;
  right[last]![4] = 0;
  right[last]![5] = -1;
  let d = "M0 0";
  for (const [a, b, c, e, x, y] of left) d += ` C${a} ${b} ${c} ${e} ${x} ${y}`;
  const starts = [[0, 0], ...right.map((seg) => [seg[4]!, seg[5]!])];
  for (let i = right.length - 1; i >= 0; i--) {
    const [a, b, c, e] = right[i]!;
    const [x, y] = starts[i]!;
    d += ` C${-c!} ${e} ${-a!} ${b} ${-x!} ${y}`;
  }
  return `${d}Z`;
}

function veinShape(r: () => number) {
  const bow = (r() - 0.5) * 0.1;
  return `M0 -.05 Q${bow} -.45 ${bow * 0.5} -.82`;
}

// Smooth 1D value noise in [0, 1].
function noise(x: number) {
  const i = Math.floor(x);
  const f = x - i;
  const hash = (n: number) => {
    const s = Math.sin(n * 127.1) * 43758.5453;
    return s - Math.floor(s);
  };
  const u = f * f * (3 - 2 * f);
  return hash(i) * (1 - u) + hash(i + 1) * u;
}

function turn(from: number, to: number) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Soft, low-chroma pinks around the brand hue, varied a little per leaf.
const pink = (r: () => number, light: number, chroma: number) =>
  `oklch(${light + r() * 0.05} ${chroma + r() * 0.025} ${352 + r() * 14})`;

export function Ivy({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const css = getComputedStyle(canvas);
    const color = (name: string) => css.getPropertyValue(`--color-${name}`);
    const paper = color("rose-100");
    const layers: Layer[] = [
      {
        seed: 11,
        density: 0.9,
        reach: 1.35,
        leafScale: 0.8,
        leafColor: (r) => pink(r, 0.86, 0.035),
        stem: "oklch(0.82 0.05 355)",
        still: true,
        delay: 0,
      },
      {
        seed: 3,
        density: 0.7,
        reach: 1,
        leafScale: 0.95,
        leafColor: (r) => pink(r, 0.74, 0.06),
        stem: "oklch(0.68 0.07 355)",
        still: true,
        delay: 0.15,
      },
      {
        seed: 29,
        density: 0.5,
        reach: 0.7,
        leafScale: 1.15,
        leafColor: (r) => pink(r, 0.6, 0.07),
        stem: "oklch(0.55 0.08 0)",
        still: false,
        delay: 0.3,
      },
    ];
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let vines: Vine[] = [];
    let size = { width: 0, height: 0 };
    let frame = 0;
    let visible = true;
    const begin = performance.now();
    // Still layers are drawn into this once they have grown, then copied each frame.
    let cache: HTMLCanvasElement | undefined;
    const grown = GROW_TIME + LEAF_OPEN + 0.5;

    function layout() {
      const { width, height } = canvas.getBoundingClientRect();
      const dpr = devicePixelRatio;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      size = { width, height };
      vines = layers.map((layer) => grow(width, height, layer));
      cache = undefined;
    }

    function render(now: number) {
      // Reduced motion: the finished plant, before any sway.
      const t = reduce ? grown : (now - begin) / 1000;
      ctx.clearRect(0, 0, size.width, size.height);
      if (t >= grown && !cache) {
        cache = document.createElement("canvas");
        cache.width = canvas.width;
        cache.height = canvas.height;
        const c = cache.getContext("2d")!;
        c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
        vines.forEach((vine, i) => {
          const layer = layers[i]!;
          if (layer.still) draw(c, vine, grown, { stem: layer.stem, paper }, false);
        });
      }
      if (cache) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(cache, 0, 0);
        ctx.restore();
      }
      vines.forEach((vine, i) => {
        const layer = layers[i]!;
        if (layer.still && cache) return;
        draw(ctx, vine, t, { stem: layer.stem, paper }, !layer.still);
      });
    }

    function loop(now: number) {
      render(now);
      frame = visible && !reduce ? requestAnimationFrame(loop) : 0;
    }

    let lastWidth = 0;
    const resize = new ResizeObserver(([entry]) => {
      const width = entry!.contentRect.width;
      if (Math.abs(width - lastWidth) < 1) return;
      lastWidth = width;
      layout();
      render(performance.now());
    });
    resize.observe(canvas);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry!.isIntersecting;
      if (visible && !frame) frame = requestAnimationFrame(loop);
    });
    intersection.observe(canvas);
    return () => {
      resize.disconnect();
      intersection.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className={className} />;
}
