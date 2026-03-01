import { useEffect, useRef, useState } from 'react'

/**
 * Simple resilient WebSocket hook.
 *
 * - Connects to ws://localhost:8000/ws/live
 * - On message: parses JSON, calls onUpdate(data)
 * - On error/close: sets isConnected=false, attempts reconnect after 3s
 * - Returns: { isConnected, lastMessage }
 */
export function useWebSocket(onUpdate, { enabled = true } = {}) {
  const [isConnected, setIsConnected] = useState(false)
  const [lastMessage, setLastMessage] = useState(null)
  const wsRef = useRef(null)
  const reconnectTimeout = useRef(null)

  useEffect(() => {
    if (!enabled) return
    function connect() {
      try {
        const ws = new WebSocket('ws://localhost:8000/ws/live')
        wsRef.current = ws

        ws.onopen = () => {
          setIsConnected(true)
        }

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data)
            setLastMessage(data)
            if (typeof onUpdate === 'function') {
              onUpdate(data)
            }
          } catch {
            // Ignore parse errors; keep stream alive
          }
        }

        ws.onerror = () => {
          setIsConnected(false)
        }

        ws.onclose = () => {
          setIsConnected(false)
          reconnectTimeout.current = setTimeout(connect, 3000)
        }
      } catch {
        setIsConnected(false)
        reconnectTimeout.current = setTimeout(connect, 3000)
      }
    }

    connect()

    return () => {
      if (reconnectTimeout.current) {
        clearTimeout(reconnectTimeout.current)
      }
      if (wsRef.current) {
        wsRef.current.close()
      }
    }
  }, [onUpdate, enabled])

  return { isConnected, lastMessage }
}

