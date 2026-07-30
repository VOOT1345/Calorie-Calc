import type { FoodAnalysis } from '@/types'
import {
  generateWithFallback,
  isGeminiConfigured,
  normalizeAnalysis,
} from '@/lib/gemini-core'

function extractJson(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/)
  if (fenced?.[1]) return fenced[1].trim()
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start !== -1 && end !== -1) return text.slice(start, end + 1)
  return text.trim()
}

/** Ensure totals match sum of item calories and macros stay proportional */
export function reconcileFromItems(analysis: FoodAnalysis): FoodAnalysis {
  if (analysis.detectedItems.length === 0) return analysis

  const itemsCalories = analysis.detectedItems.reduce((sum, item) => sum + item.calories, 0)
  if (itemsCalories === analysis.totalCalories) return analysis

  const ratio = analysis.totalCalories > 0 ? itemsCalories / analysis.totalCalories : 1

  return {
    ...analysis,
    totalCalories: itemsCalories,
    totalProteinGrams: Math.max(0, Math.round(analysis.totalProteinGrams * ratio)),
    totalCarbsGrams: Math.max(0, Math.round(analysis.totalCarbsGrams * ratio)),
    totalFatGrams: Math.max(0, Math.round(analysis.totalFatGrams * ratio)),
  }
}

function namesMatch(a: string, b: string): boolean {
  const left = a.toLowerCase().trim()
  const right = b.toLowerCase().trim()
  if (!left || !right) return false
  return left === right || left.includes(right) || right.includes(left)
}

function findItemIndex(items: FoodAnalysis['detectedItems'], target: string): number {
  const t = target.toLowerCase().trim()
  if (!t) return -1

  let idx = items.findIndex(
    (item) =>
      item.name.toLowerCase() === t ||
      item.name.toLowerCase().includes(t) ||
      t.includes(item.name.toLowerCase())
  )
  if (idx !== -1) return idx

  const targetWords = t.split(/\s+/).filter((w) => w.length > 2)
  idx = items.findIndex((item) => {
    const name = item.name.toLowerCase()
    return targetWords.some((word) => name.includes(word))
  })
  if (idx !== -1) return idx

  // Single-word target against multi-word item names (e.g. "beer" -> "Glass of Beer")
  if (!t.includes(' ')) {
    idx = items.findIndex((item) => item.name.toLowerCase().split(/\s+/).includes(t))
  }

  return idx
}

function subtractItem(analysis: FoodAnalysis, itemIndex: number): FoodAnalysis {
  const base = reconcileFromItems(analysis)
  const removed = base.detectedItems[itemIndex]
  const newItems = base.detectedItems.filter((_, i) => i !== itemIndex)
  const ratio =
    base.totalCalories > 0
      ? (base.totalCalories - removed.calories) / base.totalCalories
      : 1

  return reconcileFromItems({
    ...base,
    detectedItems: newItems,
    totalCalories: Math.max(0, base.totalCalories - removed.calories),
    totalProteinGrams: Math.max(0, Math.round(base.totalProteinGrams * ratio)),
    totalCarbsGrams: Math.max(0, Math.round(base.totalCarbsGrams * ratio)),
    totalFatGrams: Math.max(0, Math.round(base.totalFatGrams * ratio)),
  })
}

function isRemovalPrompt(prompt: string): boolean {
  const lower = prompt.toLowerCase()
  return /(?:remove|delete|exclude|without|no\s+\w|take out|drop|omit|didn't have|did not have|don't have|do not have|there(?:'s| is) no|wasn't|was not|isn't|is not|not a|not the)/.test(
    lower
  )
}

function extractExplicitRemoveTarget(prompt: string): string | null {
  const patterns = [
    /(?:remove|delete|exclude|without|take out|drop|omit)\s+(?:the\s+|a\s+|an\s+)?(.+?)(?:[.!?,]|$|\s+and\b|\s+from\b)/i,
    /(?:^|\s)no\s+(?:the\s+|a\s+|an\s+)?(.+?)(?:[.!?,]|$|\s+and\b)/i,
    /(?:there(?:'s| is) no)\s+(?:the\s+|a\s+|an\s+)?(.+?)(?:[.!?,]|$)/i,
    /(?:didn't have|did not have|don't have|do not have)\s+(?:any\s+|the\s+)?(.+?)(?:[.!?,]|$)/i,
    /(?:not|isn't|isnt|wasn't|wasnt)\s+(?:a\s+|the\s+|any\s+)?(.+?)(?:[.!?,]|$)/i,
  ]

  for (const pattern of patterns) {
    const match = prompt.match(pattern)
    if (match?.[1]) {
      return match[1].replace(/[.!?,]+$/, '').trim()
    }
  }

  return null
}

function findRemovalIndices(analysis: FoodAnalysis, prompt: string): number[] {
  const explicit = extractExplicitRemoveTarget(prompt)
  if (explicit) {
    const idx = findItemIndex(analysis.detectedItems, explicit)
    if (idx !== -1) return [idx]
  }

  if (!isRemovalPrompt(prompt)) return []

  const lower = prompt.toLowerCase()
  const indices: number[] = []

  analysis.detectedItems.forEach((item, idx) => {
    const name = item.name.toLowerCase()
    if (lower.includes(name)) {
      indices.push(idx)
      return
    }

    const words = name.split(/\s+/).filter((w) => w.length > 2)
    if (words.some((word) => lower.includes(word))) {
      indices.push(idx)
    }
  })

  return [...new Set(indices)]
}

/** Parse common local corrections without calling Gemini */
function tryLocalFix(analysis: FoodAnalysis, prompt: string): FoodAnalysis | null {
  const removalIndices = findRemovalIndices(analysis, prompt)
  if (removalIndices.length === 0) return null

  return removalIndices
    .sort((a, b) => b - a)
    .reduce((current, idx) => subtractItem(current, idx), analysis)
}

function removedItemIndices(current: FoodAnalysis, next: FoodAnalysis): number[] {
  return current.detectedItems
    .map((item, idx) => ({ item, idx }))
    .filter(
      ({ item }) =>
        !next.detectedItems.some((candidate) => namesMatch(candidate.name, item.name))
    )
    .map(({ idx }) => idx)
}

/** If Gemini removed items, apply exact local subtraction instead of its re-estimate */
function enforceIncrementalRemove(
  current: FoodAnalysis,
  refined: FoodAnalysis,
  prompt: string
): FoodAnalysis {
  if (!isRemovalPrompt(prompt)) return refined

  const removed = removedItemIndices(current, refined)
  if (removed.length === 0) return refined

  return removed
    .sort((a, b) => b - a)
    .reduce((acc, idx) => subtractItem(acc, idx), current)
}

async function refineWithGemini(
  current: FoodAnalysis,
  fixPrompt: string
): Promise<FoodAnalysis> {
  if (!isGeminiConfigured) {
    throw new Error('Gemini API key is not configured')
  }

  const prompt = `You are adjusting an EXISTING food nutrition analysis. Apply ONLY the user's correction.

CURRENT ANALYSIS (preserve all unchanged values exactly):
${JSON.stringify(current, null, 2)}

USER CORRECTION: "${fixPrompt}"

RULES:
1. Apply only what the user asked — do NOT re-estimate the whole meal from scratch
2. If removing an item: delete it from detectedItems and subtract ONLY that item's calories from totalCalories
3. Adjust protein/carbs/fat proportionally to the calorie change (same ratio as before)
4. totalCalories MUST equal the sum of all detectedItems[].calories
5. Keep mealName and unchanged item calories exactly as they are

Return ONLY valid JSON with this exact schema:
{
  "mealName": "string",
  "healthScore": number,
  "totalCalories": number,
  "totalProteinGrams": number,
  "totalCarbsGrams": number,
  "totalFatGrams": number,
  "detectedItems": [{ "name": "string", "calories": number }]
}`

  const text = await generateWithFallback([{ text: prompt }])
  const parsed = JSON.parse(extractJson(text)) as Partial<FoodAnalysis>
  const refined = reconcileFromItems(normalizeAnalysis(parsed))
  return enforceIncrementalRemove(current, refined, fixPrompt)
}

/** Apply a user correction incrementally — never full image re-analysis */
export async function applyAnalysisFix(
  current: FoodAnalysis,
  fixPrompt: string
): Promise<FoodAnalysis> {
  const trimmed = fixPrompt.trim()
  if (!trimmed) return current

  const local = tryLocalFix(current, trimmed)
  if (local) return local

  return refineWithGemini(current, trimmed)
}
