<template>
  <div class="auth-shell">
    <div class="auth-bg-shape auth-bg-shape-a" />
    <div class="auth-bg-shape auth-bg-shape-b" />

    <div class="auth-content">
      <section class="hero-panel">
        <p class="hero-kicker">Smart Tutoring Platform</p>
        <h1>让每一次学习匹配，都更精准</h1>
        <p class="hero-desc">
          面向学生、老师和管理员的一体化家教预约平台，覆盖智能匹配、预约排课、评价反馈与认证审核。
        </p>
        <div class="hero-points fade-stagger">
          <div class="hero-point">
            <strong>地区 + 学科双维匹配</strong>
            <span>同区优先，同市次之，同省兜底</span>
          </div>
          <div class="hero-point">
            <strong>预约到支付闭环</strong>
            <span>支付后生效，授课完成自动结算</span>
          </div>
          <div class="hero-point">
            <strong>认证与反馈可追溯</strong>
            <span>资质、截图、审核结果一站式管理</span>
          </div>
        </div>
      </section>

      <a-card class="auth-card" :bordered="false">
        <div class="card-header">
          <h2>欢迎登录</h2>
          <p>请使用账号、密码和角色进入系统</p>
        </div>

        <a-form ref="formRef" layout="vertical" :model="formState" :rules="rules" @finish="handleSubmit">
          <a-form-item label="账号" name="account">
            <a-input v-model:value="formState.account" size="large" placeholder="手机号或邮箱" />
          </a-form-item>

          <a-form-item label="密码" name="password">
            <a-input-password v-model:value="formState.password" size="large" placeholder="请输入 6-16 位密码" />
          </a-form-item>

          <a-form-item label="角色" name="role">
            <a-radio-group v-model:value="formState.role" class="role-group">
              <a-radio-button v-for="item in roleOptions" :key="item.value" :value="item.value">
                {{ item.label }}
              </a-radio-button>
            </a-radio-group>
          </a-form-item>

          <a-form-item>
            <a-button type="primary" html-type="submit" block size="large" :loading="loading">登录</a-button>
          </a-form-item>
        </a-form>

        <div class="auth-footer">
          <span>还没有账号？</span>
          <router-link to="/register">立即注册</router-link>
        </div>
      </a-card>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { useAuthStore } from '@/stores/auth'
import { HOME_ROUTE_BY_ROLE, ROLE_OPTIONS } from '@/constants/roles'
import { accountValidator, passwordValidator } from '@/utils/validators'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const loading = ref(false)
const formRef = ref()
const roleOptions = ROLE_OPTIONS

const formState = reactive({
  account: '',
  password: '',
  role: '',
})

const rules = {
  account: [{ validator: accountValidator, trigger: 'blur' }],
  password: [{ validator: passwordValidator, trigger: 'blur' }],
  role: [{ required: true, message: '请选择角色', trigger: 'change' }],
}

async function handleSubmit() {
  loading.value = true
  try {
    const user = await authStore.login({ ...formState })
    message.success('登录成功')

    const redirectPath = route.query.redirect
    if (typeof redirectPath === 'string' && redirectPath.startsWith('/')) {
      router.replace(redirectPath)
      return
    }
    router.replace(HOME_ROUTE_BY_ROLE[user.role] || '/login')
  } catch (error) {
    message.error(error?.message || '登录失败，请检查账号信息')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-shell {
  position: relative;
  min-height: 100vh;
  overflow: hidden;
  padding: 24px;
  display: grid;
  place-items: center;
  background: linear-gradient(130deg, #eff6ff 0%, #ecfeff 52%, #eefaf2 100%);
}

.auth-bg-shape {
  position: absolute;
  border-radius: 50%;
  filter: blur(2px);
  pointer-events: none;
}

.auth-bg-shape-a {
  width: 420px;
  height: 420px;
  left: -120px;
  top: -120px;
  background: radial-gradient(circle, rgba(56, 189, 248, 0.28), rgba(56, 189, 248, 0));
}

.auth-bg-shape-b {
  width: 380px;
  height: 380px;
  right: -100px;
  bottom: -90px;
  background: radial-gradient(circle, rgba(16, 185, 129, 0.28), rgba(16, 185, 129, 0));
}

.auth-content {
  position: relative;
  z-index: 1;
  width: min(1080px, 100%);
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 24px;
}

.hero-panel {
  border-radius: 20px;
  padding: 28px;
  color: #0f355f;
  background:
    linear-gradient(145deg, rgba(255, 255, 255, 0.78), rgba(255, 255, 255, 0.92)),
    linear-gradient(160deg, rgba(30, 64, 175, 0.12), rgba(6, 182, 212, 0.08));
  border: 1px solid rgba(31, 111, 235, 0.16);
  box-shadow: 0 14px 30px rgba(30, 64, 175, 0.12);
}

.hero-kicker {
  margin: 0;
  color: #2f6ca6;
  text-transform: uppercase;
  letter-spacing: 0.6px;
  font-size: 12px;
  font-weight: 700;
}

.hero-panel h1 {
  margin: 10px 0 12px;
  font-size: 34px;
  line-height: 1.25;
}

.hero-desc {
  margin: 0;
  color: #3f5670;
  line-height: 1.8;
}

.hero-points {
  margin-top: 20px;
  display: grid;
  gap: 12px;
}

.hero-point {
  border-radius: 12px;
  padding: 12px 14px;
  background: rgba(255, 255, 255, 0.7);
  border: 1px solid rgba(31, 111, 235, 0.13);
}

.hero-point strong {
  display: block;
  font-size: 15px;
  color: #134b86;
}

.hero-point span {
  color: #5f738a;
  font-size: 13px;
}

.auth-card {
  border-radius: 20px;
  border: 1px solid rgba(31, 111, 235, 0.18);
  box-shadow: 0 16px 34px rgba(16, 24, 40, 0.12);
}

.card-header {
  margin-bottom: 10px;
}

.card-header h2 {
  margin: 0;
  font-size: 28px;
  color: #113b73;
}

.card-header p {
  margin: 8px 0 0;
  color: #5a6e85;
}

.role-group {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
}

.auth-footer {
  text-align: center;
  color: #5d6f84;
}

.auth-footer a {
  margin-left: 4px;
  color: var(--edu-primary);
  font-weight: 600;
}

@media (max-width: 960px) {
  .auth-content {
    grid-template-columns: 1fr;
  }

  .hero-panel {
    display: none;
  }
}

@media (max-width: 640px) {
  .auth-shell {
    padding: 12px;
  }

  .auth-card {
    border-radius: 14px;
  }

  .card-header h2 {
    font-size: 24px;
  }
}
</style>
