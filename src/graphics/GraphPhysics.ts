export interface GraphPhysicsConfig {
  clusterCount: number;
  nodesPerCluster: number;
  nodeSize: number;
  edgeThickness: number;
  cursorRepelStrength: number;
  cursorRadius: number;
  mutualRepelStrength: number;
  edgeSpringStiffness: number;
  damping: number;
}

export interface GraphNode {
  id: number;
  clusterId: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  radiusFactor: number;
  phase: number;
}

export interface GraphEdge {
  id: number;
  clusterId: number;
  a: number;
  b: number;
  restLength: number;
  snapped: boolean;
  retract: number; // 1 = full length, 0 = retracted to node
  stretch: number; // normalized stretch factor for thinning
}

export interface AvoidRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface PointerState {
  x: number;
  y: number;
  speed: number;
  active: boolean;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth 2D value noise for curl-like idle wander
function hash2(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function curlWander(x: number, y: number, t: number): { fx: number; fy: number } {
  const scale = 0.0042;
  const sx = x * scale + t * 0.14;
  const sy = y * scale - t * 0.11;
  const eps = 0.05;

  const pL = valueNoise2D(sx - eps, sy) + 0.5 * valueNoise2D(sx * 1.9 - eps, sy * 1.9 + t * 0.09);
  const pR = valueNoise2D(sx + eps, sy) + 0.5 * valueNoise2D(sx * 1.9 + eps, sy * 1.9 + t * 0.09);
  const pB = valueNoise2D(sx, sy - eps) + 0.5 * valueNoise2D(sx * 1.9, sy * 1.9 - eps + t * 0.09);
  const pT = valueNoise2D(sx, sy + eps) + 0.5 * valueNoise2D(sx * 1.9, sy * 1.9 + eps + t * 0.09);

  return {
    fx: (pT - pB) / (2 * eps),
    fy: -(pR - pL) / (2 * eps),
  };
}

export class GraphPhysics {
  public nodes: GraphNode[] = [];
  public edges: GraphEdge[] = [];

  private width = 1280;
  private height = 800;
  private config: GraphPhysicsConfig;
  private avoidRects: AvoidRect[] = [];
  private time = 0;
  private idleWanderScale = 1.0;

  private forceX: Float32Array = new Float32Array(0);
  private forceY: Float32Array = new Float32Array(0);
  private clusterCx: Float32Array = new Float32Array(0);
  private clusterCy: Float32Array = new Float32Array(0);
  private clusterCounts: Int32Array = new Int32Array(0);

  constructor(width: number, height: number, config: GraphPhysicsConfig) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.config = { ...config };
    this.rebuildGraph();
  }

  public setAvoidRects(rects: AvoidRect[]): void {
    this.avoidRects = rects;
  }

  public setIdleWanderScale(scale: number): void {
    this.idleWanderScale = Math.max(0.5, scale);
  }

  public resize(width: number, height: number): void {
    const nextW = Math.max(1, width);
    const nextH = Math.max(1, height);
    const sx = nextW / this.width;
    const sy = nextH / this.height;

    this.width = nextW;
    this.height = nextH;

    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      n.x *= sx;
      n.y *= sy;
      this.clampNodeToBounds(n);
    }
  }

  public updateConfig(next: Partial<GraphPhysicsConfig>): void {
    const prevClusters = this.config.clusterCount;
    const prevNodesPer = this.config.nodesPerCluster;
    const prevNodeSize = this.config.nodeSize;

    this.config = { ...this.config, ...next };

    if (
      Math.round(this.config.clusterCount) !== Math.round(prevClusters) ||
      Math.round(this.config.nodesPerCluster) !== Math.round(prevNodesPer)
    ) {
      this.rebuildGraph();
      return;
    }

    if (Math.abs(this.config.nodeSize - prevNodeSize) > 0.01) {
      for (let i = 0; i < this.nodes.length; i++) {
        this.nodes[i].radius = this.config.nodeSize * this.nodes[i].radiusFactor;
      }
      for (let i = 0; i < this.edges.length; i++) {
        const e = this.edges[i];
        const a = this.nodes[e.a];
        const b = this.nodes[e.b];
        e.restLength = (a.radius + b.radius) * 2.25 + 16;
      }
    }
  }

  public rebuildGraph(): void {
    const rng = mulberry32(918273);
    const clusterCount = Math.max(2, Math.min(24, Math.round(this.config.clusterCount)));
    const targetPerCluster = Math.max(3, Math.min(8, Math.round(this.config.nodesPerCluster)));

    this.nodes = [];
    this.edges = [];

    const aspect = this.width / Math.max(this.height, 1);
    const cols = Math.max(2, Math.round(Math.sqrt(clusterCount * aspect)));
    const rows = Math.max(2, Math.ceil(clusterCount / cols));
    const marginX = Math.min(90, this.width * 0.1);
    const marginY = Math.min(90, this.height * 0.1);
    const usableW = Math.max(120, this.width - marginX * 2);
    const usableH = Math.max(120, this.height - marginY * 2);
    const cellW = usableW / cols;
    const cellH = usableH / rows;

    const cellOrder: number[] = [];
    for (let i = 0; i < cols * rows; i++) cellOrder.push(i);
    for (let i = cellOrder.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = cellOrder[i];
      cellOrder[i] = cellOrder[j];
      cellOrder[j] = tmp;
    }

    let nextNodeId = 0;
    let nextEdgeId = 0;

    for (let c = 0; c < clusterCount; c++) {
      const cellIdx = cellOrder[c % cellOrder.length];
      const col = cellIdx % cols;
      const row = Math.floor(cellIdx / cols);

      const cx = marginX + (col + 0.25 + rng() * 0.5) * cellW;
      const cy = marginY + (row + 0.25 + rng() * 0.5) * cellH;

      // Vary cluster size slightly around targetPerCluster within [3, 8]
      const deltaCount = Math.floor(rng() * 3) - 1; // -1, 0, +1
      const count = Math.max(3, Math.min(8, targetPerCluster + deltaCount));
      const clusterNodeIndices: number[] = [];

      const spread = Math.min(cellW, cellH) * 0.26;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.65;
        const dist = (0.28 + rng() * 0.72) * spread;
        const radiusFactor = 0.56 + Math.pow(rng(), 1.35) * 0.92;
        const radius = this.config.nodeSize * radiusFactor;

        const node: GraphNode = {
          id: nextNodeId++,
          clusterId: c,
          x: cx + Math.cos(angle) * dist,
          y: cy + Math.sin(angle) * dist,
          vx: 0,
          vy: 0,
          radius,
          radiusFactor,
          phase: rng() * Math.PI * 2,
        };
        this.clampNodeToBounds(node);
        clusterNodeIndices.push(this.nodes.length);
        this.nodes.push(node);
      }

      // 1. Spanning tree guarantees connected cluster
      const edgeSet = new Set<string>();
      const addEdge = (u: number, v: number) => {
        const lo = Math.min(u, v);
        const hi = Math.max(u, v);
        const key = `${lo}:${hi}`;
        if (lo === hi || edgeSet.has(key)) return;
        edgeSet.add(key);

        const nodeA = this.nodes[lo];
        const nodeB = this.nodes[hi];
        const baseRest = (nodeA.radius + nodeB.radius) * 2.25 + 14 + rng() * 14;
        this.edges.push({
          id: nextEdgeId++,
          clusterId: c,
          a: lo,
          b: hi,
          restLength: baseRest,
          snapped: false,
          retract: 1,
          stretch: 1,
        });
      };

      for (let i = 1; i < clusterNodeIndices.length; i++) {
        const parentOffset = Math.floor(rng() * i);
        addEdge(clusterNodeIndices[i], clusterNodeIndices[parentOffset]);
      }

      // 2. Add 1-3 extra chord edges for organic symbiote graph loops
      const extraEdges = count >= 5 ? 2 : 1;
      for (let e = 0; e < extraEdges; e++) {
        const u = clusterNodeIndices[Math.floor(rng() * count)];
        const v = clusterNodeIndices[Math.floor(rng() * count)];
        addEdge(u, v);
      }
    }

    this.forceX = new Float32Array(this.nodes.length);
    this.forceY = new Float32Array(this.nodes.length);
    this.clusterCx = new Float32Array(clusterCount);
    this.clusterCy = new Float32Array(clusterCount);
    this.clusterCounts = new Int32Array(clusterCount);

    // Push any initial nodes out of avoid rectangles cleanly
    for (let step = 0; step < 6; step++) {
      this.step(0.016, { x: 0, y: 0, speed: 0, active: false });
    }
  }

  public settle(steps = 18): void {
    for (let i = 0; i < steps; i++) {
      this.step(0.016, { x: 0, y: 0, speed: 0, active: false });
    }
  }

  public applyClickImpulse(x: number, y: number): void {
    const blastRadius = Math.max(this.config.cursorRadius * 2.1, 240);
    const strength = Math.max(this.config.cursorRepelStrength * 0.95, 1100);

    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      const dx = n.x - x;
      const dy = n.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist >= blastRadius) continue;

      const t = 1 - dist / blastRadius;
      const falloff = t * t;
      const nx = dist > 0.001 ? dx / dist : Math.cos(n.phase);
      const ny = dist > 0.001 ? dy / dist : Math.sin(n.phase);

      n.vx += nx * strength * falloff;
      n.vy += ny * strength * falloff;
    }
  }

  public step(rawDt: number, pointer: PointerState): void {
    const dt = Math.min(Math.max(rawDt, 0.001), 0.033);
    this.time += dt;

    const nCount = this.nodes.length;
    if (nCount === 0) return;

    this.forceX.fill(0);
    this.forceY.fill(0);

    const {
      edgeSpringStiffness,
      mutualRepelStrength,
      cursorRepelStrength,
      cursorRadius,
      damping,
    } = this.config;

    // 1. Edge spring forces + stretching / snapping / retraction state
    const snapRatio = 2.15;
    const reconnectRatio = 1.52;

    for (let i = 0; i < this.edges.length; i++) {
      const e = this.edges[i];
      const a = this.nodes[e.a];
      const b = this.nodes[e.b];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      const ratio = dist / Math.max(e.restLength, 10);
      e.stretch = ratio;

      if (!e.snapped && ratio > snapRatio) {
        e.snapped = true;
      } else if (e.snapped && ratio < reconnectRatio) {
        e.snapped = false;
      }

      if (e.snapped) {
        e.retract = Math.max(0, e.retract - dt * 3.4);
      } else {
        e.retract = Math.min(1, e.retract + dt * 5.0);
        // Spring force along intact edges (weakens gracefully just before snap)
        const tensionMod = Math.max(0.25, 1.0 - Math.max(0, ratio - 1.7) * 0.45);
        const fMag = edgeSpringStiffness * (dist - e.restLength) * tensionMod;
        const fx = (dx / dist) * fMag;
        const fy = (dy / dist) * fMag;
        this.forceX[e.a] += fx;
        this.forceY[e.a] += fy;
        this.forceX[e.b] -= fx;
        this.forceY[e.b] -= fy;
      }
    }

    // Compute cluster centroids for long-range inter-cluster separation
    this.clusterCx.fill(0);
    this.clusterCy.fill(0);
    this.clusterCounts.fill(0);
    for (let i = 0; i < nCount; i++) {
      const n = this.nodes[i];
      this.clusterCx[n.clusterId] += n.x;
      this.clusterCy[n.clusterId] += n.y;
      this.clusterCounts[n.clusterId] += 1;
    }
    for (let c = 0; c < this.clusterCounts.length; c++) {
      if (this.clusterCounts[c] > 0) {
        this.clusterCx[c] /= this.clusterCounts[c];
        this.clusterCy[c] /= this.clusterCounts[c];
      }
    }

    // 2 & 3. Pairwise mutual repulsion (intra-cluster soft spacing + inter-cluster strict non-merge)
    for (let i = 0; i < nCount; i++) {
      const a = this.nodes[i];
      for (let j = i + 1; j < nCount; j++) {
        const b = this.nodes[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distSq = dx * dx + dy * dy;

        const sameCluster = a.clusterId === b.clusterId;
        const minDist = sameCluster
          ? (a.radius + b.radius) * 2.25 + 10
          : (a.radius + b.radius) * 3.85 + 62;

        if (distSq >= minDist * minDist) continue;

        const dist = Math.sqrt(distSq) || 0.001;
        const overlap = 1 - dist / minDist;
        const strength = sameCluster
          ? mutualRepelStrength * 1.05
          : mutualRepelStrength * 1.45;
        const mag = strength * overlap * overlap * 16.0;

        const fx = (dx / dist) * mag;
        const fy = (dy / dist) * mag;
        this.forceX[i] -= fx;
        this.forceY[i] -= fy;
        this.forceX[j] += fx;
        this.forceY[j] += fy;
      }
    }

    // Soft cluster-centroid separation keeps independent clusters well apart
    const cCount = this.clusterCounts.length;
    const minClusterSep = Math.min(this.width, this.height) * 0.24;
    for (let c1 = 0; c1 < cCount; c1++) {
      if (this.clusterCounts[c1] === 0) continue;
      for (let c2 = c1 + 1; c2 < cCount; c2++) {
        if (this.clusterCounts[c2] === 0) continue;
        const dx = this.clusterCx[c2] - this.clusterCx[c1];
        const dy = this.clusterCy[c2] - this.clusterCy[c1];
        const dist = Math.hypot(dx, dy) || 0.001;
        if (dist >= minClusterSep) continue;

        const overlap = 1 - dist / minClusterSep;
        const push = mutualRepelStrength * overlap * 2.2;
        const px = (dx / dist) * push;
        const py = (dy / dist) * push;

        for (let k = 0; k < nCount; k++) {
          if (this.nodes[k].clusterId === c1) {
            this.forceX[k] -= px;
            this.forceY[k] -= py;
          } else if (this.nodes[k].clusterId === c2) {
            this.forceX[k] += px;
            this.forceY[k] += py;
          }
        }
      }
    }

    // 4. Cursor repulsion (always stronger than mutual repulsion, scaled by pointer speed)
    const effectiveCursorRepel = Math.max(
      cursorRepelStrength,
      mutualRepelStrength * 2.4 + 250
    );
    const speedBoost = 1 + Math.min(pointer.speed * 0.0018, 2.4);

    // 5, 6, 7. Per-node cursor repel, avoid-rects, soft walls, curl wander, integration
    const wallMarginBase = Math.max(32, this.config.nodeSize * 1.9);

    for (let i = 0; i < nCount; i++) {
      const n = this.nodes[i];

      // Cursor repulsion
      if (pointer.active) {
        const dx = n.x - pointer.x;
        const dy = n.y - pointer.y;
        const reach = cursorRadius + n.radius * 1.6;
        const dist = Math.hypot(dx, dy);

        if (dist < reach) {
          const t = 1 - dist / reach;
          const falloff = t * t * (1.2 + 0.8 * t);
          const nx = dist > 0.001 ? dx / dist : Math.cos(n.phase + this.time);
          const ny = dist > 0.001 ? dy / dist : Math.sin(n.phase + this.time);
          const force = effectiveCursorRepel * speedBoost * falloff * 5.2;

          this.forceX[i] += nx * force;
          this.forceY[i] += ny * force;
        }
      }

      // DOM [data-fluid-avoid] rectangle repulsion
      for (let rIdx = 0; rIdx < this.avoidRects.length; rIdx++) {
        const rect = this.avoidRects[rIdx];
        const pad = n.radius * 1.9 + 24;
        const eLeft = rect.left - pad;
        const eRight = rect.right + pad;
        const eTop = rect.top - pad;
        const eBottom = rect.bottom + pad;

        if (n.x > eLeft && n.x < eRight && n.y > eTop && n.y < eBottom) {
          // Push out toward nearest expanded rectangle face
          const dLeft = n.x - eLeft;
          const dRight = eRight - n.x;
          const dTop = n.y - eTop;
          const dBottom = eBottom - n.y;
          const minD = Math.min(dLeft, dRight, dTop, dBottom);
          const avoidForce = (minD / pad) * 1800 + 650;

          if (minD === dLeft) this.forceX[i] -= avoidForce;
          else if (minD === dRight) this.forceX[i] += avoidForce;
          else if (minD === dTop) this.forceY[i] -= avoidForce;
          else this.forceY[i] += avoidForce;
        }
      }

      // Soft boundary walls keeping all nodes inside viewport
      const margin = Math.max(wallMarginBase, n.radius * 1.9);
      const wallStiffness = 38;
      if (n.x < margin) this.forceX[i] += (margin - n.x) * wallStiffness;
      if (n.x > this.width - margin) this.forceX[i] -= (n.x - (this.width - margin)) * wallStiffness;
      if (n.y < margin) this.forceY[i] += (margin - n.y) * wallStiffness;
      if (n.y > this.height - margin) this.forceY[i] -= (n.y - (this.height - margin)) * wallStiffness;

      // Slow organic curl wander
      const wander = curlWander(n.x, n.y, this.time);
      this.forceX[i] += (wander.fx * 95 + Math.cos(this.time * 0.8 + n.phase) * 18) * this.idleWanderScale;
      this.forceY[i] += (wander.fy * 95 + Math.sin(this.time * 0.75 + n.phase) * 18) * this.idleWanderScale;

      // Integrate velocity with damping
      n.vx += this.forceX[i] * dt;
      n.vy += this.forceY[i] * dt;

      const dampFactor = Math.exp(-damping * dt);
      n.vx *= dampFactor;
      n.vy *= dampFactor;

      // Speed cap prevents numerical explosion under extreme debug sliders
      const speed = Math.hypot(n.vx, n.vy);
      const maxSpeed = 1600;
      if (speed > maxSpeed) {
        n.vx = (n.vx / speed) * maxSpeed;
        n.vy = (n.vy / speed) * maxSpeed;
      }

      n.x += n.vx * dt;
      n.y += n.vy * dt;

      this.clampNodeToBounds(n);
    }
  }

  private clampNodeToBounds(n: GraphNode): void {
    const hardMargin = Math.max(18, n.radius * 1.35);
    if (n.x < hardMargin) {
      n.x = hardMargin;
      if (n.vx < 0) n.vx *= -0.35;
    } else if (n.x > this.width - hardMargin) {
      n.x = this.width - hardMargin;
      if (n.vx > 0) n.vx *= -0.35;
    }
    if (n.y < hardMargin) {
      n.y = hardMargin;
      if (n.vy < 0) n.vy *= -0.35;
    } else if (n.y > this.height - hardMargin) {
      n.y = this.height - hardMargin;
      if (n.vy > 0) n.vy *= -0.35;
    }
  }
}
