import { io } from 'socket.io-client'

export default function useWebSocket() {
  let socket = null
  const eventHandlers = new Map()

  const connect = () => {
    if (socket) return
    
    socket = io({
      path: '/socket.io'
    })

    socket.on('connect', () => {
      emit('connected')
    })

    socket.on('disconnect', () => {
      emit('disconnected')
    })

    socket.on('connect_error', (error) => {
      emit('error', { error })
    })

    socket.onAny((event, ...args) => {
      if (eventHandlers.has(event)) {
        eventHandlers.get(event).forEach(handler => handler(...args))
      }
    })
  }

  const disconnect = () => {
    if (socket) {
      socket.disconnect()
      socket = null
      eventHandlers.clear()
    }
  }

  const on = (event, handler) => {
    if (!eventHandlers.has(event)) {
      eventHandlers.set(event, [])
    }
    eventHandlers.get(event).push(handler)
  }

  const off = (event, handler) => {
    if (eventHandlers.has(event)) {
      const handlers = eventHandlers.get(event)
      const index = handlers.indexOf(handler)
      if (index > -1) {
        handlers.splice(index, 1)
      }
    }
  }

  const emit = (event, ...args) => {
    if (eventHandlers.has(event)) {
      eventHandlers.get(event).forEach(handler => handler(...args))
    }
  }

  return {
    connect,
    disconnect,
    on,
    off,
    emit
  }
}
