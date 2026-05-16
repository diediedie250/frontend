export const phoneRegex = /^1[3-9]\d{9}$/
export const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isPhone(value) {
  return phoneRegex.test(value || '')
}

export function isEmail(value) {
  return emailRegex.test(value || '')
}

export function isPhoneOrEmail(value) {
  return isPhone(value) || isEmail(value)
}

export function accountValidator(_, value) {
  if (!value) {
    return Promise.reject(new Error('请输入账号'))
  }
  if (!isPhoneOrEmail(value)) {
    return Promise.reject(new Error('账号需为手机号或邮箱'))
  }
  return Promise.resolve()
}

export function phoneValidator(_, value) {
  if (!value) {
    return Promise.reject(new Error('请输入手机号'))
  }
  if (!isPhone(value)) {
    return Promise.reject(new Error('手机号格式不正确'))
  }
  return Promise.resolve()
}

export function passwordValidator(_, value) {
  if (!value) {
    return Promise.reject(new Error('请输入密码'))
  }
  if (value.length < 6 || value.length > 16) {
    return Promise.reject(new Error('密码长度需为 6-16 位'))
  }
  return Promise.resolve()
}

export function nonNegativeNumberValidator(_, value) {
  if (value === undefined || value === null || value === '') {
    return Promise.reject(new Error('请输入数值'))
  }
  if (Number(value) < 0) {
    return Promise.reject(new Error('请输入非负数'))
  }
  return Promise.resolve()
}
