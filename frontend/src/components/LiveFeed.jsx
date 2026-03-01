import { useEffect, useRef } from 'react'
import { useCountUp } from '../hooks/useCountUp'

const CAMERAS = [
  { id: 'cam1', label: 'CAM-01 | Canteen', zoneId: 'canteen' },
  { id: 'cam2', label: 'CAM-02 | Gate A', zoneId: 'gate_a' },
  { id: 'cam3', label: 'CAM-03 | Auditorium', zoneId: 'auditorium' },
  { id: 'cam4', label: 'CAM-04 | Library', zoneId: 'library' },
]

function CameraTile({ label, count, fps, zoneId }) {
  const canvasRef = useRef(null)
  const animatedCount = useCountUp(count ?? 0)
  const positionsRef = useRef([])
  const frameRef = useRef(0)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    const w = canvas.width
    const h = canvas.height
    const n = Math.min(Math.max(animatedCount, 0), 25)
    const boxW = 20
    const boxH = 35

    if (positionsRef.current.length !== n) {
      positionsRef.current = []
      for (let i = 0; i < n; i++) {
        const x = 10 + (i % 5) * (w / 6) + Math.random() * 20
        const y = 30 + Math.floor(i / 5) * (h / 5) + Math.random() * 15
        positionsRef.current.push({ x, y })
      }
    }

    const draw = () => {
      ctx.fillStyle = '#050810'
      ctx.fillRect(0, 0, w, h)

      for (let i = 0; i < n; i++) {
        const p = positionsRef.current[i]
        if (!p) continue
        p.x += (Math.random() - 0.5) * 2
        p.y += (Math.random() - 0.5) * 2
        p.x = Math.max(5, Math.min(w - boxW - 5, p.x))
        p.y = Math.max(10, Math.min(h - boxH - 10, p.y))

        ctx.strokeStyle = '#10B981'
        ctx.lineWidth = 1
        ctx.strokeRect(p.x, p.y, boxW, boxH)
        ctx.fillStyle = '#10B981'
        ctx.font = '8px monospace'
        ctx.fillText('0.94', p.x, p.y - 2)
      }

      frameRef.current = requestAnimationFrame(draw)
    }

    draw()
    return () => cancelAnimationFrame(frameRef.current)
  }, [animatedCount])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      if (canvas.width !== rect.width || canvas.height !== rect.height) {
        canvas.width = rect.width
        canvas.height = rect.height
        positionsRef.current = []
      }
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    return () => ro.disconnect()
  }, [])

  return (
    <div className="relative bg-[#050810] rounded-lg overflow-hidden aspect-video">
      <canvas ref={canvasRef} className="w-full h-full" />
      <div className="absolute top-0 left-0 font-mono-data text-xs text-white bg-black/60 px-2 py-1 rounded-br-lg">
        {label}
      </div>
      <div className="absolute top-0 right-0 font-mono-data text-xs text-cyan bg-black/60 px-2 py-1 rounded-bl-lg">
        {fps ?? 28} FPS
      </div>
      <div className="absolute bottom-0 left-0 font-mono-data text-sm text-white bg-black/60 px-2 py-1 rounded-tr-lg">
        👤 {animatedCount}
      </div>
      <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-danger animate-pulse" />
    </div>
  )
}

export function LiveFeed({ zones, wsFps }) {
  const zonesMap = Object.fromEntries((zones || []).map((z) => [z.id, z]))

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <header className="text-sm font-semibold text-text-secondary uppercase tracking-widest">
          Live Camera Feeds
        </header>
        <span className="bg-cyan/10 text-cyan text-xs px-2 py-0.5 rounded">
          YOLOv8 Active
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {CAMERAS.map((cam) => (
          <CameraTile
            key={cam.id}
            label={cam.label}
            count={zonesMap[cam.zoneId]?.count ?? 0}
            fps={wsFps}
            zoneId={cam.zoneId}
          />
        ))}
      </div>
    </div>
  )
}
