<template>
  <div class="page-card">
    <h2 class="page-title">提交反馈</h2>
    <a-form layout="vertical" :model="formState" :rules="rules" @finish="submitFeedback">
      <a-form-item label="问题类型" name="type">
        <a-select v-model:value="formState.type" :options="feedbackTypeOptions" placeholder="请选择类型" />
      </a-form-item>

      <a-form-item label="反馈内容" name="content">
        <a-textarea
          v-model:value="formState.content"
          :rows="4"
          :maxlength="500"
          show-count
          placeholder="请描述具体问题、出现路径、复现方式等"
        />
      </a-form-item>

      <a-form-item label="截图上传（可选）">
        <a-upload
          v-model:file-list="fileList"
          :before-upload="beforeUpload"
          :custom-request="handleUpload"
          list-type="picture-card"
        >
          <div>上传截图</div>
        </a-upload>
      </a-form-item>

      <a-form-item>
        <a-button type="primary" html-type="submit" :loading="submitting">提交反馈</a-button>
      </a-form-item>
    </a-form>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { message } from 'ant-design-vue'
import { useAuthStore } from '@/stores/auth'
import { feedbackTypeOptions } from '@/constants/options'
import { createFeedbackApi } from '@/api/modules/feedback'
import { uploadFeedbackImageApi } from '@/api/modules/upload'

const authStore = useAuthStore()
const submitting = ref(false)
const fileList = ref([])

const formState = reactive({
  type: undefined,
  content: '',
})

const rules = {
  type: [{ required: true, message: '请选择问题类型' }],
  content: [
    { required: true, message: '请填写反馈内容', trigger: 'blur' },
    { min: 5, message: '反馈内容至少 5 个字', trigger: 'blur' },
    { max: 500, message: '反馈内容最多 500 字', trigger: 'blur' },
  ],
}

function beforeUpload(file) {
  const isImage = file.type?.startsWith('image/')
  if (!isImage) {
    message.warning('仅支持上传图片文件')
    return false
  }
  const isLt5M = file.size / 1024 / 1024 < 5
  if (!isLt5M) {
    message.warning('图片大小不能超过 5MB')
    return false
  }
  return true
}

async function handleUpload(options) {
  const { file, onSuccess, onError } = options
  try {
    const res = await uploadFeedbackImageApi(file)
    const target = fileList.value.find((item) => item.uid === file.uid)
    if (target) {
      target.url = res.url
      target.serverPath = res.path
    }
    onSuccess?.(res, file)
  } catch (error) {
    onError?.(error)
  }
}

function resolveUploadPath(item) {
  if (!item) return ''
  const fromServer = item.serverPath || item.response?.path || item.path
  if (fromServer) return fromServer
  const rawUrl = item.url || item.thumbUrl || ''
  if (typeof rawUrl === 'string') {
    if (rawUrl.startsWith('/media/')) return rawUrl.slice(1)
    if (rawUrl.startsWith('media/')) return rawUrl
    const mediaIndex = rawUrl.indexOf('/media/')
    if (mediaIndex >= 0) return rawUrl.slice(mediaIndex + 1)
  }
  return ''
}

async function submitFeedback() {
  submitting.value = true
  try {
    await createFeedbackApi({
      userId: authStore.user?.id,
      type: formState.type,
      content: formState.content,
      screenshots: fileList.value.map((item) => resolveUploadPath(item)).filter(Boolean),
    })
    message.success('反馈提交成功')
    formState.type = undefined
    formState.content = ''
    fileList.value = []
  } catch (error) {
    message.error(error?.message || '提交失败')
  } finally {
    submitting.value = false
  }
}
</script>
