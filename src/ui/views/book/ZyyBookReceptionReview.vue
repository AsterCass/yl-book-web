<template>
  <div class="q-pa-md">
    <div class="row items-end q-gutter-md q-mb-md">
      <div>
        <h6>{{ t('book_ai_call_review.ops_dialog.status_label') }}</h6>
        <q-select v-model="filter" :options="statusOptions" emit-value map-options clearable dense outlined
                  class="component-outline-input-std" dropdown-icon="fa-solid fa-caret-down"
                  popup-content-class="component-extra-card-std-limit" @update:model-value="search"/>
      </div>
      <q-btn v-if="canMedia" class="component-outline-btn-grow" no-caps :label="t('reception_review.media.title')" @click="media.open()"/>
      <q-btn class="component-outline-btn-grow" no-caps unelevated :label="t('reception_review.refresh')" @click="search"/>
    </div>
    <q-table flat :rows="rows" :columns="columns" row-key="id" :loading="loading"
             v-model:pagination="pagination" :rows-per-page-options="[10, 25, 50]" @request="request">
      <template #body-cell-actions="slot">
        <q-td :props="slot">
          <q-btn v-if="canDetail" flat no-caps :label="t('reception_review.detail')" @click="openDetail(slot.row)"/>
          <q-btn v-if="canUpdate" flat no-caps :label="t('book_ai_call_review.ops_dialog.title')" @click="editor.open(slot.row)"/>
        </q-td>
      </template>
    </q-table>
    <q-dialog :model-value="!!detail" @hide="detail = null">
      <q-card v-if="detail" class="component-cask-dialog-judgement-std dossier">
        <h5>{{ t('reception_review.detail') }}</h5>
        <q-separator class="component-separator-base" spaced/>
        <div>{{ detail.storeName }} · {{ detail.deviceId }} · {{ detail.startedAt }}</div>
        <p v-if="dossier.incomplete" class="q-mt-md">{{ t('reception_review.incomplete') }}</p>
        <q-btn v-if="canMedia" flat no-caps :label="t('reception_review.media.title')" @click="media.open(detail.deviceId, dossier.startedAt)"/>
        <div v-if="detail.pass != null" class="q-mt-md">
          <strong>{{ t('book_ai_call_review.detail.verdict') }} · {{ verdict(detail.pass) }}</strong>
          <span v-if="detail.severity"> · {{ AiCallReviewSeverityEnum.fromCode(detail.severity)?.name }}</span>
          <span v-if="tags.length"> · {{ tags.join(' · ') }}</span>
        </div>
        <p v-if="detail.reviewError">{{ detail.reviewError }}</p>
        <p v-if="detail.summary" class="q-mt-md">{{ detail.summary }}</p>
        <p v-if="detail.did">{{ t('book_ai_call_review.detail.did') }} · {{ detail.did }}</p>
        <div v-for="(p, i) in problems" :key="i">
          {{ p.criterion }} · {{ p.issue }}
          <q-btn v-if="canMedia && issueTime(p)" flat dense no-caps :label="t('reception_review.media.replay')"
                 @click="media.open(detail.deviceId, issueTime(p))"/>
        </div>
        <div class="q-mt-md" v-for="(event, i) in events" :key="i">
          <q-btn v-if="canMedia" flat dense no-caps :label="offset(event.at)" @click="media.open(detail.deviceId, event.at)"/>
          <small v-else class="q-mr-sm">{{ offset(event.at) }}</small>
          <strong>{{ t('reception_review.events.' + event.kind) }}</strong>
          <span class="q-ml-sm">{{ event.turn }} {{ event.text }}</span>
        </div>
        <div class="row justify-end q-gutter-sm q-mt-lg">
          <q-btn v-if="canUpdate && [1,2].includes(detail.reviewStatus)" class="component-outline-btn-grow" no-caps
                 :label="t('reception_review.rejudge')" @click="confirmRejudge = true"/>
          <q-btn v-close-popup class="component-outline-btn-grow" no-caps :label="t('reception_review.close')"/>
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
const columns = computed(() => [
  ['startedAt','book_ai_call_review.detail.started'], ['storeName','book_ai_call_review.detail.store'],
  ['deviceId','reception_review.device'], ['pass','book_ai_call_review.label.pass'], ['summary','book_ai_call_review.edit.summary'],
  ['reviewStatus','book_ai_call_review.detail.review_status'], ['opsStatus','book_ai_call_review.ops_dialog.status_label'],
  ['actions','reception_review.actions']
].map(([name,key]) => ({name, label:t(key), field:row => {
  if (name === 'pass') return verdict(row.pass)
  if (name === 'opsStatus') return AiCallReviewOpsStatusEnum.fromCode(row.opsStatus)?.name
  if (name === 'reviewStatus') return AiCallReviewStatusEnum.fromCode(row.reviewStatus)?.name
  return row[name]
}, align:'left'})))
const filter = ref(null), editor = ref(null), detail = ref(null), confirmRejudge = ref(false)
const rows = ref([]), loading = ref(false)
const pagination = ref({page:1, rowsPerPage:10, rowsNumber:0})
const dossier = computed(() => JSON.parse(detail.value?.dossier || '{}'))
const events = computed(() => dossier.value.events || [])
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
async function request({pagination: next}) {
  const current = ++sequence
  loading.value = true
  try {
    const res = await reviewList({pageNo:next.page,pageSize:next.rowsPerPage,opsStatus:filter.value})
    if (current !== sequence) return
    const page = res?.data?.data
    rows.value = page?.records || []
    pagination.value = {...next, rowsNumber:Number(page?.total || 0)}
  } finally {
    if (current === sequence) loading.value = false
  }
}
function search() { return request({pagination:{...pagination.value,page:1}}) }
async function openDetail(row) { detail.value = (await reviewDetail(row.id))?.data?.data }
async function refresh(id) {
  await request({pagination:pagination.value})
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
.dossier { width: 46rem; max-width: 95vw !important; overflow-wrap: anywhere; }
</style>
