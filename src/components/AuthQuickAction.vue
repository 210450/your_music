<script setup lang="ts">
import { ChevronDown, LogOut } from 'lucide-vue-next'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const rootRef = ref<HTMLElement | null>(null)
const menuOpen = ref(false)

const buttonLabel = computed(() => (authStore.loggedIn ? authStore.displayName : '登录 / 注册'))

function closeMenu() {
  menuOpen.value = false
}

function handlePrimaryAction() {
  if (!authStore.loggedIn) {
    authStore.openLoginDialog('qr')
    return
  }

  menuOpen.value = !menuOpen.value
}

function handleDocumentPointerDown(event: MouseEvent) {
  if (!menuOpen.value || !rootRef.value) {
    return
  }

  const target = event.target as Node | null

  if (target && rootRef.value.contains(target)) {
    return
  }

  closeMenu()
}

function handleWindowKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    closeMenu()
  }
}

async function handleLogout() {
  closeMenu()
  await authStore.logout()
}

watch(
  () => authStore.loggedIn,
  (loggedIn) => {
    if (!loggedIn) {
      closeMenu()
    }
  },
)

if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', handleDocumentPointerDown)
}

if (typeof window !== 'undefined') {
  window.addEventListener('keydown', handleWindowKeydown)
}

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') {
    document.removeEventListener('pointerdown', handleDocumentPointerDown)
  }

  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleWindowKeydown)
  }
})
</script>

<template>
  <div ref="rootRef" class="auth-quick">
    <button type="button" class="auth-quick__button" @click="handlePrimaryAction">
      <div v-if="authStore.loggedIn" class="auth-quick__avatar">
        <img
          v-if="authStore.avatarUrl"
          :src="authStore.avatarUrl"
          :alt="`${authStore.displayName} 头像`"
          referrerpolicy="no-referrer"
        />
        <span v-else>{{ authStore.avatarFallback }}</span>
      </div>

      <span class="auth-quick__label" :class="{ 'auth-quick__label--muted': !authStore.loggedIn }">
        {{ buttonLabel }}
      </span>

      <ChevronDown
        v-if="authStore.loggedIn"
        class="auth-quick__suffix"
        :class="{ 'auth-quick__suffix--open': menuOpen }"
        :stroke-width="2"
      />
    </button>

    <transition name="auth-quick-menu">
      <div v-if="menuOpen && authStore.loggedIn" class="auth-quick__menu">
        <div class="auth-quick__menu-head">
          <div class="auth-quick__menu-avatar">
            <img
              v-if="authStore.avatarUrl"
              :src="authStore.avatarUrl"
              :alt="`${authStore.displayName} 头像`"
              referrerpolicy="no-referrer"
            />
            <span v-else>{{ authStore.avatarFallback }}</span>
          </div>

          <div class="auth-quick__menu-copy">
            <p class="auth-quick__menu-name">{{ authStore.displayName }}</p>
            <p class="auth-quick__menu-subtitle">
              {{ authStore.profile?.signature || '当前网易云账号已登录' }}
            </p>
          </div>
        </div>

        <button type="button" class="auth-quick__menu-action" @click="handleLogout">
          <LogOut class="auth-quick__menu-action-icon" :stroke-width="1.9" />
          <span>{{ authStore.isSessionLoading ? '退出中...' : '退出登录' }}</span>
        </button>
      </div>
    </transition>
  </div>
</template>

<style scoped lang="scss">
.auth-quick {
  position: relative;
  flex: 0 0 auto;
}

.auth-quick__button {
  min-width: 96px;
  max-width: min(152px, 100vw - 40px);
  width: auto;
  height: 44px;
  padding: 0 15px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  border: 1px solid rgba(226, 210, 166, 0.18);
  border-radius: var(--app-radius-lg);
  background:
    linear-gradient(180deg, rgba(239, 229, 193, 0.08), rgba(239, 229, 193, 0.025)),
    rgba(10, 31, 27, 0.62);
  color: rgba(248, 240, 215, 0.94);
  box-shadow: 0 10px 22px rgba(0, 10, 7, 0.16);
  backdrop-filter: blur(var(--app-glass-blur));
  cursor: pointer;
  transition:
    background-color 0.2s ease,
    border-color 0.2s ease,
    transform 0.2s ease;
}

.auth-quick__button:hover {
  transform: translateY(-1px);
  background:
    linear-gradient(180deg, rgba(239, 229, 193, 0.12), rgba(239, 229, 193, 0.04)),
    rgba(16, 45, 39, 0.74);
  border-color: rgba(221, 183, 108, 0.3);
}

.auth-quick__avatar,
.auth-quick__menu-avatar {
  overflow: hidden;
  display: grid;
  place-items: center;
  color: #fff;
  font-weight: 700;
  background:
    radial-gradient(circle at 28% 22%, rgba(255, 244, 207, 0.28), transparent 36%),
    linear-gradient(135deg, rgba(214, 168, 102, 0.82), rgba(99, 139, 104, 0.78));
}

.auth-quick__avatar {
  width: 18px;
  height: 18px;
  flex: none;
  border-radius: 999px;
  font-size: 10px;
}

.auth-quick__avatar img,
.auth-quick__menu-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.auth-quick__label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  line-height: 1;
  font-weight: 600;
}

.auth-quick__label--muted {
  color: rgba(229, 219, 188, 0.76);
}

.auth-quick__suffix {
  width: 12px;
  height: 12px;
  flex: none;
  color: rgba(239, 229, 197, 0.76);
  transition: transform 0.2s ease;
}

.auth-quick__suffix--open {
  transform: rotate(180deg);
}

.auth-quick__menu {
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  width: 250px;
  padding: 14px;
  border-radius: var(--app-radius-xl);
  border: 1px solid rgba(226, 210, 166, 0.14);
  background:
    radial-gradient(circle at top right, rgba(212, 166, 89, 0.12), transparent 32%),
    linear-gradient(180deg, rgba(11, 35, 30, 0.98), rgba(6, 23, 20, 0.98));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.06),
    0 24px 48px rgba(0, 8, 6, 0.38);
}

.auth-quick__menu-head {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr);
  gap: 12px;
  align-items: center;
}

.auth-quick__menu-avatar {
  width: 40px;
  height: 40px;
  border-radius: 14px;
  font-size: 14px;
}

.auth-quick__menu-copy {
  min-width: 0;
}

.auth-quick__menu-name,
.auth-quick__menu-subtitle {
  margin: 0;
}

.auth-quick__menu-name {
  color: rgba(248, 240, 215, 0.96);
  font-size: 14px;
  font-weight: 700;
}

.auth-quick__menu-subtitle {
  margin-top: 4px;
  color: rgba(221, 214, 189, 0.66);
  font-size: 12px;
  line-height: 1.45;
  white-space: normal;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.auth-quick__menu-action {
  width: 100%;
  margin-top: 14px;
  min-height: 38px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 0;
  border-radius: var(--app-radius-lg);
  background: rgba(239, 229, 193, 0.08);
  color: rgba(248, 240, 215, 0.94);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition:
    background-color 0.2s ease,
    transform 0.2s ease;
}

.auth-quick__menu-action:hover {
  transform: translateY(-1px);
  background: rgba(214, 168, 102, 0.18);
}

:global(html[data-music-theme='浅色'] .auth-quick__button) {
  border-color: rgba(255, 255, 255, 0.64);
  background: rgba(231, 243, 239, 0.46);
  color: #244f4a;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.72),
    0 8px 20px rgba(46, 87, 81, 0.08);
  backdrop-filter: none;
}

:global(html[data-music-theme='浅色'] .auth-quick__button:hover) {
  border-color: rgba(70, 127, 122, 0.26);
  background: rgba(218, 237, 232, 0.68);
}

:global(html[data-music-theme='浅色'] .auth-quick__label--muted),
:global(html[data-music-theme='浅色'] .auth-quick__suffix) {
  color: rgba(39, 78, 73, 0.74);
}

:global(html[data-music-theme='浅色'] .auth-quick__menu) {
  border-color: rgba(255, 255, 255, 0.70);
  background:
    radial-gradient(circle at top right, rgba(78, 143, 136, 0.12), transparent 32%),
    linear-gradient(180deg, rgba(237, 247, 244, 0.94), rgba(211, 232, 227, 0.94));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.78),
    0 20px 42px rgba(46, 87, 81, 0.16);
}

:global(html[data-music-theme='浅色'] .auth-quick__menu-name),
:global(html[data-music-theme='浅色'] .auth-quick__menu-action) {
  color: #244f4a;
}

:global(html[data-music-theme='浅色'] .auth-quick__menu-subtitle) {
  color: rgba(39, 78, 73, 0.68);
}

:global(html[data-music-theme='浅色'] .auth-quick__menu-action) {
  background: rgba(73, 137, 130, 0.10);
}

.auth-quick__menu-action-icon {
  width: 14px;
  height: 14px;
}

.auth-quick-menu-enter-active,
.auth-quick-menu-leave-active {
  transition:
    opacity 0.18s ease,
    transform 0.18s ease;
}

.auth-quick-menu-enter-from,
.auth-quick-menu-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@media (max-width: 640px) {
  .auth-quick__button {
    min-width: 92px;
  }

  .auth-quick__menu {
    width: min(250px, calc(100vw - 32px));
  }
}
</style>
