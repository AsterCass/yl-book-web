<template>
  <h6 style="white-space: nowrap; margin-left: 12px!important; align-self: flex-start;">
    {{ label }}&nbsp;:
  </h6>
  <div>
    <div class="q-mb-xs" style="opacity: 0.5; font-size: 0.85rem; max-width: 24rem">
      {{ hint }}
    </div>
    <q-btn no-caps unelevated class="component-none-btn-mini-grow" @click="ids = [...ids, '']">
      <div class="row items-center justify-center">
        <q-icon name="fa-solid fa-plus" size="0.9rem"/>
        <div class="q-ml-xs" style="font-size: 0.85rem">{{ addLabel }}</div>
      </div>
    </q-btn>
    <div v-if="!ids.length" class="q-mt-xs" style="opacity: .5; font-size: .75rem;">
      {{ emptyLabel }}
    </div>
    <div v-for="(id, index) in ids" :key="index" class="row items-center q-mt-xs" style="gap: .5rem;">
      <q-input :model-value="id" class="component-outline-input-long-grow" dense outlined
               :inputmode="inputmode" :placeholder="placeholder" :aria-label="label + ' ' + (index + 1)"
               @update:model-value="value => updateId(index, value)"/>
      <q-btn no-caps unelevated class="component-none-btn-grow" :aria-label="removeLabel + ' ' + (index + 1)"
             @click="ids = ids.filter((_, i) => i !== index)">
        <div class="row items-center">
          <q-icon name="fa-solid fa-trash" size="1rem"/>
        </div>
      </q-btn>
    </div>
  </div>
</template>

<script setup>
defineProps({
  label: String,
  hint: String,
  addLabel: String,
  emptyLabel: String,
  removeLabel: String,
  placeholder: String,
  inputmode: {type: String, default: 'text'},
})
const ids = defineModel({type: Array, required: true})

function updateId(index, value) {
  const next = [...ids.value]
  next[index] = value ?? ''
  ids.value = next
}
</script>
