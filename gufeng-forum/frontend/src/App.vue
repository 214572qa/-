<template>
  <div class="app-layout">
    <header class="app-header">
      <div class="header-container">
        <RouterLink to="/" class="brand">
          <h1>诗词论坛</h1>
        </RouterLink>
        
        <nav class="nav-menu">
          <RouterLink to="/" class="nav-item">首页</RouterLink>
          <RouterLink to="/posts" class="nav-item">帖子</RouterLink>
          <RouterLink to="/poems" class="nav-item">诗词</RouterLink>
          <RouterLink to="/new" class="nav-item">发布</RouterLink>
          <RouterLink to="/messages" class="nav-item">私信</RouterLink>
        </nav>

        <!-- 搜索框 -->
        <div class="search-container">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索帖子或诗词"
            @keyup.enter="handleSearch"
            clearable
            class="search-input"
          >
            <template #suffix>
              <el-icon @click="handleSearch" style="cursor: pointer">
                <Search />
              </el-icon>
            </template>
          </el-input>
        </div>

        <div class="user-section">
          <template v-if="isAuthed">
            <RouterLink :to="`/profile/${userId}`" class="user-profile">
              <el-avatar :size="32" :src="getFullAvatarUrl(userAvatar)" :key="userAvatar">{{ username.charAt(0).toUpperCase() }}</el-avatar>
              <span class="username" :key="username">{{ username }}</span>
            </RouterLink>
            <el-button size="small" @click="logout">退出</el-button>
          </template>
          <template v-else>
            <RouterLink to="/login">
              <el-button type="primary" size="small">登录</el-button>
            </RouterLink>
            <RouterLink to="/register">
              <el-button size="small">注册</el-button>
            </RouterLink>
          </template>
        </div>
      </div>
    </header>
    
    <main class="app-main">
      <RouterView :key="$route.fullPath" />
    </main>
    
    <footer class="app-footer">
      <div class="footer-content">
        <p>诗词论坛 - 分享诗词之美</p>
        <p class="copyright">© 2025 All Rights Reserved</p>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { Search } from '@element-plus/icons-vue';

const router = useRouter();
const route = useRoute();
const username = ref(localStorage.getItem('username') || '');
const userId = ref(localStorage.getItem('userId') || '');
const userAvatar = ref(localStorage.getItem('avatar') || '');
const isAuthed = computed(() => !!localStorage.getItem('token'));
const searchKeyword = ref('');

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('username');
  localStorage.removeItem('userId');
  localStorage.removeItem('avatar');
  username.value = '';
  userId.value = '';
  userAvatar.value = '';
  router.push('/');
}

function handleSearch() {
  if (!searchKeyword.value.trim()) return;
  if (route.path === '/search' && route.query.q === searchKeyword.value) return;
  router.push({ path: '/search', query: { q: searchKeyword.value } });
}

// 更新用户信息的统一方法
function updateUserInfo() {
  username.value = localStorage.getItem('username') || '';
  userId.value = localStorage.getItem('userId') || '';
  userAvatar.value = localStorage.getItem('avatar') || '';
}

// 监听localStorage变化，实现头像实时同步
onMounted(() => {
  // 监听storage事件（跨标签页同步）
  window.addEventListener('storage', (e) => {
    if (['username', 'userId', 'avatar'].includes(e.key)) {
      updateUserInfo();
      // 如果用户名发生变化，触发自定义事件通知其他组件
      if (e.key === 'username') {
        window.dispatchEvent(new CustomEvent('usernameUpdated', { 
          detail: { username: e.newValue || '' } 
        }));
      }
    }
  });
  
  // 监听自定义事件（同标签页内同步）
  window.addEventListener('avatarUpdated', (e) => {
    userAvatar.value = e.detail.avatar || '';
    // 同时更新localStorage确保一致性
    if (e.detail.avatar) {
      localStorage.setItem('avatar', e.detail.avatar);
    }
  });
  
  // 监听登录成功事件
  window.addEventListener('loginSuccess', () => {
    updateUserInfo();
    // 触发用户名更新事件，通知其他组件
    window.dispatchEvent(new CustomEvent('usernameUpdated', { 
      detail: { username: localStorage.getItem('username') || '' } 
    }));
  });
});

// 获取完整的头像URL - 确保头像可以正确显示
function getFullAvatarUrl(avatarUrl) {
  if (!avatarUrl) return '';
  // 如果已经是完整URL，直接返回
  if (avatarUrl.startsWith('http')) return avatarUrl;
  // 如果是相对路径，拼接完整URL
  return `http://localhost:3001${avatarUrl}`;
}
</script>

<style scoped>
@import './styles/modern.css';

.app-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: var(--bg-secondary);
}

.app-header {
  background: var(--bg-primary);
  border-bottom: 1px solid var(--border-color);
  box-shadow: var(--shadow-light);
  position: sticky;
  top: 0;
  z-index: 100;
}

.header-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 var(--spacing-md);
  display: flex;
  align-items: center;
  height: 60px;
  gap: var(--spacing-lg);
}

.brand {
  text-decoration: none;
  color: var(--text-primary);
}

.brand h1 {
  font-size: 20px;
  font-weight: 600;
  margin: 0;
  color: var(--primary-color);
}

.nav-menu {
  display: flex;
  gap: var(--spacing-lg);
}

.nav-item {
  padding: var(--spacing-sm) var(--spacing-md);
  border-radius: var(--radius-medium);
  font-weight: 500;
  transition: all 0.2s ease;
  color: var(--text-secondary);
}

.nav-item:hover,
.nav-item.router-link-active {
  color: var(--primary-color);
  background-color: var(--primary-light);
}

.search-container {
  flex: 1;
  max-width: 400px;
  margin: 0 var(--spacing-md);
}

.search-input {
  width: 100%;
}

.search-input :deep(.el-input__wrapper) {
  border-radius: var(--radius-large);
  border: 1px solid var(--border-color);
  transition: all 0.2s ease;
}

.search-input :deep(.el-input__wrapper):hover {
  border-color: var(--border-hover);
}

.search-input :deep(.el-input__wrapper.is-focus) {
  border-color: var(--primary-color);
  box-shadow: 0 0 0 2px rgba(0, 161, 214, 0.1);
}

.user-section {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
}

.user-profile {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-sm) var(--spacing-md);
  border-radius: var(--radius-medium);
  transition: all 0.2s ease;
  color: var(--text-primary);
  text-decoration: none;
}

.user-profile:hover {
  background-color: var(--bg-hover);
  color: var(--text-primary);
}

.username {
  font-weight: 500;
  font-size: 14px;
}

.app-main {
  flex: 1;
  max-width: 1200px;
  margin: 0 auto;
  padding: var(--spacing-lg) var(--spacing-md);
  width: 100%;
}

.app-footer {
  background: var(--bg-primary);
  border-top: 1px solid var(--border-color);
  margin-top: auto;
}

.footer-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: var(--spacing-lg) var(--spacing-md);
  text-align: center;
  color: var(--text-secondary);
}

.footer-content p {
  margin: 0;
}

.copyright {
  font-size: 12px;
  margin-top: var(--spacing-sm) !important;
  color: var(--text-tertiary);
}

/* 响应式设计 */
@media (max-width: 768px) {
  .header-container {
    padding: 0 var(--spacing-sm);
    gap: var(--spacing-sm);
  }
  
  .nav-menu {
    display: none;
  }
  
  .search-container {
    flex: 1;
    margin: 0 var(--spacing-sm);
  }
  
  .brand h1 {
    font-size: 18px;
  }
  
  .app-main {
    padding: var(--spacing-md) var(--spacing-sm);
  }
}

@media (max-width: 480px) {
  .user-section {
    gap: var(--spacing-sm);
  }
  
  .username {
    display: none;
  }
}
</style>
