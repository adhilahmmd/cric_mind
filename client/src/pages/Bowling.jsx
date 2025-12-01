import React, { useEffect, useState } from 'react'
import { api } from '../api.js'

export default function Bowling() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [bowler, setBowler] = useState('')
  const [team, setTeam] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [limit, setLimit] = useState(20)

  async function load(p = 1) {
    setLoading(true)
    try {
      const res = await api.bowling({ bowler, team, page: p, limit })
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
      <h2 style={{ fontSize: 24, marginBottom: 12 }}>Bowling Summary</h2>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <input placeholder="Bowler" value={bowler} onChange={e => setBowler(e.target.value)} />
        <input placeholder="Team" value={team} onChange={e => setTeam(e.target.value)} />
        <button onClick={() => load(1)} disabled={loading}>Search</button>
      </div>
      {loading ? <div>Loading...</div> : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th align="left">Match</th>
              <th align="left">Team</th>
              <th align="left">Bowler</th>
              <th align="right">O</th>
              <th align="right">M</th>
              <th align="right">R</th>
              <th align="right">W</th>
              <th align="right">Econ</th>
              <th align="right">0s</th>
              <th align="right">4s</th>
              <th align="right">6s</th>
            </tr>
          </thead>
          <tbody>
            {items.map((r, idx) => (
              <tr key={idx}>
                <td>{r.match}</td>
                <td>{r.bowlingTeam}</td>
                <td>{r.bowlerName}</td>
                <td align="right">{r.overs}</td>
                <td align="right">{r.maiden}</td>
                <td align="right">{r.runs}</td>
                <td align="right">{r.wickets}</td>
                <td align="right">{r.economy}</td>
                <td align="right">{r["0s"]}</td>
                <td align="right">{r["4s"]}</td>
                <td align="right">{r["6s"]}</td>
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
