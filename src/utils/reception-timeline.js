export function turnNumber(turn) {
  return turn == null ? null : String(turn).replace(/^t(?=\d+$)/, '')
}

// 详情接口给的是门店当地的开始时间（精确到分钟），档案给的是同一时刻的毫秒时间戳。
// 缺少锚点或会话跨夏令时切换时，保留相对时间，避免套用查看者的时区。
function minuteOffset(local, at) {
  if (!/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d$/.test(local) || !Number.isFinite(at)) return null
  const utc = Date.parse(local.replace(' ', 'T') + ':00Z')
  return Number.isFinite(utc) ? utc - Math.floor(at / 60000) * 60000 : null
}

export function storeClockOffset(detail, dossier) {
  const start = minuteOffset(detail?.startedAt, dossier.startedAt)
  const end = minuteOffset(detail?.endedAt, dossier.endedAt)
  return end != null && end !== start ? null : start
}

function joinSpeech(previous, next) {
  // 播放器按句回报。英文句间补空格，中文及已有空白沿用原文。
  const space = /[A-Za-z0-9.!?]["')\]]?$/.test(previous) && /^[A-Za-z0-9]/.test(next)
  return previous + (space ? ' ' : '') + next
}

export function receptionTimeline(events, incomplete) {
  const playedByTurn = new Map()
  for (const event of events) {
    if (event.kind !== 'playback' || event.turn == null) continue
    if (!playedByTurn.has(event.turn)) playedByTurn.set(event.turn, new Map())
    const played = playedByTurn.get(event.turn)
    played.set(event.text, (played.get(event.text) || 0) + 1)
  }

  const groups = []
  let group, reply, startedAt
  for (const event of events) {
    // 保留事件原顺序。屏幕操作或打断之后，同一轮后续的播报另起一行。
    if (!group || event.turn == null || group.turn !== event.turn) {
      group = {turn: event.turn, lines: [], facts: [], toolCount: 0}
      groups.push(group)
      reply = null
      startedAt = null
    }
    if (event.kind === 'system') {
      group.facts.push(event)
      if (event.text === 'playback-interrupted') {
        if (reply) reply.cut = true
        reply = null
        startedAt = null
      } else if (event.text === 'playback-started') {
        reply = null
        startedAt = event.at
      } else if (event.text.startsWith('tools ')) {
        group.toolCount += event.text.slice(6).split(',').filter(Boolean).length
      }
      continue
    }
    if (event.kind === 'sentence') {
      const played = playedByTurn.get(event.turn)
      if (played?.get(event.text) > 0) {
        played.set(event.text, played.get(event.text) - 1)
        continue
      }
      if (!incomplete) {
        group.facts.push(event)
        continue
      }
    }
    if (event.kind === 'playback') {
      if (reply) {
        reply.text = joinSpeech(reply.text, event.text)
      } else {
        reply = {...event, at: startedAt ?? event.at}
        group.lines.push(reply)
      }
      startedAt = null
    } else {
      group.lines.push(event)
      reply = null
      startedAt = null
    }
  }
  return groups.filter(group => group.lines.length || group.facts.length)
}
