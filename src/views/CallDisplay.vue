<template>
  <div class="call-display-container">
    <header class="display-header">
      <h1>拾光调饮 · 取餐叫号</h1>
      <div style="display: flex; gap: 10px;">
        <button class="btn btn-refresh" @click="handleRefresh">🔄 刷新</button>
        <button class="btn" @click="goBack">返回</button>
      </div>
    </header>

    <div class="display-content">
      <div v-if="isLoading" class="loading-section">
        <div class="loading-spinner"></div>
        <div class="loading-text">正在加载订单信息...</div>
      </div>
      <div v-else class="orders-wrapper">
        <div class="pending-orders-section">
          <div class="section-header">
            <h2>🍹 制作中</h2>
            <span class="order-count">{{ pendingOrders.length }}</span>
          </div>
          <div class="orders-grid">
            <div 
              v-for="order in pendingOrders" 
              :key="order.id"
              class="order-card pending"
            >
              <div class="order-number">{{ order.order_no }}</div>
              <div class="order-table">{{ order.takeaway === 1 ? '🥡 带走' : '🏠 直接喝' }}</div>
              <div class="order-status-badge" :class="'status-' + order.status">
                {{ order.status === 0 ? '⏳ 待制作' : '🔥 制作中' }}
              </div>
            </div>
          </div>
          <div v-if="pendingOrders.length === 0" class="empty-state">
            <div class="empty-icon">✨</div>
            <div class="empty-text">暂无制作中订单</div>
            <div class="empty-hint">订单正在赶来的路上~</div>
          </div>
        </div>

        <div class="completed-orders-section">
          <div class="section-header">
            <h2>✅ 已完成订单</h2>
            <span class="order-count">{{ completedOrders.length }}</span>
          </div>
          <div class="orders-grid">
            <div 
              v-for="order in completedOrders" 
              :key="order.id"
              class="order-card"
              :class="{ highlight: order.id === latestCompletedOrder?.id }"
            >
              <div class="order-number">{{ order.order_no }}</div>
              <div class="order-table">{{ order.takeaway === 1 ? '🥡 带走' : '🏠 直接喝' }}</div>
              <div class="order-time">⏰ {{ formatTime(order.created_at) }}</div>
            </div>
          </div>
          <div v-if="completedOrders.length === 0" class="empty-state">
            <div class="empty-icon">🎯</div>
            <div class="empty-text">暂无已完成订单</div>
            <div class="empty-hint">快来点一杯吧~</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import useWebSocket from '@/services/websocket'
import axios from 'axios'

const router = useRouter()
const ws = useWebSocket()

const STORAGE_KEY = 'shiguang-call-display-orders'
const STORAGE_VERSION = '1.0'

const orders = ref([])
const latestCompletedOrder = ref(null)
const latestSequence = ref(null)
const isFlashing = ref(false)
const isLoading = ref(true)
let flashInterval = null
let pollInterval = null
let saveTimeout = null
let isWatchDisabled = false
let isPollingPaused = false

const restoreFromStorage = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) {
      return false
    }

    const data = JSON.parse(stored)
    
    if (data.version !== STORAGE_VERSION) {
      localStorage.removeItem(STORAGE_KEY)
      return false
    }

    const today = new Date().toDateString()
    const storageDate = new Date(data.savedAt).toDateString()
    
    if (storageDate !== today) {
      localStorage.removeItem(STORAGE_KEY)
      return false
    }

    orders.value = data.orders || []
    latestCompletedOrder.value = data.latestCompletedOrder || null
    latestSequence.value = data.latestSequence || null
    
    return true
  } catch (error) {
    localStorage.removeItem(STORAGE_KEY)
    return false
  }
}

const saveToStorage = () => {
  if (saveTimeout) {
    clearTimeout(saveTimeout)
  }

  saveTimeout = setTimeout(() => {
    try {
      const dataToSave = {
        version: STORAGE_VERSION,
        savedAt: new Date().toISOString(),
        orders: orders.value,
        latestCompletedOrder: latestCompletedOrder.value,
        latestSequence: latestSequence.value
      }

      localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave))
    } catch (error) {
      if (error.name === 'QuotaExceededError') {
        localStorage.removeItem(STORAGE_KEY)
      }
    }
  }, 500)
}

const clearStorage = () => {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch (error) {
  }
}

const isToday = (dateStr) => {
  const orderDate = new Date(dateStr).toDateString()
  const today = new Date().toDateString()
  return orderDate === today
}

const isValidNewOrderNo = (orderNo) => {
  return /^\d{3}$/.test(orderNo)
}

const pendingOrders = computed(() => {
  return orders.value
    .filter(o => (o.status === 0 || o.status === 1) && isToday(o.created_at) && isValidNewOrderNo(o.order_no))
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
})

const completedOrders = computed(() => {
  return orders.value
    .filter(o => o.status === 2 && isToday(o.created_at) && isValidNewOrderNo(o.order_no))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 20)
})

const formatTime = (dateStr) => {
  const date = new Date(dateStr)
  return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
}

const goBack = () => {
  router.push('/customer')
}

const loadOrders = async () => {
  try {
    const response = await axios.get('/api/orders')
    
    if (response.data && response.data.success) {
      orders.value = response.data.data || []
      
      if (!isWatchDisabled) {
        saveToStorage()
      }
    }
  } catch (error) {
    if (orders.value.length === 0) {
      restoreFromStorage()
    }
  } finally {
    isLoading.value = false
  }
}

const handleRefresh = async () => {
  await loadOrders()
}

const startFlashing = () => {
  isFlashing.value = true
  if (flashInterval) clearInterval(flashInterval)
  let count = 0
  flashInterval = setInterval(() => {
    count++
    if (count >= 10) {
      clearInterval(flashInterval)
      isFlashing.value = false
    }
  }, 500)
}

const startPolling = () => {
  if (pollInterval) clearInterval(pollInterval)
  pollInterval = setInterval(() => {
    if (!isPollingPaused) {
      loadOrders()
    }
  }, 2000)
}

const handleOrderUpdate = (data) => {
  const { action, order } = data
  
  if (!isValidNewOrderNo(order.order_no)) {
    return
  }
  
  if (action === 'created') {
    orders.value.push(order)
  } else if (action === 'updated') {
    const index = orders.value.findIndex(o => o.id === order.id)
    if (index > -1) {
      const oldStatus = orders.value[index].status
      orders.value[index] = order
      
      if (oldStatus !== 2 && order.status === 2) {
        latestCompletedOrder.value = order
        startFlashing()
      }
    } else {
      orders.value.push(order)
    }
  }
  
  saveToStorage()
}

const handleSequenceUpdate = (data) => {
  latestSequence.value = data
  saveToStorage()
}

const handleSequenceReset = async (data) => {
  isPollingPaused = true
  isWatchDisabled = true
  
  try {
    latestSequence.value = data
    latestCompletedOrder.value = null
    orders.value = []
    
    clearStorage()
    
    setTimeout(() => {
      isPollingPaused = false
    }, 5000)
  } finally {
    isWatchDisabled = false
  }
}

watch(orders, () => {
  if (!isWatchDisabled) {
    saveToStorage()
  }
}, { deep: true })

onMounted(async () => {
  const hasCache = restoreFromStorage()
  
  await loadOrders()
  
  ws.connect()
  
  ws.on('order:update', handleOrderUpdate)
  ws.on('sequence:update', handleSequenceUpdate)
  ws.on('sequence:reset', handleSequenceReset)
  
  startPolling()
})

onUnmounted(() => {
  ws.disconnect()
  if (flashInterval) clearInterval(flashInterval)
  if (pollInterval) clearInterval(pollInterval)
})
</script>

<style scoped>
.call-display-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  display: flex;
  flex-direction: column;
}

.display-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 40px;
  background: rgba(255, 255, 255, 0.05);
}

.display-header h1 {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  font-size: 28px;
}

.display-content {
  flex: 1;
  display: flex;
  padding: 40px;
}

.orders-wrapper {
  flex: 1;
  display: flex;
  flex-direction: row;
  gap: 30px;
}

.loading-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
}

.loading-spinner {
  width: 50px;
  height: 50px;
  border: 4px solid rgba(255, 255, 255, 0.1);
  border-top: 4px solid #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.loading-text {
  color: rgba(255, 255, 255, 0.7);
  font-size: 18px;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
  flex-shrink: 0;
}

.section-header h2 {
  font-size: 24px;
  margin: 0;
  color: white;
}

.order-count {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 14px;
  font-weight: bold;
  min-width: 28px;
  text-align: center;
}

.pending-orders-section {
  flex: 1;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 20px;
  padding: 30px;
  display: flex;
  flex-direction: column;
}

.completed-orders-section {
  flex: 1;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 20px;
  padding: 30px;
  display: flex;
  flex-direction: column;
}

.orders-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 15px;
  flex: 1;
  overflow-y: auto;
  align-content: start;
}

.order-card {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 20px;
  padding: 20px;
  text-align: center;
  transition: all 0.3s;
}

.order-card.pending {
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.3) 0%, rgba(118, 75, 162, 0.3) 100%);
  border: 2px solid #667eea;
}

.order-card.highlight {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  transform: scale(1.05);
  box-shadow: 0 0 30px rgba(102, 126, 234, 0.5);
}

.order-status-badge {
  display: inline-block;
  padding: 6px 16px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: bold;
}

.order-status-badge.status-0 {
  background: rgba(244, 92, 67, 0.2);
  color: #f45c43;
}

.order-status-badge.status-1 {
  background: rgba(255, 165, 0, 0.2);
  color: #ffa500;
}

.order-number {
  font-size: 36px;
  font-weight: bold;
  color: white;
  margin-bottom: 8px;
}

.order-table {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.7);
  margin-bottom: 4px;
}

.order-time {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.5);
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.empty-icon {
  font-size: 48px;
  animation: float 3s ease-in-out infinite;
}

@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}

.empty-text {
  color: rgba(255, 255, 255, 0.7);
  font-size: 18px;
  font-weight: 500;
}

.empty-hint {
  color: rgba(255, 255, 255, 0.4);
  font-size: 14px;
}

.btn-refresh {
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
  color: white;
}
</style>
