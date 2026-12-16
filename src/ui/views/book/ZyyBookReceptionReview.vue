<template>
  <div class="full-width">
    <div class="row items-center">
      <div v-for="item in dates" :key="item.key" class="row no-wrap items-center">
        <div class="q-ml-md"><h6>{{ t(item.label) }}&nbsp;:</h6></div>
        <cask-date-picker v-model="filter[item.key]" class="q-ma-md" input-class="component-outline-input-grow"/>
      </div>
      <div v-for="item in filters" :key="item.key" class="row no-wrap items-center">
        <div class="q-ml-md"><h6><label :for="'reception-' + item.key">{{ item.label }}&nbsp;:</label></h6></div>
        <q-select :for="'reception-' + item.key" v-model="filter[item.key]" :options="item.options"
                  emit-value map-options clearable dense outlined class="q-ma-md component-outline-input-grow"
                  clear-icon="fa-solid fa-xmark" dropdown-icon="fa-solid fa-caret-down" menu-anchor="bottom start"
                  :menu-offset="[0, 5]" popup-content-class="component-extra-card-std-limit"/>
      </div>
      <div class="row no-wrap items-center">
        <div class="q-ml-md"><h6>{{ t('book_ai_call_review.label.keyword') }}&nbsp;:</h6></div>
        <q-input v-model="filter.keyword" class="q-ma-md component-outline-input-std" dense outlined
                 :placeholder="t('book_ai_call_review.placeholder.keyword')" @keyup.enter="search"/>
      </div>
    </div>
    <div class="row items-center">
      <q-btn class="q-ma-md shadow-2 component-full-btn-grow" no-caps push unelevated
             :label="t('book_ai_call_review.button.query')" @click="search"/>
      <q-btn class="q-ma-md shadow-2 component-full-btn-grow" no-caps push unelevated
             :label="t('book_ai_call_review.button.clear')" @click="clearSearch"/>
      <q-btn class="q-ma-md shadow-2 component-full-btn-grow" no-caps push unelevated
             :loading="loadingQuality" :label="t('reception_review.quality.title')" @click="openQuality"/>
      <q-btn v-if="canMedia" class="q-ma-md shadow-2 component-full-btn-grow" no-caps push unelevated
             :label="t('reception_review.media.title')" @click="media.open()"/>
    </div>
    <cask-complex-table class="full-width review-table" :table-base-info="tableReceptionReview" :table-data="displayRows"
                        :table-dynamic-data="pagination" :custom-table-operation="operations"
                        @operationClick="onOperation" @enterSearch="search" @toNewPage="request"/>

    <q-dialog v-model="showQuality">
      <q-card class="component-cask-dialog-judgement-std review-dialog">
        <h5 class="review-dialog-title">{{ t('reception_review.quality.title') }}</h5>
        <q-separator class="component-separator-base" inset spaced="1rem"/>
        <div class="q-ma-md">
          <p class="review-label">{{ t('reception_review.quality.scope') }}</p>
          <q-markup-table v-if="quality.length" dense flat wrap-cells>
            <thead><tr>
              <th v-for="key in qualityKeys" :key="key" class="text-left">{{ t('reception_review.quality.' + key) }}</th>
            </tr></thead>
            <tbody>
              <tr v-for="(q,i) in quality" :key="i">
                <td>{{ q.storeName }} · {{ q.deviceName || '—' }}<br/>{{ q.version || '—' }}</td>
                <td>{{ q.measured }} / {{ q.sessions }}</td>
                <td>{{ q.measured ? q.qwen + ' / ' + q.fallback + ' / ' + q.local : '—' }}</td>
                <td>{{ q.measured ? q.timeouts + ' / ' + q.limited : '—' }}</td>
                <td :class="{'text-negative':q.maxRun >= 3}">{{ q.measured ? q.maxRun : '—' }}</td>
                <td>{{ q.replies ? q.p50 + ' / ' + q.p90 + ' ms (' + q.replies + ')' : '—' }}</td>
                <td>
                  <template v-if="q.monitored">
                    {{ t('reception_review.quality.monitored', {n:q.monitored}) }}
                    <div v-for="(n, code) in q.voice" :key="code">{{ t('reception_review.signals.' + code) }} × {{ n }}</div>
                  </template>
                  <template v-else>—</template>
                </td>
                <td>{{ q.replies && q.slow != null ? q.slow + ' / ' + q.replies : '—' }}</td>
                <td>{{ q.tts ? q.cached + ' / ' + q.tts : '—' }}</td>
                <td>{{ q.measured ? q.cuts + ' / ' + q.audioErrors + ' / ' + q.missing : '—' }}</td>
              </tr>
            </tbody>
          </q-markup-table>
          <div v-else>{{ t('reception_review.quality.empty') }}</div>
          <p class="review-label q-mt-md">{{ t('reception_review.quality.note') }}</p>
        </div>
        <q-card-actions align="right">
          <q-btn v-close-popup no-caps push unelevated class="q-ma-md shadow-2 component-full-btn-grow"
                 :label="t('reception_review.quality.close')"/>
        </q-card-actions>
      </q-card>
    </q-dialog>
    <q-dialog :model-value="!!detail" transition-show="fade" transition-hide="fade" @hide="detail = null">
      <q-card v-if="detail" class="component-cask-dialog-judgement-std review-dialog">
        <h5 class="review-dialog-title">{{ t('reception_review.detail') }}</h5>
        <q-separator class="component-separator-base" inset spaced="1rem"/>
        <div class="q-ma-md review-body">
          <section class="review-transcript">
            <h6>{{ t('reception_review.timeline') }}&nbsp;:</h6>
            <div v-if="dossier.incomplete" class="q-mt-sm review-label">{{ t('reception_review.incomplete') }}</div>
            <div v-else-if="missingReports" class="q-mt-sm review-label">{{ t('reception_review.missing_reports') }}</div>
            <q-expansion-item v-if="signals.length" dense dense-toggle class="q-mt-sm review-label"
                              :label="t('reception_review.signals.title', {n: signals.length})">
              <div class="q-mb-xs">{{ t('reception_review.signals.note') }}</div>
              <div v-for="(signal, i) in signals" :key="i" class="review-line">
                <button v-if="canMedia" class="review-time replay-time" type="button"
                        @click="media.open(detail.deviceId, signal.at, dossier.sessionId, 3)">{{ eventTime(signal.at) }}</button>
                <span v-else class="review-time">{{ eventTime(signal.at) }}</span>
                {{ t('reception_review.signals.' + signal.code) }}
                <span v-if="signal.ms != null"> · {{ signal.ms }} ms</span>
              </div>
            </q-expansion-item>
            <div v-if="!timeline.length" class="q-mt-sm review-label">{{ t('book_ai_call_review.detail.no_transcript') }}</div>
            <div v-for="(group, i) in timeline" :key="i" class="q-mt-sm">
              <div v-for="(line, j) in group.lines" :key="j" class="review-line">
                <button v-if="canMedia" class="review-time replay-time" type="button"
                        :aria-label="t('reception_review.media.replay') + ' ' + eventTime(line.at)"
                        @click="media.open(detail.deviceId, line.at, dossier.sessionId, 3)">{{ eventTime(line.at) }}</button>
                <span v-else class="review-time">{{ eventTime(line.at) }}</span>
                <span v-if="line.turn != null" class="review-turn">[{{ turnNumber(line.turn) }}]</span>
                <span class="review-role" :class="{'review-role-customer': line.kind === 'customer', 'review-role-ai': line.kind === 'playback'}">
                  {{ line.kind === 'playback' ? t('book_ai_call_review.detail.ai') : t('reception_review.events.' + line.kind) }}
                </span>
                <span>:&nbsp;</span>
                <span class="review-text">{{ line.text }}</span>
                <span v-if="line.unknown" class="review-tag">{{ t('reception_review.unknown_playback') }}</span>
                <span v-if="line.partial" class="review-tag">〔{{ partialLabel(line) }}〕</span>
                <span v-if="line.stt" class="review-tag">〔{{ sttLabel(line.stt) }}〕</span>
              </div>
              <q-expansion-item v-if="group.facts.length" dense dense-toggle class="q-ml-md"
                                header-class="review-expansion-header" :label="group.toolCount
                                  ? t('book_ai_call_review.detail.tools_label', {n: group.toolCount})
                                  : t('book_ai_call_review.detail.facts_label')">
                <div v-for="(fact, j) in group.facts" :key="j" class="review-facts q-ml-sm q-mt-xs">
                  <span class="q-mr-sm">{{ eventTime(fact.at) }}</span>
                  <span v-if="fact.kind !== 'system'" class="q-mr-xs">{{ t('reception_review.events.' + fact.kind) }}</span>
                  <span class="review-text">{{ factLabel(fact) }}</span>
                </div>
              </q-expansion-item>
            </div>
          </section>
          <section class="review-aside">
            <div class="review-fields">
              <h6>{{ t('book_ai_call_review.detail.store') }}&nbsp;:</h6><div>{{ detail.storeName || '-' }}</div>
              <h6>{{ t('reception_review.device') }}&nbsp;:</h6><div>{{ detail.deviceName || detail.deviceId || '-' }}
                <div v-if="detail.deviceName" class="review-label">{{ detail.deviceId }}</div>
              </div>
              <template v-if="dossier.serviceVersion || detail.serviceVersion">
                <h6>{{ t('reception_review.version') }}&nbsp;:</h6><div>{{ dossier.serviceVersion || detail.serviceVersion }}</div>
              </template>
              <h6>{{ t('book_ai_call_review.detail.started') }}&nbsp;:</h6><div>{{ detail.startedAt || '-' }}</div>
              <h6>{{ t('book_ai_call_review.label.ended_by') }}&nbsp;:</h6>
              <div>{{ endLabel(detail.endedBy || dossier.reason) }}</div>
              <template v-if="dossier.endRequestedAt">
                <h6>{{ t('reception_review.requested') }}&nbsp;:</h6><div>{{ eventTime(dossier.endRequestedAt) }}</div>
              </template>
              <h6>{{ t('book_ai_call_review.detail.ended') }}&nbsp;:</h6><div>{{ detail.endedAt || '-' }}</div>
              <h6>{{ t('book_ai_call_review.detail.lang') }}&nbsp;:</h6><div>{{ languages || '-' }}</div>
              <h6>{{ t('book_ai_call_review.detail.turns') }}&nbsp;:</h6><div>{{ detail.customerTurns ?? '-' }}</div>
              <h6>{{ t('book_ai_call_review.detail.review_status') }}&nbsp;:</h6>
              <div :style="{color: reviewStatus?.color}">{{ reviewStatus?.name || '-' }}</div>
            </div>
            <q-btn v-if="canMedia" class="shadow-2 component-full-btn-grow q-mt-md" no-caps push unelevated
                   :label="t('reception_review.media.title')" @click="media.open(detail.deviceId, dossier.startedAt, dossier.sessionId)"/>
            <h6 class="q-mt-lg">{{ t('book_ai_call_review.detail.verdict') }}&nbsp;:</h6>
            <div v-if="detail.pass != null" class="q-mt-xs">
              <strong :style="{color: passColor(detail.pass)}">{{ verdict(detail.pass) }}</strong>
              <span v-if="detail.severity" class="q-ml-md">{{ t('book_ai_call_review.detail.severity') }}: {{ AiCallReviewSeverityEnum.fromCode(detail.severity)?.name || detail.severity }}</span>
            </div>
            <div v-else class="review-label q-mt-xs">{{ reviewStatus?.name }}</div>
            <div v-if="detail.reviewError" class="q-mt-xs text-negative review-text">{{ detail.reviewError }}</div>
            <div v-if="detail.judgeModel" class="q-mt-xs review-label">{{ detail.judgeModel }}<span v-if="detail.criteriaVersion"> · {{ detail.criteriaVersion }}</span><span v-if="detail.reviewedAt"> · {{ detail.reviewedAt }}</span></div>
            <div v-if="tags.length" class="q-mt-xs">
              <q-chip v-for="tag in tags" :key="tag" dense outline size="sm">{{ tag }}</q-chip>
            </div>
            <div v-if="detail.summary" class="q-mt-sm review-text">{{ detail.summary }}</div>
            <div v-if="detail.did" class="q-mt-sm review-line">
              <span class="review-label">{{ t('book_ai_call_review.detail.did') }}: </span>
              <span class="review-text">{{ detail.did }}</span>
            </div>
            <div v-if="checks.length" class="q-mt-sm">
              <div class="review-label">{{ t('book_ai_call_review.detail.checks') }}</div>
              <div v-for="(note, i) in checks" :key="i" class="review-line">
                <span v-if="note.turn != null" class="review-turn">[{{ note.turn }}]</span>
                <span class="review-text">{{ note.note }}</span>
              </div>
            </div>
            <div v-if="problems.length" class="q-mt-sm">
              <div class="review-label">{{ t('book_ai_call_review.detail.problems') }}</div>
              <div v-for="(p, i) in problems" :key="i" class="review-line">
                <span class="review-turn">[{{ turnNumber(p.turn) ?? '-' }}]</span>
                <strong class="q-ml-xs">{{ p.criterion }}</strong>
                <span v-if="p.severity" class="q-ml-xs" :style="{color: AiCallReviewSeverityEnum.fromCode(p.severity)?.color}">{{ p.severity }}</span>
                <span class="q-ml-xs review-text">{{ p.issue }}</span>
                <button v-if="canMedia && issueTime(p)" class="replay-time q-ml-xs" type="button"
                        @click="media.open(detail.deviceId, issueTime(p), dossier.sessionId, 5)">{{ t('reception_review.media.replay') }}</button>
              </div>
            </div>
            <h6 class="q-mt-lg">{{ t('book_ai_call_review.detail.ops') }}&nbsp;:</h6>
            <div class="q-mt-xs" :style="{color: opsStatus?.color}">{{ opsStatus?.name || '-' }}</div>
            <div v-if="detail.opsRemark" class="review-line review-text">{{ detail.opsRemark }}</div>
            <q-btn v-if="canUpdate && [1,2].includes(detail.reviewStatus)" class="shadow-1 component-outline-btn-grow q-mt-md"
                   no-caps unelevated :label="t('reception_review.rejudge')" @click="confirmRejudge = true"/>
          </section>
        </div>
        <div class="row q-mt-xl q-mb-md justify-center">
          <q-btn v-close-popup class="shadow-1 component-outline-btn-grow" no-caps unelevated :label="t('reception_review.close')"/>
        </div>
      </q-card>
    </q-dialog>
    <cask-dialog-judgment v-model="confirmRejudge" :callback-method="submitRejudge"
      :dialog-judgment-data="{title: t('reception_review.rejudge'), content: t('book_ai_call_review.edit.confirm_rejudge'),
      falseLabel: t('main_setting_cancel'), trueLabel: t('book_ai_call_review.rejudge_dialog.confirm')}"/>
    <reception-media-dialog v-if="canMedia" ref="media"/>
    <review-ops-dialog ref="editor" :can-update="canUpdate" :status-options="statusOptions"
                       :edit-form="reviewEditForm" :save="reviewSave" @saved="refresh"/>
  </div>
</template>

<script setup>
import {computed, onMounted, ref} from 'vue'
import {useI18n} from 'vue-i18n'
import {useGlobalStateStore} from '@/utils/global-state.js'
import {AiCallLangEnum, AiCallReviewOpsStatusEnum, AiCallReviewStatusEnum, AiCallReviewSeverityEnum} from '@/constants/enums/book.js'
import {receptionTimeline, reviewSignals, storeClockOffset, turnNumber} from '@/utils/reception-timeline.js'
import CaskDatePicker from '@/ui/components/CaskDatePicker.vue'
import ReceptionMediaDialog from '@/ui/components/ReceptionMediaDialog.vue'
import CaskComplexTable from '@/ui/components/CaskComplexTable.vue'
import {tableReceptionReview} from '@/tables/book.js'
import ReviewOpsDialog from '@/ui/components/ReviewOpsDialog.vue'
import CaskDialogJudgment from '@/ui/components/CaskDialogJudgment.vue'
import {reviewQuality, reviewList, reviewDevices, reviewDetail, reviewEditForm, reviewSave, reviewRejudge} from '@/api/receptionReview.js'

const {t} = useI18n()
const auth = useGlobalStateStore()
const media = ref(null)
const canMedia = computed(() => auth.hasPermission('book:reception-review:media'))
const canDetail = computed(() => auth.hasPermission('book:reception-review:detail'))
const canUpdate = computed(() => auth.hasPermission('book:reception-review:update'))
const statusOptions = computed(() => AiCallReviewOpsStatusEnum.toSelectForm().filter(o => [0,1,2].includes(o.value)))
const operations = computed(() => {
  const ops = []
  if (canDetail.value) ops.push({name:'detail', labelKey:'table.ai_call_review.op.detail'})
  if (canUpdate.value) ops.push({name:'ops', labelKey:'table.ai_call_review.op.ops'})
  return ops
})
function onOperation(name, row) {
  if (name === 'detail' && canDetail.value) openDetail(row)
  if (name === 'ops' && canUpdate.value) editor.value.open(row)
}
const devices = ref([])
const quality = ref([]), showQuality = ref(false), loadingQuality = ref(false)
const qualityKeys = ['group','coverage','routes','errors','run','latency','voice','slow','cache','playback']
async function openQuality() {
  loadingQuality.value = true
  try {
    const res = await reviewQuality({...filter.value})
    quality.value = res?.data?.data || []
    showQuality.value = true
  } finally { loadingQuality.value = false }
}
function factLabel(fact) {
  if (fact.text === 'playback-interrupted') return t('book_ai_call_review.detail.cut_tag')
  if (fact.kind === 'system' && fact.text.startsWith('tool {')) {
    try {
      const tool = JSON.parse(fact.text.slice(5))
      if (Number.isFinite(tool.elapsedMs)) {
        const timing = t('reception_review.quality.' + (tool.batchSize > 1 ? 'batch' : 'tool'), tool)
        const {elapsedMs, batchSize, ...evidence} = tool
        return timing + ' · ' + JSON.stringify(evidence)
      }
    } catch { /* 档案截断时沿用原始事实 */ }
  }
  if (!fact.timing) return fact.text
  const timing = fact.timing
  if (timing.ttsMs != null) {
    const info = [t('reception_review.quality.tts', timing)]
    if (timing.queueMs != null) info.push(t('reception_review.quality.queue', timing))
    if (timing.cached) info.push(t('reception_review.quality.cached'))
    return info.join(' · ')
  }
  return ['modelFirstMs','modelMs','turnMs'].filter(k => timing[k] >= 0)
    .map(k => t('reception_review.quality.' + k) + ' ' + timing[k] + ' ms').join(' · ')
}
const reasons = ['button','idle','ai','translate','debug','restart','core-gone','bye','unknown']
function endLabel(reason) {
  return t('reception_review.end.' + (reasons.includes(reason) ? reason : 'unknown'))
}
const dates = [
  {key:'startDateStr', label:'book_ai_call_review.label.start_date'},
  {key:'endDateStr', label:'book_ai_call_review.label.end_date'},
]
const filters = computed(() => [
  {key:'deviceId', label:t('reception_review.device'), options:devices.value.map(d => ({
    label:[d.storeName, d.name || d.id].filter(Boolean).join(' · '), value:d.id
  }))},
  {key:'reviewStatus', label:t('book_ai_call_review.label.review_status'), options:AiCallReviewStatusEnum.toSelectForm()},
  {key:'pass', label:t('book_ai_call_review.label.pass'), options:[true,false].map(value => ({label:verdict(value), value}))},
  {key:'severity', label:t('book_ai_call_review.detail.severity'), options:AiCallReviewSeverityEnum.toSelectForm()},
  {key:'endedBy', label:t('book_ai_call_review.label.ended_by'), options:reasons.map(value => ({label:endLabel(value), value}))},
  {key:'opsStatus', label:t('book_ai_call_review.label.ops_status'), options:statusOptions.value},
])
const blank = () => ({startDateStr:'',endDateStr:''})
function clearSearch() { filter.value = blank(); search() }
const filter = ref(blank()), editor = ref(null), detail = ref(null), confirmRejudge = ref(false)
const rows = ref([])
const pagination = ref({pageNo:1, pageSize:10, dataSum:0, inLoading:false})
const displayRows = computed(() => rows.value.map(row => {
  const reviewed = AiCallReviewStatusEnum.fromCode(row.reviewStatus)
  const handled = AiCallReviewOpsStatusEnum.fromCode(row.opsStatus)
  const severity = AiCallReviewSeverityEnum.fromCode(row.severity)
  return {...row, deviceName:row.deviceName || row.deviceId || '-', endedByName:endLabel(row.endedBy),
    severityName:severity?.name || '—', severityNameWebColorName:severity?.color,
    passName:verdict(row.pass), passNameWebColorName:passColor(row.pass),
    reviewStatusName:reviewed?.name, reviewStatusNameWebColorName:reviewed?.color,
    opsStatusName:handled?.name, opsStatusNameWebColorName:handled?.color}
}))
function passColor(pass) {
  return pass == null ? 'inherit' : pass ? 'rgb(68, 117, 80)' : 'rgb(200, 60, 60)'
}
const dossier = computed(() => JSON.parse(detail.value?.dossier || '{}'))
const events = computed(() => dossier.value.events || [])
const missingReports = computed(() => events.value.some(e =>
  e.kind === 'system' && e.text === 'playback-reports-incomplete'))
const languages = computed(() => {
  const names = [dossier.value.lang || detail.value?.lang]
  for (const e of events.value) {
    const next = e.kind === 'system' && /^language (auto|button) \w+ -> (\w+)$/.exec(e.text)?.[2]
    if (next && next !== names.at(-1)) names.push(next)
  }
  return names.filter(Boolean).map(lang => AiCallLangEnum.fromCode(lang)?.name || lang).join(' → ')
})
const timeline = computed(() => receptionTimeline(events.value))
const signals = computed(() => reviewSignals(events.value, timeline.value))
const reviewStatus = computed(() => AiCallReviewStatusEnum.fromCode(detail.value?.reviewStatus))
const opsStatus = computed(() => AiCallReviewOpsStatusEnum.fromCode(detail.value?.opsStatus))
const clockOffset = computed(() => storeClockOffset(detail.value, dossier.value))

function partialLabel(line) {
  const info = [t('reception_review.partial')]
  if (line.playedMs) info.push(line.playedMs + ' ms')
  if (line.text) info.push(t('reception_review.estimate'))
  if (['replaced','interrupt','translation','audio-error','ended'].includes(line.cause))
    info.push(t('reception_review.cut.' + line.cause))
  return info.join(' · ')
}
function sttLabel(stt) {
  const info = [stt.provider === 'qwen' ? 'Qwen3-ASR' : 'SVNano',
    t('reception_review.recognition', {ms:stt.ms, audio:stt.audioMs})]
  if (stt.joined) info.push(t('reception_review.quality.joined'))
  if (stt.vadMs != null) info.push(t('reception_review.quality.vad', stt))
  if (stt.replyMs != null) info.push(t('reception_review.quality.answer', stt))
  if (stt.provider !== 'qwen') {
    const reason = ['timeout', 'http_429', 'unconfigured', 'request_error', 'silence', 'empty'].includes(stt.reason)
      ? t('reception_review.fallback.' + stt.reason) : stt.reason
    info.push(t('reception_review.local_reason') + ' ' + reason)
  }
  return info.join(' · ')
}
function issueTime(problem) {
  if (problem.turn == null) return null
  return events.value.find(event => turnNumber(event.turn) === turnNumber(problem.turn))?.at
}
function eventTime(at) {
  if (clockOffset.value != null) return new Date(at + clockOffset.value).toISOString().slice(11, 19)
  const seconds = Math.max(0, Math.floor((at - dossier.value.startedAt) / 1000))
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}
function verdict(pass) {
  return pass == null ? '—' : t('book_ai_call_review.' + (pass ? 'pass_true' : 'pass_false'))
}
const checks = computed(() => JSON.parse(detail.value?.checks || '[]'))
const tags = computed(() => JSON.parse(detail.value?.tags || '[]'))
const problems = computed(() => JSON.parse(detail.value?.problems || '[]'))
let sequence = 0
async function request({pageNo, pageSize}) {
  const current = ++sequence
  Object.assign(pagination.value, {pageNo, pageSize, inLoading:true})
  try {
    const {startDateStr, endDateStr, ...params} = filter.value
    const res = await reviewList({pageNo, pageSize, ...params,
      startDateStr:startDateStr || null, endDateStr:endDateStr || null})
    if (current !== sequence) return
    const page = res?.data?.data
    rows.value = page?.records || []
    pagination.value.dataSum = Number(page?.total || 0)
  } finally {
    if (current === sequence) pagination.value.inLoading = false
  }
}
function search() { return request({pageNo:1, pageSize:pagination.value.pageSize}) }
async function openDetail(row) { detail.value = (await reviewDetail(row.id))?.data?.data }
async function refresh(id) {
  await request(pagination.value)
  if (detail.value?.id === id) await openDetail(detail.value)
}
async function submitRejudge(confirmed) {
  confirmRejudge.value = false
  if (!confirmed) return
  if (detail.value && (await reviewRejudge(detail.value.id,detail.value.editVersion))?.data)
    await refresh(detail.value.id)
}
onMounted(() => {
  search()
  reviewDevices().then(res => { devices.value = res?.data?.data || [] }).catch(() => { devices.value = [] })
})
</script>

<style scoped lang="scss">
@use "@/styles/review-detail";

.review-table { padding: 2rem 5rem 0 .5rem; }
.replay-time {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font-family: inherit;
  cursor: pointer;
}
.replay-time:hover, .replay-time:focus-visible { text-decoration: underline; }

@media (max-width: 800px) {
  .review-table { padding: 1rem .5rem 0; }
}
</style>
