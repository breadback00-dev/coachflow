// Deterministic session date generator.
// All date arithmetic happens here — Claude never touches dates.

const DAY_OF_WEEK: Record<string, number> = {
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
}

const SESSION_TIME: Record<string, string> = {
  morning: '09:00',
  afternoon: '14:00',
  evening: '18:00',
}

export interface GeneratedSession {
  number: number
  date: string        // YYYY-MM-DD
  time: string        // HH:MM
  timezone: string
  duration_minutes: number
}

export function generateSessionDates(
  startDate: string,
  frequency: 'weekly' | 'fortnightly' | 'monthly',
  numSessions: number,
  preferredDay?: string,
  preferredTime: string = 'morning',
  timezone: string = 'Europe/London',
  durationMinutes: number = 60
): GeneratedSession[] {
  // Parse start date as noon UTC to avoid timezone edge cases
  const current = new Date(`${startDate}T12:00:00Z`)

  // Advance to preferred day of week if specified
  if (preferredDay) {
    const target = DAY_OF_WEEK[preferredDay.toLowerCase()]
    if (target !== undefined) {
      const current_dow = current.getUTCDay()
      const daysAhead = (target - current_dow + 7) % 7
      current.setUTCDate(current.getUTCDate() + daysAhead)
    }
  }

  const time = SESSION_TIME[preferredTime] ?? '09:00'
  const sessions: GeneratedSession[] = []

  for (let i = 0; i < numSessions; i++) {
    sessions.push({
      number: i + 1,
      date: current.toISOString().split('T')[0],
      time,
      timezone,
      duration_minutes: durationMinutes,
    })

    // Advance to next session date
    if (frequency === 'weekly') {
      current.setUTCDate(current.getUTCDate() + 7)
    } else if (frequency === 'fortnightly') {
      current.setUTCDate(current.getUTCDate() + 14)
    } else {
      // monthly — same day next month
      current.setUTCMonth(current.getUTCMonth() + 1)
    }
  }

  return sessions
}

export function parseProgrammeDuration(duration: string): number {
  switch (duration) {
    case '6_sessions':  return 6
    case '8_sessions':  return 8
    case '12_sessions': return 12
    default:            return 6
  }
}
