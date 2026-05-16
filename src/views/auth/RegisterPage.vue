<template>
  <div class="auth-shell">
    <div class="auth-bg-shape auth-bg-shape-a" />
    <div class="auth-bg-shape auth-bg-shape-b" />

    <div class="auth-content">
      <section class="hero-panel">
        <p class="hero-kicker">Create Your Account</p>
        <h1>加入家教智能匹配平台</h1>
        <p class="hero-desc">学生可发布需求并预约老师，老师可认证资料并接单授课。管理员账号由后台创建。</p>

        <div class="hero-tips fade-stagger">
          <div class="hero-tip">支持手机号 / 邮箱注册</div>
          <div class="hero-tip">验证码校验，降低误注册</div>
          <div class="hero-tip">注册成功后立即跳转登录</div>
        </div>
      </section>

      <a-card class="auth-card" :bordered="false">
        <div class="card-header">
          <h2>创建账号</h2>
          <p>仅支持学生与老师注册</p>
        </div>

        <a-form layout="vertical" :model="formState" :rules="rules" @finish="handleSubmit">
          <a-form-item label="账号" name="account">
            <a-input v-model:value="formState.account" size="large" placeholder="手机号或邮箱" />
          </a-form-item>

          <a-form-item label="密码" name="password">
            <a-input-password v-model:value="formState.password" size="large" placeholder="请输入 6-16 位密码" />
          </a-form-item>

          <a-form-item label="确认密码" name="confirmPassword">
            <a-input-password v-model:value="formState.confirmPassword" size="large" placeholder="请再次输入密码" />
          </a-form-item>

          <a-form-item label="角色" name="role">
            <a-radio-group v-model:value="formState.role" class="role-group">
              <a-radio-button v-for="item in registerRoles" :key="item.value" :value="item.value">
                {{ item.label }}
              </a-radio-button>
            </a-radio-group>
          </a-form-item>

          <a-form-item label="验证码" name="captcha">
            <div class="captcha-row">
              <a-input v-model:value="formState.captcha" size="large" placeholder="请输入右侧验证码" />
              <a-tag class="captcha-code" color="processing" @click="refreshCaptcha">
                {{ captchaCode }}
              </a-tag>
            </div>
          </a-form-item>

          <a-form-item>
            <a-button type="primary" block html-type="submit" size="large" :loading="loading">注册</a-button>
          </a-form-item>
        </a-form>

        <div class="auth-footer">
          <span>已有账号？</span>
          <router-link to="/login">返回登录</router-link>
        </div>
      </a-card>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { useAuthStore } from '@/stores/auth'
import { REGISTER_ROLE_OPTIONS } from '@/constants/roles'
import { accountValidator, passwordValidator } from '@/utils/validators'

const router = useRouter()
const authStore = useAuthStore()
const loading = ref(false)
const registerRoles = REGISTER_ROLE_OPTIONS

const formState = reactive({
  account: '',
  password: '',
  confirmPassword: '',
  role: '',
  captcha: '',
})

const captchaCode = ref(generateCaptcha())

const rules = computed(() => ({
  account: [{ validator: accountValidator, trigger: 'blur' }],
  password: [{ validator: passwordValidator, trigger: 'blur' }],
  confirmPassword: [
    { required: true, message: '请输入确认密码', trigger: 'blur' },
    {
      validator: (_, value) => {
        if (!value) {
          return Promise.reject(new Error('请输入确认密码'))
        }
        if (value !== formState.password) {
          return Promise.reject(new Error('两次输入密码不一致'))
        }
        return Promise.resolve()
      },
      trigger: 'blur',
    },
  ],
  role: [{ required: true, message: '请选择角色', trigger: 'change' }],
  captcha: [
    { required: true, message: '请输入验证码', trigger: 'blur' },
    {
      validator: (_, value) => {
        if ((value || '').toUpperCase() !== captchaCode.value.toUpperCase()) {
          return Promise.reject(new Error('验证码错误'))
        }
        return Promise.resolve()
      },
      trigger: 'blur',
    },
  ],
}))

function generateCaptcha() {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
  let result = ''
  for (let i = 0; i < 4; i += 1) {
    result += chars[Math.floor(Math.random() * chars.length)]
  }
  return result
}

function refreshCaptcha() {
  captchaCode.value = generateCaptcha()
}

async function handleSubmit() {
  loading.value = true
  try {
    await authStore.register({
      account: formState.account,
      password: formState.password,
      role: formState.role,
    })
    message.success('注册成功，请登录')
    router.push('/login')
  } catch (error) {
    message.error(error?.message || '注册失败，请稍后重试')
    refreshCaptcha()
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

.hero-tips {
  margin-top: 20px;
  display: grid;
  gap: 12px;
}

.hero-tip {
  border-radius: 12px;
  padding: 12px 14px;
  background: rgba(255, 255, 255, 0.7);
  border: 1px solid rgba(31, 111, 235, 0.13);
  color: #1c4e83;
  font-weight: 500;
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
  grid-template-columns: repeat(2, 1fr);
}

.captcha-row {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 10px;
}

.captcha-code {
  min-width: 86px;
  font-size: 18px;
  letter-spacing: 2px;
  display: inline-flex;
  justify-content: center;
  align-items: center;
  cursor: pointer;
  user-select: none;
  border-radius: 10px;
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
