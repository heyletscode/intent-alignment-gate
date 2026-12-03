import { Navigate, Route, Routes } from 'react-router-dom'
import { PrShell } from './components/pr/PrShell'
import { PullsPage } from './pages/PullsPage'
import { PrPage } from './pages/PrPage'
import { DeckPage } from './pages/DeckPage'
import { SystemPage } from './pages/SystemPage'

export default function App() {
  return (
    <Routes>
      <Route path="/deck/:n?" element={<DeckPage />} />
      <Route element={<PrShell />}>
        <Route path="/system" element={<SystemPage />} />
        <Route path="/pulls" element={<PullsPage />} />
        <Route path="/pulls/:number/:tab?" element={<PrPage />} />
        <Route path="*" element={<Navigate to="/pulls" replace />} />
      </Route>
    </Routes>
  )
}
