import { NextResponse } from 'next/server'
import OpenAI from 'openai'
import type { ClassifyRequest, ClassifyResponse } from '@/types'

// Model i limit tokenów są zablokowane — nie zmieniaj tych stałych.
const MODEL = 'gpt-4o-mini' as const
const MAX_TOKENS = 300

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

// ────────────────────────────────────────────────────────────
// POST /api/classify
//
// Wejście (body JSON):
//   { message: string, company: string }
//
// Wyjście (JSON):
//   {
//     category:    "zamówienie" | "pytanie" | "reklamacja" | "spam"
//     priority:    "high" | "medium" | "low"
//     draft_reply: string  — gotowy szkic odpowiedzi po polsku
//     confidence:  number  — 0–1, pewność klasyfikacji
//   }
//
// TODO: Zaimplementuj ten endpoint.
//
// Wskazówki:
//   - Wywołaj openai.chat.completions.create() używając stałych MODEL i MAX_TOKENS
//   - Poproś model o odpowiedź w formacie JSON (response_format lub system prompt)
//   - draft_reply powinien być w tonie pasującym do firmy i kategorii
//   - Zwróć 400 gdy message lub company jest pusty
// ────────────────────────────────────────────────────────────

export async function POST(req: Request): Promise<NextResponse<ClassifyResponse | { error: string }>> {
  const body: ClassifyRequest = await req.json()

  if (!body.message?.trim() || !body.company?.trim()) {
    return NextResponse.json({ error: 'message and company are required' }, { status: 400 })
  }

  const completion = await openai.chat.completions.create({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: `Jesteś asystentem klasyfikującym wiadomości od klientów firmy "${body.company}".
Zwróć JSON z polami:
- category: "zamówienie" | "pytanie" | "reklamacja" | "spam"
- priority: "high" | "medium" | "low"
- draft_reply: gotowy szkic odpowiedzi po polsku, dopasowany tonem do firmy i kategorii
- confidence: liczba 0-1 oznaczająca pewność klasyfikacji

Zasady priorytetu: reklamacja → high, zamówienie → medium/high, pytanie → medium, spam → low.`,
      },
      {
        role: 'user',
        content: body.message,
      },
    ],
  })

  const result = JSON.parse(completion.choices[0].message.content!) as ClassifyResponse
  return NextResponse.json(result)
}
