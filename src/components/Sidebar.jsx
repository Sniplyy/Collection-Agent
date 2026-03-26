import { useNavigate, useLocation } from 'react-router-dom'
import { LayoutDashboard, Search, Mail, Kanban, BarChart3, Bot, Settings } from 'lucide-react'

const mainNavItems = [
  { icon: LayoutDashboard, label: 'Dashboard',       path: '/dashboard' },
  { icon: Search,          label: 'Donor Discovery', path: '/discovery' },
  { icon: Mail,            label: 'Outreach AI',      path: '/outreach' },
  { icon: Kanban,          label: 'Pipeline CRM',     path: '/pipeline' },
  { icon: BarChart3,       label: 'Analytics',        path: '/analytics' },
]

const automationNavItems = [
  { icon: Bot,      label: 'AI Engine',  path: '/ai-engine' },
  { icon: Settings, label: 'Settings',   path: '/settings' },
]

export default function Sidebar() {
  const navigate = useNavigate()
  const location = useLocation()

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">🎯</div>
        <div className="sidebar-logo-text">
          <h2>FundRaise AI</h2>
          <span>NGO Intelligence</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-label">Main Menu</div>
        {mainNavItems.map(({ icon: Icon, label, path }) => (
          <button
            key={path}
            className={`nav-item ${location.pathname === path ? 'active' : ''}`}
            onClick={() => navigate(path)}
          >
            <Icon />
            {label}
          </button>
        ))}

        <div className="nav-section-label" style={{ marginTop: 8 }}>Automation</div>
        {automationNavItems.map(({ icon: Icon, label, path }) => (
          <button
            key={path}
            className={`nav-item ${location.pathname === path ? 'active' : ''}`}
            onClick={() => navigate(path)}
          >
            <Icon />
            {label}
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-badge">
          <strong>✨ AI Features Active</strong>
          Gemini collect • Claude email • CRM
        </div>
      </div>
    </aside>
  )
}
