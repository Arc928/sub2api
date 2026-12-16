<template>
  <AuthLayout entry="reset-password">
    <div class="auth-content">
      <div class="auth-heading">
        <h1>{{ t('auth.resetPasswordTitle') }}</h1>
        <p v-if="!isInvalidLink && !isSuccess" class="text-balance">{{ t('auth.resetPasswordHint') }}</p>
      </div>

      <div
        v-if="isInvalidLink || isSuccess"
        class="auth-notice flex flex-col items-center gap-4 p-6 text-center"
        :class="isInvalidLink ? 'warning' : 'success'"
        role="status"
      >
        <div class="notice-icon">
          <Icon :name="isInvalidLink ? 'exclamationCircle' : 'checkCircle'" size="lg" aria-hidden="true" />
        </div>
        <div>
          <h3 class="text-lg font-semibold">
            {{ isInvalidLink ? t('auth.invalidResetLink') : t('auth.passwordResetSuccess') }}
          </h3>
          <p class="mt-2 text-balance">
            {{ isInvalidLink ? t('auth.invalidResetLinkHint') : t('auth.passwordResetSuccessHint') }}
          </p>
        </div>
      </div>

      <!-- Form State -->
      <form v-else @submit.prevent="handleSubmit" class="auth-form">
        <!-- Email (readonly) -->
        <div>
          <label for="email" class="input-label">
            {{ t('auth.emailLabel') }}
          </label>
          <div class="auth-field">
            <Icon name="mail" aria-hidden="true" />
            <input
              id="email"
              :value="email"
              type="email"
              readonly
              disabled
              class="input pl-11"
            />
          </div>
        </div>

        <!-- New Password Input -->
        <div>
          <div class="flex flex-wrap items-baseline justify-between gap-x-2">
            <label for="password" class="input-label">{{ t('auth.newPassword') }}</label>
            <span id="password-hint" class="text-xs text-[var(--muted)]">{{ t('auth.passwordHint') }}</span>
          </div>
          <div class="auth-field">
            <Icon name="lock" aria-hidden="true" />
            <input
              id="password"
              v-model="formData.password"
              :type="showPassword ? 'text' : 'password'"
              required
              autocomplete="new-password"
              :disabled="isLoading"
              class="input pl-11 pr-12"
              aria-describedby="password-hint"
              :aria-invalid="!!errors.password"
              :class="{ 'input-error': errors.password }"
              :placeholder="t('auth.newPasswordPlaceholder')"
            />
            <button
              type="button"
              :disabled="isLoading"
              :aria-label="showPassword ? t('auth.hidePassword') : t('auth.showPassword')"
              @click="showPassword = !showPassword"
              class="password-toggle"
            >
              <Icon :name="showPassword ? 'eyeOff' : 'eye'" aria-hidden="true" />
            </button>
          </div>
        </div>

        <!-- Confirm Password Input -->
        <div>
          <label for="confirmPassword" class="input-label">
            {{ t('auth.confirmPassword') }}
          </label>
          <div class="auth-field">
            <Icon name="lock" aria-hidden="true" />
            <input
              id="confirmPassword"
              v-model="formData.confirmPassword"
              :type="showConfirmPassword ? 'text' : 'password'"
              required
              autocomplete="new-password"
              :disabled="isLoading"
              class="input pl-11 pr-12"
              :aria-invalid="!!errors.confirmPassword"
              :class="{ 'input-error': errors.confirmPassword }"
              :placeholder="t('auth.confirmPasswordPlaceholder')"
            />
            <button
              type="button"
              :disabled="isLoading"
              :aria-label="showConfirmPassword ? t('auth.hidePassword') : t('auth.showPassword')"
              @click="showConfirmPassword = !showConfirmPassword"
              class="password-toggle"
            >
              <Icon :name="showConfirmPassword ? 'eyeOff' : 'eye'" aria-hidden="true" />
            </button>
          </div>
        </div>

        <!-- Submit Button -->
        <button
          type="submit"
          :disabled="isLoading"
          class="btn btn-primary w-full"
          :aria-busy="isLoading"
        >
          <svg
            v-if="isLoading"
            class="h-4 w-4 animate-spin"
            aria-hidden="true"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              class="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              stroke-width="4"
            ></circle>
            <path
              class="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
          {{ isLoading ? t('auth.resettingPassword') : t('auth.resetPassword') }}
          <Icon v-if="!isLoading" class="auth-arrow" name="arrowRight" size="sm" aria-hidden="true" />
        </button>
      </form>
    </div>

    <!-- Footer -->
    <template #footer>
      <router-link v-if="isInvalidLink" to="/forgot-password" class="btn btn-primary w-full">
        {{ t('auth.requestNewResetLink') }}
        <Icon name="arrowRight" size="sm" aria-hidden="true" />
      </router-link>
      <router-link v-if="isSuccess" to="/login" class="btn btn-primary w-full">
        <Icon name="arrowLeft" size="sm" aria-hidden="true" />
        {{ t('auth.backToLogin') }}
      </router-link>
      <p v-else :class="{ 'mt-5': isInvalidLink }">
        {{ t('auth.rememberedPassword') }}
        <router-link to="/login">{{ t('auth.signIn') }}</router-link>
      </p>
    </template>
  </AuthLayout>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { AuthLayout } from '@/components/layout'
import Icon from '@/components/icons/Icon.vue'
import { useAppStore } from '@/stores'
import { resetPassword } from '@/api/auth'

const { t } = useI18n()

// ==================== Router & Stores ====================

const route = useRoute()
const appStore = useAppStore()

// ==================== State ====================

const isLoading = ref<boolean>(false)
const isSuccess = ref<boolean>(false)
const errorMessage = ref<string>('')
const showPassword = ref<boolean>(false)
const showConfirmPassword = ref<boolean>(false)

// URL parameters
const email = ref<string>('')
const token = ref<string>('')

const formData = reactive({
  password: '',
  confirmPassword: ''
})

const errors = reactive({
  password: '',
  confirmPassword: ''
})

const validationToastMessage = computed(
  () => errors.password || errors.confirmPassword || ''
)

watch(validationToastMessage, (value, previousValue) => {
  if (value && value !== previousValue) {
    appStore.showError(value)
  }
})

// Check if the reset link is valid (has email and token)
const isInvalidLink = computed(() => !email.value || !token.value)

// ==================== Lifecycle ====================

onMounted(() => {
  // Get email and token from URL query parameters
  email.value = (route.query.email as string) || ''
  token.value = (route.query.token as string) || ''

  if (!email.value || !token.value) {
    appStore.showError(t('auth.invalidResetLink'))
  }
})

// ==================== Validation ====================

function validateForm(): boolean {
  errors.password = ''
  errors.confirmPassword = ''

  let isValid = true

  // Password validation
  if (!formData.password) {
    errors.password = t('auth.passwordRequired')
    isValid = false
  } else if (formData.password.length < 6) {
    errors.password = t('auth.passwordMinLength')
    isValid = false
  }

  // Confirm password validation
  if (!formData.confirmPassword) {
    errors.confirmPassword = t('auth.confirmPasswordRequired')
    isValid = false
  } else if (formData.password !== formData.confirmPassword) {
    errors.confirmPassword = t('auth.passwordsDoNotMatch')
    isValid = false
  }

  return isValid
}

// ==================== Form Handlers ====================

async function handleSubmit(): Promise<void> {
  errorMessage.value = ''

  if (!validateForm()) {
    return
  }

  isLoading.value = true

  try {
    await resetPassword({
      email: email.value,
      token: token.value,
      new_password: formData.password
    })

    isSuccess.value = true
    appStore.showSuccess(t('auth.passwordResetSuccess'))
  } catch (error: unknown) {
    const err = error as { message?: string; response?: { data?: { detail?: string; code?: string } } }

    // Check for invalid/expired token error
    if (err.response?.data?.code === 'INVALID_RESET_TOKEN') {
      errorMessage.value = t('auth.invalidOrExpiredToken')
    } else if (err.response?.data?.detail) {
      errorMessage.value = err.response.data.detail
    } else if (err.message) {
      errorMessage.value = err.message
    } else {
      errorMessage.value = t('auth.resetPasswordFailed')
    }

    appStore.showError(errorMessage.value)
  } finally {
    isLoading.value = false
  }
}
</script>
