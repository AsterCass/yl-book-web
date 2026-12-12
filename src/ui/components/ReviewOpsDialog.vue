<template>
    <!-- 运营标记弹窗：处理状态 + 备注（保存空内容即清空），写法同预约管理的分配弹窗 -->
    <q-dialog :model-value="showOps" transition-hide="fade" no-backdrop-dismiss no-shake
              transition-show="fade" @hide="showOps = false">
      <q-card class="component-cask-dialog-judgement-std" style="width: 46rem; max-width: 95vw !important">
        <h5 style="font-weight: 600!important; margin-left: .5rem !important;">
          {{ $t('book_ai_call_review.ops_dialog.title') }}
        </h5>

        <q-separator class="component-separator-base" inset spaced="1rem"/>

        <div class="q-ma-md ops-form">
          <div class="ops-field">
            <h6><label for="ops-status">{{ t('book_ai_call_review.ops_dialog.status_label') }}&nbsp;:</label></h6>
            <q-select for="ops-status" v-model="opsStatus" :options="statusOptions" v-bind="opsSelectProps"/>
          </div>
          <div class="ops-field">
            <h6><label for="ops-remark">{{ t('book_ai_call_review.ops_dialog.remark_label') }}&nbsp;:</label></h6>
            <q-input for="ops-remark" v-model="opsRemark" class="component-outline-input-grow" outlined dense
                     :placeholder="t('book_ai_call_review.ops_dialog.remark_placeholder')"/>
          </div>
          <template v-if="opsVerdict">
            <q-separator class="component-separator-base"/>
            <div class="ops-columns">
              <div class="ops-field">
                <h6><label for="ops-pass">{{ t('book_ai_call_review.edit.conclusion') }}&nbsp;:</label></h6>
                <q-select for="ops-pass" v-model="opsVerdict.pass" :options="passOptions" v-bind="opsSelectProps" emit-value map-options/>
              </div>
              <div class="ops-field">
                <h6><label for="ops-severity">{{ t('book_ai_call_review.detail.severity') }}&nbsp;:</label></h6>
                <q-select for="ops-severity" v-model="opsVerdict.severity" :options="severityOptions" v-bind="opsSelectProps" emit-value map-options/>
              </div>
            </div>
            <div class="ops-field">
              <h6><label for="ops-tags">{{ t('book_ai_call_review.edit.tags') }}&nbsp;:</label></h6>
              <q-select for="ops-tags" v-model="opsVerdict.tags" :options="opsTags" v-bind="opsSelectProps" multiple use-chips class="ops-tags"/>
            </div>
            <div class="ops-field">
              <h6><label for="ops-summary">{{ t('book_ai_call_review.edit.summary') }}&nbsp;:</label></h6>
              <q-input for="ops-summary" v-model="opsVerdict.summary" type="textarea" borderless autogrow rows="2" class="component-outline-input-textarea-grow ops-textarea"/>
            </div>
            <div class="ops-field">
              <h6><label for="ops-did">{{ t('book_ai_call_review.detail.did') }}&nbsp;:</label></h6>
              <q-input for="ops-did" v-model="opsVerdict.did" type="textarea" borderless autogrow rows="2" class="component-outline-input-textarea-grow ops-textarea"/>
            </div>
            <q-separator class="component-separator-base"/>
            <div class="row items-center justify-between q-gutter-sm">
              <h6>{{ t('book_ai_call_review.detail.problems') }}</h6>
              <q-btn class="shadow-1 component-outline-btn-grow" no-caps unelevated :label="t('book_ai_call_review.edit.add')"
                     @click="opsVerdict.problems.push({turn:null, criterion:'', severity:'minor', issue:''})"/>
            </div>
            <div v-for="(p,index) in opsVerdict.problems" :key="index" class="ops-problem">
              <div class="ops-columns ops-problem-fields">
                <div class="ops-field">
                  <h6><label :for="'ops-turn-' + index">{{ t('book_ai_call_review.edit.turn') }}&nbsp;:</label></h6>
                  <q-input :for="'ops-turn-' + index" v-model.number="p.turn" type="number" min="0" step="1" class="component-outline-input-grow" dense outlined/>
                </div>
                <div class="ops-field">
                  <h6><label :for="'ops-criterion-' + index">{{ t('book_ai_call_review.edit.criterion') }}&nbsp;:</label></h6>
                  <q-input :for="'ops-criterion-' + index" v-model="p.criterion" class="component-outline-input-grow" dense outlined/>
                </div>
                <div class="ops-field">
                  <h6><label :for="'ops-problem-severity-' + index">{{ t('book_ai_call_review.detail.severity') }}&nbsp;:</label></h6>
                  <q-select :for="'ops-problem-severity-' + index" v-model="p.severity" :options="problemSeverityOptions" v-bind="opsSelectProps" emit-value map-options/>
                </div>
              </div>
              <div class="ops-field">
                <h6><label :for="'ops-issue-' + index">{{ t('book_ai_call_review.edit.issue') }}&nbsp;:</label></h6>
                <q-input :for="'ops-issue-' + index" v-model="p.issue" type="textarea" borderless autogrow rows="2" class="component-outline-input-textarea-grow ops-textarea"/>
              </div>
              <div class="row justify-end">
                <q-btn flat round class="component-none-btn-grow" icon="fa-solid fa-trash"
                       :aria-label="t('book_ai_call_review.edit.remove')" @click="opsVerdict.problems.splice(index,1)">
                  <q-tooltip>{{ t('book_ai_call_review.edit.remove') }}</q-tooltip>
                </q-btn>
              </div>
            </div>
          </template>
        </div>

        <div class="row q-mt-xl q-mb-md justify-evenly">
          <q-btn class="shadow-1 component-full-btn-grow" no-caps unelevated :loading="opsSaving"
                 @click="saveOps">
            {{ $t('main_setting_save') }}
          </q-btn>
          <q-btn class="shadow-1 component-outline-btn-grow" no-caps unelevated
                 @click="showOps = false">
            {{ $t('main_setting_cancel') }}
          </q-btn>
        </div>
      </q-card>
    </q-dialog>

</template>

<script setup>
import {ref, computed} from 'vue'
import {useI18n} from 'vue-i18n'
import {AiCallReviewOpsStatusEnum, AiCallReviewSeverityEnum} from '@/constants/enums/book.js'
import {notifyTopPositive, notifyTopWarning} from '@/utils/notification-tools.js'
const props = defineProps({
  canUpdate: Boolean, statusOptions: Array, editForm: Function, save: Function
})
const emit = defineEmits(['saved'])
const {t} = useI18n()
const severityOptions = computed(() => AiCallReviewSeverityEnum.toSelectForm())
const problemSeverityOptions = computed(() => severityOptions.value.filter(o => o.value !== 'none'))
const passOptions = computed(() => [
  {label: t('book_ai_call_review.pass_true'), value: true},
  {label: t('book_ai_call_review.pass_false'), value: false}
])
const showOps = ref(false)
const opsSelectProps = {
  class: 'component-outline-input-grow',
  dense: true,
  outlined: true,
  dropdownIcon: 'fa-solid fa-caret-down',
  popupContentClass: 'component-extra-card-std-limit',
  menuAnchor: 'bottom start',
  menuOffset: [0, 5]
}
const opsId = ref("")
const opsStatus = ref(null)
const opsRemark = ref("")
// 保存中：按钮 loading 防重复提交
const opsSaving = ref(false)

const opsVersion = ref(null)
const opsVerdict = ref(null)
const opsTags = ref([])
let openedVerdict = ''
let opsRequest = 0

function openOps(row) {
  if (!props.canUpdate) return
  const request = ++opsRequest
  props.editForm(row.id).then(res => {
    const form = res?.data?.data
    if (!form || request !== opsRequest || !props.canUpdate) return
    opsId.value = row.id
    opsVersion.value = form.editVersion
    opsStatus.value = AiCallReviewOpsStatusEnum.fromCodeToSelectFrom(form.opsStatus)
    opsRemark.value = form.opsRemark || ''
    opsTags.value = form.tagOptions
    opsVerdict.value = form.verdict || null
    openedVerdict = JSON.stringify(opsVerdict.value)
    showOps.value = true
  })
}

function saveOps() {
  if (!props.canUpdate || opsSaving.value || !opsStatus.value) return
  let verdict
  if (opsVerdict.value && JSON.stringify(opsVerdict.value) !== openedVerdict) {
    verdict = {...opsVerdict.value, problems: opsVerdict.value.problems.map(p => ({...p, turn: p.turn === '' ? null : p.turn}))}
    if ((!verdict.pass && verdict.severity !== 'major') ||
        (verdict.pass && !verdict.problems.length && verdict.severity !== 'none') ||
        (verdict.problems.length && verdict.severity === 'none') ||
        (verdict.problems.some(p => p.severity === 'major') && verdict.severity !== 'major')) {
      notifyTopWarning(t('book_ai_call_review.edit.severity_conflict'))
      return
    }
    if (verdict.problems.some(p => !p.criterion?.trim() || !p.issue?.trim() ||
        (p.turn != null && (!Number.isInteger(p.turn) || p.turn < 0)))) {
      notifyTopWarning(t('book_ai_call_review.edit.invalid_problem'))
      return
    }
  }
  opsSaving.value = true
  props.save(opsId.value, {
    editVersion: opsVersion.value,
    opsStatus: opsStatus.value.value,
    opsRemark: opsRemark.value,
    verdict,
  }).then(res => {
    if (!res || !res.data) {
      return
    }
    showOps.value = false
    notifyTopPositive(t('book_ai_call_review.notify.ops_success'))
    emit('saved', opsId.value)
  }).finally(() => {
    opsSaving.value = false
  })
}

defineExpose({open: openOps})
</script>
<style scoped lang="scss">
.ops-form, .ops-problem {
  display: grid;
  gap: 1rem;
}

.ops-columns {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

.ops-problem-fields {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.ops-field {
  display: grid;
  gap: .35rem;
  min-width: 0;

  .q-field { min-width: 0 !important; }
}

.ops-tags :deep(.q-field__control), .ops-tags :deep(.q-field__native) {
  min-height: 2.4rem;
  height: auto !important;
}

.ops-textarea :deep(textarea) {
  min-height: 4.75rem;
  overflow-y: auto;
}

.ops-problem + .ops-problem {
  border-top: 1px solid rgba(var(--text-color), .18);
  padding-top: 1rem;
}

@media (max-width: 600px) {
  .ops-columns { grid-template-columns: minmax(0, 1fr); }
}


</style>
