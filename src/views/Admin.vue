<template>
  <div class="admin-container">
    <div v-if="showSyncNotification" class="sync-notification">
      {{ syncMessage }}
    </div>
    <aside class="sidebar">
      <h1>拾光调饮</h1>
      <nav>
        <div 
          v-for="item in menuItems" 
          :key="item.key"
          class="menu-item"
          :class="{ active: currentMenu === item.key }"
          @click="currentMenu = item.key"
        >
          {{ item.label }}
        </div>
      </nav>
      <div class="logout">
        <button class="btn btn-danger" @click="handleLogout">退出登录</button>
      </div>
    </aside>

    <main class="main-content">
      <header class="content-header">
        <h2>{{ currentMenuLabel }}</h2>
      </header>

      <div v-if="currentMenu === 'products'" class="content-body">
        <div class="toolbar">
          <button class="btn btn-primary" @click="showProductModal = true">添加酒品</button>
        </div>
        <div class="table-container card">
          <table>
            <thead>
              <tr>
                <th>名称</th>
                <th>分类</th>
                <th>价格</th>
                <th>库存</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="product in products" :key="product.id">
                <td>{{ product.name }}</td>
                <td>{{ product.category_name }}</td>
                <td>¥{{ formatPrice(product.price) }}</td>
                <td>{{ product.stock }}</td>
                <td>
                  <span :class="product.status === 1 ? 'status-active' : 'status-inactive'">
                    {{ product.status === 1 ? '上架' : '下架' }}
                  </span>
                </td>
                <td class="actions">
                  <button class="btn btn-primary" style="padding: 5px 10px; font-size: 12px;" @click="editProduct(product)">编辑</button>
                  <button class="btn btn-danger" style="padding: 5px 10px; font-size: 12px;" @click="deleteProduct(product.id)">删除</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div v-if="currentMenu === 'orders'" class="content-body">
        <div class="toolbar">
          <select class="input" style="width: 150px;" v-model="orderStatusFilter" @change="loadOrders">
            <option value="">全部状态</option>
            <option value="0">待制作</option>
            <option value="1">制作中</option>
            <option value="2">已完成</option>
            <option value="3">已取消</option>
          </select>
        </div>
        <div class="orders-grid">
          <div v-for="order in orders" :key="order.id" class="order-card card">
            <div class="order-header">
              <span class="order-no">{{ order.order_no }}</span>
              <span class="order-table">{{ order.takeaway === 1 ? '带走' : '直接喝' }}</span>
            </div>
            <div class="order-status" :class="'status-' + order.status">
              {{ getStatusLabel(order.status) }}
            </div>
            <div class="order-items">
              <div v-for="item in order.items" :key="item.id" class="order-item">
                <span>{{ item.product_name }} x{{ item.quantity }}</span>
              </div>
            </div>
            <div class="order-footer">
              <span class="order-total">¥{{ formatPrice(order.total_amount) }}</span>
              <div class="order-actions">
                <button v-if="order.status === 0" class="btn btn-primary" style="padding: 5px 10px; font-size: 12px;" @click="updateOrderStatus(order.id, 1)">开始制作</button>
                <button v-if="order.status === 1" class="btn btn-success" style="padding: 5px 10px; font-size: 12px;" @click="updateOrderStatus(order.id, 2)">完成</button>
                <button v-if="order.status === 0 || order.status === 1" class="btn btn-danger" style="padding: 5px 10px; font-size: 12px;" @click="updateOrderStatus(order.id, 3)">取消</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="currentMenu === 'tables'" class="content-body">
        <div class="toolbar">
          <button class="btn btn-primary" @click="showTableModal = true">添加桌台</button>
        </div>
        <div class="tables-grid">
          <div 
            v-for="table in tables" 
            :key="table.id"
            class="table-card card"
            :class="{ occupied: table.status === 1 }"
          >
            <div class="table-name">{{ table.name }}</div>
            <div class="table-capacity">{{ table.capacity }}人</div>
            <div class="table-status">{{ table.status === 0 ? '空闲' : '使用中' }}</div>
            <div class="table-actions">
              <button class="btn btn-danger" style="padding: 5px 10px; font-size: 12px;" @click="deleteTable(table.id)">删除</button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="currentMenu === 'sequence'" class="content-body">
        <div class="sequence-card card">
          <div class="sequence-display">
            <div class="sequence-label">当前序号</div>
            <div class="sequence-number">{{ currentSequence?.formatted_number || '000' }}</div>
          </div>
          <div class="sequence-actions">
            <div class="action-group">
              <label>手动设置序号</label>
              <div class="input-group">
                <input 
                  type="number" 
                  v-model="customNumber" 
                  class="input" 
                  placeholder="输入数字"
                  min="0"
                >
                <button class="btn btn-primary" @click="handleSetSequence">设置</button>
              </div>
            </div>
            <div class="action-group">
              <label>每日清零</label>
              <button class="btn btn-danger" @click="handleResetSequence">清零序号</button>
            </div>
          </div>
          <div class="sequence-info">
            <p>📌 序号格式：001、002、003...</p>
            <p>🔄 每次下单自动递增</p>
            <p>⏰ 建议每日营业结束后清零</p>
          </div>
        </div>
      </div>

      <div v-if="currentMenu === 'categories'" class="content-body">
        <div class="toolbar">
          <button class="btn btn-primary" @click="showCategoryModal = true">添加分类</button>
        </div>
        <div class="table-container card">
          <table>
            <thead>
              <tr>
                <th>分类名称</th>
                <th>排序</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="cat in categories" :key="cat.id">
                <td>{{ cat.name }}</td>
                <td>{{ cat.sort }}</td>
                <td class="actions">
                  <button class="btn btn-danger" style="padding: 5px 10px; font-size: 12px;" @click="deleteCategory(cat.id)">删除</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </main>

    <div v-if="showProductModal" class="modal-overlay" @click.self="showProductModal = false">
      <div class="modal card">
        <div class="modal-header">
          <h3>{{ editingProduct ? '编辑酒品' : '添加酒品' }}</h3>
          <button @click="showProductModal = false">×</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>名称</label>
            <input type="text" v-model="productForm.name" class="input">
          </div>
          <div class="form-group">
            <label>分类</label>
            <select v-model="productForm.category_id" class="input">
              <option v-for="cat in categories" :key="cat.id" :value="cat.id">{{ cat.name }}</option>
            </select>
          </div>
          <div class="form-group">
            <label>描述</label>
            <textarea v-model="productForm.description" class="input" rows="3"></textarea>
          </div>
          <div class="form-group">
            <label>图片</label>
            <div class="image-upload">
              <div v-if="productForm.image" class="image-preview" @click="triggerFileInput">
                <img :src="productForm.image.startsWith('http') ? productForm.image : productForm.image" alt="预览">
              </div>
              <div v-else class="image-placeholder" @click="triggerFileInput">
                <span>点击上传图片</span>
              </div>
              <input 
                type="file" 
                ref="fileInput" 
                accept="image/jpeg,image/png,image/gif,image/webp"
                @change="handleImageUpload"
                style="display: none"
              >
            </div>
          </div>
          <div class="form-group">
            <label>价格</label>
            <input type="number" v-model.number="productForm.price" class="input" step="0.01">
          </div>
          <div class="form-group">
            <label>库存</label>
            <input type="number" v-model.number="productForm.stock" class="input">
          </div>
          <div class="form-group">
            <label>状态</label>
            <select v-model="productForm.status" class="input">
              <option :value="1">上架</option>
              <option :value="0">下架</option>
            </select>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showProductModal = false">取消</button>
          <button class="btn btn-primary" @click="saveProduct">保存</button>
        </div>
      </div>
    </div>

    <div v-if="showTableModal" class="modal-overlay" @click.self="showTableModal = false">
      <div class="modal card" style="max-width: 400px;">
        <div class="modal-header">
          <h3>添加桌台</h3>
          <button @click="showTableModal = false">×</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>桌台名称</label>
            <input type="text" v-model="tableForm.name" class="input" placeholder="如：A1">
          </div>
          <div class="form-group">
            <label>容纳人数</label>
            <input type="number" v-model.number="tableForm.capacity" class="input">
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showTableModal = false">取消</button>
          <button class="btn btn-primary" @click="saveTable">保存</button>
        </div>
      </div>
    </div>

    <div v-if="showCategoryModal" class="modal-overlay" @click.self="showCategoryModal = false">
      <div class="modal card" style="max-width: 400px;">
        <div class="modal-header">
          <h3>添加分类</h3>
          <button @click="showCategoryModal = false">×</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>分类名称</label>
            <input type="text" v-model="categoryForm.name" class="input">
          </div>
          <div class="form-group">
            <label>排序</label>
            <input type="number" v-model.number="categoryForm.sort" class="input">
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showCategoryModal = false">取消</button>
          <button class="btn btn-primary" @click="saveCategory">保存</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { categoriesApi, productsApi, tablesApi, ordersApi, uploadApi, sequenceApi } from '@/api'
import useWebSocket from '@/services/websocket'

const formatPrice = (price) => {
  const num = parseFloat(price) || 0
  return num.toFixed(2)
}

const ws = useWebSocket()

const router = useRouter()
const currentMenu = ref('orders')
const orderStatusFilter = ref('')

const categories = ref([])
const products = ref([])
const tables = ref([])
const orders = ref([])
const wsConnected = ref(false)
const showSyncNotification = ref(false)
const syncMessage = ref('')
const currentSequence = ref(null)
const showResetConfirm = ref(false)
const customNumber = ref('')

const showProductModal = ref(false)
const showTableModal = ref(false)
const showCategoryModal = ref(false)
const editingProduct = ref(null)
const fileInput = ref(null)

const productForm = ref({
  category_id: null,
  name: '',
  description: '',
  image: '',
  price: 0,
  stock: 0,
  status: 1,
  sort: 0
})

const tableForm = ref({
  name: '',
  capacity: 2
})

const categoryForm = ref({
  name: '',
  sort: 0
})

const menuItems = [
  { key: 'orders', label: '订单管理' },
  { key: 'products', label: '酒品管理' },
  { key: 'categories', label: '分类管理' },
  { key: 'sequence', label: '序号管理' }
]

const currentMenuLabel = computed(() => {
  return menuItems.find(m => m.key === currentMenu.value)?.label || ''
})

onMounted(async () => {
  const user = localStorage.getItem('user')
  if (!user) {
    router.push('/login')
    return
  }
  await loadData()
  initWebSocket()
})

onUnmounted(() => {
  ws.disconnect()
})

const initWebSocket = () => {
  ws.connect()
  
  ws.on('connected', () => {
    wsConnected.value = true
    console.log('实时同步已连接')
  })
  
  ws.on('disconnected', () => {
    wsConnected.value = false
    console.log('实时同步已断开')
  })
  
  ws.on('error', (data) => {
    console.error('实时同步错误:', data.error)
  })
  
  ws.on('order:update', handleOrderUpdate)
  ws.on('sequence:update', handleSequenceUpdate)
  ws.on('sequence:reset', handleSequenceUpdate)
}

const showNotification = (message) => {
  syncMessage.value = message
  showSyncNotification.value = true
  setTimeout(() => {
    showSyncNotification.value = false
  }, 3000)
}

const handleOrderUpdate = (data) => {
  const { action, order } = data
  console.log('订单更新:', action, order)
  
  switch (action) {
    case 'created':
      orders.value.unshift({
        ...order,
        total_amount: parseFloat(order.total_amount) || 0
      })
      showNotification(`新订单：${order.order_no}`)
      break
    case 'updated':
      const updateIndex = orders.value.findIndex(o => o.id === order.id)
      if (updateIndex > -1) {
        orders.value[updateIndex] = {
          ...order,
          total_amount: parseFloat(order.total_amount) || 0
        }
        showNotification(`订单 ${order.order_no} 已更新`)
      }
      break
  }
}

const loadData = async () => {
  try {
    const [catRes, prodRes, seqRes] = await Promise.all([
      categoriesApi.getAll(),
      productsApi.getAll(),
      sequenceApi.getCurrent()
    ])
    if (catRes.success) categories.value = catRes.data
    if (prodRes.success) {
      products.value = prodRes.data.map(p => ({
        ...p,
        price: parseFloat(p.price) || 0,
        stock: parseInt(p.stock) || 0
      }))
    }
    if (seqRes.success) currentSequence.value = seqRes.data
    if (categories.value.length > 0) productForm.value.category_id = categories.value[0].id
  } catch (error) {
    console.error('加载数据失败:', error)
  }
  await loadOrders()
}

const loadSequence = async () => {
  try {
    const res = await sequenceApi.getCurrent()
    if (res.success) currentSequence.value = res.data
  } catch (error) {
    console.error('加载序号失败:', error)
  }
}

const handleResetSequence = async () => {
  if (!confirm('确定要将序号清零吗？此操作不可撤销！')) {
    return
  }
  try {
    const res = await sequenceApi.reset()
    if (res.success) {
      showNotification('序号已清零')
      currentSequence.value = res.data
    }
  } catch (error) {
    console.error('清零序号失败:', error)
    alert('清零序号失败')
  }
}

const handleSetSequence = async () => {
  const num = parseInt(customNumber.value)
  if (isNaN(num) || num < 0) {
    alert('请输入有效的正整数')
    return
  }
  try {
    const res = await sequenceApi.set(num)
    if (res.success) {
      showNotification(`序号已设置为 ${res.data.formatted_number}`)
      currentSequence.value = res.data
      customNumber.value = ''
    }
  } catch (error) {
    console.error('设置序号失败:', error)
    alert('设置序号失败')
  }
}

const handleSequenceUpdate = (data) => {
  console.log('序号更新:', data)
  if (currentSequence.value) {
    currentSequence.value = {
      ...currentSequence.value,
      current_number: data.current_number,
      formatted_number: data.formatted_number
    }
  }
}

const loadOrders = async () => {
  try {
    const params = {}
    if (orderStatusFilter.value !== '') params.status = orderStatusFilter.value
    const res = await ordersApi.getAll(params)
    if (res.success) {
      orders.value = await Promise.all(
        res.data.map(async order => {
          const detailRes = await ordersApi.getById(order.id)
          if (detailRes.success) {
            return {
              ...order,
              total_amount: parseFloat(order.total_amount) || 0,
              items: detailRes.data.items.map(item => ({
                ...item,
                price: parseFloat(item.price) || 0,
                subtotal: parseFloat(item.subtotal) || 0
              }))
            }
          }
          return order
        })
      )
    }
  } catch (error) {
    console.error('加载订单失败:', error)
  }
}

const getStatusLabel = (status) => {
  const labels = { 0: '待制作', 1: '制作中', 2: '已完成', 3: '已取消' }
  return labels[status] || ''
}

const editProduct = (product) => {
  editingProduct.value = product
  productForm.value = {
    ...product,
    price: parseFloat(product.price) || 0,
    stock: parseInt(product.stock) || 0
  }
  showProductModal.value = true
}

const triggerFileInput = () => {
  fileInput.value.click()
}

const handleImageUpload = async (event) => {
  const file = event.target.files[0]
  if (!file) return

  try {
    const formData = new FormData()
    formData.append('image', file)
    
    const res = await uploadApi.uploadImage(formData)
    if (res.success) {
      productForm.value.image = res.data.url
    }
  } catch (error) {
    console.error('图片上传失败:', error)
    alert('图片上传失败，请重试')
  }
}

const saveProduct = async () => {
  try {
    if (editingProduct.value) {
      await productsApi.update(editingProduct.value.id, productForm.value)
    } else {
      await productsApi.create(productForm.value)
    }
    showProductModal.value = false
    editingProduct.value = null
    resetProductForm()
    await loadData()
  } catch (error) {
    alert('保存失败')
  }
}

const deleteProduct = async (id) => {
  if (!confirm('确定要删除这个酒品吗？')) {
    return
  }
  try {
    await productsApi.delete(id)
    await loadData()
  } catch (error) {
    alert('删除失败')
  }
}

const resetProductForm = () => {
  productForm.value = {
    category_id: categories.value.length > 0 ? categories.value[0].id : null,
    name: '',
    description: '',
    image: '',
    price: 0,
    stock: 0,
    status: 1,
    sort: 0
  }
}

const saveTable = async () => {
  try {
    await tablesApi.create(tableForm.value)
    showTableModal.value = false
    tableForm.value = { name: '', capacity: 2 }
    await loadData()
  } catch (error) {
    alert('保存失败')
  }
}

const deleteTable = async (id) => {
  if (!confirm('确定要删除这个桌台吗？')) {
    return
  }
  try {
    await tablesApi.delete(id)
    await loadData()
  } catch (error) {
    alert('删除失败')
  }
}

const saveCategory = async () => {
  try {
    await categoriesApi.create(categoryForm.value)
    showCategoryModal.value = false
    categoryForm.value = { name: '', sort: 0 }
    await loadData()
  } catch (error) {
    alert('保存失败')
  }
}

const deleteCategory = async (id) => {
  if (!confirm('确定要删除这个分类吗？')) {
    return
  }
  try {
    await categoriesApi.delete(id)
    await loadData()
  } catch (error) {
    alert('删除失败')
  }
}

const updateOrderStatus = async (id, status) => {
  try {
    await ordersApi.updateStatus(id, status)
    await loadOrders()
  } catch (error) {
    alert('更新失败')
  }
}

const handleLogout = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  router.push('/login')
}
</script>

<style scoped>
.sync-notification {
  position: fixed;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 12px 24px;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  z-index: 9999;
  animation: slideDown 0.3s ease-out;
}

@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}

.admin-container {
  display: flex;
  min-height: 100vh;
}

.sidebar {
  width: 240px;
  background: rgba(255, 255, 255, 0.05);
  padding: 20px;
  display: flex;
  flex-direction: column;
}

.sidebar h1 {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  margin-bottom: 30px;
}

.menu-item {
  padding: 12px 16px;
  border-radius: 8px;
  margin-bottom: 8px;
  cursor: pointer;
  transition: all 0.3s;
}

.menu-item:hover, .menu-item.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.logout {
  margin-top: auto;
}

.main-content {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
}

.content-header {
  margin-bottom: 20px;
}

.toolbar {
  margin-bottom: 20px;
  display: flex;
  gap: 10px;
}

.table-container {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th, td {
  padding: 12px;
  text-align: left;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

th {
  opacity: 0.7;
}

.status-active {
  color: #38ef7d;
}

.status-inactive {
  color: #f45c43;
}

.actions {
  display: flex;
  gap: 8px;
}

.orders-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 20px;
}

.order-card {
  padding: 16px;
}

.order-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 10px;
}

.order-no {
  font-weight: bold;
}

.order-table {
  background: rgba(255, 255, 255, 0.1);
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 12px;
}

.order-status {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  margin-bottom: 10px;
}

.order-status.status-0 { background: #f59e0b; }
.order-status.status-1 { background: #3b82f6; }
.order-status.status-2 { background: #10b981; }
.order-status.status-3 { background: #ef4444; }

.order-items {
  margin-bottom: 10px;
}

.order-item {
  font-size: 14px;
  opacity: 0.8;
  padding: 4px 0;
}

.order-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 10px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.order-total {
  font-size: 18px;
  font-weight: bold;
  color: #38ef7d;
}

.order-actions {
  display: flex;
  gap: 8px;
}

.tables-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 20px;
}

.table-card {
  padding: 20px;
  text-align: center;
}

.table-card.occupied {
  border: 2px solid #f45c43;
}

.table-card .table-name {
  font-size: 24px;
  font-weight: bold;
  margin-bottom: 10px;
}

.table-card .table-status {
  margin-bottom: 15px;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal {
  width: 100%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
}

.sequence-card {
  max-width: 600px;
  margin: 0 auto;
  text-align: center;
  padding: 40px;
}

.sequence-display {
  margin-bottom: 40px;
}

.sequence-label {
  font-size: 18px;
  color: rgba(255, 255, 255, 0.7);
  margin-bottom: 10px;
}

.sequence-number {
  font-size: 80px;
  font-weight: bold;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  line-height: 1;
}

.sequence-actions {
  display: flex;
  flex-direction: column;
  gap: 30px;
  margin-bottom: 40px;
}

.action-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
  align-items: center;
}

.action-group label {
  font-size: 16px;
  color: white;
}

.input-group {
  display: flex;
  gap: 10px;
}

.input-group .input {
  width: 150px;
  text-align: center;
}

.sequence-info {
  background: rgba(255, 255, 255, 0.05);
  padding: 20px;
  border-radius: 12px;
  text-align: left;
}

.sequence-info p {
  margin: 8px 0;
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.modal-header button {
  background: none;
  border: none;
  color: white;
  font-size: 24px;
  cursor: pointer;
}

.modal-body {
  margin-bottom: 20px;
}

.form-group {
  margin-bottom: 16px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  font-size: 14px;
}

.image-upload {
  cursor: pointer;
}

.image-preview, .image-placeholder {
  width: 100%;
  height: 200px;
  border: 2px dashed rgba(255, 255, 255, 0.3);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.05);
  transition: all 0.3s;
}

.image-preview:hover, .image-placeholder:hover {
  border-color: #667eea;
  background: rgba(102, 126, 234, 0.1);
}

.image-preview img {
  max-width: 100%;
  max-height: 100%;
  object-fit: cover;
  border-radius: 6px;
}

.image-placeholder span {
  color: rgba(255, 255, 255, 0.5);
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
