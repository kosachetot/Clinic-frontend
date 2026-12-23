<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { ChartDef } from '@/data/wellbeing'
import { api } from '@/utils/api'

interface Employee {
  emp_id: number
  name: string
  division: string | null
  position: string | null
  recorded: boolean
}

const props = defineProps<{
  list: NonNullable<ChartDef['list']> | null
  year: number
  divisions: string[]

  // Filters set by the slice or bar that was clicked
  initialStatus: 'with' | 'without'
  initialDivision: string | null
}>()

const isOpen = defineModel<boolean>({ default: false })

const employees = ref<Employee[]>([])
const isLoading = ref(false)
const errorMessage = ref('')

const status = ref<'with' | 'without'>('without')
const division = ref<string | null>(null)
const search = ref('')

async function load() {
  if (!props.list)
    return

  isLoading.value = true
  errorMessage.value = ''
  employees.value = []

  try {
    const { data } = await api.get<{ employees: Employee[] }>('/dashboard/coverage', {
      params: { year: props.year, type: props.list.type },
    })

    employees.value = data.employees
  }
  catch {
    errorMessage.value = 'Cannot load the list of employees.'
  }
  finally {
    isLoading.value = false
  }
}

watch(isOpen, open => {
  if (!open)
    return

  status.value = props.initialStatus
  division.value = props.initialDivision
  search.value = ''
  load()
})

// Division and search apply to both tabs, so the tab counts follow them
const filtered = computed(() => {
  const words = search.value.toLowerCase().split(/\s+/).filter(Boolean)

  return employees.value.filter(e =>
    (!division.value || e.division === division.value)
    && words.every(w => e.name.toLowerCase().includes(w) || String(e.emp_id) === w),
  )
})

const withRecord = computed(() => filtered.value.filter(e => e.recorded))
const withoutRecord = computed(() => filtered.value.filter(e => !e.recorded))
const shown = computed(() => (status.value === 'with' ? withRecord.value : withoutRecord.value))

const headers = [
  { title: '#', key: 'no', sortable: false, width: 60 },
  { title: 'Name', key: 'name' },
  { title: 'Division', key: 'division' },
  { title: 'Position', key: 'position' },
]
</script>

<template>
  <VDialog
    v-model="isOpen"
    max-width="900"
    scrollable
  >
    <VCard v-if="list">
      <VCardTitle class="d-flex align-center justify-space-between pa-5 pb-2">
        <span class="text-h5">{{ list.title }}, {{ year }}</span>
        <VBtn
          icon="mdi-close"
          variant="text"
          @click="isOpen = false"
        />
      </VCardTitle>

      <div class="px-5">
        <VTabs
          v-model="status"
          color="primary"
        >
          <VTab value="with">
            {{ list.withLabel }} ({{ withRecord.length }})
          </VTab>
          <VTab value="without">
            {{ list.withoutLabel }} ({{ withoutRecord.length }})
          </VTab>
        </VTabs>

        <VRow class="mt-2">
          <VCol
            cols="12"
            sm="4"
          >
            <VSelect
              v-model="division"
              :items="divisions"
              label="Division"
              placeholder="All divisions"
              persistent-placeholder
              density="compact"
              clearable
              hide-details
            />
          </VCol>
          <VCol
            cols="12"
            sm="8"
          >
            <VTextField
              v-model="search"
              label="Search name or employee no."
              prepend-inner-icon="mdi-magnify"
              density="compact"
              clearable
              hide-details
            />
          </VCol>
        </VRow>
      </div>

      <VCardText>
        <VAlert
          v-if="errorMessage"
          type="error"
          variant="tonal"
          class="mb-4"
        >
          {{ errorMessage }}
        </VAlert>

        <VDataTable
          :headers="headers"
          :items="shown"
          :loading="isLoading"
          item-value="emp_id"
          density="compact"
          :items-per-page="-1"
          hide-default-footer
          no-data-text="No employees"
        >
          <template #item.no="{ index }">
            {{ index + 1 }}
          </template>
          <template #item.position="{ value }">
            {{ value || '—' }}
          </template>
        </VDataTable>
      </VCardText>
    </VCard>
  </VDialog>
</template>
