import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Search, Bell, Settings, HelpCircle } from 'lucide-react'

const pageTitles = {
  '/dashboard': { title: 'Dashboard', sub: 'AI-powered fundraising overview' },
  '/discovery': { title: 'Donor Discovery', sub: 'Find and analyze corporate donors' },
  '/outreach':  { title: 'Outreach AI', sub: 'Generate personalized emails instantly' },
  '/pipeline':  { title: 'Pipeline CRM', sub: 'Manage your donor pipeline' },
  '/analytics': { title: 'Analytics', sub: 'Donation trends and performance' },
}

export default function Header() {
  const location = useLocation()
  const info = pageTitles[location.pathname] || pageTitles['/dashboard']
  const [search, setSearch] = useState('')

  return (
    <header className="header">
      <div style={{ marginRight: 'auto' }}>
        <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 18 }}>{info.title}</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{info.sub}</div>
      </div>

      <div className="header-search">
        <Search />
        <input
          type="text"
          placeholder="Search donors, NGOs, contacts..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="header-right">
        <button className="header-btn"><HelpCircle size={16} /></button>
        <button className="header-btn">
          <Bell size={16} />
          <span className="notif-dot" />
        </button>
        <button className="header-btn"><Settings size={16} /></button>
        <div className="header-avatar">N</div>
      </div>
    </header>
  )
}
