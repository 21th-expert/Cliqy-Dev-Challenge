'use client'

import { useState } from 'react'
import type { QueueItem, MessageStatus, MessageCategory, ClassifyResponse } from '@/types'

// ────────────────────────────────────────────────────────────
// Dane przykładowe — pozwalają zobaczyć jak wygląda gotowy UI
// zanim zaimplementujesz endpoint /api/classify.
// Możesz je zastąpić lub rozszerzyć według potrzeb.
// ────────────────────────────────────────────────────────────
const SEED_ITEMS: QueueItem[] = [
  {
    id: '1',
    message: 'Dzień dobry, chciałbym zamówić 50 sztuk produktu X. Czy możliwy jest rabat przy takiej ilości?',
    company: 'Sklep meblowy Premium',
    category: 'zamówienie',
    priority: 'high',
    draft_reply:
      'Dzień dobry! Dziękujemy za zainteresowanie naszą ofertą. Przy zamówieniu 50 sztuk produktu X przysługuje rabat 15%. Czy mogę poprosić o dane do wyceny?',
    confidence: 0.94,
    status: 'pending',
    created_at: new Date().toISOString(),
  },
  {
    id: '2',
    message: 'Kiedy przyjedzie moja paczka? Zamówiłam tydzień temu i nic.',
    company: 'Sklep meblowy Premium',
    category: 'reklamacja',
    priority: 'high',
    draft_reply:
      'Przepraszamy za niedogodności. Proszę o numer zamówienia — sprawdzimy status wysyłki i wrócimy do Pani w ciągu 2 godzin.',
    confidence: 0.91,
    status: 'pending',
    created_at: new Date(Date.now() - 120_000).toISOString(),
  },
  {
    id: '3',
    message: 'Jakie są godziny otwarcia w weekend?',
    company: 'Sklep meblowy Premium',
    category: 'pytanie',
    priority: 'low',
    draft_reply: 'Jesteśmy otwarci w soboty w godz. 10:00–18:00. W niedziele sklep jest nieczynny.',
    confidence: 0.98,
    status: 'pending',
    created_at: new Date(Date.now() - 300_000).toISOString(),
  },
]

// ────────────────────────────────────────────────────────────
// Kolory etykiet — możesz dostosować
// ────────────────────────────────────────────────────────────
const CATEGORY_STYLES: Record<MessageCategory, string> = {
  zamówienie: 'bg-emerald-900/40 text-emerald-400 border border-emerald-700/40',
  pytanie: 'bg-blue-900/40 text-blue-400 border border-blue-700/40',
  reklamacja: 'bg-red-900/40 text-red-400 border border-red-700/40',
  spam: 'bg-zinc-800 text-zinc-500 border border-zinc-700',
}

const PRIORITY_DOT: Record<string, string> = {
  high: 'bg-red-400',
  medium: 'bg-amber-400',
  low: 'bg-zinc-500',
}

// ────────────────────────────────────────────────────────────
// QueuePage — główny komponent
//
// TODO (krok 2): Zaimplementuj kolejkę weryfikacji.
//
// Minimalne wymagania:
//   ✅ Lista wiadomości z oryginałem + draft AI
//   ✅ Przyciski: Zatwierdź / Edytuj / Odrzuć
//   ✅ Zmiana statusu (pending → approved / rejected)
//   ✅ Filtrowanie po kategorii
//
// SEED_ITEMS powyżej pokazują oczekiwaną strukturę danych.
// Możesz też podłączyć formularz który wywołuje POST /api/classify
// i dodaje wynik do kolejki — to dobry punkt na własną funkcję (krok 3).
// ────────────────────────────────────────────────────────────

export default function QueuePage() {
  const [items, setItems] = useState<QueueItem[]>(SEED_ITEMS)
  const [filter, setFilter] = useState<MessageCategory | 'all'>('all')
  const [editing, setEditing] = useState<Record<string, string>>({})
  const [formOpen, setFormOpen] = useState(false)
  const [formMessage, setFormMessage] = useState('')
  const [formCompany, setFormCompany] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')

  async function handleSubmitNew(e: React.FormEvent) {
    e.preventDefault()
    setFormError('')
    setSubmitting(true)
    try {
      const res = await fetch('/api/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: formMessage, company: formCompany }),
      })
      if (!res.ok) {
        const err = await res.json() as { error: string }
        throw new Error(err.error)
      }
      const data = await res.json() as ClassifyResponse
      const newItem: QueueItem = {
        ...data,
        id: crypto.randomUUID(),
        message: formMessage,
        company: formCompany,
        status: 'pending',
        created_at: new Date().toISOString(),
      }
      setItems((prev) => [newItem, ...prev])
      setFormMessage('')
      setFormCompany('')
      setFormOpen(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Błąd klasyfikacji')
    } finally {
      setSubmitting(false)
    }
  }

  function handleAction(id: string, action: MessageStatus) {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, status: action } : i)))
    setEditing((prev) => { const next = { ...prev }; delete next[id]; return next })
  }

  function handleEditReply(id: string, newReply: string) {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, draft_reply: newReply } : i)))
  }

  function toggleEdit(id: string, currentReply: string) {
    setEditing((prev) =>
      id in prev ? (({ [id]: _, ...rest }) => rest)(prev) : { ...prev, [id]: currentReply }
    )
  }

  const visible = filter === 'all' ? items : items.filter((i) => i.category === filter)
  const pending = items.filter((i) => i.status === 'pending').length
  const approved = items.filter((i) => i.status === 'approved').length
  const rejected = items.filter((i) => i.status === 'rejected').length

  return (
    <main className="min-h-screen p-8 max-w-4xl mx-auto">
      {/* ── Header ─────────────────────────── */}
      <div className="mb-6">
        <p className="text-xs uppercase tracking-widest text-zinc-500 mb-1">Cliqy Studio</p>
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-zinc-100">Panel weryfikacji</h1>
          <button
            onClick={() => { setFormOpen((v) => !v); setFormError('') }}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-800 text-zinc-300 border border-zinc-700 hover:bg-zinc-700 transition-colors"
          >
            {formOpen ? '✕ Anuluj' : '＋ Nowa wiadomość'}
          </button>
        </div>
        <div className="flex gap-4 mt-2 text-xs text-zinc-500">
          <span>{pending} oczekujących</span>
          <span className="text-emerald-500">{approved} zatwierdzonych</span>
          <span className="text-red-500">{rejected} odrzuconych</span>
        </div>
      </div>

      {/* ── Formularz nowej wiadomości ──────── */}
      {formOpen && (
        <form
          onSubmit={handleSubmitNew}
          className="mb-6 p-4 rounded-xl border border-zinc-700 bg-zinc-900/60 flex flex-col gap-3"
        >
          <input
            required
            placeholder="Firma (np. Sklep meblowy Premium)"
            value={formCompany}
            onChange={(e) => setFormCompany(e.target.value)}
            className="w-full text-sm bg-zinc-800 text-zinc-200 rounded-lg px-3 py-2 outline-none border border-zinc-700 focus:border-zinc-500 placeholder:text-zinc-600"
          />
          <textarea
            required
            placeholder="Wiadomość od klienta…"
            rows={3}
            value={formMessage}
            onChange={(e) => setFormMessage(e.target.value)}
            className="w-full text-sm bg-zinc-800 text-zinc-200 rounded-lg px-3 py-2 outline-none border border-zinc-700 focus:border-zinc-500 placeholder:text-zinc-600 resize-none"
          />
          {formError && <p className="text-xs text-red-400">{formError}</p>}
          <button
            type="submit"
            disabled={submitting}
            className="self-end px-4 py-1.5 rounded-lg text-xs font-medium bg-white text-black hover:bg-zinc-200 transition-colors disabled:opacity-50"
          >
            {submitting ? 'Klasyfikuję…' : '🤖 Klasyfikuj i dodaj'}
          </button>
        </form>
      )}

      {/* ── Filtr kategorii ────────────────── */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {(['all', 'zamówienie', 'pytanie', 'reklamacja', 'spam'] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              filter === cat
                ? 'bg-white text-black'
                : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
            }`}
          >
            {cat === 'all' ? 'Wszystkie' : cat}
          </button>
        ))}
      </div>

      {/* ── Lista elementów ────────────────── */}
      <div className="flex flex-col gap-4">
        {visible.length === 0 && (
          <p className="text-zinc-500 text-sm py-12 text-center">Brak elementów w tej kategorii.</p>
        )}

        {visible.map((item) => (
          <article
            key={item.id}
            className={`rounded-xl border p-5 transition-opacity ${
              item.status !== 'pending' ? 'opacity-50' : ''
            }`}
            style={{ background: 'var(--card)', borderColor: 'var(--border)' }}
          >
            {/* Nagłówek karty */}
            <div className="flex items-start justify-between gap-4 mb-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${CATEGORY_STYLES[item.category]}`}>
                  {item.category}
                </span>
                <span className="flex items-center gap-1 text-xs text-zinc-500">
                  <span className={`w-1.5 h-1.5 rounded-full ${PRIORITY_DOT[item.priority]}`} />
                  {item.priority}
                </span>
                <span className="text-xs text-zinc-600">{item.company}</span>
              </div>
              <span className="text-xs text-zinc-600 shrink-0">
                {new Date(item.created_at).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>

            {/* Wiadomość klienta */}
            <div className="mb-3">
              <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Wiadomość</p>
              <p className="text-sm text-zinc-200">{item.message}</p>
            </div>

            {/* Draft AI */}
            <div className="mb-4 p-3 rounded-lg bg-zinc-900/60 border border-zinc-800">
              <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">
                Draft AI · {Math.round(item.confidence * 100)}% pewności
              </p>
              {item.id in editing ? (
                <textarea
                  className="w-full text-sm text-zinc-300 bg-transparent resize-none outline-none border border-zinc-700 rounded p-1"
                  rows={3}
                  value={editing[item.id]}
                  onChange={(e) => setEditing((prev) => ({ ...prev, [item.id]: e.target.value }))}
                />
              ) : (
                <p className="text-sm text-zinc-300">{item.draft_reply}</p>
              )}
            </div>

            {/* Akcje */}
            {item.status === 'pending' && (
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    if (item.id in editing) handleEditReply(item.id, editing[item.id])
                    handleAction(item.id, 'approved')
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-900/40 text-emerald-400 border border-emerald-700/40 hover:bg-emerald-800/50 transition-colors"
                >
                  ✅ Zatwierdź
                </button>
                <button
                  onClick={() => toggleEdit(item.id, item.draft_reply)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-800 text-zinc-300 border border-zinc-700 hover:bg-zinc-700 transition-colors"
                >
                  {item.id in editing ? '💾 Zapisz' : '✏️ Edytuj'}
                </button>
                <button
                  onClick={() => handleAction(item.id, 'rejected')}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-900/40 text-red-400 border border-red-700/40 hover:bg-red-800/50 transition-colors"
                >
                  ❌ Odrzuć
                </button>
              </div>
            )}

            {item.status !== 'pending' && (
              <p className="text-xs text-zinc-600 italic">
                {item.status === 'approved' ? '✅ Zatwierdzone' : '❌ Odrzucone'}
              </p>
            )}
          </article>
        ))}
      </div>
    </main>
  )
}
