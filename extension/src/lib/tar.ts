/** Minimal tar reader: regular files only, with support for ustar prefixes, GNU long names and pax path headers. */

export interface TarEntry {
  path: string
  data: Uint8Array
}

const td = new TextDecoder()

const field = (b: Uint8Array, off: number, len: number) => {
  let end = off
  while (end < off + len && b[end] !== 0) end++
  return td.decode(b.subarray(off, end))
}

const octal = (b: Uint8Array, off: number, len: number) => parseInt(field(b, off, len).trim() || '0', 8)

function paxPath(data: Uint8Array): string | null {
  // Records look like "<len> key=value\n".
  const text = td.decode(data)
  const m = text.match(/\d+ path=([^\n]*)\n/)
  return m ? m[1] : null
}

export function* readTar(buf: Uint8Array): Generator<TarEntry> {
  let off = 0
  let longName: string | null = null
  while (off + 512 <= buf.length) {
    const header = buf.subarray(off, off + 512)
    if (header.every((x) => x === 0)) return
    const name = field(header, 0, 100)
    const size = octal(header, 124, 12)
    const type = String.fromCharCode(header[156] || 48)
    const prefix = field(header, 345, 155)
    const start = off + 512
    const data = buf.subarray(start, start + size)
    off = start + Math.ceil(size / 512) * 512

    if (type === 'L') {
      longName = field(data, 0, data.length)
      continue
    }
    if (type === 'x') {
      longName = paxPath(data) ?? longName
      continue
    }
    if (type === 'g') continue
    if (type === '0' || type === '\0') {
      const path = longName ?? (prefix ? `${prefix}/${name}` : name)
      longName = null
      yield { path, data }
    } else longName = null
  }
}

/** Gunzips a tar.gz response body and returns the whole tar in memory. */
export async function gunzip(body: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const stream = body.pipeThrough(new DecompressionStream('gzip') as unknown as ReadableWritablePair<Uint8Array, Uint8Array>)
  return new Uint8Array(await new Response(stream).arrayBuffer())
}
