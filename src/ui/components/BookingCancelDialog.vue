<template>
  <q-dialog :model-value="modelValue" :persistent="busy" @update:model-value="$emit('update:modelValue', $event)">
    <q-card style="width: 420px; max-width: 95vw">
      <q-card-section>
        <div class="text-h6">{{ $t('cancelReason.title') }}</div>
        <div>{{ booking?.name }} · {{ booking?.bookTimeStr || booking?.bookingTime }}</div>
      </q-card-section>
      <q-card-section v-if="!preview">
        <q-option-group v-model="reason" :options="options" :disable="busy"/>
      </q-card-section>
      <q-card-section v-else>
        <strong>{{ $t('cancelReason.' + reason) }}</strong>
        <p>{{ $t('cancelReason.refund', {paid: money(preview.paid), refund: money(preview.refund), fee: money(preview.retained)}) }}</p>
      </q-card-section>
      <q-card-actions align="right">
        <q-btn flat :disable="busy" :label="$t('book_booking.dialog.common.cancel')" @click="$emit('update:modelValue', false)"/>
        <q-btn color="primary" :loading="busy" :disable="!reason" :label="$t('book_booking.dialog.common.confirm')" @click="confirm"/>
      </q-card-actions>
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
