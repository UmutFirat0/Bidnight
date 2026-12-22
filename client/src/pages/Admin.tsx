import { useState } from 'react';
import AdminStats from './admin/AdminStats.tsx';
import AdminContent from './admin/AdminContent.tsx';
import AdminRules from './admin/AdminRules.tsx';
import AdminUsers from './admin/AdminUsers.tsx';

const TABS = [['stats', '📊 Özet'], ['content', '🗂️ İçerik'], ['rules', '⚖️ Puan Kuralları'], ['users', '👥 Kullanıcılar']] as const;

export default function Admin() {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('stats');
  return (
    <div className="stack">
      <h1>🛡️ Yönetim Paneli</h1>
      <div className="tabs" role="tablist">
        {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {tab === 'stats' && <AdminStats />}
      {tab === 'content' && <AdminContent />}
      {tab === 'rules' && <AdminRules />}
      {tab === 'users' && <AdminUsers />}
    </div>
  );
}
