import { Routes, Route, Navigate } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import Dashboard from './pages/Dashboard'
import DonorDiscovery from './pages/DonorDiscovery'
import OutreachGenerator from './pages/OutreachGenerator'
import Pipeline from './pages/Pipeline'
import Analytics from './pages/Analytics'
import AIEngine from './pages/AIEngine'
import Settings from './pages/Settings'

export default function App() {
  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <Header />
        <div className="page-body">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/discovery" element={<DonorDiscovery />} />
            <Route path="/outreach" element={<OutreachGenerator />} />
            <Route path="/pipeline" element={<Pipeline />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/ai-engine" element={<AIEngine />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </div>
      </div>
    </div>
  )
}
