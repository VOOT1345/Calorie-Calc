import type { FoodAnalysis } from '@/types'

const apiKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined

/** Models that work on the free tier (fallback chain) */
const MODELS = [
  'gemini-flash-latest',
  'gemini-3.1-flash-lite',
  'gemini-3.6-flash',
  'gemini-flash-lite-latest',
] as const

export const isGeminiConfigured = Boolean(
  apiKey && !apiKey.includes('your-gemini')
)

const ANALYSIS_PROMPT = `Analyze this food image in detail. Identify every visible food item, estimate portion sizes, and calculate nutritional values. Return ONLY valid JSON in the following schema:
{
  "mealName": "string",
  "healthScore": number (1-10),
  "totalCalories": number,
  "totalProteinGrams": number,
  "totalCarbsGrams": number,
  "totalFatGrams": number,
  "detectedItems": [
    { "name": "string", "calories": number }
  ]
}

IMPORTANT: totalCalories MUST equal the sum of all detectedItems[].calories. Be consistent and precise.`

interface GeminiPart {
  text?: string
  inline_data?: { mime_type: string; data: string }
}

interface GeminiResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> }
  }>
  error?: { code?: number; message?: string; status?: string }
}

function extractJson(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/)
  if (fenced?.[1]) return fenced[1].trim()
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start !== -1 && end !== -1) return text.slice(start, end + 1)
  return text.trim()
}

export function formatMealName(name: string | undefined | null, items: Array<{ name: string }>): string {
  const trimmed = name?.trim() ?? ''
  const isPlaceholder = !trimmed || /^(none|n\/a|na|null|unknown|no food detected?)$/i.test(trimmed)

  if (isPlaceholder) {
    return items.length === 0 ? 'No food detected' : 'Detected Meal'
  }

  return trimmed
}

export function isFoodDetected(analysis: FoodAnalysis): boolean {
  const items = analysis.detectedItems.filter(
    (item) => item.name.trim() && !/^(none|n\/a|na|null|unknown)$/i.test(item.name.trim())
  )

  if (items.length === 0) return false

  const itemCalories = items.reduce((sum, item) => sum + item.calories, 0)
  return itemCalories > 0 || analysis.totalCalories > 0
}

export function normalizeAnalysis(raw: Partial<FoodAnalysis>): FoodAnalysis {
  const items = (raw.detectedItems ?? []).map((item) => ({
    name: item.name,
    calories: Math.round(item.calories ?? 0),
  }))

  const itemsSum = items.reduce((s, i) => s + i.calories, 0)
  let totalCalories = Math.round(raw.totalCalories ?? 0)

  // Prefer item sum when totals disagree
  if (items.length > 0 && Math.abs(itemsSum - totalCalories) > 5) {
    totalCalories = itemsSum
  }

  const analysis: FoodAnalysis = {
    mealName: formatMealName(raw.mealName, items),
    healthScore: Math.min(10, Math.max(1, Math.round(raw.healthScore ?? 5))),
    totalCalories,
    totalProteinGrams: Math.round(raw.totalProteinGrams ?? 0),
    totalCarbsGrams: Math.round(raw.totalCarbsGrams ?? 0),
    totalFatGrams: Math.round(raw.totalFatGrams ?? 0),
    detectedItems: items,
  }

  // Reconcile macros if we corrected calories from items
  if (items.length > 0 && raw.totalCalories && Math.abs(itemsSum - raw.totalCalories) > 5) {
    const ratio = itemsSum / raw.totalCalories
    analysis.totalProteinGrams = Math.round(analysis.totalProteinGrams * ratio)
    analysis.totalCarbsGrams = Math.round(analysis.totalCarbsGrams * ratio)
    analysis.totalFatGrams = Math.round(analysis.totalFatGrams * ratio)
  }

  return analysis
}

function parseRetryDelayMs(message: string): number {
  const match = message.match(/retry in ([\d.]+)s/i)
  if (match) return Math.ceil(parseFloat(match[1]) * 1000) + 500
  return 3000
}

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

async function callGemini(model: string, parts: GeminiPart[]): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
      contents: [{ parts }],
    }),
  })

  const data = (await res.json()) as GeminiResponse

  if (!res.ok || data.error) {
    const msg = data.error?.message ?? `Gemini API error (${res.status})`
    const err = new Error(msg) as Error & { code?: number; retryable?: boolean }
    err.code = data.error?.code ?? res.status
    err.retryable = err.code === 429 || err.code === 503
    throw err
  }

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) throw new Error('Gemini returned an empty response. Try a clearer photo.')
  return text
}

export async function generateWithFallback(parts: GeminiPart[]): Promise<string> {
  let lastError: Error | null = null

  for (const model of MODELS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await callGemini(model, parts)
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err))
        const retryable = (err as Error & { retryable?: boolean }).retryable

        if (retryable && attempt === 0) {
          await sleep(parseRetryDelayMs(lastError.message))
          continue
        }
        break
      }
    }
  }

  throw lastError ?? new Error('All Gemini models failed')
}

export async function analyzeFoodImage(
  imageBase64: string,
  mimeType = 'image/jpeg'
): Promise<FoodAnalysis> {
  if (!isGeminiConfigured) {
    throw new Error('Gemini API key is not configured')
  }

  const text = await generateWithFallback([
    { text: ANALYSIS_PROMPT },
    { inline_data: { mime_type: mimeType, data: imageBase64 } },
  ])

  const parsed = JSON.parse(extractJson(text)) as Partial<FoodAnalysis>
  return normalizeAnalysis(parsed)
}

export async function analyzeFoodText(description: string): Promise<FoodAnalysis> {
  if (!isGeminiConfigured) {
    throw new Error('Gemini API key is not configured')
  }

  const prompt = `The user described this food: "${description}".
Estimate nutrition for a typical serving. totalCalories MUST equal the sum of detectedItems calories.
Return ONLY valid JSON:
{
  "mealName": "string",
  "healthScore": number (1-10),
  "totalCalories": number,
  "totalProteinGrams": number,
  "totalCarbsGrams": number,
  "totalFatGrams": number,
  "detectedItems": [{ "name": "string", "calories": number }]
}`

  const text = await generateWithFallback([{ text: prompt }])
  const parsed = JSON.parse(extractJson(text)) as Partial<FoodAnalysis>
  return normalizeAnalysis(parsed)
}

export function mimeFromDataUrl(dataUrl: string): string {
  const match = dataUrl.match(/^data:([^;]+);/)
  return match?.[1] ?? 'image/jpeg'
}

export function base64FromDataUrl(dataUrl: string): string {
  return dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl
}
