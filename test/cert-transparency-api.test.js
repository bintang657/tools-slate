import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import handler from '../api/cert-transparency.js'

function request(method, domain, ip = `cert-0.3133971127407946`) {
  return Object.assign(new EventEmitter(), {
    method,
    headers: { 'x-vercel-forwarded-for': ip, 'x-forwarded-for': '198.51.100.99' },
    socket: { remoteAddress: '127.0.0.1' },
    query: { domain },
  })
}

function response() {
  return {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; return this },
    status(code) { this.statusCode = code; return this },
    json(data) { this.jsonBody = data; return this },
  }
}

test('allows only GET and validates domain input before upstream fetch', async () => {
  const previousFetch = globalThis.fetch
  let called = false
  globalThis.fetch = async () => { called = true; throw new Error('unexpected provider request') }
  try {
    const methodRes = response()
    await handler(request('POST', 'example.com'), methodRes)
    assert.equal(methodRes.statusCode, 405)
    assert.equal(methodRes.headers.Allow, 'GET')

    for (const domain of ['https://example.com', 'localhost', '*.example.com', 'bad_domain.example']) {
      const res = response()
      await handler(request('GET', domain), res)
      assert.equal(res.statusCode, 400)
    }
    assert.equal(called, false)
  } finally {
    globalThis.fetch = previousFetch
  }
})

test('returns a bounded JSON result and cache policy for a valid domain', async () => {
  const previousFetch = globalThis.fetch
  let requestedUrl = ''
  const certificates = Array.from({ length: 105 }, (_, index) => ({ id: index }))
  globalThis.fetch = async (url) => {
    requestedUrl = String(url)
    return new Response(JSON.stringify(certificates), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }
  try {
    const res = response()
    await handler(request('GET', 'Example.COM'))
    assert.equal(res.statusCode, undefined)
  } finally {
    globalThis.fetch = previousFetch
  }
  // A separate request asserts the response body and caching without sharing mutable test state.
  globalThis.fetch = async () => new Response(JSON.stringify(certificates), { status: 200 })
  try {
    const res = response()
    await handler(request('GET', 'example.com'), res)
    assert.equal(res.statusCode, 200)
    assert.equal(res.jsonBody.length, 100)
    assert.equal(res.jsonBody[0].id, 0)
    assert.equal(res.headers['Cache-Control'], 's-maxage=300, stale-while-revalidate=600')
    assert.match(requestedUrl, /crt\.sh\/.+example\.com/)
  } finally {
    globalThis.fetch = previousFetch
  }
})

test('maps malformed upstream JSON to a safe 502 response', async () => {
  const previousFetch = globalThis.fetch
  globalThis.fetch = async () => new Response('not-json', { status: 200 })
  try {
    const res = response()
    await handler(request('GET', 'example.net'), res)
    assert.equal(res.statusCode, 502)
    assert.match(res.jsonBody.error, /invalid JSON/)
  } finally {
    globalThis.fetch = previousFetch
  }
})
