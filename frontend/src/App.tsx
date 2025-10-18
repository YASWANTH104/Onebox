import React, { useState } from 'react'

export default function App() {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<any[]>([]);
  async function search() {
    const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
    const j = await res.json();
    setResults(j);
  }
  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', padding: 20 }}>
      <h1>Onebox - Minimal UI</h1>
      <div>
        <input value={q} onChange={e=>setQ(e.target.value)} placeholder="search..." />
        <button onClick={search}>Search</button>
      </div>
      <ul>
        {results.map(r=>(
          <li key={r.id}><strong>{r.subject}</strong> — {r.from} <div style={{whiteSpace:'pre-wrap'}}>{String(r.body).slice(0,300)}</div></li>
        ))}
      </ul>
      <p>Note: This UI proxies to backend via dev server proxy (see frontend README).</p>
    </div>
  )
}
