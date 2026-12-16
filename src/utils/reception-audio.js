// 正常回看保留浏览器原生播放。用户选择单声道时才读取这一段，不向模型发送音频。
export async function clipBlob(clip, deviceId, fallback, signal) {
  const limit = 64 * 1024 * 1024
  let response
  try {
    response = await fetch(clip.url, {signal, credentials:'omit', referrerPolicy:'no-referrer'})
  } catch {
    signal.throwIfAborted()
  }
  let blob
  if (response?.ok) {
    if (Number(response.headers.get('Content-Length')) > limit) throw new Error('Recording too large')
    blob = await response.blob()
  } else {
    // 部分 OSS 桶不允许后台域名跨域读取，转由有现场回看权限的接口按索引读取。
    const res = await fallback({deviceId, startMs:clip.startMs, name:clip.name}, signal)
    blob = res?.data
  }
  if (!blob?.size || blob.size > limit || blob.type.includes('json') || blob.type.includes('text'))
    throw new Error('Recording unavailable')
  return blob
}

export function audioRouter(ctx, source) {
  const splitter = ctx.createChannelSplitter(2)
  // 拆出的单声道接到双耳，避免耳机只在一侧有声音。
  const mono = ctx.createGain()
  mono.connect(ctx.destination)
  return channel => {
    source.disconnect()
    splitter.disconnect()
    if (channel === 'both') source.connect(ctx.destination)
    else {
      source.connect(splitter)
      splitter.connect(mono, channel === 'mic' ? 0 : 1)
    }
  }
}
