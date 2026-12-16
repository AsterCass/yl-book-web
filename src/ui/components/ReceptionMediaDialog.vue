<template>
  <q-dialog v-model="shown" transition-show="fade" transition-hide="fade" @hide="reset">
    <q-card class="component-cask-dialog-judgement-std media-card">
      <h5 class="q-ml-sm text-weight-bold">{{ t('reception_review.media.title') }}</h5>
      <q-separator class="component-separator-base" inset spaced="1rem"/>
      <div class="q-ma-md">
        <q-form @submit="lookup()">
          <div class="media-fields">
            <div class="media-field">
              <h6><label for="review-media-device">{{ t('reception_review.device') }}</label></h6>
              <q-select for="review-media-device" v-model="device" :options="devices" option-value="id" :option-label="deviceLabel"
                        emit-value map-options dense outlined class="component-outline-input-grow" dropdown-icon="fa-solid fa-caret-down"
                        menu-anchor="bottom start" :menu-offset="[0, 5]" popup-content-class="component-extra-card-std-limit"/>
            </div>
            <div class="media-field">
              <h6>{{ t('reception_review.media.local_time') }}</h6>
              <cask-date-time-picker v-model="localTime" with-seconds placeholder="1970-01-01 00:00:00" input-class="component-outline-input-grow"/>
              <small v-if="zone" id="review-media-zone" class="media-hint">{{ zone }}</small>
            </div>
          </div>
          <q-btn type="submit" class="shadow-1 component-full-btn-grow q-mt-md" no-caps unelevated :loading="loading"
                 :disable="!device || localTime?.length !== 19" :label="t('reception_review.media.find')"/>
        </q-form>
        <template v-if="result">
          <q-separator class="component-separator-base" spaced="1rem"/>
          <div v-if="result.state !== 'ok'" class="media-hint" role="status">{{ stateLabel(result.state) }}</div>
          <section v-if="result.clips?.length" class="q-mt-sm">
            <div class="row q-gutter-sm q-mb-sm">
              <q-btn v-for="key in ['previous','current','next']" :key="key" no-caps unelevated
                     :class="key === position ? 'component-full-btn-grow' : 'component-outline-btn-grow'"
                     :aria-pressed="position === key" :disable="key !== 'current' && !result[key]?.url"
                     :label="stateLabel(key)" @click="select(key)"/>
            </div>
            <div v-for="key in missingNeighbors" :key="key" class="media-hint">
              {{ stateLabel(key) }} · {{ stateLabel(result[key]?.state || 'no_neighbor') }}
            </div>
            <div v-if="position === 'current' && result.clips.length > 1" class="row q-gutter-xs q-mt-xs">
              <q-btn v-for="(part,i) in result.clips" :key="part.name" dense flat no-caps
                     :class="{'text-weight-bold':partIndex === i}" :aria-pressed="partIndex === i"
                     :label="t('reception_review.media.part',{n:i+1})" @click="select('current', i)"/>
            </div>
            <div class="q-mt-sm text-weight-medium" v-if="clip.startMs && clip.endMs">
              {{ storeTime(clip.startMs,zone) }} – {{ storeTime(clip.endMs,zone) }}
            </div>
            <div class="media-hint">{{ clip.name }}</div>
            <div v-if="clip.url" class="row items-center q-gutter-sm q-my-xs">
              <q-btn v-for="side in ['both', 'mic', 'ai']" :key="side" dense no-caps unelevated
                     :class="channel === side ? 'component-full-btn-grow' : 'component-outline-btn-grow'"
                     :aria-pressed="channel === side" :disable="splitting"
                     :label="t('reception_review.channels.' + side)" @click="switchChannel(side)"/>
              <q-spinner v-if="splitting"/>
            </div>
            <div v-if="channelError" class="media-hint" role="status">{{ t('reception_review.channels.error') }}</div>
            <component v-if="clip.url" :is="clip.kind === 'audio' ? 'audio' : 'video'" :key="blobUrl || clip.url"
                       ref="player" class="player q-mt-xs" :src="blobUrl || clip.url" controls preload="metadata"
                       @loadedmetadata="seek($event.target)" @error="playerFailed"/>
            <div v-else class="media-hint">{{ stateLabel(clip.state) }}</div>
          </section>
          <div v-if="playError" class="q-mt-sm text-negative" role="status">{{ t('reception_review.media.retry') }}</div>
          <section v-if="result.logs?.length" class="q-mt-md">
            <h6>{{ t('reception_review.media.logs') }}</h6>
            <a v-for="file in result.logs" :key="file.url" class="log-link q-mt-xs" :href="file.url"
               target="_blank" rel="noopener noreferrer">{{ file.name }}</a>
          </section>
        </template>
      </div>
      <div class="row q-mt-xl q-mb-md justify-evenly">
        <q-btn v-close-popup class="shadow-1 component-outline-btn-grow" no-caps unelevated :label="t('reception_review.close')"/>
      </div>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, ref, watch, onBeforeUnmount} from 'vue'
import {useI18n} from 'vue-i18n'
import CaskDateTimePicker from '@/ui/components/CaskDateTimePicker.vue'
import {audioRouter, clipBlob} from '@/utils/reception-audio.js'
import {mediaDevices, mediaLookup, mediaClip} from '@/api/receptionReview.js'

const {t} = useI18n()
const shown = ref(false), devices = ref([]), device = ref(null), localTime = ref('')
const loading = ref(false), result = ref(null), playError = ref(false)
const zone = computed(() => devices.value.find(d => d.id === device.value)?.timezone)
const deviceLabel = d => d ? [d.storeName, d.name || d.id].filter(Boolean).join(' · ') : ''
const stateLabel = state => t('reception_review.media.' + state)
const position = ref('current'), partIndex = ref(0)
const clip = computed(() => position.value === 'current' ? result.value?.clips?.[partIndex.value] : result.value?.[position.value])
const missingNeighbors = computed(() => ['previous','next'].filter(key => !result.value[key]?.url))
const player = ref(null), channel = ref('both'), blobUrl = ref('')
const splitting = ref(false), channelError = ref(false)
let ctx, route, pending, resume
function clearAudio() {
  pending?.abort()
  pending = route = resume = null
  ctx?.close().catch(() => {})
  ctx = null
  if (blobUrl.value) URL.revokeObjectURL(blobUrl.value)
  blobUrl.value = ''
  channel.value = 'both'
  splitting.value = channelError.value = false
}
watch(() => clip.value?.url, clearAudio, {flush:'sync'})
onBeforeUnmount(clearAudio)
function playerFailed(event) {
  if (event?.target && event.target !== player.value) return
  if (!blobUrl.value) { playError.value = true; return }
  const saved = resume
  clearAudio()
  resume = saved
  channelError.value = true
}
async function switchChannel(side) {
  if (!clip.value?.url || splitting.value || channel.value === side) return
  const task = pending = new AbortController()
  channelError.value = false
  try {
    ctx ??= new AudioContext()
    splitting.value = true
    await ctx.resume()
    if (task.signal.aborted) return
    if (route) {
      route(side)
      channel.value = side
      splitting.value = false
      return
    }
    const blob = await clipBlob(clip.value, device.value, mediaClip, task.signal)
    if (task.signal.aborted || !player.value) return
    const old = player.value
    resume = {at: old.currentTime, playing: !old.paused, volume: old.volume, muted: old.muted, rate: old.playbackRate}
    old.pause()
    channel.value = side
    blobUrl.value = URL.createObjectURL(blob)
  } catch {
    if (task.signal.aborted) return
    clearAudio()
    channelError.value = true
  }
}
let anchor = null
let sequence = 0
function select(key, index = result.value.currentIndex || 0) {
  position.value = key
  partIndex.value = index
  playError.value = false
}
function seek(player) {
  if (resume) {
    if (blobUrl.value) {
      try {
        route = audioRouter(ctx, ctx.createMediaElementSource(player))
        route(channel.value)
      } catch {
        playerFailed()
        return
      }
    }
    player.currentTime = resume.at
    player.volume = resume.volume
    player.muted = resume.muted
    player.playbackRate = resume.rate
    if (resume.playing) player.play().catch(() => {})
    resume = null
    splitting.value = false
    return
  }
  // 只有从句子或问题跳到对应分段时才提前播放。前一段默认从末尾往前看 30 秒。
  const lead = position.value === 'current' && partIndex.value === (result.value.currentIndex || 0) ? anchor?.lead || 0 : 0
  const at = position.value === 'previous' && Number.isFinite(player.duration) ? player.duration - 30 : clip.value.offset - lead
  player.currentTime = Math.max(0, at)
}
function invalidate() {
  sequence++
  loading.value = false
  result.value = null
  playError.value = false
}
watch([device, localTime], () => { anchor = null; invalidate() }, {flush:'sync'})
watch(device, () => {
  if (zone.value) localTime.value = storeTime(Date.now(),zone.value)
}, {flush:'sync'})
function reset() {
  anchor = null
  invalidate()
  devices.value = []
  device.value = null
  localTime.value = ''
}
function storeTime(at, timezone) {
  const parts = new Intl.DateTimeFormat('en-US', {timeZone:timezone, year:'numeric', month:'2-digit', day:'2-digit',
    hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23'}).formatToParts(at)
  const p = Object.fromEntries(parts.map(x => [x.type,x.value]))
  return p.year + '-' + p.month + '-' + p.day + ' ' + p.hour + ':' + p.minute + ':' + p.second
}
async function open(id, at, sessionId, lead = 0) {
  reset()
  shown.value = true
  const current = ++sequence
  try {
    const res = await mediaDevices()
    if (sequence !== current) return
    devices.value = res?.data?.data || []
    device.value = id ?? devices.value[0]?.id ?? null
    if (!zone.value) { result.value = {state:'no_device'}; return }
    localTime.value = storeTime(at ?? Date.now(), zone.value)
    if (at != null) {
      anchor = {at, sessionId, lead}
      await lookup()
    }
  } catch {
    if (sequence === current) result.value = {state:'unavailable'}
  }
}
async function lookup() {
  invalidate()
  const current = sequence
  loading.value = true
  try {
    const params = anchor ? {at:anchor.at, sessionId:anchor.sessionId} : {localTime:localTime.value.replace(' ', 'T')}
    const res = await mediaLookup({deviceId:device.value, ...params})
    if (sequence !== current) return
    result.value = res?.data?.data || {state:'unavailable'}
    select('current')
  } catch {
    if (sequence === current) result.value = {state:'unavailable'}
  } finally {
    if (sequence === current) loading.value = false
  }
}
defineExpose({open})
</script>

<style scoped>
.media-card { width: 46rem; max-width: 95vw !important; overflow-wrap: anywhere; }
.media-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; gap: 1rem; }
.media-field { display: grid; gap: .35rem; min-width: 0; }
.media-field :deep(.q-field) { min-width: 0 !important; }
.media-hint { font-size: .85rem; opacity: .65; }
.player { display: block; width: 100%; max-height: 48vh; }
.log-link { display: block; width: fit-content; max-width: 100%; color: rgb(var(--pointer)); }
@media (max-width: 600px) {
  .media-fields { grid-template-columns: minmax(0, 1fr); }
}
</style>
