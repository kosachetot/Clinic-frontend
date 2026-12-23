<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { ChartDef } from '@/data/wellbeing'
import { api } from '@/utils/api'

// The employees behind a dashboard chart, one tab per bar / slice
interface Person {
  emp_id: number
  name: string
  division: string | null
  position: string | null
  age?: number | null
}

interface CoverageResponse {
  employees: (Person & { recorded: boolean })[]
}

interface MembersResponse {
  groups: Record<string, Record<string, number[] | Record<string, number[]>>>
  people: Record<string, Omit<Person, 'emp_id'>>
}

const props = defineProps<{
  chart: ChartDef | null
  year: number
  divisions: string[]

  // Set by the bar or slice that was clicked
  initialTab: number
  initialDivision: string | null
}>()

const isOpen = defineModel<boolean>({ default: false })

const tabs = ref<{ label: string; people: Person[] }[]>([])
const isLoading = ref(false)
const errorMessage = ref('')

const tab = ref(0)
const division = ref<string | null>(null)
const search = ref('')

const byName = (a: Person, b: Person) => a.name.localeCompare(b.name)

async function loadCoverage(list: NonNullable<ChartDef['list']>) {
  const { data } = await api.get<CoverageResponse>('/dashboard/coverage', {
    params: { year: props.year, type: list.type },
  })

  tabs.value = [
    { label: list.withLabel, people: data.employees.filter(e => e.recorded) },
    { label: list.withoutLabel, people: data.employees.filter(e => !e.recorded) },
  ]
}

async function loadMembers(chart: ChartDef, members: NonNullable<ChartDef['members']>) {
  const { data } = await api.get<MembersResponse>('/dashboard/members', {
    params: { year: props.year },
  })

  const group = (data.groups[members.group] ?? {}) as Record<string, number[]>

  tabs.value = chart.labels.map((label, i) => {
    const parts = [members.parts[i] ?? []].flat()
    const ids = new Set(parts.flatMap(part => group[part] ?? []))

    return {
      label,
      people: [...ids]
        .map(id => ({ emp_id: id, ...data.people[id] }))
        .filter(p => p.name)
        .sort(byName),
    }
  })
}

async function load() {
  const chart = props.chart
  if (!chart)
    return

  isLoading.value = true
  errorMessage.value = ''
  tabs.value = []

  try {
    if (chart.list)
      await loadCoverage(chart.list)
    else if (chart.members)
      await loadMembers(chart, chart.members)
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

  tab.value = props.initialTab
  division.value = props.initialDivision
  search.value = ''
  load()
})

// Division and search apply to every tab, so the tab counts follow them
function matches(p: Person) {
  const words = (search.value ?? '').toLowerCase().split(/\s+/).filter(Boolean)

  return (!division.value || p.division === division.value)
    && words.every(w => p.name.toLowerCase().includes(w) || String(p.emp_id) === w)
}

const filteredTabs = computed(() => tabs.value.map(t => ({ ...t, people: t.people.filter(matches) })))
const shown = computed(() => filteredTabs.value[tab.value]?.people ?? [])

// Lists built from the records show the age at the time of the assessment / exam
const headers = computed(() => [
  { title: '#', key: 'no', sortable: false, width: 60 },
  { title: 'Name', key: 'name' },
  { title: 'Division', key: 'division' },
  ...(props.chart?.members ? [{ title: 'Age', key: 'age', width: 80 }] : []),
  { title: 'Position', key: 'position' },
])
</script>

<template>
  <VDialog
    v-model="isOpen"
    max-width="900"
    scrollable
  >
    <VCard v-if="chart">
      <VCardTitle class="d-flex align-center justify-space-between pa-5 pb-2">
        <span class="text-h5 text-wrap">{{ chart.title }}, {{ year }}</span>
        <VBtn
          icon="mdi-close"
          variant="text"
          @click="isOpen = false"
        />
      </VCardTitle>

      <div class="px-5">
        <VTabs
          v-model="tab"
          color="primary"
          show-arrows
        >
          <VTab
            v-for="(t, i) in filteredTabs"
            :key="t.label"
            :value="i"
          >
            {{ t.label }} ({{ t.people.length }})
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
