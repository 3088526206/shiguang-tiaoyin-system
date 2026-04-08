<template>
  <div class="customer-container">
    <div v-if="showOrderNo" class="order-no-modal-overlay" @click.self="showOrderNo = false">
      <div class="order-no-modal card">
        <h2>订单提交成功！</h2>
        <div class="order-no-display">{{ lastOrderNo }}</div>
        <p>请记住您的取餐号，等待叫号取餐</p>
        <div class="modal-buttons">
          <button class="btn" @click="showOrderNo = false">继续点餐</button>
          <button class="btn btn-primary" @click="goToCallDisplay">查看叫号</button>
        </div>
      </div>
    </div>
    
    <header class="header">
      <h1>拾光调饮</h1>
      <div class="header-right">
        <button class="btn btn-call" @click="goToCallDisplay">叫号展示</button>
        <router-link to="/login" class="admin-link">管理后台</router-link>
      </div>
    </header>

    <div v-if="selectedTakeaway === null" class="table-selection">
      <h2>请选择取餐方式</h2>
      <div class="tables-grid">
        <div 
          class="table-item available"
          @click="selectTakeaway(0)"
        >
          <div class="table-name">直接喝</div>
          <div class="table-capacity">店内享用</div>
        </div>
        <div 
          class="table-item available"
          @click="selectTakeaway(1)"
        >
          <div class="table-name">带走</div>
          <div class="table-capacity">打包带走</div>
        </div>
      </div>
    </div>

    <div v-else class="order-container">
      <div class="current-table">
        <span>取餐方式：{{ selectedTakeaway === 1 ? '带走' : '直接喝' }}</span>
        <button class="btn btn-danger" @click="cancelTakeaway">重新选择</button>
      </div>

      <div class="main-content">
        <div class="products-section">
          <div class="categories">
            <div 
              v-for="cat in categories" 
              :key="cat.id"
              class="category-item"
              :class="{ active: currentCategory === cat.id }"
              @click="currentCategory = cat.id"
            >
              {{ cat.name }}
            </div>
          </div>

          <div class="products-grid">
            <div 
              v-for="product in filteredProducts" 
              :key="product.id"
              class="product-card card"
              @click="addToCart(product)"
            >
              <div 
                v-if="product.image" 
                class="product-image product-image-has-img"
              >
                <img 
                  :src="product.image" 
                  :alt="product.name || '商品图片'"
                >
              </div>
              <div 
                v-else 
                class="product-image"
                :style="{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }"
              >
                {{ product.name ? product.name.charAt(0) : '🍷' }}
              </div>
              <div class="product-info">
                <h3>{{ product.name }}</h3>
                <p>{{ product.description }}</p>
                <div class="product-price">¥{{ formatPrice(product.price) }}</div>
              </div>
            </div>
          </div>
        </div>

        <div class="cart-section">
          <div class="cart-header">
            <h3>购物车</h3>
            <button v-if="cart.length > 0" class="btn btn-danger btn-sm" @click="clearCart">清空</button>
          </div>
          
          <div v-if="cart.length === 0" class="cart-empty">购物车是空的</div>
          <div v-else class="cart-items">
            <div 
              v-for="(item, index) in cart" 
              :key="item.id"
              class="cart-item"
            >
              <div class="cart-item-info">
                <div class="cart-item-name">{{ item.name }}</div>
                <div class="cart-item-price">¥{{ formatPrice(item.price) }}</div>
              </div>
              <div class="cart-item-quantity">
                <button class="qty-btn" @click="updateQuantity(index, -1)">-</button>
                <span class="qty">{{ item.quantity }}</span>
                <button class="qty-btn" @click="updateQuantity(index, 1)">+</button>
              </div>
            </div>
          </div>
          
          <div class="cart-footer">
            <div class="cart-total">
              <span>合计：</span>
              <span class="total-price">¥{{ formatPrice(totalAmount) }}</span>
            </div>
            <button 
              class="btn btn-primary btn-large"
              :disabled="cart.length === 0"
              @click="submitOrder"
            >
              提交订单
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import axios from 'axios'
import { useRouter } from 'vue-router'

const router = useRouter()

const categories = ref([])
const products = ref([])
const cart = ref([])
const currentCategory = ref(null)
const selectedTakeaway = ref(null)
const showOrderNo = ref(false)
const lastOrderNo = ref('')

const filteredProducts = computed(() => {
  if (!currentCategory.value) return products.value
  return products.value.filter(p => p.category_id === currentCategory.value)
})

const totalAmount = computed(() => {
  return cart.value.reduce((sum, item) => {
    const price = Number(item.price) || 0
    return sum + price * item.quantity
  }, 0)
})

const formatPrice = (price) => {
  const numPrice = Number(price) || 0
  return numPrice.toFixed(2)
}

const loadData = async () => {
  try {
    const [categoriesRes, productsRes] = await Promise.all([
      axios.get('/api/categories'),
      axios.get('/api/products')
    ])
    categories.value = categoriesRes.data.data
    products.value = productsRes.data.data.map(product => ({
      ...product,
      price: Number(product.price) || 0
    }))
    if (categories.value.length > 0 && !currentCategory.value) {
      currentCategory.value = categories.value[0].id
    }
  } catch (error) {
    console.error('加载数据失败:', error)
  }
}

const selectTakeaway = (takeaway) => {
  selectedTakeaway.value = takeaway
}

const cancelTakeaway = () => {
  if (cart.value.length > 0) {
    if (!confirm('重新选择将清空购物车，确定吗？')) {
      return
    }
  }
  selectedTakeaway.value = null
  cart.value = []
}

const addToCart = (product) => {
  const existing = cart.value.find(item => item.id === product.id)
  if (existing) {
    existing.quantity++
  } else {
    cart.value.push({ 
      ...product, 
      price: Number(product.price) || 0,
      quantity: 1 
    })
  }
}

const updateQuantity = (index, delta) => {
  const item = cart.value[index]
  item.quantity += delta
  if (item.quantity <= 0) {
    cart.value.splice(index, 1)
  }
}

const clearCart = () => {
  if (!confirm('确定清空购物车吗？')) {
    return
  }
  cart.value = []
}

const submitOrder = async () => {
  if (cart.value.length === 0) return
  
  try {
    const orderItems = cart.value.map(item => ({
      product_id: item.id,
      product_name: item.name || '',
      product_image: item.image || '',
      quantity: item.quantity,
      price: Number(item.price) || 0
    }))
    
    const res = await axios.post('/api/orders', {
      table_id: null,
      takeaway: selectedTakeaway.value,
      items: orderItems
    })
    
    if (res.data.success) {
      lastOrderNo.value = res.data.data.order_no
      showOrderNo.value = true
      cart.value = []
    }
  } catch (error) {
    console.error('提交订单失败:', error)
    alert('提交订单失败，请重试')
  }
}

const goToCallDisplay = () => {
  router.push('/call-display')
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.customer-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 40px;
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.header h1 {
  font-size: 32px;
  font-weight: bold;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.header-right {
  display: flex;
  gap: 16px;
  align-items: center;
}

.btn-sm {
  padding: 8px 16px;
  font-size: 14px;
}

.btn-large {
  width: 100%;
  padding: 16px 32px;
  font-size: 18px;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.admin-link {
  color: rgba(255, 255, 255, 0.7);
  text-decoration: none;
  font-weight: 500;
  transition: color 0.3s;
}

.admin-link:hover {
  color: white;
}

.table-selection {
  flex: 1;
  padding: 40px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.table-selection h2 {
  margin-bottom: 30px;
  font-size: 28px;
}

.tables-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 20px;
  max-width: 800px;
  width: 100%;
}

.table-item {
  padding: 30px 20px;
  border-radius: 20px;
  text-align: center;
  cursor: pointer;
  transition: transform 0.3s;
}

.table-item.available {
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
}

.table-item:hover {
  transform: scale(1.05);
}

.table-name {
  font-size: 28px;
  font-weight: bold;
  margin-bottom: 8px;
}

.table-capacity {
  font-size: 16px;
  opacity: 0.9;
}

.order-container {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.current-table {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 40px;
  background: rgba(255, 255, 255, 0.05);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.current-table span {
  font-size: 18px;
  font-weight: 500;
}

.main-content {
  flex: 1;
  display: flex;
  gap: 24px;
  padding: 24px 40px;
}

.products-section {
  flex: 2;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.categories {
  display: flex;
  gap: 12px;
  overflow-x: auto;
  padding-bottom: 8px;
}

.category-item {
  padding: 10px 20px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.1);
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.3s;
  font-weight: 500;
}

.category-item:hover {
  background: rgba(255, 255, 255, 0.15);
}

.category-item.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.products-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 20px;
  flex: 1;
}

.product-card {
  cursor: pointer;
  transition: transform 0.3s;
  overflow: hidden;
}

.product-card:hover {
  transform: translateY(-4px);
}

.product-image {
  width: 100%;
  height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 60px;
  border-radius: 16px;
  margin-bottom: 12px;
  overflow: hidden;
}

.product-image-has-img {
  padding: 0;
}

.product-image img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  border-radius: 16px;
  background: rgba(0, 0, 0, 0.2);
}

.product-info h3 {
  font-size: 18px;
  margin-bottom: 8px;
}

.product-info p {
  font-size: 14px;
  opacity: 0.7;
  margin-bottom: 12px;
}

.product-price {
  font-size: 20px;
  font-weight: bold;
  color: #38ef7d;
}

.cart-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 320px;
}

.cart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.cart-header h3 {
  font-size: 20px;
}

.cart-empty {
  text-align: center;
  padding: 40px;
  color: rgba(255, 255, 255, 0.5);
}

.cart-items {
  flex: 1;
  overflow-y: auto;
  margin-bottom: 16px;
}

.cart-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  margin-bottom: 12px;
}

.cart-item-info {
  flex: 1;
}

.cart-item-name {
  font-weight: 600;
  margin-bottom: 4px;
}

.cart-item-price {
  color: #38ef7d;
  font-weight: 500;
}

.cart-item-quantity {
  display: flex;
  align-items: center;
  gap: 12px;
}

.qty-btn {
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.1);
  color: white;
  font-size: 18px;
  cursor: pointer;
  transition: background 0.3s;
}

.qty-btn:hover {
  background: rgba(255, 255, 255, 0.2);
}

.qty {
  min-width: 30px;
  text-align: center;
  font-weight: 600;
  font-size: 18px;
}

.cart-footer {
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  padding-top: 16px;
}

.cart-total {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  font-size: 20px;
  font-weight: 600;
}

.total-price {
  color: #38ef7d;
  font-size: 24px;
}

.order-no-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.order-no-modal {
  text-align: center;
  max-width: 400px;
  width: 100%;
}

.order-no-modal h2 {
  font-size: 28px;
  margin-bottom: 20px;
  color: #38ef7d;
}

.order-no-display {
  font-size: 72px;
  font-weight: bold;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin-bottom: 16px;
}

.order-no-modal p {
  font-size: 18px;
  opacity: 0.8;
  margin-bottom: 32px;
}

.modal-buttons {
  display: flex;
  gap: 12px;
}

.modal-buttons .btn {
  flex: 1;
}

@media (max-width: 900px) {
  .main-content {
    flex-direction: column;
  }
  
  .cart-section {
    min-width: auto;
  }
}

@media (max-width: 768px) {
  .header {
    padding: 16px 20px;
  }
  
  .header h1 {
    font-size: 24px;
  }
  
  .current-table {
    padding: 12px 20px;
  }
  
  .main-content {
    padding: 16px 20px;
  }
  
  .table-selection {
    padding: 30px 20px;
  }
  
  .tables-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .table-item {
    padding: 25px 15px;
  }
  
  .table-name {
    font-size: 22px;
  }
  
  .products-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .product-image {
    height: 160px;
  }
}

@media (max-width: 480px) {
  .header h1 {
    font-size: 20px;
  }
  
  .btn {
    padding: 10px 16px;
    font-size: 14px;
  }
  
  .table-selection h2 {
    font-size: 22px;
  }
  
  .tables-grid {
    grid-template-columns: 1fr;
  }
  
  .product-image {
    height: 140px;
  }
  
  .modal-buttons {
    flex-direction: column;
  }
  
  .modal-buttons .btn {
    width: 100%;
  }
}
</style>
