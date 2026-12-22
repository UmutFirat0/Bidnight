import { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/api.ts';
import { ErrorBox, Modal, Spinner } from '../../components/ui.tsx';

type DeckRow = Record<string, any>;
type CardRow = { id: number; name: string; emoji: string; imageRef: string | null; group: string; faction: string; active: boolean; s1: number; s2: number };

export default function AdminContent() {
  const [decks, setDecks] = useState<DeckRow[] | null>(null);
  const [deckId, setDeckId] = useState<number | null>(null);
  const [sub, setSub] = useState<'cards' | 'relations'>('cards');
  const [deckForm, setDeckForm] = useState<DeckRow | null>(null);
  const [error, setError] = useState('');

  const loadDecks = useCallback(() => api.admin.decks().then((r) => {
    setDecks(r.decks);
    setDeckId((cur) => cur ?? r.decks[0]?.id ?? null);
  }).catch((e) => setError(e.message)), []);
  useEffect(() => { loadDecks(); }, [loadDecks]);

  if (!decks) return error ? <ErrorBox message={error} /> : <Spinner />;
  const deck = decks.find((d) => d.id === deckId);

  async function removeDeck() {
    if (!deck || !confirm(`"${deck.name}" koleksiyonu ve tüm kartları silinsin mi?`)) return;
    setError('');
    try { await api.admin.deleteDeck(deck.id); setDeckId(null); await loadDecks(); } catch (e) { setError((e as Error).message); }
  }

  return (
    <div className="stack">
      {error && <ErrorBox message={error} />}
      <div className="panel row between">
        <div className="row">
          <label className="field" style={{ minWidth: 260 }}>Koleksiyon
            <select value={deckId ?? ''} onChange={(e) => setDeckId(Number(e.target.value))}>
              {[...new Set(decks.map((d) => d.categoryName))].map((cn) => (
                <optgroup key={cn} label={cn}>
                  {decks.filter((d) => d.categoryName === cn).map((d) => <option key={d.id} value={d.id}>{d.emoji} {d.name} {d.active ? '' : '(pasif)'}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          {deck && <span className="muted small">{deck.cardCount} kart · {deck.relationCount} kural · {deck.matchCount} maç</span>}
        </div>
        <div className="row">
          <button className="btn small" onClick={() => setDeckForm({ id: null, name: '', emoji: '🃏', description: '', imageKind: 'emoji', groupLabel: 'Tür', factionLabel: 'Grup', crit1: 'Ölçüt 1', crit2: 'Ölçüt 2', active: true })}>+ Yeni koleksiyon</button>
          {deck && <button className="btn small" onClick={() => setDeckForm({ ...deck })}>Düzenle</button>}
          {deck && <button className="btn small danger" onClick={removeDeck}>Sil</button>}
        </div>
      </div>

      {deck && (
        <>
          <div className="tabs">
            <button className={sub === 'cards' ? 'on' : ''} onClick={() => setSub('cards')}>Kartlar</button>
            <button className={sub === 'relations' ? 'on' : ''} onClick={() => setSub('relations')}>Uyum / Uyumsuzluk Kuralları</button>
          </div>
          {sub === 'cards' ? <CardsPanel deck={deck} onChange={loadDecks} /> : <RelationsPanel deck={deck} onChange={loadDecks} />}
        </>
      )}
      {deckForm && <DeckModal form={deckForm} onClose={() => setDeckForm(null)} onSaved={async (id) => { setDeckForm(null); await loadDecks(); if (id) setDeckId(id); }} />}
    </div>
  );
}

function DeckModal({ form, onClose, onSaved }: { form: DeckRow; onClose: () => void; onSaved: (id?: number) => void }) {
  const [f, setF] = useState<DeckRow>(form);
  const [cats, setCats] = useState<{ id: number; name: string }[]>([]);
  const [error, setError] = useState('');
  useEffect(() => { api.admin.categories().then((r) => { setCats(r.categories); if (!f.categoryId && r.categories[0]) setF((x) => ({ ...x, categoryId: r.categories[0].id })); }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k: string, v: unknown) => setF((x) => ({ ...x, [k]: v }));
  async function save() {
    setError('');
    try { const r: any = await api.admin.saveDeck(f.id, f); onSaved(r.id); } catch (e) { setError((e as Error).message); }
  }
  return (
    <Modal title={f.id ? 'Koleksiyonu düzenle' : 'Yeni koleksiyon'} onClose={onClose}>
      <div className="stack">
        {!f.id && <label className="field">Kategori<select value={f.categoryId ?? ''} onChange={(e) => set('categoryId', Number(e.target.value))}>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
        <div className="grid cols-2">
          <label className="field">Ad<input type="text" value={f.name} onChange={(e) => set('name', e.target.value)} /></label>
          <label className="field">Emoji<input type="text" value={f.emoji} onChange={(e) => set('emoji', e.target.value)} /></label>
        </div>
        <label className="field">Açıklama<input type="text" value={f.description} onChange={(e) => set('description', e.target.value)} /></label>
        <div className="grid cols-2">
          <label className="field">1. ölçüt adı<input type="text" value={f.crit1} onChange={(e) => set('crit1', e.target.value)} /></label>
          <label className="field">2. ölçüt adı<input type="text" value={f.crit2} onChange={(e) => set('crit2', e.target.value)} /></label>
          <label className="field">Tür etiketi adı<input type="text" value={f.groupLabel} onChange={(e) => set('groupLabel', e.target.value)} /></label>
          <label className="field">Grup etiketi adı<input type="text" value={f.factionLabel} onChange={(e) => set('factionLabel', e.target.value)} /></label>
        </div>
        <label className="field">Resim kaynağı
          <select value={f.imageKind} onChange={(e) => set('imageKind', e.target.value)}>
            <option value="emoji">Emoji</option><option value="ddragon">LoL Data Dragon</option><option value="steam">Steam kapak</option>
          </select>
        </label>
        {f.id && <label className="row"><input type="checkbox" checked={f.active} onChange={(e) => set('active', e.target.checked)} /> Oyunda görünsün (aktif)</label>}
        {error && <ErrorBox message={error} />}
        <button className="btn primary" onClick={save}>Kaydet</button>
      </div>
    </Modal>
  );
}

function CardsPanel({ deck, onChange }: { deck: DeckRow; onChange: () => void }) {
  const [cards, setCards] = useState<CardRow[] | null>(null);
  const [form, setForm] = useState<Partial<CardRow> | null>(null);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const load = useCallback(() => api.admin.cards(deck.id).then((r) => setCards(r.cards as CardRow[])).catch((e) => setError(e.message)), [deck.id]);
  useEffect(() => { setCards(null); load(); }, [load]);
  if (!cards) return <Spinner />;
  const list = cards.filter((c) => c.name.toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr')));

  async function save() {
    if (!form) return;
    setError('');
    try { await api.admin.saveCard(deck.id, form.id ?? null, form); setForm(null); await load(); onChange(); } catch (e) { setError((e as Error).message); }
  }
  async function remove(c: CardRow) {
    if (!confirm(`"${c.name}" silinsin mi?`)) return;
    setError('');
    try { await api.admin.deleteCard(c.id); await load(); onChange(); } catch (e) { setError((e as Error).message); }
  }
  return (
    <section className="panel stack">
      <div className="row between">
        <input type="text" placeholder="Kart ara…" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 260 }} aria-label="Kart ara" />
        <button className="btn primary small" onClick={() => setForm({ name: '', emoji: '🃏', imageRef: '', group: '', faction: '', s1: 50, s2: 50, active: true })}>+ Kart ekle</button>
      </div>
      {error && <ErrorBox message={error} />}
      <div className="table-wrap" style={{ maxHeight: 460, overflowY: 'auto' }}>
        <table>
          <thead><tr><th /><th>Ad</th><th>{deck.groupLabel}</th><th>{deck.factionLabel}</th><th>{deck.crit1}</th><th>{deck.crit2}</th><th /></tr></thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.id} style={{ opacity: c.active ? 1 : 0.5 }}>
                <td>{c.emoji}</td><td><b>{c.name}</b></td><td>{c.group}</td><td>{c.faction}</td><td>{c.s1}</td><td>{c.s2}</td>
                <td className="row"><button className="btn small" onClick={() => setForm(c)}>Düzenle</button><button className="btn small danger" onClick={() => remove(c)}>Sil</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {form && (
        <Modal title={form.id ? 'Kartı düzenle' : 'Yeni kart'} onClose={() => setForm(null)}>
          <div className="stack">
            <div className="grid cols-2">
              <label className="field">Ad<input type="text" value={form.name ?? ''} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
              <label className="field">Emoji<input type="text" value={form.emoji ?? ''} onChange={(e) => setForm({ ...form, emoji: e.target.value })} /></label>
              <label className="field">{deck.groupLabel}<input type="text" value={form.group ?? ''} onChange={(e) => setForm({ ...form, group: e.target.value })} /></label>
              <label className="field">{deck.factionLabel}<input type="text" value={form.faction ?? ''} onChange={(e) => setForm({ ...form, faction: e.target.value })} /></label>
              <label className="field">{deck.crit1} (0-100)<input type="number" min={0} max={100} value={form.s1 ?? 0} onChange={(e) => setForm({ ...form, s1: Number(e.target.value) })} /></label>
              <label className="field">{deck.crit2} (0-100)<input type="number" min={0} max={100} value={form.s2 ?? 0} onChange={(e) => setForm({ ...form, s2: Number(e.target.value) })} /></label>
            </div>
            {deck.imageKind !== 'emoji' && <label className="field">Resim kimliği ({deck.imageKind === 'steam' ? 'Steam appid' : 'Data Dragon adı'})<input type="text" value={form.imageRef ?? ''} onChange={(e) => setForm({ ...form, imageRef: e.target.value })} /></label>}
            {form.id && <label className="row"><input type="checkbox" checked={form.active !== false} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Aktif</label>}
            {error && <ErrorBox message={error} />}
            <button className="btn primary" onClick={save}>Kaydet</button>
          </div>
        </Modal>
      )}
    </section>
  );
}

function RelationsPanel({ deck, onChange }: { deck: DeckRow; onChange: () => void }) {
  const [rels, setRels] = useState<any[] | null>(null);
  const [cards, setCards] = useState<CardRow[]>([]);
  const [form, setForm] = useState<any | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => api.admin.relations(deck.id).then((r) => setRels(r.relations)).catch((e) => setError(e.message)), [deck.id]);
  useEffect(() => { setRels(null); load(); api.admin.cards(deck.id).then((r) => setCards(r.cards as CardRow[])); }, [load, deck.id]);
  if (!rels) return <Spinner />;
  const tags = (key: 'group' | 'faction') => [...new Set(cards.map((c) => c[key]).filter(Boolean))].sort();

  async function save() {
    setError('');
    try { await api.admin.saveRelation(deck.id, form.id ?? null, form); setForm(null); await load(); onChange(); } catch (e) { setError((e as Error).message); }
  }
  async function remove(r: any) {
    if (!confirm(`"${r.title}" kuralı silinsin mi?`)) return;
    try { await api.admin.deleteRelation(r.id); await load(); onChange(); } catch (e) { setError((e as Error).message); }
  }
  const fieldName = (f: string) => (f === 'card' ? 'Kart çifti' : f === 'group' ? deck.groupLabel : deck.factionLabel);
  return (
    <section className="panel stack">
      <div className="row between">
        <span className="muted small">Aynı etiket iki taraftaysa "aynı gruptan kartlar" kuralı olur.</span>
        <button className="btn primary small" onClick={() => setForm({ field: 'faction', type: 'synergy', a: '', b: '', bonus: 3, title: '', reason: '' })}>+ Kural ekle</button>
      </div>
      {error && <ErrorBox message={error} />}
      <div className="table-wrap" style={{ maxHeight: 460, overflowY: 'auto' }}>
        <table>
          <thead><tr><th>Tür</th><th>Kural</th><th>Taraflar</th><th>Puan</th><th /></tr></thead>
          <tbody>
            {rels.map((r) => (
              <tr key={r.id}>
                <td><span className={`badge ${r.type === 'synergy' ? 'good' : 'bad'}`}>{r.type === 'synergy' ? '✨ Uyum' : '💥 Uyumsuz'}</span></td>
                <td><b>{r.title}</b><div className="small muted">{fieldName(r.field)}</div></td>
                <td>{r.aLabel === r.bLabel ? `${r.aLabel} (aynı grup)` : `${r.aLabel} + ${r.bLabel}`}</td>
                <td>{r.type === 'synergy' ? '+' : '−'}{r.bonus}</td>
                <td className="row"><button className="btn small" onClick={() => setForm(r)}>Düzenle</button><button className="btn small danger" onClick={() => remove(r)}>Sil</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {form && (
        <Modal title={form.id ? 'Kuralı düzenle' : 'Yeni kural'} onClose={() => setForm(null)}>
          <div className="stack">
            <div className="grid cols-2">
              <label className="field">Kural türü<select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="synergy">✨ Uyum (artı puan)</option><option value="conflict">💥 Uyumsuzluk (eksi puan)</option></select></label>
              <label className="field">Neye göre?<select value={form.field} onChange={(e) => setForm({ ...form, field: e.target.value, a: '', b: '' })}><option value="faction">{deck.factionLabel}</option><option value="group">{deck.groupLabel}</option><option value="card">Kart çifti</option></select></label>
            </div>
            {form.field === 'card' ? (
              <div className="grid cols-2">
                {(['a', 'b'] as const).map((k) => (
                  <label key={k} className="field">{k === 'a' ? '1. kart' : '2. kart'}
                    <select value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })}>
                      <option value="">Seç…</option>{cards.map((c) => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
                    </select>
                  </label>
                ))}
              </div>
            ) : (
              <div className="grid cols-2">
                {(['a', 'b'] as const).map((k) => (
                  <label key={k} className="field">{k === 'a' ? '1. taraf' : '2. taraf'}
                    <input type="text" list={`tags-${k}`} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
                    <datalist id={`tags-${k}`}>{tags(form.field).map((t) => <option key={t} value={t} />)}</datalist>
                  </label>
                ))}
              </div>
            )}
            <div className="grid cols-2">
              <label className="field">Başlık<input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
              <label className="field">Puan (1-20)<input type="number" min={1} max={20} value={form.bonus} onChange={(e) => setForm({ ...form, bonus: Number(e.target.value) })} /></label>
            </div>
            <label className="field">Açıklama (Keşif Defteri'nde görünür)<input type="text" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></label>
            {error && <ErrorBox message={error} />}
            <button className="btn primary" onClick={save}>Kaydet</button>
          </div>
        </Modal>
      )}
    </section>
  );
}
