let io = null
let connectedClients = new Map()

const init = (httpServer) => {
  io = require('socket.io')(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    }
  })

  io.on('connection', (socket) => {
    console.log(`WebSocket client connected: ${socket.id}`)
    
    connectedClients.set(socket.id, {
      id: socket.id,
      connectedAt: new Date()
    })

    socket.on('disconnect', () => {
      console.log(`WebSocket client disconnected: ${socket.id}`)
      connectedClients.delete(socket.id)
    })

    socket.on('error', (error) => {
      console.error(`WebSocket error for client ${socket.id}:`, error)
    })
  })

  console.log('WebSocket server initialized')
}

const broadcast = (event, data) => {
  if (!io) {
    console.warn('WebSocket not initialized, cannot broadcast')
    return
  }
  
  console.log(`Broadcasting event: ${event}`, data)
  io.emit(event, {
    ...data,
    timestamp: new Date().toISOString()
  })
}

const notifyProductUpdate = (action, product) => {
  broadcast('product:update', {
    action,
    product
  })
  console.log(`Product ${action} notification sent`)
}

const notifyOrderUpdate = (action, order) => {
  broadcast('order:update', {
    action,
    order
  })
  console.log(`Order ${action} notification sent`)
}

const notifySequenceUpdate = (sequence) => {
  broadcast('sequence:update', sequence)
  console.log(`Sequence update notification sent`)
}

const notifySequenceReset = (sequence) => {
  broadcast('sequence:reset', sequence)
  console.log(`Sequence reset notification sent`)
}

const getConnectedClients = () => {
  return Array.from(connectedClients.values())
}

module.exports = {
  init,
  broadcast,
  notifyProductUpdate,
  notifyOrderUpdate,
  notifySequenceUpdate,
  notifySequenceReset,
  getConnectedClients
}
