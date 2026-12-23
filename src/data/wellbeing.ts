// Turns the live numbers from GET /api/dashboard/stats into the charts
// shown on the dashboard and in presentation mode.

export const REPORT_TITLE = 'Regular Employees Wellbeing Report'

export interface ChartDef {
  id: string
  title: string
  type: 'pie' | 'bar'
  labels: string[]
  values?: number[]
  series?: { name: string; values: number[] }[]
  stacked?: boolean
  distributed?: boolean
  showPercent?: boolean
  colors?: string[]
  note?: string

  // Coverage charts: clicking them lists the employees with / without a record.
  // The first label (pie) or first series (bar) is "with a record".
  list?: { type: 'philpen' | 'ame'; title: string; withLabel: string; withoutLabel: string }

  // Every other chart: the group in GET /api/dashboard/members and, for each label
  // in order, its part (or parts, joined) in that group
  members?: { group: string; parts: (string | string[])[] }
}

const members = (group: string, ...parts: (string | string[])[]) => ({ group, parts })

const PHILPEN_LIST = { type: 'philpen', title: 'PhilPEN Assessment', withLabel: 'Assessed', withoutLabel: 'Not yet assessed' } as const
const AME_LIST = { type: 'ame', title: 'Annual Medical Exam', withLabel: 'With AME', withoutLabel: 'Without AME' } as const

export interface Stat { label: string; value: number; color?: string }

export interface Section {
  id: string
  title: string
  icon: string
  stats?: Stat[]
  charts: ChartDef[]
}

type AgeGroups = Record<string, number>

// Shape of the response from GET /api/dashboard/stats
export interface WellbeingStats {
  year: number
  available_years: number[]
  summary: {
    total_regular: number
    divisions: { code: string; name: string; count: number }[]
  }
  philpen: {
    total: number
    coverage_by_division: Record<string, { assessed: number; not_assessed: number }>
    family_history: { yes: number; no: number }
    tobacco: { current: number; former_or_never: number; second_hand: number }
    alcohol: { heavy: number; occasional_or_none: number }
    physical_activity: { active: number; inactive: number }
    fruit_veg_intake: { adequate: number; inadequate: number }
    needs_counselling: number
    burnout: { fine: number; be_careful: number; candidate: number; burning_out: number }
    hypertension: { with: number; without: number; by_age_group: AgeGroups }
    blood_pressure: { normal: number; elevated: number; stage1: number; stage2: number; severe: number; not_recorded: number }
  }
  ame: {
    total: number
    coverage: { with_ame: number; without_ame: number }
    by_division: Record<string, { with_ame: number; without_ame: number }>
    sex: { male: number; female: number }
    diabetes: { with: number; normal: number; by_age_group: AgeGroups }
    cholesterol: { high: number; normal: number; by_age_group: AgeGroups }
    lipid_profile: { cholesterol: number; triglyceride: number; hdl: number; ldl: number }
  }
  completion: {
    philpen_total: number
    ame_total: number
    complete: number
    philpen_only: number
    ame_only: number
  }
}

const RISK = '#e53935'
const OK = '#12a58a'
const BLUE = '#0a7ea4'
const AMBER = '#f9a825'
const ORANGE = '#fb8c00'
const PINK = '#ec407a'
const DARK_RED = '#8e0000'

export function buildSummary(stats: WellbeingStats) {
  return {
    year: stats.year,
    title: REPORT_TITLE,
    totalRegular: stats.summary.total_regular,
    divisions: stats.summary.divisions,
  }
}

export function buildSections(stats: WellbeingStats): Section[] {
  const { philpen, ame, completion } = stats
  const divisionCodes = stats.summary.divisions.map(d => d.code)

  return [
    {
      id: 'assessment',
      title: 'PhilPEN Risk Assessment & Mental Health Assessment',
      icon: 'mdi-clipboard-pulse-outline',
      charts: [
        {
          id: 'coverage-by-division',
          title: 'Assessment Coverage by Division',
          type: 'bar',
          stacked: true,
          labels: divisionCodes,
          series: [
            {
              name: 'Assessed',
              values: divisionCodes.map(c => philpen.coverage_by_division[c]?.assessed ?? 0),
            },
            {
              name: 'Not yet assessed',
              values: divisionCodes.map(c => philpen.coverage_by_division[c]?.not_assessed ?? 0),
            },
          ],
          colors: [BLUE, RISK],
          list: PHILPEN_LIST,
        },
        {
          id: 'family-history',
          title: 'Family History',
          type: 'pie',
          labels: ['Yes', 'No'],
          values: [philpen.family_history.yes, philpen.family_history.no],
          members: members('family_history', 'yes', 'no'),
          colors: [RISK, BLUE],
        },
        {
          id: 'tobacco',
          title: 'Tobacco Use',
          type: 'pie',
          labels: ['Former / non-smoker', 'Current user'],
          values: [philpen.tobacco.former_or_never, philpen.tobacco.current],
          members: members('tobacco', 'former_or_never', 'current'),
          colors: [BLUE, RISK],
        },
        {
          id: 'alcohol',
          title: 'Alcohol Consumption',
          type: 'pie',
          labels: ['Occasional / non-drinker', 'Heavy drinker'],
          values: [philpen.alcohol.occasional_or_none, philpen.alcohol.heavy],
          members: members('alcohol', 'occasional_or_none', 'heavy'),
          colors: [BLUE, RISK],
        },
        {
          id: 'physical-activity',
          title: 'Physical Activity',
          type: 'pie',
          labels: ['Active', 'Inactive'],
          values: [philpen.physical_activity.active, philpen.physical_activity.inactive],
          members: members('physical_activity', 'active', 'inactive'),
          colors: [BLUE, RISK],
        },
        {
          id: 'fruit-veg-intake',
          title: 'Fruit and Vegetable Intake',
          type: 'pie',
          labels: ['Adequate', 'Inadequate'],
          values: [philpen.fruit_veg_intake.adequate, philpen.fruit_veg_intake.inadequate],
          members: members('fruit_veg_intake', 'adequate', 'inadequate'),
          colors: [BLUE, RISK],
        },
      ],
    },
    {
      id: 'mental-health',
      title: 'Mental Health Assessment',
      icon: 'mdi-brain',
      stats: [{ label: 'Needs counselling (SRQ)', value: philpen.needs_counselling, color: RISK }],
      charts: [
        {
          id: 'burnout',
          title: 'Burn Out Test',
          type: 'bar',
          distributed: true,
          labels: ['Fine', 'Be careful', 'Candidate', 'Burning out'],
          values: [
            philpen.burnout.fine,
            philpen.burnout.be_careful,
            philpen.burnout.candidate,
            philpen.burnout.burning_out,
          ],
          colors: [OK, AMBER, ORANGE, RISK],
          members: members('burnout', 'fine', 'be_careful', 'candidate', 'burning_out'),
        },
      ],
    },
    {
      id: 'blood-pressure',
      title: 'Blood Pressure',
      icon: 'mdi-heart-pulse',
      stats: [
        {
          label: 'Employees with BP recorded',
          value:
      philpen.blood_pressure.normal
      + philpen.blood_pressure.elevated
      + philpen.blood_pressure.stage1
      + philpen.blood_pressure.stage2
      + philpen.blood_pressure.severe,
          color: BLUE,
        },
        {
          label: 'Hypertensive (Stage 1 or higher)',
          value: philpen.blood_pressure.stage1 + philpen.blood_pressure.stage2 + philpen.blood_pressure.severe,
          color: RISK,
        },
      ],
      charts: [
        {
          id: 'blood-pressure',
          title: 'Blood Pressure Category',
          type: 'bar',
          distributed: true,
          labels: ['Normal', 'Elevated', 'Stage 1', 'Stage 2', 'Severe / Crisis'],
          values: [
            philpen.blood_pressure.normal,
            philpen.blood_pressure.elevated,
            philpen.blood_pressure.stage1,
            philpen.blood_pressure.stage2,
            philpen.blood_pressure.severe,
          ],
          colors: [OK, AMBER, ORANGE, RISK, DARK_RED],
          members: members('blood_pressure', 'normal', 'elevated', 'stage1', 'stage2', 'severe'),
        },
        {
          id: 'blood-pressure-risk',
          title: 'Blood pressure risk level',
          type: 'pie',
          showPercent: true,
          labels: ['Normal (low risk)', 'At risk (Elevated)', 'High risk (Stage 1 or higher)'],
          values: [
            philpen.blood_pressure.normal,
            philpen.blood_pressure.elevated,
            philpen.blood_pressure.stage1 + philpen.blood_pressure.stage2 + philpen.blood_pressure.severe,
          ],
          colors: [OK, AMBER, RISK],
          members: members('blood_pressure', 'normal', 'elevated', ['stage1', 'stage2', 'severe']),
        },
      ],
    },
    {
      id: 'ame',
      title: 'Annual Medical Exam',
      icon: 'mdi-stethoscope',
      stats: [{ label: 'Exams recorded', value: ame.total, color: BLUE }],
      charts: [
        {
          id: 'ame-coverage',
          title: 'Annual Medical Exam Coverage',
          type: 'pie',
          labels: ['With AME', 'Without AME'],
          values: [ame.coverage.with_ame, ame.coverage.without_ame],
          colors: [BLUE, RISK],
          list: AME_LIST,
        },
        {
          id: 'ame-by-division',
          title: 'Annual Medical Exam by Division',
          type: 'bar',
          stacked: true,
          labels: divisionCodes,
          series: [
            {
              name: 'With AME',
              values: divisionCodes.map(c => ame.by_division[c]?.with_ame ?? 0),
            },
            {
              name: 'Without AME',
              values: divisionCodes.map(c => ame.by_division[c]?.without_ame ?? 0),
            },
          ],
          colors: [BLUE, RISK],
          list: AME_LIST,
        },
        {
          id: 'ame-sex',
          title: 'Consolidated Data by Sex',
          type: 'pie',
          labels: ['Male', 'Female'],
          values: [ame.sex.male, ame.sex.female],
          members: members('sex', 'male', 'female'),
          colors: [BLUE, PINK],
        },
      ],
    },
    {
      id: 'lab-findings',
      title: `Laboratory Findings (${ame.total} employees)`,
      icon: 'mdi-test-tube',
      charts: [
        {
          id: 'dm',
          title: 'Diabetes Mellitus (based on HbA1c)',
          type: 'pie',
          labels: ['With DM', 'Normal result'],
          values: [ame.diabetes.with, ame.diabetes.normal],
          members: members('diabetes', 'with', 'normal'),
          colors: [RISK, BLUE],
        },
        {
          id: 'dm-age',
          title: 'Diabetes Mellitus by Age Group',
          type: 'bar',
          labels: Object.keys(ame.diabetes.by_age_group),
          values: Object.values(ame.diabetes.by_age_group),
          members: members('diabetes_by_age', ...Object.keys(ame.diabetes.by_age_group)),
          colors: [RISK],
        },
        {
          id: 'cholesterol',
          title: 'Hyperdyslipidemia (total cholesterol)',
          type: 'pie',
          labels: ['With high cholesterol', 'Normal result'],
          values: [ame.cholesterol.high, ame.cholesterol.normal],
          members: members('cholesterol', 'high', 'normal'),
          colors: [RISK, BLUE],
        },
        {
          id: 'cholesterol-age',
          title: 'Hyperdyslipidemia by Age Group',
          type: 'bar',
          labels: Object.keys(ame.cholesterol.by_age_group),
          values: Object.values(ame.cholesterol.by_age_group),
          members: members('cholesterol_by_age', ...Object.keys(ame.cholesterol.by_age_group)),
          colors: [RISK],
        },
        {
          id: 'lipid-profile',
          title: 'Lipid Profile (abnormal results)',
          type: 'bar',
          labels: ['Cholesterol', 'Triglyceride', 'HDL', 'LDL'],
          values: [
            ame.lipid_profile.cholesterol,
            ame.lipid_profile.triglyceride,
            ame.lipid_profile.hdl,
            ame.lipid_profile.ldl,
          ],
          members: members('lipid_profile', 'cholesterol', 'triglyceride', 'hdl', 'ldl'),
          colors: [BLUE],
        },
        {
          id: 'hypertension',
          title: 'Hypertension',
          type: 'pie',
          labels: ['With hypertension', 'Without hypertension'],
          values: [philpen.hypertension.with, philpen.hypertension.without],
          members: members('hypertension', 'with', 'without'),
          colors: [RISK, BLUE],
        },
        {
          id: 'hypertension-age',
          title: 'Hypertension by Age Group',
          type: 'bar',
          labels: Object.keys(philpen.hypertension.by_age_group),
          values: Object.values(philpen.hypertension.by_age_group),
          members: members('hypertension_by_age', ...Object.keys(philpen.hypertension.by_age_group)),
          colors: [RISK],
        },
      ],
    },
    {
      id: 'completion',
      title: 'Overall Completion',
      icon: 'mdi-check-decagram-outline',
      charts: [
        {
          id: 'completion-comparison',
          title: 'PhilPEN Assessment vs Annual Medical Exam',
          type: 'bar',
          distributed: true,
          labels: ['PhilPEN assessed', 'Medical exam done'],
          values: [completion.philpen_total, completion.ame_total],
          members: members('completion', 'philpen_total', 'ame_total'),
          colors: [BLUE, OK],
        },
        {
          id: 'completion-overlap',
          title: 'Who Has Completed What',
          type: 'bar',
          distributed: true,
          labels: ['Complete (both)', 'Assessment only', 'Medical exam only'],
          values: [completion.complete, completion.philpen_only, completion.ame_only],
          members: members('completion', 'complete', 'philpen_only', 'ame_only'),
          colors: [OK, AMBER, BLUE],
        },
      ],
    },
  ]
}
