import { useEffect, useState } from 'react';
import { api } from '../../services/api.ts';
import { ErrorBox, Spinner } from '../../components/ui.tsx';

function Bars({ rows, label, value }: { rows: any[]; label: (r: any) => string; value: (r: any) => number }) {
  const max = Math.max(1, ...rows.map(value));
  if (rows.length === 0) return <p className="notice">Henüz veri yok.</p>;
  return <>{rows.map((r, i) => (
    <div className="hbar" key={i}><span>{label(r)}</span><span className="track"><span style={{ width: `${(value(r) / max) * 100}%` }} /></span><b>{value(r)}</b></div>
  ))}</>;
}

export default function AdminStats() {
  const [s, setS] = useState<any>(null);
  const [error, setError] = useState('');
  useEffect(() => { api.admin.stats().then(setS).catch((e) => setError(e.message)); }, []);
  if (error) return <ErrorBox message={error} />;
  if (!s) return <Spinner />;
  const t = s.totals;
  return (
    <div className="stack">
      <div className="grid cols-3">
        {[['Kullanıcı', t.users], ['Oynanan maç', t.matches], ['Aktif kart', t.cards], ['Toplam kural', t.relations], ['Keşif sayısı', t.discoveries], ['Ort. oyuncu puanı', t.avgScore]].map(([l, n]) => (
          <div key={l as string} className="panel stat"><div className="n">{n as number}</div><span className="muted small">{l}</span></div>
        ))}
      </div>
      <div className="grid cols-2">
        <section className="panel"><h3>Koleksiyona göre maç</h3><Bars rows={s.byDeck} label={(r) => `${r.emoji} ${r.name}`} value={(r) => r.n} /></section>
        <section className="panel"><h3>Mod dağılımı</h3><Bars rows={s.byMode} label={(r) => (r.mode === 'bot' ? '🤖 Botla' : '👥 2 Kişi')} value={(r) => r.n} /></section>
        <section className="panel"><h3>Son 14 gün</h3><Bars rows={s.perDay} label={(r) => r.day} value={(r) => r.n} /></section>
        <section className="panel"><h3>En çok alınan kartlar</h3><Bars rows={s.topCards} label={(r) => `${r.emoji} ${r.name}`} value={(r) => r.n} /></section>
        <section className="panel"><h3>En çok keşfedilen kurallar</h3><Bars rows={s.topRelations} label={(r) => `${r.type === 'synergy' ? '✨' : '💥'} ${r.title}`} value={(r) => r.n} /></section>
      </div>
    </div>
  );
}
