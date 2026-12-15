import { useDocumentTitle } from '../components/useDocumentTitle'
import { EmptyState, PageHeader } from '../components/ui'

/** Spec §6.6 — Coming soon placeholder (Passes never sync in Cloud v1). */
export function PassesPage() {
  useDocumentTitle('Passes')

  return (
    <div className="page stack">
      <PageHeader title="Passes" back={{ to: '/home', label: 'Home' }} />
      <EmptyState icon="pass" title="Passes are on E1">
        Open Pass on your E1 to see boarding passes and tickets. Companion doesn't show them.
      </EmptyState>
    </div>
  )
}
