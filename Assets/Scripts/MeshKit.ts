// Small mesh helpers: every shape in the Lens is made in code with coloured vertices.
export class MeshData {
  private verts: number[] = []
  private idx: number[] = []
  private count = 0

  private vertex(p: vec3, n: vec3, c: number[], shade: number): number {
    this.verts.push(p.x, p.y, p.z, n.x, n.y, n.z,
      Math.min(1, c[0] * shade), Math.min(1, c[1] * shade), Math.min(1, c[2] * shade), 1)
    return this.count++
  }

  box(center: vec3, size: vec3, c: number[]): MeshData {
    const axes = [new vec3(1, 0, 0), new vec3(0, 1, 0), new vec3(0, 0, 1)]
    const half = [size.x / 2, size.y / 2, size.z / 2]
    for (let a = 0; a < 3; a++) {
      for (const s of [1, -1]) {
        const n = axes[a].uniformScale(s)
        const u = axes[(a + 1) % 3].uniformScale(half[(a + 1) % 3] * s)
        const v = axes[(a + 2) % 3].uniformScale(half[(a + 2) % 3])
        const o = center.add(n.uniformScale(half[a]))
        const i0 = this.vertex(o.sub(u).sub(v), n, c, 1)
        this.vertex(o.add(u).sub(v), n, c, 1)
        this.vertex(o.add(u).add(v), n, c, 1)
        this.vertex(o.sub(u).add(v), n, c, 1)
        this.idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3)
      }
    }
    return this
  }

  ellipsoid(center: vec3, r: vec3, c: number[], seg = 10, rings = 6): MeshData {
    const base = this.count
    for (let i = 0; i <= rings; i++) {
      const a = (i / rings) * Math.PI
      for (let j = 0; j <= seg; j++) {
        const b = (j / seg) * Math.PI * 2
        const d = new vec3(Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b))
        const n = new vec3(d.x / r.x, d.y / r.y, d.z / r.z).normalize()
        this.vertex(new vec3(center.x + d.x * r.x, center.y + d.y * r.y, center.z + d.z * r.z), n, c, 1)
      }
    }
    const w = seg + 1
    for (let i = 0; i < rings; i++) {
      for (let j = 0; j < seg; j++) {
        const p = base + i * w + j
        this.idx.push(p, p + 1, p + w + 1, p, p + w + 1, p + w)
      }
    }
    return this
  }

  // Yarn: a tube with a light spiral so it looks twisted.
  tube(points: vec3[], radius: number, c: number[], seg = 9, twist = 0.7): MeshData {
    if (points.length < 2) return this
    const base = this.count
    let side = new vec3(0, 0, 1)
    for (let i = 0; i < points.length; i++) {
      const t = points[Math.min(points.length - 1, i + 1)].sub(points[Math.max(0, i - 1)]).normalize()
      side = side.sub(t.uniformScale(side.dot(t)))
      if (side.length < 0.01) side = t.cross(new vec3(1, 0, 0))
      side = side.normalize()
      const up = t.cross(side)
      for (let j = 0; j <= seg; j++) {
        const a = (j / seg) * Math.PI * 2
        const n = side.uniformScale(Math.cos(a)).add(up.uniformScale(Math.sin(a)))
        const shade = 0.88 + 0.2 * Math.sin(a * 3 + i * twist)
        this.vertex(points[i].add(n.uniformScale(radius)), n, c, shade)
      }
    }
    const w = seg + 1
    for (let i = 0; i < points.length - 1; i++) {
      for (let j = 0; j < seg; j++) {
        const p = base + i * w + j
        this.idx.push(p, p + 1, p + w + 1, p, p + w + 1, p + w)
      }
    }
    return this.ellipsoid(points[points.length - 1], new vec3(radius, radius, radius), c, seg, 5)
  }

  build(): RenderMesh {
    const b = new MeshBuilder([
      {name: "position", components: 3},
      {name: "normal", components: 3, normalized: true},
      {name: "color", components: 4}
    ])
    b.topology = MeshTopology.Triangles
    b.indexType = MeshIndexType.UInt16
    b.appendVerticesInterleaved(this.verts)
    b.appendIndices(this.idx)
    b.updateMesh()
    return b.getMesh()
  }
}

export function addVisual(object: SceneObject, data: MeshData, material: Material): RenderMeshVisual {
  const visual = object.createComponent("Component.RenderMeshVisual") as RenderMeshVisual
  visual.mesh = data.build()
  visual.mainMaterial = material
  return visual
}
