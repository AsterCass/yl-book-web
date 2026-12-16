export function turnNumber(turn) {
  return turn == null ? null : String(turn).replace(/^t(?=\d+$)/, '')
}

// 门店时间旧版精确到分钟，新版到秒，不能套用浏览器时区。
function offset(local, at) {
  if (!/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d(:\d\d)?$/.test(local) || !Number.isFinite(at)) return null
  const unit = local.length === 16 ? 60000 : 1000
  const utc = Date.parse(local.replace(' ', 'T') + 'Z')
  return Number.isFinite(utc) ? utc - Math.floor(at / unit) * unit : null
}

export function storeClockOffset(detail, dossier) {
  const start = offset(detail?.startedAt, dossier.startedAt)
  const end = offset(detail?.endedAt, dossier.endedAt)
  return end != null && end !== start ? null : start
}

function joinSpeech(previous, next) {
  // 播放器按句回报。英文句间补空格，中文及已有空白沿用原文。
  const space = /[A-Za-z0-9.!?]["')\]]?$/.test(previous) && /^[A-Za-z0-9]/.test(next)
  return previous + (space ? ' ' : '') + next
}

const key = event => String(event.turn) + '/' + (event.seq ?? 'legacy')
const isPrepared = e => e.kind === 'sentence' || (e.kind === 'translation' && e.turn != null)
const isCut = e => e.kind === 'system' && e.text === 'playback-cut'

// 字符比例只用于界面辅助定位，不能写回裁判或对话。合成失败时尾部长度未知。
function estimatedPrefix(text, played, total) {
  if (!text || !(played > 0 && total > played)) return ''
  const chars = Array.from(text)
  const count = Math.floor(chars.length * played / total)
  return count ? chars.slice(0, count).join('') + '…' : ''
}

// 只接受约定的原因与有界时长。即使有诊断插入，同轮多句播放仍应连成一段。
const voice = /^voice (candidate|short|pulse|playing|empty|error|weak|repeat|tail) ([0-9]{1,5})$/

export function reviewSignals(events, groups) {
  const signals = []
  const errors = new Set()
  for (const e of events) {
    if (e.kind !== 'system') continue
    const match = voice.exec(e.text)
    if (match && Number(match[2]) <= 16000) {
      signals.push({at:e.at, code:match[1], ms:Number(match[2])})
    } else if ((e.text === 'tts-failed' || e.cause === 'audio-error') && !errors.has(key(e))) {
      errors.add(key(e))
      signals.push({at:e.at, code:'audio'})
    }
  }
  for (const group of groups) {
    for (const line of group.lines) {
      if (line.stt?.replyMs >= 3000) signals.push({at:line.stt.speechEndAt, code:'slow', ms:line.stt.replyMs})
    }
  }
  return signals.sort((a,b) => a.at - b.at)
}

export function receptionTimeline(events) {
  const prepared = new Map(), started = new Map(), played = new Map()
  const completed = new Set(), failed = new Set(), translations = new Set()
  const legacyKey = e => key(e) + '/' + e.text
  for (const e of events) {
    if (isPrepared(e)) {
      if (e.seq != null) prepared.set(key(e), e.text)
      if (e.kind === 'translation') translations.add(e.turn)
    }
    if (e.kind === 'playback' || isCut(e)) completed.add(key(e))
    if (e.kind === 'playback' && e.seq == null) played.set(legacyKey(e), (played.get(legacyKey(e)) || 0) + 1)
    if (e.kind === 'system' && e.text === 'tts-failed') failed.add(key(e))
  }

  const groups = [], seen = new Set()
  const recognitions = new Map()
  let group, reply
  for (const event of events) {
    const {turn, kind, text, at, seq} = event
    if (kind === 'system' && text.startsWith('voice ')) continue
    const id = key(event)
    if (kind === 'system' && text.startsWith('stt ')) {
      const match = /^stt (\w+) (\w+) ms=(\d+) audioMs=(\d+)(?: speechEndAt=(\d+) vadMs=(\d+) waitMs=(\d+) early=(true|false)(?: joined=(true))?)?$/.exec(text)
      if (match) {
        const stt = {provider: match[1], reason: match[2], ms: Number(match[3]), audioMs: Number(match[4])}
        if (match[5]) Object.assign(stt, {speechEndAt:Number(match[5]), vadMs:Number(match[6]), waitMs:Number(match[7]), early:match[8]==='true'})
        if (match[9]) stt.joined = true
        recognitions.set(turn ?? null, stt)
        continue
      }
    }
    if (!group || turn !== group.turn) {
      group = {turn, lines: [], facts: [], toolCount: 0}
      groups.push(group)
      reply = null
    }
    if (isPrepared(event)) {
      if (seq != null && completed.has(id)) continue
      const count = played.get(legacyKey(event))
      if (seq == null && count > 0) {
        played.set(legacyKey(event), count - 1)
        continue
      }
      group.facts.push(event)
      continue
    }
    const speech = {kind: translations.has(turn) ? 'translation' : 'playback', turn, at, text: ''}
    if (kind === 'system' && text === 'playback-started') {
      started.set(id, at)
      if (!completed.has(id)) {
        group.lines.push({...speech, unknown: true})
        reply = null
      }
      continue
    }
    if (kind === 'playback' || isCut(event)) {
      if (seq != null && seen.has(id)) continue
      seen.add(id)
      speech.at = started.get(id) ?? at
      started.delete(id)
      if (isCut(event) || failed.has(id)) {
        group.facts.push(event.kind === 'playback' ? {...event, kind:'sentence'} : event)
        if (event.playedMs > 0 || kind === 'playback') {
          const prefix = failed.has(id) ? '' : estimatedPrefix(prepared.get(id), event.playedMs, event.totalMs)
          group.lines.push({...speech, partial: true, text: prefix, playedMs: event.playedMs,
            cause: failed.has(id) ? 'audio-error' : event.cause})
        }
        reply = null
      } else if (reply) {
        reply.text = joinSpeech(reply.text, text)
      } else {
        reply = {...speech, text}
        group.lines.push(reply)
      }
      continue
    }
    if (kind === 'system') {
      group.facts.push(event)
      if (text === 'playback-interrupted') reply = null
      if (text.startsWith('tools ')) group.toolCount += text.slice(6).split(',').filter(Boolean).length
      continue
    }
    const sttKey = recognitions.has(turn) ? turn : null
    const stt = recognitions.get(sttKey)
    if (stt && (kind === 'customer' || kind === 'translation')) {
      group.lines.push({...event, stt, at: stt.speechEndAt ? stt.speechEndAt - stt.audioMs : at})
      recognitions.delete(sttKey)
    } else group.lines.push(event)
    reply = null
  }
  const timing = new Map()
  const missing = events.some(e => e.kind === 'system' && e.text === 'playback-reports-incomplete')
  for (const group of groups) {
    const id = group.turn
    if (id == null) continue
    if (!timing.has(id)) timing.set(id, {filler: new Set()})
    const turn = timing.get(id)
    const input = group.lines.find(line => line.kind === 'customer' && line.stt?.speechEndAt)
    if (input) turn.stt = input.stt
    for (const fact of group.facts) {
      if (fact.kind !== 'system' || !fact.text.startsWith('timing {')) continue
      try {
        const data = JSON.parse(fact.text.slice(7))
        fact.timing = data
        if (data.filler) turn.filler.add(data.seq)
      } catch { /* 保留旧版或截断的系统事实 */ }
    }
  }
  if (!missing) {
    for (const event of events) {
      const turn = timing.get(event.turn)
      if (turn?.stt && event.kind === 'system' && event.text === 'playback-started'
          && event.seq != null && !turn.filler.has(event.seq)) {
        const delay = event.at - turn.stt.speechEndAt
        if (delay >= 0 && delay <= 3600000) turn.stt.replyMs = Math.min(turn.stt.replyMs ?? Infinity, delay)
      }
    }
  }
  return groups.filter(group => group.lines.length || group.facts.length)
}
