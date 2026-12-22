import { useEffect, useState } from 'react';
import { api } from '../../services/api.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { ErrorBox, Spinner } from '../../components/ui.tsx';

export default function AdminUsers() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  const load = () => api.admin.users().then((r) => setUsers(r.users)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);
  if (!users) return error ? <ErrorBox message={error} /> : <Spinner />;

  async function act(fn: () => Promise<unknown>) {
    setError('');
    try { await fn(); await load(); } catch (e) { setError((e as Error).message); }
  }
  return (
    <section className="panel stack">
      <h2>Kullanıcılar</h2>
      {error && <ErrorBox message={error} />}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Ad</th><th>Rol</th><th>Maç</th><th>Keşif</th><th>Kayıt</th><th /></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td><b>{u.username}</b> {u.id === me?.id && <span className="badge">sen</span>}</td>
                <td><span className={`badge ${u.role === 'admin' ? 'accent' : ''}`}>{u.role === 'admin' ? 'Yönetici' : 'Kullanıcı'}</span></td>
                <td>{u.matchCount}</td><td>{u.discoveryCount}</td>
                <td>{new Date(u.createdAt.replace(' ', 'T') + 'Z').toLocaleDateString('tr-TR')}</td>
                <td className="row">
                  {u.id !== me?.id && (
                    <>
                      <button className="btn small" onClick={() => act(() => api.admin.setRole(u.id, u.role === 'admin' ? 'user' : 'admin'))}>{u.role === 'admin' ? 'Yetkiyi al' : 'Yönetici yap'}</button>
                      <button className="btn small danger" onClick={() => confirm(`${u.username} silinsin mi?`) && act(() => api.admin.deleteUser(u.id))}>Sil</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
