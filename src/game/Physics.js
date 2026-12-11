// Простая, но надёжная физика: игрок = AABB, мир = набор AABB-коллайдеров.
// Движение разрешается по осям отдельно (X, Z, затем Y) — без «залипания» в стенах.
export class Physics {
  constructor() {
    this.boxes = []; // {minX,minY,minZ,maxX,maxY,maxZ}
    this.gravity = 24;
  }

  clear() { this.boxes.length = 0; }

  addBox(cx, cy, cz, w, h, d) {
    this.boxes.push({
      minX: cx - w / 2, maxX: cx + w / 2,
      minY: cy - h / 2, maxY: cy + h / 2,
      minZ: cz - d / 2, maxZ: cz + d / 2,
    });
  }

  // body: {pos:{x,y,z} (ноги), vel:{x,y,z}, radius, height, onGround}
  step(body, dt) {
    const p = body.pos, v = body.vel, r = body.radius, h = body.height;

    p.x += v.x * dt;
    this._resolveAxis(body, 'x', r, h);
    p.z += v.z * dt;
    this._resolveAxis(body, 'z', r, h);

    p.y += v.y * dt;
    body.onGround = false;
    this._resolveAxis(body, 'y', r, h);

    if (p.y <= 0) { p.y = 0; if (v.y < 0) v.y = 0; body.onGround = true; }
  }

  _overlaps(p, r, h, b) {
    return p.x + r > b.minX && p.x - r < b.maxX &&
           p.y + h > b.minY && p.y < b.maxY &&
           p.z + r > b.minZ && p.z - r < b.maxZ;
  }

  _resolveAxis(body, axis, r, h) {
    const p = body.pos, v = body.vel;
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (!this._overlaps(p, r, h, b)) continue;
      if (axis === 'x') {
        if (v.x > 0) p.x = b.minX - r; else if (v.x < 0) p.x = b.maxX + r;
        else p.x += (p.x < (b.minX + b.maxX) / 2) ? b.minX - r - p.x : b.maxX + r - p.x;
        v.x = 0;
      } else if (axis === 'z') {
        if (v.z > 0) p.z = b.minZ - r; else if (v.z < 0) p.z = b.maxZ + r;
        else p.z += (p.z < (b.minZ + b.maxZ) / 2) ? b.minZ - r - p.z : b.maxZ + r - p.z;
        v.z = 0;
      } else {
        if (v.y <= 0) { p.y = b.maxY; body.onGround = true; }
        else p.y = b.minY - h;
        v.y = 0;
      }
    }
  }


  // Проверка столкновения с миром для AI-персонажей.
  collidesAt(x, y, z, radius = 0.4, height = 1.8) {
    const p = { x, y, z };
    return this.boxes.some(b => this._overlaps(p, radius, height, b));
  }

  // Движение по отдельным осям не позволяет ботам проходить сквозь стены.
  moveHorizontal(body, dx, dz) {
    const r = body.radius ?? 0.4, h = body.height ?? 1.8;
    const nx = body.pos.x + dx;
    if (!this.collidesAt(nx, body.pos.y, body.pos.z, r, h)) body.pos.x = nx;
    const nz = body.pos.z + dz;
    if (!this.collidesAt(body.pos.x, body.pos.y, nz, r, h)) body.pos.z = nz;
  }

  // Луч против всех AABB (slab-метод). Вернёт расстояние до ближайшего или Infinity.
  raycast(ox, oy, oz, dx, dy, dz, maxDist = 1000) {
    let best = Infinity;
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      let t0 = 0, t1 = maxDist;
      const O = [ox, oy, oz], D = [dx, dy, dz];
      const mn = [b.minX, b.minY, b.minZ], mx = [b.maxX, b.maxY, b.maxZ];
      let hit = true;
      for (let a = 0; a < 3; a++) {
        if (Math.abs(D[a]) < 1e-9) {
          if (O[a] < mn[a] || O[a] > mx[a]) { hit = false; break; }
        } else {
          let ta = (mn[a] - O[a]) / D[a], tb = (mx[a] - O[a]) / D[a];
          if (ta > tb) { const t = ta; ta = tb; tb = t; }
          if (ta > t0) t0 = ta;
          if (tb < t1) t1 = tb;
          if (t0 > t1) { hit = false; break; }
        }
      }
      if (hit && t0 < best) best = t0;
    }
    return best;
  }
}
