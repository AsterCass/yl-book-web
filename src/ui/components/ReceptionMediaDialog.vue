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
              <h6><label for="review-media-time">{{ t('reception_review.media.local_time') }}</label></h6>
              <q-input for="review-media-time" v-model="localTime" type="datetime-local" step="1"
                       dense outlined class="component-outline-input-grow" :aria-describedby="zone ? 'review-media-zone' : undefined"/>
              <small v-if="zone" id="review-media-zone" class="media-hint">{{ zone }}</small>
            </div>
          </div>
          <q-btn type="submit" class="shadow-1 component-full-btn-grow q-mt-md" no-caps unelevated :loading="loading"
                 :disable="!device || !localTime" :label="t('reception_review.media.find')"/>
        </q-form>
        <template v-if="result">
          <q-separator class="component-separator-base" spaced="1rem"/>
          <div v-if="result.state !== 'ok'" class="media-hint" role="status">{{ stateLabel(result.state) }}</div>
          <section v-for="clip in result.clips" :key="clip.name" class="q-mt-sm">
            <div class="text-weight-medium">{{ clip.name }}</div>
            <component v-if="clip.url" :is="clip.kind === 'audio' ? 'audio' : 'video'" :key="clip.url"
                       class="player q-mt-xs" :src="clip.url" controls preload="metadata"
                       @loadedmetadata="$event.target.currentTime = clip.offset" @error="playError = true"/>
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
import {computed, ref, watch} from 'vue'
import {useI18n} from 'vue-i18n'
import {mediaDevices, mediaLookup} from '@/api/receptionReview.js'

const {t} = useI18n()
const shown = ref(false), devices = ref([]), device = ref(null), localTime = ref('')
const loading = ref(false), result = ref(null), playError = ref(false)
const zone = computed(() => devices.value.find(d => d.id === device.value)?.timezone)
const deviceLabel = d => d ? [d.storeName, d.name].filter(Boolean).join(' · ') : ''
const stateLabel = state => t('reception_review.media.' + state)
let sequence = 0
function invalidate() {
  sequence++
  loading.value = false
  result.value = null
  playError.value = false
}
watch([device, localTime], invalidate, {flush:'sync'})
watch(device, () => {
  if (zone.value) localTime.value = storeTime(Date.now(),zone.value)
}, {flush:'sync'})
function reset() {
  invalidate()
  devices.value = []
  device.value = null
  localTime.value = ''
}
function storeTime(at, timezone) {
  const parts = new Intl.DateTimeFormat('en-US', {timeZone:timezone, year:'numeric', month:'2-digit', day:'2-digit',
    hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23'}).formatToParts(at)
  const p = Object.fromEntries(parts.map(x => [x.type,x.value]))
  return p.year + '-' + p.month + '-' + p.day + 'T' + p.hour + ':' + p.minute + ':' + p.second
}
async function open(id, at) {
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
    if (at != null) await lookup(at)
  } catch {
    if (sequence === current) result.value = {state:'unavailable'}
  }
}
async function lookup(at) {
  invalidate()
  const current = sequence
  loading.value = true
  try {
    const params = at != null ? {at} : {localTime:localTime.value}
    const res = await mediaLookup({deviceId:device.value, ...params})
    if (sequence === current) result.value = res?.data?.data || {state:'unavailable'}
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
.media-field .q-field { min-width: 0 !important; }
.media-hint { font-size: .85rem; opacity: .65; }
.player { display: block; width: 100%; max-height: 48vh; }
.log-link { display: block; width: fit-content; max-width: 100%; color: rgb(var(--pointer)); }
@media (max-width: 600px) {
  .media-fields { grid-template-columns: minmax(0, 1fr); }
}
</style>
