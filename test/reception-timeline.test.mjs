import test from 'node:test'
import assert from 'node:assert/strict'
import {receptionTimeline, reviewSignals, storeClockOffset} from '../src/utils/reception-timeline.js'

const e = (kind, text, seq, turn = 't1') => ({kind, text, seq, turn, at: 1234})
const lines = events => receptionTimeline(events).flatMap(g => g.lines)

test('diagnostic signals do not split a conversation or turn into transcript text', () => {
  const events = [e('playback','Good',1), e('system','voice ready 0',null,null),
    e('system','voice candidate 128',null,null), e('system','voice unknown 480',null,null),
    e('system','voice empty 60000',null,null),e('playback','morning',2)]
  const groups = receptionTimeline(events)
  assert.equal(groups.length, 1)
  assert.equal(groups[0].lines[0].text, 'Good morning')
  assert.deepEqual(reviewSignals(events, groups), [{at:1234, code:'candidate',ms:128}])
})

test('old dossier with a farewell replacing speech never shows the rest of the answer', () => {
  const result = lines([e('sentence','开头'), e('sentence','没播'), e('system','playback-started'),
    e('playback','再见',undefined,'t2')])
  assert.deepEqual(result.map(r => r.text), ['', '再见'])
  assert.equal(result[0].unknown, true)
  assert.deepEqual(lines([e('sentence','没播')]), [])
})

test('repeated sentences have independent identities, only the interrupted sentence has an estimate', () => {
  const result = lines([e('sentence','abcd',1), e('sentence','abcd',2), e('system','playback-started',1),
    e('playback','abcd',1), e('playback','abcd',1), e('system','playback-started',2),
    {...e('system','playback-cut',2), playedMs:500,totalMs:1000}, e('system','playback-interrupted')])
  assert.deepEqual(result.map(r => r.text), ['abcd','ab…'])
  assert.equal(result[0].partial, undefined)
  assert.equal(result[1].partial, true)
})

test('streaming, synthesis errors and zero playback never invent text', () => {
  const result = lines([e('sentence','未完',1), {...e('system','playback-cut',1), playedMs:25},
    e('sentence','失败',2), e('system','tts-failed',2), e('playback','失败',2),
    {...e('system','playback-cut',3),playedMs:0}])
  assert.deepEqual(result.map(r => r.text), ['', ''])
})

test('legacy translation appears once and a late interruption cannot change completed text', () => {
  const result = lines([e('translation','Hello!'), e('translation','Welcome!'), e('system','playback-started'),
    e('playback','Hello!'), e('playback','Welcome!'), e('system','playback-interrupted')])
  assert.equal(result.length,1)
  assert.equal(result[0].text,'Hello! Welcome!')
  assert.equal(result[0].kind,'translation')
  assert.equal(result[0].partial,undefined)
})

test('stt stays on customer line, store offset accepts both precisions and rejects transitions', () => {
  const result = lines([e('system','stt svnano timeout ms=1150 audioMs=600',null,null), e('customer','你好')])
  assert.equal(result[0].stt.reason,'timeout')
  const startedAt = Date.parse('2026-12-14T20:39:43.567Z')
  for (const local of ['2026-12-14 15:39','2026-12-14 15:39:43']) {
    assert.equal(storeClockOffset({startedAt:local},{startedAt}), -18000000)
  }
  assert.equal(storeClockOffset({startedAt:'2026-12-14 15:39',endedAt:'2026-12-14 16:39'},
    {startedAt, endedAt:startedAt+1000}), null)
})

test('voice start for replay and the first non-filler response are matched by turn', () => {
  const events = [e('system','stt qwen ok ms=401 audioMs=700 speechEndAt=1000 vadMs=608 waitMs=207 early=true'),
    e('customer','现在能约吗'),e('system','timing {"ttsMs":150,"seq":1,"filler":true}'),
    {...e('system','playback-started',1),at:1970},e('playback','请稍等',1),
    e('system','playback-started',1,'t2'),{...e('system','playback-started',2),at:3700}]
  const line=lines(events)[0]
  assert.equal(line.at,300)
  assert.equal(line.stt.replyMs,2700)
  assert.deepEqual(reviewSignals(events, receptionTimeline(events)), [])
  const delayed = [...events.slice(0,-1),{...events.at(-1),at:4100}]
  assert.deepEqual(reviewSignals(delayed, receptionTimeline(delayed)),[{at:1000,code:'slow',ms:3100}])
  delayed.push(e('system','playback-reports-incomplete'))
  assert.deepEqual(reviewSignals(delayed, receptionTimeline(delayed)),[])
  assert.equal(line.stt.waitMs,207)
  assert.equal(lines([{...events[0],text:events[0].text+' joined=true'},...events.slice(1)])[0].stt.joined,true)
  assert.equal(lines([...events,e('system','playback-reports-incomplete')])[0].stt.replyMs,undefined)
})
