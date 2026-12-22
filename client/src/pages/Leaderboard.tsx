import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api.ts';
import { ErrorBox, Spinner } from '../components/ui.tsx';

export default function Leaderboard() {
  const [data, setData] = useState<{ players: any[]; rosters: any[] } | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api.leaderboard().then(setData).catch((e) => setError(e.message)); }, []);
  if (error) return <ErrorBox message={error} />;
  if (!data) return <Spinner />;
  return (
    <div className="stack">
      <h1>🏆 Liderlik Tablosu</h1>
      <section className="panel table-wrap">
        <h2>En çok kazananlar</h2>
        {data.players.length === 0 ? <p className="notice">Henüz kayıtlı oyuncu maçı yok.</p> : (
          <table>
            <thead><tr><th>#</th><th>Oyuncu</th><th>Maç</th><th>Galibiyet</th><th>Ort. puan</th><th>En iyi</th></tr></thead>
            <tbody>
              {data.players.map((p, i) => (
                <tr key={p.username}><td>{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}</td><td><b>{p.username}</b></td><td>{p.matches}</td><td>{p.wins}</td><td>{p.avg_score}</td><td>{p.best_score}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <section className="panel table-wrap">
        <h2>En yüksek puanlı kadrolar</h2>
        {data.rosters.length === 0 ? <p className="notice">Henüz maç yok.</p> : (
          <table>
            <thead><tr><th>Puan</th><th>Oyuncu</th><th>Koleksiyon</th><th /></tr></thead>
            <tbody>
              {data.rosters.map((r) => (
                <tr key={`${r.match_id}-${r.player}`}><td><b>{r.score}</b></td><td>{r.player}</td><td>{r.deck_emoji} {r.deck_name}</td><td><Link to={`/sonuc/${r.match_id}`} className="btn small">Aç</Link></td></tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
