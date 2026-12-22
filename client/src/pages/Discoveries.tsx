import { useEffect, useState } from 'react';
import { api } from '../services/api.ts';
import type { DiscoveryDeck } from '../types.ts';
import { ErrorBox, Spinner } from '../components/ui.tsx';

export default function Discoveries() {
  const [decks, setDecks] = useState<DiscoveryDeck[] | null>(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<'hepsi' | 'synergy' | 'conflict' | 'gizli'>('hepsi');

  useEffect(() => {
    api.discoveries().then((r) => setDecks(r.decks)).catch((e) => setError(e.message));
  }, []);

  if (error) return <ErrorBox message={error} />;
  if (!decks) return <Spinner />;
  const found = decks.reduce((s, d) => s + d.found, 0);
  const total = decks.reduce((s, d) => s + d.total, 0);

  return (
    <div className="stack">
      <div>
        <h1>📖 Keşif Defteri</h1>
        <p className="muted">Kadrolarında uyum ve uyumsuzluk yakaladıkça kurallar burada açılır. Toplam: <b>{found} / {total}</b></p>
        <div className="progress"><span style={{ width: `${total ? (found / total) * 100 : 0}%` }} /></div>
      </div>
      <div className="seg" role="group" aria-label="Filtre">
        {([['hepsi', 'Hepsi'], ['synergy', '✨ Uyumlar'], ['conflict', '💥 Uyumsuzluklar'], ['gizli', '❓ Keşfedilmemiş']] as const).map(([k, l]) => (
          <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l}</button>
        ))}
      </div>
      {decks.map((d) => {
        const items = d.items.filter((i) => filter === 'hepsi' || (filter === 'gizli' ? !i.discovered : i.discovered && i.type === filter));
        return (
          <section key={d.id} className="stack">
            <div className="row between">
              <h2 style={{ margin: 0 }}>{d.emoji} {d.name}</h2>
              <span className="badge accent">{d.found} / {d.total} (%{d.total ? Math.round((d.found / d.total) * 100) : 0})</span>
            </div>
            <div className="progress"><span style={{ width: `${d.total ? (d.found / d.total) * 100 : 0}%` }} /></div>
            <div className="grid auto">
              {items.map((i) =>
                i.discovered ? (
                  <div key={i.id} className="panel flat disc">
                    <span className={`badge ${i.type === 'synergy' ? 'good' : 'bad'}`}>{i.type === 'synergy' ? `✨ Uyum +${i.bonus}` : `💥 Uyumsuzluk −${i.bonus}`}</span>
                    <b>{i.title}</b>
                    <span className="small">{i.members && (i.members[0] === i.members[1] ? `${i.members[0]} (aynı grup)` : i.members.join(' + '))}</span>
                    <span className="muted small">{i.reason}</span>
                  </div>
                ) : (
                  <div key={i.id} className="panel flat disc locked"><span className="q">???</span><span className="small">Keşfetmek için doğru kadroyu kur</span></div>
                ),
              )}
            </div>
            {items.length === 0 && <p className="notice">Bu filtrede gösterilecek kural yok.</p>}
          </section>
        );
      })}
    </div>
  );
}
