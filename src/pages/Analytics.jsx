import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Legend } from 'recharts'
import { donors } from '../data/donors'

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }).format(n)

const top10 = [...donors].sort((a, b) => b.donation_amount_usd - a.donation_amount_usd).slice(0, 10).map(d => ({
  name: d.company_name.split(' ')[0],
  amount: d.donation_amount_usd,
  full: d.company_name,
}))

const yearlyData = [
  { year: '2018', donations: 12, amount: 45000000 },
  { year: '2019', donations: 18, amount: 72000000 },
  { year: '2020', donations: 22, amount: 110000000 },
  { year: '2021', donations: 29, amount: 158000000 },
  { year: '2022', donations: 38, amount: 220000000 },
  { year: '2023', donations: 50, amount: 287000000 },
]

const typeData = (() => {
  const counts = {}
  donors.forEach(d => {
    const t = d.donation_type.split('+')[0].trim()
    counts[t] = (counts[t] || 0) + 1
  })
  const colors = ['#8b5cf6', '#14b8a6', '#f59e0b', '#f43f5e', '#22c55e', '#6366f1']
  return Object.entries(counts).map(([name, value], i) => ({ name, value, color: colors[i % colors.length] }))
})()

const focusData = (() => {
  const sums = {}
  donors.forEach(d => {
    sums[d.ngo_focus_area] = (sums[d.ngo_focus_area] || 0) + d.donation_amount_usd
  })
  return Object.entries(sums).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, amount]) => ({ name, amount }))
})()

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="custom-tooltip">
      <div className="custom-tooltip-label">{label}</div>
      {payload.map((p, i) => (
        <div key={i} className="custom-tooltip-value" style={{ color: p.color }}>
          {p.name}: {typeof p.value === 'number' && p.value > 1000 ? fmt(p.value) : p.value}
        </div>
      ))}
    </div>
  )
}

export default function Analytics() {
  const verifiedCount = donors.filter(d => d.verification_status === 'Verified').length
  const estimatedCount = donors.filter(d => d.verification_status === 'Estimated').length
  const totalAmount = donors.reduce((a, d) => a + d.donation_amount_usd, 0)
  const avgScore = (donors.reduce((a, d) => a + d.credibility_score, 0) / donors.length).toFixed(1)

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Analytics</h1>
          <p>Donation trends, sector insights, and data quality metrics</p>
        </div>
      </div>

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(4,1fr)' }}>
        {[
          { label: 'Total Dataset Value', value: fmt(totalAmount), color: 'gold', emoji: '💰' },
          { label: 'Verified Records', value: `${verifiedCount} / ${donors.length}`, color: 'green', emoji: '✅' },
          { label: 'Estimated Records', value: estimatedCount, color: 'teal', emoji: '~' },
          { label: 'Avg Credibility', value: `${avgScore} / 10`, color: 'purple', emoji: '⭐' },
        ].map(({ label, value, color, emoji }, i) => (
          <div key={i} className={`kpi-card ${color}`}>
            <div className="kpi-icon" style={{ fontSize: 20 }}>{emoji}</div>
            <div className="kpi-label">{label}</div>
            <div className="kpi-value" style={{ fontSize: 22 }}>{value}</div>
          </div>
        ))}
      </div>

      <div className="analytics-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Top 10 Donors by Amount</div>
              <div className="card-subtitle">Single donation value in USD</div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={top10} margin={{ top: 4, right: 4, left: 4, bottom: 0 }} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
              <XAxis type="number" tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => fmt(v)} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} width={70} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="amount" name="Amount" radius={[0, 4, 4, 0]}>
                {top10.map((_, i) => <Cell key={i} fill={`hsl(${270 - i * 18}, 60%, ${60 - i * 3}%)`} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Year-over-Year Growth</div>
              <div className="card-subtitle">Total donation amount tracked (2018–2023)</div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={yearlyData} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
              <defs>
                <linearGradient id="lineGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="year" tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => fmt(v)} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="amount" name="Amount" stroke="#8b5cf6" strokeWidth={3} dot={{ fill: '#8b5cf6', r: 5, strokeWidth: 0 }} activeDot={{ r: 7, fill: '#a78bfa' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Donation Type Breakdown</div>
              <div className="card-subtitle">By number of records</div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={typeData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                {typeData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Legend iconSize={10} formatter={(v) => <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{v}</span>} />
              <Tooltip formatter={(v) => [`${v} records`, 'Count']} contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">NGO Focus Area Rankings</div>
              <div className="card-subtitle">Total donation volume per focus area</div>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
            {focusData.map((item, i) => {
              const pct = Math.round((item.amount / focusData[0].amount) * 100)
              return (
                <div key={i}>
                  <div className="flex-between mb-4">
                    <span className="text-sm" style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{item.name}</span>
                    <span style={{ color: 'var(--gold)', fontWeight: 600, fontSize: 13 }}>{fmt(item.amount)}</span>
                  </div>
                  <div className="progress-bar-outer">
                    <div className="progress-bar-inner" style={{ width: `${pct}%`, background: `hsl(${270 - i * 25}, 65%, 62%)` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Data Quality Table */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">Data Quality Summary</div>
          <div className="card-subtitle">By verification status and country</div>
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Country</th>
                <th>Donors</th>
                <th>Total Donated</th>
                <th>Avg Score</th>
                <th>Verified %</th>
              </tr>
            </thead>
            <tbody>
              {(() => {
                const byCountry = {}
                donors.forEach(d => {
                  if (!byCountry[d.headquarters_country]) byCountry[d.headquarters_country] = []
                  byCountry[d.headquarters_country].push(d)
                })
                return Object.entries(byCountry).sort((a, b) => b[1].length - a[1].length).map(([country, rows]) => {
                  const total = rows.reduce((s, r) => s + r.donation_amount_usd, 0)
                  const avgS = (rows.reduce((s, r) => s + r.credibility_score, 0) / rows.length).toFixed(1)
                  const verPct = Math.round((rows.filter(r => r.verification_status === 'Verified').length / rows.length) * 100)
                  return (
                    <tr key={country}>
                      <td className="td-primary">{country}</td>
                      <td>{rows.length}</td>
                      <td style={{ color: 'var(--gold)', fontWeight: 600 }}>{fmt(total)}</td>
                      <td><div className={`score-ring ${avgS >= 8 ? 'score-high' : avgS >= 6 ? 'score-mid' : 'score-low'}`}>{avgS}</div></td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div className="progress-bar-outer" style={{ flex: 1, margin: 0 }}>
                            <div className="progress-bar-inner" style={{ width: `${verPct}%`, background: verPct > 70 ? 'var(--green)' : verPct > 40 ? 'var(--gold)' : 'var(--rose)' }} />
                          </div>
                          <span className="text-xs" style={{ color: 'var(--text-secondary)', minWidth: 32 }}>{verPct}%</span>
                        </div>
                      </td>
                    </tr>
                  )
                })
              })()}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
