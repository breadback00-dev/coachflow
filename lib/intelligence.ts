import type { SupabaseClient } from '@supabase/supabase-js'
import { callClaude, parseClaudeJson } from '@/lib/claude'
import { buildIntelligenceSystem, buildIntelligenceUser } from '@/lib/prompts/intelligence'

export async function generateAndSaveIntelligence(
  clientId: string,
  supabase: SupabaseClient
): Promise<{ success: boolean; error?: string }> {
  const { data: client } = await supabase
    .from('clients')
    .select('*')
    .eq('id', clientId)
    .single()

  if (!client) return { success: false, error: 'Client not found' }

  const { data: questionnaire } = await supabase
    .from('questionnaires')
    .select('*')
    .eq('client_id', clientId)
    .single()

  if (!questionnaire?.responses) {
    return { success: false, error: 'No questionnaire responses found' }
  }

  const { data: consultant } = await supabase
    .from('consultants')
    .select('firm_name, approach')
    .eq('id', client.consultant_id)
    .single()

  const cfg = client.programme_config as Record<string, unknown>

  const systemPrompt = buildIntelligenceSystem(
    consultant ?? { firm_name: null, approach: null }
  )
  const userPrompt = buildIntelligenceUser(
    {
      name: client.name,
      job_title: String(cfg.job_title ?? ''),
      seniority: String(cfg.seniority ?? 'senior_leadership'),
      goals: client.goals,
      additional_context: client.additional_context,
      focus_areas: (cfg.focus_areas as string[]) ?? [],
    },
    questionnaire.responses as Array<{ question: string; answer: unknown }>
  )

  const rawResponse = await callClaude(systemPrompt, userPrompt, 4096)
  const insights = parseClaudeJson(rawResponse)

  await supabase
    .from('questionnaires')
    .update({ ai_insights: insights })
    .eq('id', questionnaire.id)

  return { success: true }
}
