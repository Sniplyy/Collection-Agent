import { useState, useEffect } from 'react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'
import { TrendingUp, Users, DollarSign, Target, Zap, Globe } from 'lucide-react'
import { donors } from '../data/donors'

const monthlyData = [
  { month: 'Jan', raised: 420000, target: 600000 },
  { month: 'Feb', raised: 580000, target: 600000 },
  { month: 'Mar', raised: 750000, target: 700000 },
  { month: 'Apr', raised: 620000, target: 700000 },
  { month: 'May', raised: 910000, target: 800000 },
  { month: 'Jun', raised: 1100000, target: 900000 },
  { month: 'Jul', raised: 980000, target: 900000 },
  { month: 'Aug', raised: 1240000, target: 1000000 },
  { month: 'Sep', raised: 1380000, target: 1100000 },
  { month: 'Oct', raised: 1620000, target: 1200000 },
  { month: 'Nov', raised: 1850000, target: 1300000 },
  { month: 'Dec', raised: 2100000, target: 1400000 },
]

const sectorData = [
  { name: 'Technology', value: 32, color: '#8b5cf6' },
  { name: 'Finance', value: 24, color: '#14b8a6' },
  { name: 'Healthcare', value: 16, color: '#f59e0b' },
  { name: 'Retail', value: 14, color: '#f43f5e' },
  { name: 'FMCG', value: 8,  color: '#22c55e' },
  { name: 'Other', value: 6,  color: '#6366f1' },
]

const activities = [
  { emoji: '✅', text: 'Google Grant confirmed — $5M to Khan Academy', meta: '2 hours ago', color: 'var(--green-dim)' },
  { emoji: '📧', text: 'Follow-up email sent to Mastercard CSR team', meta: '5 hours ago', color: 'var(--accent-dim)' },
  { emoji: '🤝', text: 'Meeting scheduled with JPMorgan Chase', meta: 'Yesterday', color: 'var(--gold-dim)' },
  { emoji: '🔍', text: 'AI scan found 12 new prospects in Pharma sector', meta: '2 days ago', color: 'var(--teal-dim)' },
  { emoji: '📄', text: 'Proposal delivered to Unilever sustainability team', meta: '3 days ago', color: 'var(--rose-dim)' },
]

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }).format(n)

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="custom-tooltip">
      <div className="custom-tooltip-label">{label}</div>
      {payload.map((p, i) => (
        <div key={i} className="custom-tooltip-value" style={{ color: p.color }}>
          {p.name}: {fmt(p.value)}
        </div>
      ))}
    </div>
  )
}

export default function Dashboard() {
  const [count, setCount] = useState({ prospects: 0, raised: 0, donors: 0, rate: 0 })

  useEffect(() => {
    const target = { prospects: donors.length, raised: 287500000, donors: 50, rate: 68 }
    const duration = 1200
    const steps = 40
    const interval = duration / steps
    let step = 0
    const timer = setInterval(() => {
      step++
      const p = step / steps
      setCount({
        prospects: Math.round(target.prospects * p),
        raised: Math.round(target.raised * p),
        donors: Math.round(target.donors * p),
        rate: Math.round(target.rate * p),
      })
      if (step >= steps) clearInterval(timer)
    }, interval)
    return () => clearInterval(timer)
  }, [])

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Good Morning 👋 <span className="gradient-text">Let's Raise Funds</span></h1>
          <p>Here's your AI-powered fundraising overview for today</p>
        </div>
        <button className="btn btn-primary"><Zap size={16} /> Run AI Scan</button>
      </div>

      <div className="kpi-grid">
        {[
          { color: 'purple', Icon: Users,       label: 'Total Prospects',    value: count.prospects,                               suffix: '', change: '+12 this week', dir: 'up' },
          { color: 'gold',   Icon: DollarSign,  label: 'Total Raised (DB)',  value: '$' + (count.raised/1e9).toFixed(1) + 'B',    suffix: '', change: '+$42M this month', dir: 'up' },
          { color: 'teal',   Icon: Globe,       label: 'Countries Covered',  value: [...new Set(donors.map(d => d.headquarters_country))].length, suffix:'', change: '+3 vs last year', dir: 'up' },
          { color: 'green',  Icon: TrendingUp,  label: 'Avg Credibility Score',value: (donors.reduce((a,b) => a + b.credibility_score, 0) / donors.length).toFixed(1), suffix: '/10', change: '↑ High quality data', dir: 'up' },
        ].map(({ color, Icon, label, value, suffix, change, dir }, i) => (
          <div key={i} className={`kpi-card ${color}`} style={{ animationDelay: `${i * 0.1}s` }}>
            <div className="kpi-icon"><Icon size={20} /></div>
            <div className="kpi-label">{label}</div>
            <div className="kpi-value">{value}{suffix}</div>
            <div className={`kpi-change ${dir}`}>{dir === 'up' ? '↑' : '↓'} {change}</div>
          </div>
        ))}
      </div>

      <div className="dash-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Fundraising Momentum</div>
              <div className="card-subtitle">Monthly raised vs. target (2024)</div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={monthlyData} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
              <defs>
                <linearGradient id="gradRaised" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#8b5cf6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradTarget" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#f59e0b" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="month" tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `$${v/1e6}M`} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="target" name="Target" stroke="#f59e0b" fill="url(#gradTarget)" strokeWidth={1.5} strokeDasharray="5 3" />
              <Area type="monotone" dataKey="raised" name="Raised"  stroke="#8b5cf6" fill="url(#gradRaised)" strokeWidth={2.5} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Sector Distribution</div>
              <div className="card-subtitle">Donor industry breakdown</div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={sectorData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={3} dataKey="value">
                {sectorData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Legend formatter={(value) => <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{value}</span>} />
              <Tooltip formatter={(v) => [`${v}%`, 'Share']} contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="dash-grid" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
        <div className="card" style={{ gridColumn: '1 / 3' }}>
          <div className="card-header">
            <div className="card-title">🏆 Top Donors by Amount</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {donors.sort((a,b) => b.donation_amount_usd - a.donation_amount_usd).slice(0, 5).map((d, i) => {
              const max = 300000000
              const pct = Math.min((d.donation_amount_usd / max) * 100, 100)
              return (
                <div key={d.id}>
                  <div className="flex-between mb-4">
                    <span className="text-sm" style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
                      {i + 1}. {d.company_name}
                      <span className="text-muted" style={{ fontWeight: 400 }}> → {d.ngo_name}</span>
                    </span>
                    <span className="text-sm" style={{ color: 'var(--gold)', fontWeight: 600 }}>
                      {fmt(d.donation_amount_usd)}
                    </span>
                  </div>
                  <div className="progress-bar-outer">
                    <div className="progress-bar-inner" style={{ width: `${pct}%`, background: `linear-gradient(90deg, hsl(${270 - i * 40}, 70%, 60%), hsl(${310 - i * 40}, 80%, 65%))` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="card">
          <div className="card-header"><div className="card-title">⚡ Recent Activity</div></div>
          <div className="activity-list">
            {activities.map((a, i) => (
              <div key={i} className="activity-item">
                <div className="activity-dot" style={{ background: a.color }}>{a.emoji}</div>
                <div>
                  <div className="activity-text">{a.text}</div>
                  <div className="activity-meta">{a.meta}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
