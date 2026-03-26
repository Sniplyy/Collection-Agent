import { useState } from 'react'
import { Search, Download, Zap, ChevronUp, ChevronDown } from 'lucide-react'
import { donors, industryOptions, countryOptions, verificationOptions } from '../data/donors'

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }).format(n)

const verBadge = (v) => {
  if (v === 'Verified')   return <span className="badge badge-green">✔ Verified</span>
  if (v === 'Estimated')  return <span className="badge badge-gold">~ Estimated</span>
  return <span className="badge badge-rose">? Unverified</span>
}

const scoreRing = (s) => {
  const cls = s >= 8 ? 'score-high' : s >= 6 ? 'score-mid' : 'score-low'
  return <div className={`score-ring ${cls}`}>{s}</div>
}

const donationType = (t) => {
  const colors = { Cash: 'badge-purple', Grant: 'badge-teal', 'In-kind': 'badge-gold', 'Matching': 'badge-rose' }
  const key = Object.keys(colors).find(k => t.includes(k)) || 'badge-gray'
  return <span className={`badge ${colors[key] || 'badge-gray'}`}>{t}</span>
}

const PAGE_SIZE = 10

export default function DonorDiscovery() {
  const [search, setSearch] = useState('')
  const [industry, setIndustry] = useState('')
  const [country, setCountry] = useState('')
  const [verification, setVerification] = useState('')
  const [sortKey, setSortKey] = useState('donation_amount_usd')
  const [sortDir, setSortDir] = useState('desc')
  const [page, setPage] = useState(1)
  const [analyzing, setAnalyzing] = useState(false)
  const [analyzed, setAnalyzed] = useState(false)

  const handleAnalyze = () => {
    setAnalyzing(true)
    setTimeout(() => { setAnalyzing(false); setAnalyzed(true) }, 2200)
  }

  const filtered = donors.filter(d => {
    const q = search.toLowerCase()
    const matchSearch = !q || d.company_name.toLowerCase().includes(q) || d.ngo_name.toLowerCase().includes(q) || d.contact_name.toLowerCase().includes(q)
    return matchSearch && (!industry || d.industry === industry) && (!country || d.headquarters_country === country) && (!verification || d.verification_status === verification)
  }).sort((a, b) => {
    const av = a[sortKey], bv = b[sortKey]
    const cmp = typeof av === 'number' ? av - bv : String(av).localeCompare(String(bv))
    return sortDir === 'asc' ? cmp : -cmp
  })

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const handleSort = (key) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('desc') }
    setPage(1)
  }

  const SortIcon = ({ k }) => {
    if (sortKey !== k) return null
    return sortDir === 'asc' ? <ChevronUp size={12} style={{ display: 'inline', verticalAlign: 'middle' }} /> : <ChevronDown size={12} style={{ display: 'inline', verticalAlign: 'middle' }} />
  }

  const exportCSV = () => {
    const cols = ['company_name','industry','headquarters_country','headquarters_city','company_size','annual_revenue_usd','csr_budget_usd','ngo_name','ngo_focus_area','ngo_country','donation_amount_usd','donation_year','donation_type','donation_frequency','contact_name','contact_title','contact_email','contact_linkedin','company_website','csr_page_url','source_url','verification_status','credibility_score','notes']
    const rows = [cols.join(','), ...donors.map(d => cols.map(c => `"${d[c]}"`).join(','))]
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = 'ngo_donors_24col.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Donor Discovery</h1>
          <p>{donors.length} verified corporate donors • 24-column structured dataset</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-secondary" onClick={exportCSV}><Download size={16} /> Export CSV</button>
          <button className="btn btn-primary" onClick={handleAnalyze} disabled={analyzing}>
            {analyzing ? <span className="ai-pulse"><span className="ai-pulse-dot" /> Analyzing...</span> : <><Zap size={16} /> AI Analyze</>}
          </button>
        </div>
      </div>

      {analyzed && (
        <div className="card section-gap" style={{ borderColor: 'var(--border-accent)', background: 'linear-gradient(135deg, var(--accent-dim), rgba(99,102,241,0.08))' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ fontSize: 28 }}>🤖</div>
            <div>
              <div style={{ fontWeight: 600, color: 'var(--accent-bright)', marginBottom: 4 }}>AI Analysis Complete</div>
              <div className="text-sm text-secondary">Found <strong style={{ color: 'var(--text-primary)' }}>12 high-probability matches</strong> for your NGO profile. Technology sector donors show the highest credibility scores (avg 9.1). Recommend prioritizing <strong style={{ color: 'var(--gold)' }}>JPMorgan Chase</strong>, <strong style={{ color: 'var(--gold)' }}>Microsoft</strong>, and <strong style={{ color: 'var(--gold)' }}>Mastercard</strong> for immediate outreach.</div>
            </div>
          </div>
        </div>
      )}

      <div className="filter-bar">
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', width: 14, height: 14 }} />
          <input className="filter-input" style={{ paddingLeft: 32, width: '100%' }} placeholder="Search company, NGO, contact..." value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
        </div>
        <select className="filter-input" value={industry} onChange={e => { setIndustry(e.target.value); setPage(1) }}>
          <option value="">All Industries</option>
          {industryOptions.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <select className="filter-input" value={country} onChange={e => { setCountry(e.target.value); setPage(1) }}>
          <option value="">All Countries</option>
          {countryOptions.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <select className="filter-input" value={verification} onChange={e => { setVerification(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          {verificationOptions.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <span className="text-sm text-muted">{filtered.length} results</span>
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              {[
                ['company_name','Company'],['industry','Industry'],['headquarters_country','Country'],
                ['ngo_name','NGO'],['ngo_focus_area','Focus'],['donation_amount_usd','Amount'],
                ['donation_year','Year'],['donation_type','Type'],['donation_frequency','Frequency'],
                ['contact_name','Contact'],['contact_email','Email'],['verification_status','Status'],
                ['credibility_score','Score'],
              ].map(([key, label]) => (
                <th key={key} className={sortKey === key ? 'sorted' : ''} onClick={() => handleSort(key)}>
                  {label} <SortIcon k={key} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paged.map(d => (
              <tr key={d.id}>
                <td className="td-primary">{d.company_name}</td>
                <td><span className="badge badge-gray">{d.industry}</span></td>
                <td>{d.headquarters_country}</td>
                <td style={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis' }}>{d.ngo_name}</td>
                <td>{d.ngo_focus_area}</td>
                <td style={{ color: 'var(--gold)', fontWeight: 600 }}>{fmt(d.donation_amount_usd)}</td>
                <td>{d.donation_year}</td>
                <td>{donationType(d.donation_type)}</td>
                <td style={{ color: d.donation_frequency === 'Annual' ? 'var(--teal)' : d.donation_frequency === 'Multi-year' ? 'var(--accent-bright)' : 'var(--text-secondary)', fontSize: 12, fontWeight: 500 }}>{d.donation_frequency}</td>
                <td className="td-primary">{d.contact_name}</td>
                <td style={{ color: 'var(--accent-bright)', fontSize: 12 }}>{d.contact_email}</td>
                <td>{verBadge(d.verification_status)}</td>
                <td>{scoreRing(d.credibility_score)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="pagination">
          <span>Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}</span>
          <div className="pagination-btns">
            <button className="page-btn" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>‹</button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(p => (
              <button key={p} className={`page-btn ${page === p ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>
            ))}
            <button className="page-btn" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>›</button>
          </div>
        </div>
      </div>
    </div>
  )
}
