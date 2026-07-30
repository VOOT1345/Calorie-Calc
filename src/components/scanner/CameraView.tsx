import { useEffect, useRef, useState } from 'react'
import { Camera, ImagePlus, Keyboard, Loader2 } from 'lucide-react'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export type CaptureMode = 'camera' | 'upload' | 'manual'

interface CameraViewProps {
  onCapture: (base64: string, previewUrl: string) => void
  onManualSubmit: (text: string) => void
  analyzing?: boolean
}

export function CameraView({ onCapture, onManualSubmit, analyzing }: CameraViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const [mode, setMode] = useState<CaptureMode>('camera')
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [manualText, setManualText] = useState('')
  const [cameraReady, setCameraReady] = useState(false)

  useEffect(() => {
    if (mode !== 'camera') {
      stopCamera()
      return
    }

    let cancelled = false

    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        })
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
          setCameraReady(true)
          setCameraError(null)
        }
      } catch {
        setCameraError('Camera access denied. Upload a photo instead.')
        setCameraReady(false)
      }
    }

    void start()
    return () => {
      cancelled = true
      stopCamera()
    }
  }, [mode])

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setCameraReady(false)
  }

  function captureFrame() {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || !cameraReady) return

    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(video, 0, 0)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
    const base64 = dataUrl.split(',')[1]
    onCapture(base64, dataUrl)
  }

  async function handleFile(file: File) {
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = reader.result as string
      const base64 = dataUrl.split(',')[1]
      onCapture(base64, dataUrl)
    }
    reader.readAsDataURL(file)
  }

  const modes: Array<{ id: CaptureMode; label: string; icon: React.ReactNode }> = [
    { id: 'camera', label: 'Scan food', icon: <Camera className="h-4 w-4" /> },
    { id: 'upload', label: 'Upload', icon: <ImagePlus className="h-4 w-4" /> },
    { id: 'manual', label: 'Manual', icon: <Keyboard className="h-4 w-4" /> },
  ]

  return (
    <div className="flex min-h-[32rem] flex-col lg:flex-row">
      <div className="relative flex-1 overflow-hidden bg-black min-h-[20rem] lg:min-h-[32rem]">
        {mode === 'camera' && (
          <>
            <video
              ref={videoRef}
              playsInline
              muted
              className="absolute inset-0 h-full w-full object-cover"
            />
            <canvas ref={canvasRef} className="hidden" />

            {/* Scanning overlay */}
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute inset-x-[12%] top-[18%] bottom-[22%] rounded-3xl border border-accent/50 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
              <div className="absolute left-[12%] right-[12%] h-0.5 bg-gradient-to-r from-transparent via-accent to-transparent scan-line" />
              <div className="absolute left-[12%] top-[18%] h-8 w-8 border-l-2 border-t-2 border-accent rounded-tl-2xl" />
              <div className="absolute right-[12%] top-[18%] h-8 w-8 border-r-2 border-t-2 border-accent rounded-tr-2xl" />
              <div className="absolute left-[12%] bottom-[22%] h-8 w-8 border-l-2 border-b-2 border-accent rounded-bl-2xl" />
              <div className="absolute right-[12%] bottom-[22%] h-8 w-8 border-r-2 border-b-2 border-accent rounded-br-2xl" />
            </div>

            {cameraError && (
              <div className="absolute inset-0 flex items-center justify-center bg-bg/90 p-6 text-center">
                <div>
                  <p className="text-sm text-ink-muted">{cameraError}</p>
                  <Button
                    className="mt-4"
                    variant="secondary"
                    onClick={() => {
                      setMode('upload')
                      fileRef.current?.click()
                    }}
                  >
                    Upload photo
                  </Button>
                </div>
              </div>
            )}
          </>
        )}

        {mode === 'upload' && (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="group absolute inset-0 flex flex-col items-center justify-center gap-4 bg-bg-elevated transition-colors hover:bg-bg-soft"
          >
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-accent-soft transition-all duration-300 group-hover:scale-105 group-hover:shadow-lg group-hover:shadow-accent/20">
              <ImagePlus className="h-8 w-8 text-accent" />
            </div>
            <p className="font-semibold text-ink">Choose a food photo</p>
            <p className="text-sm text-ink-faint">JPG, PNG up to 10MB · drag & drop supported via click</p>
          </button>
        )}

        {mode === 'manual' && (
          <div className="absolute inset-0 flex flex-col justify-center gap-4 bg-bg-elevated p-6">
            <p className="font-display text-lg font-semibold text-ink">Describe your meal</p>
            <textarea
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder="e.g. Grilled salmon with quinoa and broccoli"
              rows={4}
              className="w-full resize-none rounded-2xl border border-border bg-bg px-4 py-3 text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-accent/40"
            />
            <Button
              disabled={!manualText.trim() || analyzing}
              onClick={() => onManualSubmit(manualText.trim())}
            >
              {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Analyze with AI
            </Button>
          </div>
        )}

        {analyzing && mode !== 'manual' && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/70 backdrop-blur-sm">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
              className="h-12 w-12 rounded-full border-2 border-accent border-t-transparent"
            />
            <p className="mt-4 font-display text-lg font-semibold text-ink">Analyzing food…</p>
            <p className="mt-1 text-xs text-ink-muted">Gemini Vision is identifying items</p>
          </div>
        )}

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void handleFile(file)
          }}
        />
      </div>

      <div className="shrink-0 border-t border-border-subtle bg-bg-elevated p-5 lg:w-72 lg:border-l lg:border-t-0">
        <p className="mb-4 hidden font-display text-sm font-semibold text-ink lg:block">Input method</p>
        <div className="grid grid-cols-3 gap-2 lg:grid-cols-1">
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setMode(m.id)
                if (m.id === 'upload') setTimeout(() => fileRef.current?.click(), 50)
              }}
              className={cn(
                'flex flex-col items-center gap-1.5 rounded-xl border px-3 py-3 text-xs font-medium transition-all duration-200 lg:flex-row lg:gap-3 lg:text-sm',
                mode === m.id
                  ? 'border-accent/30 bg-accent-soft text-accent shadow-sm shadow-accent/10'
                  : 'border-transparent text-ink-faint hover:border-border hover:bg-bg-soft hover:text-ink'
              )}
            >
              {m.icon}
              {m.label}
            </button>
          ))}
        </div>

        {mode === 'camera' && !cameraError && (
          <Button
            className="mt-4 w-full"
            disabled={!cameraReady || analyzing}
            onClick={captureFrame}
          >
            {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
            Capture & Analyze
          </Button>
        )}
      </div>
    </div>
  )
}
