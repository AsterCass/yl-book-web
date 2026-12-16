import test from 'node:test'
import assert from 'node:assert/strict'
import {clipBlob} from '../src/utils/reception-audio.js'

const clip = {url:'https://example.invalid/clip', startMs:1234, name:'12-30-12.mp4'}

test('CORS fallback only forwards the recording identity, never a signed URL', async t => {
  t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('CORS') })
  const signal = new AbortController().signal
  const expected = new Blob(['data'], {type:'video/mp4'})
  const blob = await clipBlob(clip, 'entrance', async (params, s) => {
    assert.deepEqual(params, {deviceId:'entrance', startMs:1234, name:'12-30-12.mp4'})
    assert.equal(s,signal)
    return {data:expected}
  },signal)
  assert.equal(blob,expected)
})

test('ignore JSON errors and skip fallback after leaving the dialog', async t => {
  t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('CORS') })
  const controller = new AbortController()
  await assert.rejects(clipBlob(clip, 'a', async () => ({data:new Blob(['{}'],{type:'application/json'})}),
    controller.signal), /unavailable/)
  controller.abort()
  await assert.rejects(clipBlob(clip, 'a', () => assert.fail(), controller.signal), {name:'AbortError'})
})

test('direct playback isolation fetch does not send cookies and rejects oversize before reading', async t => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.credentials, 'omit')
    return {ok:true, headers: new Headers({'Content-Length':'80000000'}), blob: () => assert.fail()}
  })
  await assert.rejects(clipBlob(clip,'a',() => assert.fail(),new AbortController().signal), /too large/)
})
