<template>
  <q-dialog v-model="shown" @hide="reset">
    <q-card class="component-cask-dialog-judgement-std media-card">
      <h5>{{ t('reception_review.media.title') }}</h5>
      <q-separator class="component-separator-base" spaced/>
      <q-form @submit="lookup()">
        <q-select v-model="device" :options="devices" option-value="id" :option-label="deviceLabel"
                  :label="t('reception_review.device')" emit-value map-options dense outlined/>
        <q-input v-model="localTime" type="datetime-local" step="1" dense outlined stack-label class="q-mt-md"
                 :label="t('reception_review.media.local_time') + (zone ? ' · ' + zone : '')"/>
        <q-btn type="submit" class="component-outline-btn-grow q-mt-sm" no-caps :loading="loading"
               :disable="!device || !localTime" :label="t('reception_review.media.find')"/>
      </q-form>
      <p v-if="result && result.state !== 'ok'" class="q-mt-md" role="status">{{ stateLabel(result.state) }}</p>
      <section v-for="clip in result?.clips" :key="clip.name" class="q-mt-md">
        <strong>{{ clip.name }}</strong>
        <component v-if="clip.url" :is="clip.kind === 'audio' ? 'audio' : 'video'" :key="clip.url"
                   class="player" :src="clip.url" controls preload="metadata"
                   @loadedmetadata="$event.target.currentTime = clip.offset"
                   @error="playError = true"/>
        <div v-else>{{ stateLabel(clip.state) }}</div>
      </section>
      <p v-if="playError">{{ t('reception_review.media.retry') }}</p>
      <section v-if="result?.logs?.length" class="q-mt-md">
        <h6>{{ t('reception_review.media.logs') }}</h6>
        <a v-for="file in result.logs" :key="file.url" class="log-link" :href="file.url"
           target="_blank" rel="noopener noreferrer">{{ file.name }}</a>
      </section>
      <div class="row justify-end q-mt-md">
        <q-btn v-close-popup class="component-outline-btn-grow" no-caps :label="t('reception_review.close')"/>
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
.media-card { width: 46rem; max-width: 95vw !important; }
.player { display: block; width: 100%; max-height: 48vh; }
.log-link { display: block; overflow-wrap: anywhere; }
</style>
