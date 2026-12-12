<template>
  <div class="full-width">
    <div class="row items-center">
      <div class="q-ml-md"><h6><label for="reception-status">{{ t('book_ai_call_review.label.ops_status') }} :</label></h6></div>
      <q-select for="reception-status" v-model="filter" :options="statusOptions" emit-value map-options clearable outlined
                class="q-ma-md component-outline-input-grow" clear-icon="fa-solid fa-xmark" dropdown-icon="fa-solid fa-caret-down"
                menu-anchor="bottom start" :menu-offset="[0, 5]" popup-content-class="component-extra-card-std-limit"
                @update:model-value="search"/>
    </div>
    <div class="row items-center">
      <q-btn class="q-ma-md shadow-2 component-full-btn-grow" no-caps push unelevated
             :label="t('book_ai_call_review.button.query')" @click="search"/>
      <q-btn v-if="canMedia" class="q-ma-md shadow-2 component-full-btn-grow" no-caps push unelevated
             :label="t('reception_review.media.title')" @click="media.open()"/>
    </div>
    <cask-complex-table class="full-width review-table" :table-base-info="tableReceptionReview" :table-data="displayRows"
                        :table-dynamic-data="pagination" :custom-table-operation="operations"
                        @operationClick="onOperation" @enterSearch="search" @toNewPage="request"/>

    <q-dialog :model-value="!!detail" transition-show="fade" transition-hide="fade" @hide="detail = null">
      <q-card v-if="detail" class="component-cask-dialog-judgement-std dossier">
        <h5 class="q-ml-sm text-weight-bold">{{ t('reception_review.detail') }}</h5>
        <q-separator class="component-separator-base" inset spaced="1rem"/>
        <div class="q-ma-md dossier-body">
          <section>
            <h6>{{ t('reception_review.timeline') }}</h6>
            <div v-if="dossier.incomplete" class="q-mt-sm muted">{{ t('reception_review.incomplete') }}</div>
            <div v-if="!events.length" class="q-mt-sm muted">{{ t('book_ai_call_review.detail.no_transcript') }}</div>
            <div v-for="(group, i) in timeline" :key="i" class="q-mt-sm">
              <div v-for="(event, j) in group.lines" :key="j" class="event">
                <button v-if="canMedia" class="text-action event-time" type="button"
                        :aria-label="t('reception_review.media.replay') + ' ' + offset(event.at)"
                        @click="media.open(detail.deviceId, event.at)">{{ offset(event.at) }}</button>
                <span v-else class="event-time muted">{{ offset(event.at) }}</span>
                <div>
                  <span v-if="event.turn" class="muted q-mr-xs">[{{ event.turn }}]</span>
                  <strong :class="'role-' + event.kind">{{ event.kind === 'playback'
                    ? t('book_ai_call_review.detail.ai') : t('reception_review.events.' + event.kind) }}</strong>
                  <span class="q-ml-xs review-text">{{ event.text }}</span>
                </div>
              </div>
              <q-expansion-item v-if="group.facts.length" dense dense-toggle class="q-ml-md"
                                header-class="facts-header" :label="t('book_ai_call_review.detail.facts_label')">
                <div v-for="(fact, j) in group.facts" :key="j" class="issue muted">
                  <span class="event-time q-mr-sm">{{ offset(fact.at) }}</span>
                  <span v-if="fact.kind !== 'system'" class="q-mr-xs">{{ t('reception_review.events.' + fact.kind) }}</span>
                  <span v-else-if="fact.text === 'playback-interrupted'">{{ t('book_ai_call_review.detail.cut_tag') }}</span>
                  <span v-if="fact.text !== 'playback-interrupted'" class="review-text">{{ fact.text }}</span>
                </div>
              </q-expansion-item>
            </div>
          </section>
          <section>
            <dl class="session-fields">
              <dt>{{ t('book_ai_call_review.detail.store') }}</dt><dd>{{ detail.storeName }}</dd>
              <dt>{{ t('reception_review.device') }}</dt><dd>{{ detail.deviceId }}</dd>
              <dt>{{ t('book_ai_call_review.detail.started') }}</dt><dd>{{ detail.startedAt }}</dd>
            </dl>
            <q-btn v-if="canMedia" class="shadow-1 component-outline-btn-grow q-mt-md" no-caps unelevated
                   :label="t('reception_review.media.title')" @click="media.open(detail.deviceId, dossier.startedAt)"/>
            <q-separator class="component-separator-base" spaced="1rem"/>
            <h6>{{ t('book_ai_call_review.detail.verdict') }}</h6>
            <div v-if="detail.pass != null" class="row items-center q-gutter-sm q-mt-xs">
              <strong :style="{color: passColor(detail.pass)}">{{ verdict(detail.pass) }}</strong>
              <span v-if="detail.severity" class="muted">{{ t('book_ai_call_review.detail.severity') }} · {{ AiCallReviewSeverityEnum.fromCode(detail.severity)?.name }}</span>
              <q-chip v-for="tag in tags" :key="tag" dense outline>{{ tag }}</q-chip>
            </div>
            <div v-else class="q-mt-sm muted">{{ AiCallReviewStatusEnum.fromCode(detail.reviewStatus)?.name }}</div>
            <div v-if="detail.reviewError" class="q-mt-sm text-negative review-text">{{ detail.reviewError }}</div>
            <div v-if="detail.summary" class="q-mt-sm review-text">{{ detail.summary }}</div>
            <div v-if="detail.did" class="q-mt-sm">
              <span class="muted">{{ t('book_ai_call_review.detail.did') }}</span>
              <span class="q-ml-xs review-text">{{ detail.did }}</span>
            </div>
            <template v-if="problems.length">
              <h6 class="q-mt-md">{{ t('book_ai_call_review.detail.problems') }}</h6>
              <div v-for="(p, i) in problems" :key="i" class="issue">
                <strong>{{ p.criterion }}</strong> <span class="review-text">{{ p.issue }}</span>
                <button v-if="canMedia && issueTime(p)" class="text-action q-ml-xs" type="button"
                        @click="media.open(detail.deviceId, issueTime(p))">{{ t('reception_review.media.replay') }}</button>
              </div>
            </template>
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
import {AiCallReviewOpsStatusEnum, AiCallReviewStatusEnum, AiCallReviewSeverityEnum} from '@/constants/enums/book.js'
import ReceptionMediaDialog from '@/ui/components/ReceptionMediaDialog.vue'
import CaskComplexTable from '@/ui/components/CaskComplexTable.vue'
import {tableReceptionReview} from '@/tables/book.js'
import ReviewOpsDialog from '@/ui/components/ReviewOpsDialog.vue'
import CaskDialogJudgment from '@/ui/components/CaskDialogJudgment.vue'
import {reviewList, reviewDetail, reviewEditForm, reviewSave, reviewRejudge} from '@/api/receptionReview.js'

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
const filter = ref(null), editor = ref(null), detail = ref(null), confirmRejudge = ref(false)
const rows = ref([])
const pagination = ref({pageNo:1, pageSize:10, dataSum:0, inLoading:false})
const displayRows = computed(() => rows.value.map(row => {
  const reviewed = AiCallReviewStatusEnum.fromCode(row.reviewStatus)
  const handled = AiCallReviewOpsStatusEnum.fromCode(row.opsStatus)
  return {...row, passName:verdict(row.pass), passNameWebColorName:passColor(row.pass),
    reviewStatusName:reviewed?.name, reviewStatusNameWebColorName:reviewed?.color,
    opsStatusName:handled?.name, opsStatusNameWebColorName:handled?.color}
}))
function passColor(pass) {
  return pass == null ? 'inherit' : pass ? 'rgb(68, 117, 80)' : 'rgb(200, 60, 60)'
}
const dossier = computed(() => JSON.parse(detail.value?.dossier || '{}'))
const events = computed(() => dossier.value.events || [])
const timeline = computed(() => {
  const groups = new Map()
  for (const event of events.value) {
    const key = event.turn ?? Symbol()
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(event)
  }
  return Array.from(groups.values(), turn => {
    const played = new Map()
    for (const event of turn) {
      if (event.kind === 'playback') played.set(event.text, (played.get(event.text) ?? 0) + 1)
    }
    const lines = [], facts = []
    for (const event of turn) {
      if (event.kind === 'sentence' && played.get(event.text) > 0) {
        played.set(event.text, played.get(event.text) - 1)
      } else if (event.kind === 'system' || event.kind === 'sentence' && !dossier.value.incomplete) {
        facts.push(event)
      } else {
        lines.push(event)
      }
    }
    return {lines, facts}
  })
})

function issueTime(problem) {
  if (problem.turn == null) return null
  return events.value.find(event => event.turn === 't' + problem.turn || String(event.turn) === String(problem.turn))?.at
}
function offset(at) {
  const seconds = Math.max(0, Math.floor((at - dossier.value.startedAt) / 1000))
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2,'0')
}
function verdict(pass) {
  return pass == null ? '—' : t('book_ai_call_review.' + (pass ? 'pass_true' : 'pass_false'))
}
const tags = computed(() => JSON.parse(detail.value?.tags || '[]'))
const problems = computed(() => JSON.parse(detail.value?.problems || '[]'))
let sequence = 0
async function request({pageNo, pageSize}) {
  const current = ++sequence
  Object.assign(pagination.value, {pageNo, pageSize, inLoading:true})
  try {
    const res = await reviewList({pageNo, pageSize, opsStatus:filter.value})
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
onMounted(search)
</script>

<style scoped>
.review-table { padding: 2rem 5rem 0 .5rem; }
.dossier { width: 72rem; max-width: 95vw !important; overflow-wrap: anywhere; }
.dossier-body { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); align-items: start; gap: 2rem; }
.session-fields { display: grid; grid-template-columns: auto 1fr; gap: .6rem 1rem; margin: 0; }
.session-fields dt { font-weight: 600; }
.session-fields dd { margin: 0; }
.event { display: grid; grid-template-columns: 3.2rem minmax(0, 1fr); align-items: baseline; margin-top: .4rem; font-size: .9rem; line-height: 1.5; }
.review-text { white-space: pre-wrap; }
.event-time { font-size: .8rem; font-variant-numeric: tabular-nums; }
.text-action { padding: 0; border: 0; background: transparent; color: rgb(var(--pointer)); font-family: inherit; text-align: left; cursor: pointer; }
.text-action:hover { text-decoration: underline; }
.muted { opacity: .65; }
.role-customer { color: rgb(74, 124, 168); }
.role-playback, .role-sentence { color: rgb(68, 117, 80); }
:deep(.facts-header) { opacity: .7; font-size: .85rem; padding-left: 0; }
.issue { margin-top: .4rem; padding-left: .65rem; border-left: 2px solid rgba(var(--text-color), .25); }
@media (max-width: 800px) {
  .review-table { padding: 1rem .5rem 0; }
  .dossier-body { grid-template-columns: minmax(0, 1fr); gap: 1.5rem; }
}
</style>
