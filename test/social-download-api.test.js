import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import handler from '../api/social-download.js'

function request(method, { body, query = {}, ip = `social-0.1958505088209609` } = {}) {
  return Object.assign(new EventEmitter(), {
    method,
    headers: { 'x-vercel-forwarded-for': ip },
    socket: {},
    body,
    query,
  })
}

function response() {
  return Object.assign(new EventEmitter(), {
    headers: {}, chunks: [], writableEnded: false, headersSent: false,
    setHeader(name, value) { this.headers[name] = value; return this },
    status(code) { this.statusCode = code; return this },
    json(data) { this.jsonBody = data; this.writableEnded = true; this.headersSent = true; return this },
    write(chunk) { this.chunks.push(Buffer.from(chunk)); this.headersSent = true; return true },
    end() { this.writableEnded = true },
    destroy(error) { this.destroyed = true; this.destroyError = error },
  })
}

test('rejects non-platform and non-HTTPS URLs before contacting the provider', async () => {
  const previousFetch = globalThis.fetch
  let called = false
  globalThis.fetch = async () => { called = true; throw new Error('unexpected provider request') }
  try {
    for (const url of ['http://tiktok.com/@creator/video/1', 'https://not-tiktok.com/video/1', 'https://user:pass@instagram.com/p/abc']) {
      const res = response()
      await handler(request('POST', { body: { url } }), res)
      assert.equal(res.statusCode, 400)
      assert.match(res.jsonBody.error, /HTTPS TikTok atau Instagram/)
    }
    assert.equal(called, false)
  } finally {
    globalThis.fetch = previousFetch
  }
})


test('ignores spoofed X-Forwarded-For and rate-limits by socket IP when Vercel IP is absent', async () => {
  const previousFetch = globalThis.fetch
  globalThis.fetch = async () => { throw new Error('invalid URL must not reach provider') }
  try {
    const statuses = []
    for (let index = 0; index < 11; index++) {
      const req = request('POST', { body: { url: 'not-a-valid-url' }, ip: '198.51.100.7' })
      delete req.headers['x-vercel-forwarded-for']
      req.headers['x-forwarded-for'] = '203.0.113.9'
      req.socket.remoteAddress = '192.0.2.44'
      const res = response()
      await handler(req, res)
      statuses.push(res.statusCode)
    }
    assert.deepEqual(statuses, [...Array(10).fill(400), 429])
  } finally {
    globalThis.fetch = previousFetch
  }
})

test('returns only supported media formats from a valid provider response', async () => {
  const previousFetch = globalThis.fetch
  let requestBody
  globalThis.fetch = async (_url, options) => {
    requestBody = JSON.parse(options.body)
    return new Response(JSON.stringify({
      id: 'opaque-token',
      title: 'Test clip',
      author: 'creator',
      formats: ['hd', 'watermark', 'mp3', 'unknown'],
      download: { hd: 'https://provider.invalid/hd', watermark: null, mp3: 'https://provider.invalid/mp3' },
    }), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  try {
    const res = response()
    await handler(request('POST', { body: { url: 'https://www.tiktok.com/@creator/video/123' } }), res)
    assert.equal(requestBody.format, 'video')
    assert.equal(res.statusCode, 200)
    assert.equal(res.jsonBody.source, 'tiktok')
    assert.equal(res.jsonBody.title, 'Test clip')
    assert.equal(res.jsonBody.media.length, 2)
    assert.match(res.jsonBody.media[0].url, /id=opaque-token&type=hd/)
    assert.match(res.jsonBody.media[1].url, /type=mp3/)
    assert.equal(res.headers['Cache-Control'], 'no-store')
  } finally {
    globalThis.fetch = previousFetch
  }
})

test('rejects malformed download tokens without contacting the provider', async () => {
  const previousFetch = globalThis.fetch
  let called = false
  globalThis.fetch = async () => { called = true; throw new Error('unexpected provider request') }
  try {
    const res = response()
    await handler(request('GET', { query: { id: 'bad\nvalue', type: 'hd' } }), res)
    assert.equal(res.statusCode, 400)
    assert.equal(called, false)
  } finally {
    globalThis.fetch = previousFetch
  }
})

test('streams an MP4 only after validating its file signature', async () => {
  const previousFetch = globalThis.fetch
  const mp4 = Buffer.from([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 1, 2, 3, 4])
  globalThis.fetch = async () => new Response(mp4, {
    status: 200,
    headers: { 'content-type': 'video/mp4', 'content-length': String(mp4.length) },
  })
  try {
    const res = response()
    await handler(request('GET', { query: { id: 'safe-token', type: 'hd' } }), res)
    assert.equal(res.statusCode, 200)
    assert.equal(res.headers['Content-Type'], 'video/mp4')
    assert.equal(res.headers['Content-Length'], String(mp4.length))
    assert.deepEqual(Buffer.concat(res.chunks), mp4)
    assert.equal(res.writableEnded, true)
  } finally {
    globalThis.fetch = previousFetch
  }
})
