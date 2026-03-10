// ── Database types ────────────────────────────────────────────────────────────

export type ProgrammeType = 'executive_coaching' | 'organisational_programme'

export type ClientStatus = 'onboarding' | 'ready' | 'active' | 'completed' | 'paused'

export interface Consultant {
  id: string
  firm_name: string | null
  role_title: string | null
  approach: string | null
  default_tone: string
  email_signature: string | null
  google_calendar_token: Record<string, unknown> | null
  created_at: string
}

// Executive Coaching specific config
export interface ExecutiveCoachingConfig {
  job_title: string
  seniority: 'c_suite' | 'senior_leadership' | 'mid_management' | 'high_potential'
  commissioning_party: 'self_funded' | 'organisation_sponsored'
  sponsor_name?: string
  focus_areas: string[]
  programme_duration: '6_sessions' | '8_sessions' | '12_sessions' | 'custom'
  session_frequency: 'weekly' | 'fortnightly' | 'monthly'
  session_length: 60 | 90 | 120
  preferred_day?: string
  preferred_time?: 'morning' | 'afternoon' | 'evening'
}

// Organisational Programme specific config
export interface OrganisationalProgrammeConfig {
  organisation_name: string
  organisation_size: '<50' | '50-200' | '200-1000' | '1000+'
  stakeholder_name: string
  stakeholder_role: string
  programme_subtype: string
  num_participants: string
  programme_duration: string
  delivery_format: string[]
  budget_range?: string
  industry_sector?: string
}

export type ProgrammeConfig = ExecutiveCoachingConfig | OrganisationalProgrammeConfig

export interface Client {
  id: string
  consultant_id: string
  programme_type: ProgrammeType
  name: string
  email: string
  timezone: string
  start_date: string
  goals: string
  additional_context: string | null
  programme_config: ProgrammeConfig
  status: ClientStatus
  created_at: string
}

export interface WelcomeEmail {
  id: string
  client_id: string
  subject: string
  body: string
  sent: boolean
  sent_at: string | null
  edited: boolean
  generation_version: string
  created_at: string
}

export interface Questionnaire {
  id: string
  client_id: string
  questions: QuestionnaireQuestion[]
  share_link: string | null
  responses: Record<string, unknown> | null
  completed: boolean
  completed_at: string | null
  ai_insights: Record<string, unknown> | null
  generation_version: string
  created_at: string
}

export interface QuestionnaireQuestion {
  question: string
  type: 'text' | 'scale' | 'select' | 'multiselect'
  options?: string[]
  category: string
}

export interface Roadmap {
  id: string
  client_id: string
  milestones: RoadmapMilestone[]
  generation_version: string
  created_at: string
}

export interface RoadmapMilestone {
  week: number
  phase: string
  focus: string
  milestone: string
  date?: string
  completed?: boolean
}

export interface Schedule {
  id: string
  client_id: string
  sessions: ScheduleSession[]
  generation_version: string
  created_at: string
}

export interface ScheduleSession {
  number: number
  date: string
  time: string
  timezone: string
  type: string
  format?: string
  focus: string
  duration_minutes: number
  calendar_event_id?: string
}
