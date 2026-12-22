import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api.ts';
import type { MatchSummary } from '../types.ts';
import { ErrorBox, Spinner } from '../components/ui.tsx';

export default function History() {
  const [rows, setRows] = useState<MatchSummary[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api.myMatches().then((r) => setRows(r.matches)).catch((e) => setError(e.message)); }, []);
  if (error) return <ErrorBox message={error} />;
  if (!rows) return <Spinner />;
  const wins = rows.filter((m) => m.winnerSeat === 1).length;
  return (
    <div className="stack">
      <h1>Geçmişim</h1>
      <p className="muted">{rows.length} maç · {wins} galibiyet</p>
      {rows.length === 0 ? <p className="notice">Henüz maç oynamadın. <Link to="/oyun/kur">İlk maçını kur!</Link></p> : (
        <div className="panel table-wrap">
          <table>
            <thead><tr><th>Tarih</th><th>Koleksiyon</th><th>Mod</th><th>Sonuç</th><th /></tr></thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.id}>
                  <td>{new Date(m.createdAt.replace(' ', 'T') + 'Z').toLocaleString('tr-TR')}</td>
                  <td>{m.deckEmoji} {m.deckName}</td>
                  <td>{m.mode === 'bot' ? '🤖 Bot' : '👥 2 Kişi'}</td>
                  <td>{m.name1} <b>{m.score1}</b> – <b>{m.score2}</b> {m.name2} {m.winnerSeat === 1 ? <span className="badge good">Galibiyet</span> : m.winnerSeat === 2 ? <span className="badge bad">Mağlubiyet</span> : <span className="badge">Beraberlik</span>}</td>
                  <td><Link to={`/sonuc/${m.id}`} className="btn small">Detay</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
