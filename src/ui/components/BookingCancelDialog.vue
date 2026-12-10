<template>
  <q-dialog :model-value="modelValue" :persistent="busy" transition-show="fade" transition-hide="fade"
            @update:model-value="$emit('update:modelValue', $event)">
    <q-card class="component-cask-dialog-judgement-std cancel-card">
      <h5 class="cancel-heading">{{ $t('cancelReason.title') }}</h5>
      <q-separator class="component-separator-base" inset spaced="1rem"/>

      <div class="q-mx-md">
        <div class="q-mb-md">{{ [booking?.name, booking?.bookTimeStr || booking?.bookingTime].filter(Boolean).join(' · ') }}</div>
        <q-option-group v-if="!preview" v-model="reason" :options="options" :disable="busy" color="grey-10"
                        class="cancel-options" :size="reasonControlSize" :style="{ '--cancel-radio-size': reasonControlSize }"
                        :aria-label="$t('cancelReason.reason')">
          <template #label="{ value, label }">
            <div class="cancel-option-title">{{ label }}</div>
            <div class="cancel-option-hint">{{ $t('cancelReason.hints.' + value) }}</div>
          </template>
        </q-option-group>
        <template v-else>
          <div class="q-mb-sm">{{ $t('cancelReason.' + reason) }}</div>
          <dl class="refund-amounts">
            <dt>{{ $t('cancelReason.payment') }}</dt><dd>${{ money(preview.paid) }}</dd>
            <dt>{{ $t('cancelReason.retained') }}</dt><dd>${{ money(preview.retained) }}</dd>
            <dt>{{ $t('cancelReason.refundAmount') }}</dt><dd><strong>${{ money(preview.refund) }}</strong></dd>
          </dl>
        </template>
        <div class="row justify-center q-gutter-md q-mt-lg q-mb-md">
          <q-btn no-caps unelevated class="shadow-1 component-outline-btn-grow" :disable="busy"
                 :label="$t('book_booking.dialog.common.cancel')" @click="$emit('update:modelValue', false)"/>
          <q-btn no-caps unelevated class="shadow-1 component-full-btn-grow" :loading="busy" :disable="busy || !reason"
                 :label="preview ? $t('cancelReason.confirmRefund') : $t('book_booking.dialog.common.confirm')" @click="confirm"/>
        </div>
      </div>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, ref, watch} from 'vue'
import {bookCancelQuote, bookDelete} from '@/api/book.js'
import {i18n} from '@/i18n/index.js'
const props = defineProps({modelValue: Boolean, booking: Object})
const emit = defineEmits(['update:modelValue', 'cancelled'])
const reason = ref('')
const preview = ref(null)
const busy = ref(false)
const reasonControlSize = '37px'
const money = value => Number(value).toFixed(2)
const options = computed(() => ['STORE','CUSTOMER_EARLY','CUSTOMER_LATE'].map(value =>
    ({value, label: i18n.global.t('cancelReason.' + value)})))
watch(() => props.modelValue, () => { reason.value = ''; preview.value = null })
async function confirm() {
  if (busy.value || !props.booking?.id || !reason.value) return
  busy.value = true
  try {
    if (!preview.value) {
      const result = await bookCancelQuote(props.booking.id, reason.value)
      if (!result?.data?.data) return
      if (result.data.data.prepaid) {
        preview.value = result.data.data.amounts
        return
      }
    }
    const result = await bookDelete(props.booking.id, reason.value, preview.value?.refund)
    if (!result?.data) { preview.value = null; return }
    emit('update:modelValue', false)
    emit('cancelled')
  } finally {
    busy.value = false
  }
}
</script>

<style scoped lang="scss">
.cancel-card {
  width: 28rem;
}

.cancel-heading {
  margin-left: .5rem !important;
  font-weight: 600 !important;
}

.cancel-options :deep(.q-radio) {
  align-items: flex-start;
}

.cancel-option-title {
  display: flex;
  align-items: center;
  min-height: var(--cancel-radio-size);
}

.cancel-option-hint {
  margin-bottom: .5rem;
  font-size: .85rem;
  opacity: .7;
}

.refund-amounts {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: .5rem 1rem;
  align-items: baseline;
}

.refund-amounts dd {
  margin: 0;
  text-align: right;
  font-variant-numeric: tabular-nums;
}
</style>
