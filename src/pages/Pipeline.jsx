import { useState } from 'react'
import { Plus } from 'lucide-react'
import { donors } from '../data/donors'

const COLUMNS = [
  { id: 'new',       label: '🆕 New Lead',          color: 'var(--text-muted)' },
  { id: 'contacted', label: '📧 Contacted',          color: 'var(--accent-bright)' },
  { id: 'meeting',   label: '📅 Meeting Scheduled',  color: 'var(--gold)' },
  { id: 'proposal',  label: '📄 Proposal Sent',      color: 'var(--teal)' },
  { id: 'won',       label: '🏆 Won',                color: 'var(--green)' },
]

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }).format(n)

const initialCards = () => {
  const sample = donors.slice(0, 20)
  const result = { new:[], contacted:[], meeting:[], proposal:[], won:[] }
  const stages = ['new','new','contacted','contacted','contacted','meeting','meeting','proposal','proposal','won']
  sample.forEach((d, i) => {
    const stage = stages[i % stages.length]
    result[stage].push({
      id: d.id,
      company: d.company_name,
      ngo: d.ngo_name,
      amount: d.donation_amount_usd,
      industry: d.industry,
      contact: d.contact_name,
      score: d.credibility_score,
    })
  })
  return result
}

export default function Pipeline() {
  const [cards, setCards] = useState(initialCards)
  const [dragging, setDragging] = useState(null)
  const [dragOver, setDragOver] = useState(null)

  const handleDragStart = (e, card, fromCol) => {
    setDragging({ card, fromCol })
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDrop = (e, toCol) => {
    e.preventDefault()
    if (!dragging || dragging.fromCol === toCol) { setDragging(null); setDragOver(null); return }
    setCards(prev => {
      const from = prev[dragging.fromCol].filter(c => c.id !== dragging.card.id)
      const to = [...prev[toCol], dragging.card]
      return { ...prev, [dragging.fromCol]: from, [toCol]: to }
    })
    setDragging(null)
    setDragOver(null)
  }

  const total = Object.values(cards).flat().reduce((a, c) => a + c.amount, 0)
  const wonTotal = cards.won.reduce((a, c) => a + c.amount, 0)

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Pipeline CRM</h1>
          <p>Drag & drop donors through your fundraising funnel</p>
        </div>
        <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Pipeline Value</div>
            <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: 20, color: 'var(--gold)' }}>{fmt(total)}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Won</div>
            <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: 20, color: 'var(--green)' }}>{fmt(wonTotal)}</div>
          </div>
        </div>
      </div>

      <div className="kanban-board">
        {COLUMNS.map(col => (
          <div
            key={col.id}
            className={`kanban-col ${dragOver === col.id ? 'drag-over' : ''}`}
            onDragOver={e => { e.preventDefault(); setDragOver(col.id) }}
            onDragLeave={() => setDragOver(null)}
            onDrop={e => handleDrop(e, col.id)}
          >
            <div className="kanban-col-header">
              <div className="kanban-col-title" style={{ color: col.color }}>{col.label}</div>
              <div className="kanban-count">{cards[col.id].length}</div>
            </div>

            {cards[col.id].map(card => (
              <div
                key={card.id}
                className="kanban-card"
                draggable
                onDragStart={e => handleDragStart(e, card, col.id)}
              >
                <h4>{card.company}</h4>
                <p>→ {card.ngo}</p>
                <div className="kanban-card-meta">
                  <span className="badge badge-gold" style={{ fontSize: 10 }}>{fmt(card.amount)}</span>
                  <span className="badge badge-gray" style={{ fontSize: 10 }}>{card.industry.split('/')[0].trim()}</span>
                </div>
                <div style={{ marginTop: 8, fontSize: 11, color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
                  <span>{card.contact}</span>
                  <div className={`score-ring ${card.score >= 8 ? 'score-high' : card.score >= 6 ? 'score-mid' : 'score-low'}`} style={{ width: 22, height: 22, fontSize: 10 }}>{card.score}</div>
                </div>
              </div>
            ))}

            <button
              className="btn btn-ghost btn-sm"
              style={{ width: '100%', justifyContent: 'center', marginTop: 4, border: '1px dashed var(--border)', borderRadius: 8 }}
            >
              <Plus size={14} /> Add
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
