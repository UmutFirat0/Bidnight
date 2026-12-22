import { useEffect, useState } from 'react';
import { api } from '../../services/api.ts';
import { ErrorBox, Spinner } from '../../components/ui.tsx';

export default function AdminRules() {
  const [rules, setRules] = useState<{ key: string; value: number; label: string }[] | null>(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  useEffect(() => { api.admin.rules().then((r) => setRules(r.rules)).catch((e) => setError(e.message)); }, []);
  if (!rules) return error ? <ErrorBox message={error} /> : <Spinner />;

  async function save(key: string, value: number) {
    setError(''); setSaved('');
    try { await api.admin.saveRule(key, value); setSaved(`"${key}" kaydedildi. Yeni maçlar bu katsayıyla puanlanır.`); }
    catch (e) { setError((e as Error).message); }
  }
  return (
    <section className="panel stack">
      <h2>Puan katsayıları</h2>
      <p className="muted">Bu değerler veritabanında tutulur; değiştirince yeni maçların puanlaması anında etkilenir.</p>
      {error && <ErrorBox message={error} />}
      {saved && <p className="badge good">{saved}</p>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Kural</th><th>Açıklama</th><th>Değer</th></tr></thead>
          <tbody>
            {rules.map((r, i) => (
              <tr key={r.key}>
                <td><code>{r.key}</code></td><td>{r.label}</td>
                <td style={{ width: 130 }}>
                  <input type="number" step="0.1" min={0} max={100} value={r.value}
                    onChange={(e) => setRules(rules.map((x, j) => (j === i ? { ...x, value: Number(e.target.value) } : x)))}
                    onBlur={(e) => save(r.key, Number(e.target.value))} aria-label={r.label} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
