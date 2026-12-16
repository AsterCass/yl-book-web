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
  let group, reply, stt
  for (const event of events) {
    const {turn, kind, text, at, seq} = event
    const id = key(event)
    if (kind === 'system' && text.startsWith('stt ')) {
      const match = /^stt (\w+) (\w+) ms=(\d+) audioMs=(\d+)$/.exec(text)
      if (match) {
        stt = {provider: match[1], reason: match[2], ms: Number(match[3]), audioMs: Number(match[4])}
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
    if (stt && (kind === 'customer' || kind === 'translation')) {
      group.lines.push({...event, stt})
      stt = null
    } else group.lines.push(event)
    reply = null
  }
  return groups.filter(group => group.lines.length || group.facts.length)
}
