/* Camera Shooter - whatever comes into the pixel world is made of blocks: zombies, guns, grenades, and your own hands. */
(function () {
  const CS = window.CS, T = window.THREE, { max, min, floor, ceil } = Math, noise = CS.yard.dice;
  /* The six sides of a block: which way it looks, and the two edges. */
  const SIX = [[1, 0, 0, 0, 1, 0, 0, 0, 1], [-1, 0, 0, 0, 0, 1, 0, 1, 0], [0, 1, 0, 0, 0, 1, 1, 0, 0], [0, -1, 0, 1, 0, 0, 0, 0, 1], [0, 0, 1, 1, 0, 0, 0, 1, 0], [0, 0, -1, 0, 1, 0, 1, 0, 0]];
  /* Any shape turned into blocks: dots are thrown all over its skin, every dot colours the block it lands in, and then the outside of all blocks is drawn. */
  function blocky(g, cell) {
    const P = g.attributes.position.array, K = g.attributes.color.array, S = g.attributes.surf.array, B = g.attributes.skinIndex ? g.attributes.skinIndex.array : null, I = g.index ? g.index.array : Uint32Array.from({ length: P.length / 3 }, (_, i) => i);
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let i = 0; i < P.length; i += 3) { x0 = min(x0, P[i]); x1 = max(x1, P[i]); y0 = min(y0, P[i + 1]); y1 = max(y1, P[i + 1]); z0 = min(z0, P[i + 2]); z1 = max(z1, P[i + 2]); }
    /* A round of empty blocks is kept on every side, so that the outside is all one piece. */
    const mid = (a, b) => { const n = max(1, ceil((b - a) / cell - 0.02)) + 2; return [n, (a + b) / 2 - (n * cell) / 2]; }, [X, ox] = mid(x0, x1), [Y, oy] = mid(y0, y1), [Z, oz] = mid(z0, z1), n = X * Y * Z; if (n > 4e6) return g;
    const sum = new Float32Array(n * 7), glow = new Float32Array(n), bone = B ? new Int16Array(n).fill(-1) : null, most = B ? new Float32Array(n) : null;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t], b = I[t + 1], c = I[t + 2], ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, area = Math.sqrt(nx * nx + ny * ny + nz * nz); if (area < 1e-12) continue;
      const long = Math.sqrt(max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, (ux - vx) ** 2 + (uy - vy) ** 2 + (uz - vz) ** 2)), m = min(64, max(1, ceil((long / cell) * 1.7))), each = area / (m * m), inx = (nx / area) * cell * -0.2, iny = (ny / area) * cell * -0.2, inz = (nz / area) * cell * -0.2;
      for (let i = 0; i < m; i++) for (let j = 0; j < m - i; j++) {
        const u = (i + 0.33) / m, v = (j + 0.33) / m, w = 1 - u - v, cx = floor((ax + ux * u + vx * v + inx - ox) / cell), cy = floor((ay + uy * u + vy * v + iny - oy) / cell), cz = floor((az + uz * u + vz * v + inz - oz) / cell), q = cx + X * (cz + Z * cy); if (q < 0 || q >= n) continue;
        /* What shines counts more: small eyes must not get lost. */
        const gl = S[a * 4 + 2] * w + S[b * 4 + 2] * u + S[c * 4 + 2] * v, f = each * (gl > 0.8 ? 7 : 1), s = q * 7; sum[s] += f; sum[s + 1] += f * (K[a * 3] * w + K[b * 3] * u + K[c * 3] * v); sum[s + 2] += f * (K[a * 3 + 1] * w + K[b * 3 + 1] * u + K[c * 3 + 1] * v); sum[s + 3] += f * (K[a * 3 + 2] * w + K[b * 3 + 2] * u + K[c * 3 + 2] * v); sum[s + 4] += f * S[a * 4]; sum[s + 5] += f * S[a * 4 + 1]; glow[q] += f * gl;
        if (B && f > most[q]) { most[q] = f; bone[q] = B[a * 4]; }
      }
    }
    /* Walk through the air from a corner: what it touches is the outside. */
    const air = new Uint8Array(n), todo = [0], step = [1, -1, X, -X, X * Z, -X * Z]; air[0] = 1; const inside = (q, k) => { const x = q % X; return !(k === 0 && x === X - 1) && !(k === 1 && x === 0); };
    while (todo.length) { const q = todo.pop(); for (let k = 0; k < 6; k++) { const o = q + step[k], z = floor(q / X) % Z; if (o < 0 || o >= n || air[o] || sum[o * 7] > 0 || !inside(q, k) || (k === 2 && z === Z - 1) || (k === 3 && z === 0)) continue; air[o] = 1; todo.push(o); } }
    const p = [], nn = [], col = [], sf = [], bi = [], ix = [];
    for (let y = 0; y < Y; y++) for (let z = 0; z < Z; z++) for (let x = 0; x < X; x++) {
      const q = x + X * (z + Z * y), W = sum[q * 7]; if (!(W > 0)) continue; const d = (1 + (noise(x, y, z) - 0.5) * 0.14) / W, r = sum[q * 7 + 1] * d, gr = sum[q * 7 + 2] * d, b = sum[q * 7 + 3] * d, ro = sum[q * 7 + 4] / W, me = sum[q * 7 + 5] / W, gl = glow[q] / W;
      for (const s of SIX) {
        const o = q + s[0] + X * (s[2] + Z * s[1]); if (!air[o] && !(B && sum[o * 7] > 0 && bone[o] !== bone[q])) continue; const base = p.length / 3;
        for (let e = 0; e < 4; e++) { const u = e === 1 || e === 2 ? 1 : -1, v = e > 1 ? 1 : -1; p.push(ox + (x + 0.5 + (s[0] + s[3] * u + s[6] * v) / 2) * cell, oy + (y + 0.5 + (s[1] + s[4] * u + s[7] * v) / 2) * cell, oz + (z + 0.5 + (s[2] + s[5] * u + s[8] * v) / 2) * cell); nn.push(s[0], s[1], s[2]); col.push(r, gr, b); sf.push(ro, me, gl, 0); if (B) bi.push(bone[q], 0, 0, 0); } ix.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }
    if (!ix.length) return g;
    const out = new T.BufferGeometry(); out.setAttribute('position', new T.Float32BufferAttribute(p, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); out.setAttribute('color', new T.Float32BufferAttribute(col, 3)); out.setAttribute('surf', new T.Float32BufferAttribute(sf, 4)); if (B) { const w = new Float32Array(bi.length); for (let i = 0; i < w.length; i += 4) w[i] = 1; out.setAttribute('skinIndex', new T.Uint8BufferAttribute(bi, 4)); out.setAttribute('skinWeight', new T.Float32BufferAttribute(w, 4)); } out.setIndex(ix); return out;
  }
  CS.blocky = blocky;
  const made = new WeakMap(), ready = new WeakSet(), V = CS.View.prototype, { render } = V;
  const size = (g) => { if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; return [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z]; };
  Object.assign(V, {
    /* Every shape in sight gets its blocks, once. near: what you hold in your hands, which needs finer ones. */
    inBlocks(root, near) {
      const swapped = this.swapped || (this.swapped = new Map());
      root.traverseVisible((m) => {
        const g = m.geometry; if (!g || m.isInstancedMesh || ready.has(g) || g.userData.blocks || g.morphAttributes.position || !g.attributes.surf || !g.attributes.color || (!m.matrixAutoUpdate && !near && !m.isSkinnedMesh)) return;
        let b = made.get(g); if (!b) { const s = size(g), big = max(...s); b = blocky(g, near ? min(0.022, max(0.0085, big / 52)) : m.isSkinnedMesh ? max(0.03, s[1] / 25) : min(0.1, max(0.032, big / 16))); made.set(g, b); ready.add(b); }
        swapped.set(m, g); m.geometry = b;
      });
    },
    render(withArms, vault) {
      if (this.world && this.world.map && this.world.map.blocks) { if (!vault) this.inBlocks(this.scene, false); if (withArms) this.inBlocks(this.arms.scene, true); } else if (this.swapped && this.swapped.size) { for (const [m, g] of this.swapped) if (ready.has(m.geometry)) m.geometry = g; this.swapped.clear(); }
      return render.call(this, withArms, vault);
    },
  });
})();
