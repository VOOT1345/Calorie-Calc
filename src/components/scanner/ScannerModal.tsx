import { useState } from 'react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { CameraView } from '@/components/scanner/CameraView'
import { AnalysisResult } from '@/components/scanner/AnalysisResult'
import { analyzeFoodImage, analyzeFoodText, applyAnalysisFix, formatMealName, isFoodDetected, mimeFromDataUrl } from '@/lib/gemini'
import { guessMealType } from '@/lib/utils'
import type { FoodAnalysis } from '@/types'
import type { SaveMealInput } from '@/hooks/useNutrition'

interface ScannerModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  userId: string
  onSaveMeal: (input: SaveMealInput) => Promise<unknown>
  uploadFoodPhoto: (userId: string, file: Blob) => Promise<string | null>
}

type Step = 'capture' | 'result'

export function ScannerModal({
  open,
  onOpenChange,
  userId,
  onSaveMeal,
  uploadFoodPhoto,
}: ScannerModalProps) {
  const [step, setStep] = useState<Step>('capture')
  const [analyzing, setAnalyzing] = useState(false)
  const [fixing, setFixing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [analysis, setAnalysis] = useState<FoodAnalysis | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [imageBlob, setImageBlob] = useState<Blob | null>(null)

  function reset() {
    setStep('capture')
    setAnalyzing(false)
    setFixing(false)
    setSaving(false)
    setAnalysis(null)
    setPreviewUrl(null)
    setImageBlob(null)
  }

  function handleOpenChange(next: boolean) {
    if (!next) reset()
    onOpenChange(next)
  }

  async function runImageAnalysis(base64: string, preview: string, mimeType?: string) {
    setPreviewUrl(preview)
    setAnalyzing(true)
    try {
      const res = await fetch(preview.startsWith('data:') ? preview : `data:image/jpeg;base64,${base64}`)
      const blob = await res.blob()
      setImageBlob(blob)

      const result = await analyzeFoodImage(
        base64,
        mimeType ?? mimeFromDataUrl(preview)
      )
      setAnalysis(result)
      setStep('result')
    } catch (err) {
      console.error(err)
      const msg = err instanceof Error ? err.message : 'Analysis failed'
      toast.error(msg.includes('quota') || msg.includes('429')
        ? 'Gemini rate limit hit — wait a moment and try again.'
        : `Could not analyze image: ${msg}`)
    } finally {
      setAnalyzing(false)
    }
  }

  async function runTextAnalysis(text: string) {
    setAnalyzing(true)
    setPreviewUrl(null)
    setImageBlob(null)
    try {
      const result = await analyzeFoodText(text)
      setAnalysis(result)
      setStep('result')
    } catch (err) {
      console.error(err)
      const msg = err instanceof Error ? err.message : 'Analysis failed'
      toast.error(`Could not analyze description: ${msg}`)
    } finally {
      setAnalyzing(false)
    }
  }

  async function handleFix(prompt: string) {
    if (!analysis) return

    setFixing(true)
    try {
      const result = await applyAnalysisFix(analysis, prompt)
      setAnalysis(result)
      toast.success('Results updated')
    } catch (err) {
      console.error(err)
      toast.error(err instanceof Error ? err.message : 'Fix failed')
    } finally {
      setFixing(false)
    }
  }

  async function handleSave(scaled: FoodAnalysis) {
    if (!isFoodDetected(scaled)) {
      toast.error('No food detected — scan again or use Fix Results to describe your meal.')
      return
    }

    setSaving(true)
    try {
      let imageUrl: string | null = null
      if (imageBlob) {
        imageUrl = await uploadFoodPhoto(userId, imageBlob)
      }

      await onSaveMeal({
        name: formatMealName(scaled.mealName, scaled.detectedItems),
        image_url: imageUrl,
        calories: scaled.totalCalories,
        protein: scaled.totalProteinGrams,
        carbs: scaled.totalCarbsGrams,
        fat: scaled.totalFatGrams,
        health_score: scaled.healthScore,
        meal_type: guessMealType(),
        items: scaled.detectedItems.map((item) => ({
          item_name: item.name,
          calories: item.calories,
          portion_size: 1,
        })),
      })

      toast.success('Meal saved')
      handleOpenChange(false)
    } catch (err) {
      console.error(err)
      toast.error('Failed to save meal')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent showClose className="p-0">
        <DialogTitle className="sr-only">
          {step === 'capture' ? 'Log a meal' : 'Meal analysis'}
        </DialogTitle>

        {step === 'capture' && (
          <CameraView
            analyzing={analyzing}
            onCapture={(base64, preview) => void runImageAnalysis(base64, preview)}
            onManualSubmit={(text) => void runTextAnalysis(text)}
          />
        )}

        {step === 'result' && analysis && (
          <AnalysisResult
            analysis={analysis}
            previewUrl={previewUrl}
            onFix={handleFix}
            onSave={(scaled) => handleSave(scaled)}
            onRetry={() => {
              setStep('capture')
              setAnalysis(null)
              setPreviewUrl(null)
              setImageBlob(null)
            }}
            fixing={fixing}
            saving={saving}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
