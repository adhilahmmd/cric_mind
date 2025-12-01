import React, { useEffect, useState } from 'react'
import { api } from '../api.js'

export default function Matches() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [q, setQ] = useState('')
  const [team, setTeam] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [limit, setLimit] = useState(20)

  async function load(p = 1) {
    setLoading(true)
    try {
      const res = await api.matches({ q, team, page: p, limit })
      setItems(res.items)
      setPage(res.page)
      setTotal(res.total)
      setLimit(res.limit)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load(1) }, [])

  const pages = Math.max(1, Math.ceil(total / limit))

  return (
    <div>
      <h2 style={{ fontSize: 24, marginBottom: 12 }}>Matches</h2>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <input placeholder="Search (team/winner/ground)" value={q} onChange={e => setQ(e.target.value)} />
        <input placeholder="Team filter" value={team} onChange={e => setTeam(e.target.value)} />
        <button onClick={() => load(1)} disabled={loading}>Search</button>
      </div>
      {loading ? <div>Loading...</div> : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th align="left">Date</th>
              <th align="left">Team 1</th>
              <th align="left">Team 2</th>
              <th align="left">Winner</th>
              <th align="left">Margin</th>
              <th align="left">Ground</th>
            </tr>
          </thead>
          <tbody>
            {items.map((m, idx) => (
              <tr key={idx}>
                <td>{m.matchDate}</td>
                <td>{m.team1}</td>
                <td>{m.team2}</td>
                <td>{m.winner}</td>
                <td>{m.margin}</td>
                <td>{m.ground}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
        <button onClick={() => load(Math.max(1, page - 1))} disabled={page <= 1 || loading}>Prev</button>
        <span>Page {page} / {pages}</span>
        <button onClick={() => load(Math.min(pages, page + 1))} disabled={page >= pages || loading}>Next</button>
      </div>
    </div>
  )
}
