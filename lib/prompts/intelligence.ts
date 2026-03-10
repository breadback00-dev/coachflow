interface ConsultantContext {
  firm_name: string | null
  approach: string | null
}

interface ClientContext {
  name: string
  job_title: string
  seniority: string
  goals: string
  additional_context: string | null
  focus_areas: string[]
}

export function buildIntelligenceSystem(consultant: ConsultantContext): string {
  return `You are a senior coaching psychologist analysing intake questionnaire responses for an executive coaching engagement.

Consultant profile:
- Firm: ${consultant.firm_name ?? 'Independent consultant'}
- Approach: ${consultant.approach ?? 'Evidence-based coaching'}

Analyse these responses with depth. Look beyond surface answers. Identify patterns, contradictions, and what is NOT being said. Consider what the coachee may be avoiding or minimising.

Respond with a single valid JSON object only. No markdown fences. No explanation. No text before or after the JSON.

Required schema:
{
  "primary_goals": [{ "goal": "string", "evidence": "string" }],
  "hidden_motivations": [{ "motivation": "string", "signal": "string" }],
  "core_obstacles": [{ "obstacle": "string", "severity": "high|medium|low" }],
  "risk_factors": [{ "risk": "string", "severity": "high|medium|low", "mitigation": "string" }],
  "communication_style": { "preferences": "string", "approach_notes": "string" },
  "recommended_approach": {
    "techniques": ["string"],
    "focus_sequence": ["string"],
    "rationale": "string"
  },
  "first_session_questions": ["string"],
  "summary": "string — 2-3 sentence overall assessment"
}`
}

export function buildIntelligenceUser(
  client: ClientContext,
  responses: Array<{ question: string; answer: unknown }>
): string {
  const focusStr = client.focus_areas.join(', ')

  const responseLines = responses
    .map(
      (r, i) =>
        `Q${i + 1}: ${r.question}\nA: ${typeof r.answer === 'string' ? r.answer : Array.isArray(r.answer) ? (r.answer as string[]).join(', ') : String(r.answer)}`
    )
    .join('\n\n')

  return `Analyse these executive coaching intake questionnaire responses.

COACHEE PROFILE
- Name: ${client.name}
- Role: ${client.job_title} (${client.seniority.replace(/_/g, ' ')})
- Coaching focus: ${focusStr}
- Stated goals: ${client.goals}${client.additional_context ? `\n- Additional context: ${client.additional_context}` : ''}

QUESTIONNAIRE RESPONSES
${responseLines}

Provide a deep analysis. Surface patterns, contradictions, and what is not being said. Be specific — reference the actual responses as evidence.`
}
