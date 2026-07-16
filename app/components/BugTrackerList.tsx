'use client';

import { useState } from 'react';
import BugReportForm from './BugReportForm';
import type { BugReport } from '@/lib/data';

export default function BugTrackerList({ initialBugs }: { initialBugs: BugReport[] }) {
  const [bugs, setBugs] = useState(initialBugs);

  function handleSubmitted(newBug: { title: string; description: string; system: string }) {
    setBugs([{ id: Date.now(), status: 'aberto', up: 0, down: 0, account: 'Você', ...newBug }, ...bugs]);
  }

  return (
    <div>
      <BugReportForm onSubmitted={handleSubmitted} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {bugs.map((b) => (
          <div key={b.id} style={{ background: 'rgba(255,255,255,.03)', borderRadius: 4, padding: 16, border: '1px solid rgba(232,184,75,.1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
              <div style={{ fontWeight: 700, color: 'var(--bone)' }}>{b.title}</div>
              <span
                className="pill"
                style={
                  b.status === 'aberto'
                    ? { color: '#facc15', borderColor: 'rgba(250,204,21,.3)', background: 'rgba(250,204,21,.1)' }
                    : { color: '#4ade80', borderColor: 'rgba(74,222,128,.3)', background: 'rgba(74,222,128,.1)' }
                }
              >
                {b.status}
              </span>
            </div>
            <p style={{ fontSize: 13, color: 'var(--bone-dim)', margin: '0 0 8px' }}>{b.description}</p>
            <div style={{ display: 'flex', gap: 12, fontSize: 11.5, color: 'var(--bone-dim)' }}>
              <span>{b.system}</span>
              <span>👍 {b.up}</span>
              <span>👎 {b.down}</span>
              {b.account && <span>por {b.account}</span>}
            </div>
          </div>
        ))}
        {bugs.length === 0 && <p style={{ color: 'var(--bone-dim)', fontSize: 13 }}>Nenhum bug reportado ainda.</p>}
      </div>
    </div>
  );
}
