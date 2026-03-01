import { useEffect, useRef } from 'react'
import { useCountUp } from '../hooks/useCountUp'

const CAMERAS = [
  { id: 'cam1', label: 'CAM-01 · CANTEEN', zoneId: 'canteen' },
  { id: 'cam2', label: 'CAM-02 · GATE A', zoneId: 'gate_a' },
  { id: 'cam3', label: 'CAM-03 · AUDITORIUM', zoneId: 'auditorium' },
  { id: 'cam4', label: 'CAM-04 · LIBRARY', zoneId: 'library' },
]

function CameraTile({ label, count, fps }) {
  const canvasRef = useRef(null)
  const animatedCount = useCountUp(count ?? 0)
  const positionsRef = useRef([])
  const frameRef = useRef(0)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')

    const draw = () => {
      const rect = canvas.getBoundingClientRect()
      if (canvas.width !== rect.width || canvas.height !== rect.height) {
        canvas.width = rect.width
        canvas.height = rect.height
        positionsRef.current = []
      }
      const w = canvas.width
      const h = canvas.height

      const n = Math.min(Math.max(animatedCount, 0), 30)
      const bodyW = 18
      const bodyH = 32

      if (positionsRef.current.length !== n) {
        positionsRef.current = []
        const cols = 6
        for (let i = 0; i < n; i++) {
          const c = i % cols
          const r = Math.floor(i / cols)
          const x = 20 + c * (w / (cols + 1))
          const y = 30 + r * 32
          positionsRef.current.push({ x, y })
        }
      }

      ctx.fillStyle = '#0F0F0F'
      ctx.fillRect(0, 0, w, h)

      ctx.fillStyle = 'rgba(255,255,255,0.06)'
      positionsRef.current.forEach((p) => {
        const jitterX = (Math.random() - 0.5) * 2
        const jitterY = (Math.random() - 0.5) * 2
        const x = p.x + jitterX
        const y = p.y + jitterY
        ctx.beginPath()
        ctx.roundRect(x, y, bodyW, bodyH, 6)
        ctx.fill()

        // Bounding box corners
        const bx = x - 3
        const by = y - 6
        const bw = bodyW + 6
        const bh = bodyH + 10
        const corner = 12
        ctx.strokeStyle = '#22C55E'
        ctx.lineWidth = 1
        // top-left
        ctx.beginPath()
        ctx.moveTo(bx, by + corner)
        ctx.lineTo(bx, by)
        ctx.lineTo(bx + corner, by)
        ctx.stroke()
        // top-right
        ctx.beginPath()
        ctx.moveTo(bx + bw - corner, by)
        ctx.lineTo(bx + bw, by)
        ctx.lineTo(bx + bw, by + corner)
        ctx.stroke()
        // bottom-left
        ctx.beginPath()
        ctx.moveTo(bx, by + bh - corner)
        ctx.lineTo(bx, by + bh)
        ctx.lineTo(bx + corner, by + bh)
        ctx.stroke()
        // bottom-right
        ctx.beginPath()
        ctx.moveTo(bx + bw - corner, by + bh)
        ctx.lineTo(bx + bw, by + bh)
        ctx.lineTo(bx + bw, by + bh - corner)
        ctx.stroke()

        // Confidence label
        ctx.fillStyle = '#22C55E'
        ctx.font = '9px DM Mono, monospace'
        ctx.fillText('0.94', bx, by - 2)
      })

      // Large count bottom-left
      ctx.fillStyle = '#FFFFFF'
      ctx.font = '700 22px DM Mono, monospace'
      ctx.fillText(String(animatedCount), 16, h - 18)

      frameRef.current = requestAnimationFrame(draw)
    }

    draw()
    return () => cancelAnimationFrame(frameRef.current)
  }, [animatedCount])

  return (
    <div className="relative overflow-hidden border-r border-b border-line aspect-video">
      <canvas ref={canvasRef} className="w-full h-full block" />
      <div className="pointer-events-none absolute top-0 left-0 font-mono text-xs text-white/80 bg-black/50 px-2.5 py-1.5">
        <span className="inline-flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
          {label}
        </span>
      </div>
      <div className="pointer-events-none absolute top-0 right-0 font-mono text-xs text-green-400/80 bg-black/40 px-2 py-1">
        {(fps ?? 28).toFixed(1)} FPS
      </div>
    </div>
  )
}

export function LiveFeed({ zones, wsFps }) {
  const zonesMap = Object.fromEntries((zones || []).map((z) => [z.id, z]))

  return (
    <section className="card p-0 overflow-hidden">
      <div className="px-8 pt-6 pb-4 border-b border-line flex items-center justify-between">
        <div>
          <p className="eyebrow">LIVE DETECTION</p>
          <p className="font-mono text-xs text-ink-3 mt-1">
            YOLOv8 person detection · 4 zones · {wsFps?.toFixed?.(1) ?? '28.4'} FPS
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-ink-3">
          <span className="beacon" />
          <span>4 cameras active</span>
        </div>
      </div>
      <div className="grid grid-cols-2">
        {CAMERAS.map((cam) => (
          <CameraTile
            key={cam.id}
            label={cam.label}
            count={zonesMap[cam.zoneId]?.count ?? 0}
            fps={wsFps}
          />
        ))}
      </div>
    </section>
  )
}

