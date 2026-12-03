import type { Person, PersonaId } from '../types'

export const people: Record<PersonaId, Person> = {
  priya: {
    id: 'priya',
    name: 'Priya Nair',
    role: 'Senior Engineer (change author)',
    team: 'Payments',
    initials: 'PN',
    color: 'bg-indigo-500',
  },
  marcus: {
    id: 'marcus',
    name: 'Marcus Chen',
    role: 'Staff Engineer (domain owner)',
    team: 'Billing Platform',
    initials: 'MC',
    color: 'bg-emerald-600',
  },
  sam: {
    id: 'sam',
    name: 'Sam Ortiz',
    role: 'New hire, week 2',
    team: 'Payments',
    initials: 'SO',
    color: 'bg-amber-500',
  },
}

export const personaOrder: PersonaId[] = ['priya', 'marcus', 'sam']

export const ORG = 'Acme Pay'
