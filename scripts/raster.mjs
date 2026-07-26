import zlib from 'node:zlib'

/**
 * A ~200-line software rasteriser and PNG encoder.
 *
 * The social images need to be real PNGs (SVG is not reliably rendered by
 * crawlers) but pulling in a headless browser or a native image library just to
 * draw a few dozen polygons would be a heavy dependency for a build step that
 * runs about twice a year. Everything here uses only `node:zlib`.
 *
 * Draws at 3× and box-filters down, which is where the antialiasing comes from.
 */

const SS = 3

export class Raster {
  constructor(width, height) {
    this.w = width
    this.h = height
    this.sw = width * SS
    this.sh = height * SS
    this.buf = new Uint8ClampedArray(this.sw * this.sh * 4)
  }

  /** `color` is either [r,g,b,a] or (x, y) => [r,g,b,a] in output-pixel space. */
  #resolve(color) {
    return typeof color === 'function' ? color : () => color
  }

  #blend(i, r, g, b, a) {
    if (a >= 255) {
      this.buf[i] = r
      this.buf[i + 1] = g
      this.buf[i + 2] = b
      this.buf[i + 3] = 255
      return
    }
    const t = a / 255
    this.buf[i] = this.buf[i] * (1 - t) + r * t
    this.buf[i + 1] = this.buf[i + 1] * (1 - t) + g * t
    this.buf[i + 2] = this.buf[i + 2] * (1 - t) + b * t
    this.buf[i + 3] = Math.max(this.buf[i + 3], a)
  }

  fillAll(color) {
    this.fillRect(0, 0, this.w, this.h, color)
  }

  fillRect(x, y, w, h, color) {
    const fn = this.#resolve(color)
    const x0 = Math.max(0, Math.round(x * SS))
    const y0 = Math.max(0, Math.round(y * SS))
    const x1 = Math.min(this.sw, Math.round((x + w) * SS))
    const y1 = Math.min(this.sh, Math.round((y + h) * SS))

    for (let py = y0; py < y1; py += 1) {
      for (let px = x0; px < x1; px += 1) {
        const [r, g, b, a = 255] = fn(px / SS, py / SS)
        if (a > 0) this.#blend((py * this.sw + px) * 4, r, g, b, a)
      }
    }
  }

  /**
   * Even-odd fill over one or more closed contours.
   * @param contours array of flat point arrays: [[x,y,x,y,…], …]
   */
  fillPolygon(contours, color) {
    const fn = this.#resolve(color)
    const edges = []
    let minY = Infinity
    let maxY = -Infinity

    for (const pts of contours) {
      const n = pts.length / 2
      for (let i = 0; i < n; i += 1) {
        const ax = pts[i * 2] * SS
        const ay = pts[i * 2 + 1] * SS
        const j = (i + 1) % n
        const bx = pts[j * 2] * SS
        const by = pts[j * 2 + 1] * SS
        if (ay === by) continue
        edges.push([ax, ay, bx, by])
        minY = Math.min(minY, ay, by)
        maxY = Math.max(maxY, ay, by)
      }
    }
    if (!edges.length) return

    const y0 = Math.max(0, Math.floor(minY))
    const y1 = Math.min(this.sh - 1, Math.ceil(maxY))
    const xs = []

    for (let py = y0; py <= y1; py += 1) {
      const scan = py + 0.5
      xs.length = 0
      for (const [ax, ay, bx, by] of edges) {
        // Half-open interval on y avoids double-counting shared vertices.
        if (scan >= Math.min(ay, by) && scan < Math.max(ay, by)) {
          xs.push(ax + ((scan - ay) / (by - ay)) * (bx - ax))
        }
      }
      if (xs.length < 2) continue
      xs.sort((a, b) => a - b)

      for (let k = 0; k + 1 < xs.length; k += 2) {
        const sx = Math.max(0, Math.ceil(xs[k] - 0.5))
        const ex = Math.min(this.sw - 1, Math.floor(xs[k + 1] - 0.5))
        for (let px = sx; px <= ex; px += 1) {
          const [r, g, b, a = 255] = fn(px / SS, py / SS)
          if (a > 0) this.#blend((py * this.sw + px) * 4, r, g, b, a)
        }
      }
    }
  }

  /** Thick strokes with squared joints — used for the block lettering. */
  strokeSegments(segments, width, color) {
    const half = width / 2
    for (const [x1, y1, x2, y2] of segments) {
      const dx = x2 - x1
      const dy = y2 - y1
      const len = Math.hypot(dx, dy) || 1
      const nx = (-dy / len) * half
      const ny = (dx / len) * half
      this.fillPolygon(
        [[x1 + nx, y1 + ny, x2 + nx, y2 + ny, x2 - nx, y2 - ny, x1 - nx, y1 - ny]],
        color,
      )
      // Square caps at both ends close the joints between segments.
      this.fillRect(x1 - half, y1 - half, width, width, color)
      this.fillRect(x2 - half, y2 - half, width, width, color)
    }
  }

  circle(cx, cy, r, color, steps = 96) {
    const pts = []
    for (let i = 0; i < steps; i += 1) {
      const t = (i / steps) * Math.PI * 2
      pts.push(cx + Math.cos(t) * r, cy + Math.sin(t) * r)
    }
    this.fillPolygon([pts], color)
  }

  ring(cx, cy, rOuter, rInner, color, steps = 96) {
    const outer = []
    const inner = []
    for (let i = 0; i < steps; i += 1) {
      const t = (i / steps) * Math.PI * 2
      outer.push(cx + Math.cos(t) * rOuter, cy + Math.sin(t) * rOuter)
      inner.push(cx + Math.cos(t) * rInner, cy + Math.sin(t) * rInner)
    }
    this.fillPolygon([outer, inner], color)
  }

  /**
   * Deterministic film grain, applied last.
   *
   * Noise is generated in blocks rather than per-pixel. Per-pixel noise survives
   * the downsample as high-frequency detail that PNG's row filters cannot
   * predict, which roughly doubled the encoded file size for no visible gain;
   * a block of `SS * 2` keeps the texture but compresses cleanly.
   */
  grain(strength = 10, seed = 1) {
    let s = seed >>> 0
    const rnd = () => {
      s = (s + 0x6d2b79f5) | 0
      let t = Math.imul(s ^ (s >>> 15), 1 | s)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }

    const block = SS * 2
    for (let by = 0; by < this.sh; by += block) {
      for (let bx = 0; bx < this.sw; bx += block) {
        const n = (rnd() - 0.5) * strength
        const yMax = Math.min(by + block, this.sh)
        const xMax = Math.min(bx + block, this.sw)
        for (let y = by; y < yMax; y += 1) {
          const row = y * this.sw
          for (let x = bx; x < xMax; x += 1) {
            const i = (row + x) * 4
            this.buf[i] += n
            this.buf[i + 1] += n
            this.buf[i + 2] += n
          }
        }
      }
    }
  }

  /** Box-downsample the supersampled buffer to final resolution. */
  #downsample() {
    const out = Buffer.alloc(this.w * this.h * 4)
    const area = SS * SS
    for (let y = 0; y < this.h; y += 1) {
      for (let x = 0; x < this.w; x += 1) {
        let r = 0
        let g = 0
        let b = 0
        let a = 0
        for (let sy = 0; sy < SS; sy += 1) {
          const row = (y * SS + sy) * this.sw
          for (let sx = 0; sx < SS; sx += 1) {
            const i = (row + x * SS + sx) * 4
            r += this.buf[i]
            g += this.buf[i + 1]
            b += this.buf[i + 2]
            a += this.buf[i + 3]
          }
        }
        const o = (y * this.w + x) * 4
        out[o] = r / area
        out[o + 1] = g / area
        out[o + 2] = b / area
        out[o + 3] = a / area
      }
    }
    return out
  }

  toPNG() {
    const rgba = this.#downsample()

    // Drop the alpha channel when nothing is transparent. These are social
    // cards drawn edge to edge, so this is the normal case and it removes a
    // quarter of the data before it ever reaches deflate.
    let opaque = true
    for (let i = 3; i < rgba.length; i += 4) {
      if (rgba[i] !== 255) {
        opaque = false
        break
      }
    }

    const bpp = opaque ? 3 : 4
    let pixels = rgba
    if (opaque) {
      pixels = Buffer.alloc(this.w * this.h * 3)
      for (let p = 0, q = 0; p < rgba.length; p += 4, q += 3) {
        pixels[q] = rgba[p]
        pixels[q + 1] = rgba[p + 1]
        pixels[q + 2] = rgba[p + 2]
      }
    }

    const raw = filterScanlines(pixels, this.w, this.h, bpp)

    const ihdr = Buffer.alloc(13)
    ihdr.writeUInt32BE(this.w, 0)
    ihdr.writeUInt32BE(this.h, 4)
    ihdr[8] = 8 // bit depth
    ihdr[9] = opaque ? 2 : 6 // truecolour, with alpha only when needed
    ihdr[10] = 0
    ihdr[11] = 0
    ihdr[12] = 0

    return Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      chunk('IHDR', ihdr),
      chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
      chunk('IEND', Buffer.alloc(0)),
    ])
  }
}

/**
 * Adaptive scanline filtering — the single biggest lever on PNG size.
 *
 * Each row is trialled against all five filter types and the one with the
 * smallest sum of absolute signed deltas wins (the heuristic the PNG spec
 * itself suggests). On the big smooth gradients these cards are mostly made of,
 * Up and Paeth reduce almost every byte to near zero, which is exactly what
 * deflate is good at.
 */
function filterScanlines(pixels, width, height, bpp) {
  const stride = width * bpp
  const out = Buffer.alloc((stride + 1) * height)
  const prior = Buffer.alloc(stride)
  const candidates = [0, 1, 2, 3, 4].map(() => Buffer.alloc(stride))

  const paeth = (a, b, c) => {
    const p = a + b - c
    const pa = Math.abs(p - a)
    const pb = Math.abs(p - b)
    const pc = Math.abs(p - c)
    if (pa <= pb && pa <= pc) return a
    return pb <= pc ? b : c
  }

  for (let y = 0; y < height; y += 1) {
    const row = pixels.subarray(y * stride, (y + 1) * stride)

    for (let x = 0; x < stride; x += 1) {
      const raw = row[x]
      const left = x >= bpp ? row[x - bpp] : 0
      const up = prior[x]
      const upLeft = x >= bpp ? prior[x - bpp] : 0

      candidates[0][x] = raw
      candidates[1][x] = (raw - left) & 0xff
      candidates[2][x] = (raw - up) & 0xff
      candidates[3][x] = (raw - ((left + up) >> 1)) & 0xff
      candidates[4][x] = (raw - paeth(left, up, upLeft)) & 0xff
    }

    let best = 0
    let bestScore = Infinity
    for (let f = 0; f < 5; f += 1) {
      let score = 0
      const buf = candidates[f]
      for (let x = 0; x < stride; x += 1) {
        const v = buf[x]
        score += v < 128 ? v : 256 - v
      }
      if (score < bestScore) {
        bestScore = score
        best = f
      }
    }

    const at = y * (stride + 1)
    out[at] = best
    candidates[best].copy(out, at + 1)
    row.copy(prior)
  }

  return out
}

/* ── PNG chunk plumbing ───────────────────────────────────────────────── */

const CRC_TABLE = (() => {
  const table = new Int32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c
  }
  return table
})()

function crc32(buf) {
  let c = -1
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ -1) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body), 0)
  return Buffer.concat([len, body, crc])
}

/* ── Colour helpers ───────────────────────────────────────────────────── */

export function hex(h, alpha = 255) {
  const n = parseInt(h.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, alpha]
}

/** Linear gradient between two hex colours across the given axis. */
export function linearGradient(x0, y0, x1, y1, from, to) {
  const a = hex(from)
  const b = hex(to)
  const dx = x1 - x0
  const dy = y1 - y0
  const lenSq = dx * dx + dy * dy || 1
  return (x, y) => {
    const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / lenSq))
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, 255]
  }
}

/** Radial falloff, useful for glows. Alpha fades to zero at the edge. */
export function radialGlow(cx, cy, radius, color, maxAlpha = 200) {
  const c = hex(color)
  return (x, y) => {
    const d = Math.hypot(x - cx, y - cy) / radius
    if (d >= 1) return [0, 0, 0, 0]
    const falloff = (1 - d) ** 2
    return [c[0], c[1], c[2], maxAlpha * falloff]
  }
}

/** Samples a cubic Bézier into a polyline, for the big landing-page curve. */
export function bezier(p0, p1, p2, p3, steps = 48) {
  const pts = []
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps
    const u = 1 - t
    pts.push(
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    )
  }
  return pts
}
