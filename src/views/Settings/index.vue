<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { storeToRefs } from 'pinia'
import {
  BrainCircuit,
  Check,
  Database,
  Download,
  FolderOpen,
  LogIn,
  LogOut,
  Palette,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserRound,
  Volume2,
} from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { useMusicLibraryStore } from '@/stores/musicLibrary'
import {
  DOWNLOAD_TASK_OPTIONS,
  FONT_SIZE_OPTIONS,
  NAME_FORMAT_OPTIONS,
  PRESET_OPTIONS,
  QUALITY_OPTIONS,
  THEME_OPTIONS,
  type BooleanSettingKey,
} from '@/stores/settings'
import { useSettingsStore } from '@/stores/settings'

type ToggleSettingConfig = {
  key: BooleanSettingKey
  title: string
  description: string
}

type EqualizerBand = {
  label: string
  value: number
}

const authStore = useAuthStore()
const libraryStore = useMusicLibraryStore()
const settingsStore = useSettingsStore()
const { avatarFallback, avatarUrl, displayName, isSessionLoading, loggedIn } = storeToRefs(authStore)
const { downloadedCollection, favoriteCollection } = storeToRefs(libraryStore)
const {
  blurStrength,
  cachePercent,
  cacheUsedGb,
  downloadDir,
  downloadTaskCount,
  fontSize,
  nameFormat,
  preset,
  quality,
  theme,
  toggles,
  tuningStrength,
} = storeToRefs(settingsStore)

const qualityOptions = QUALITY_OPTIONS
const themeOptions = THEME_OPTIONS
const fontSizeOptions = FONT_SIZE_OPTIONS
const presetOptions = PRESET_OPTIONS
const downloadTaskOptions = DOWNLOAD_TASK_OPTIONS
const nameFormatOptions = NAME_FORMAT_OPTIONS

const downloadSettings: ToggleSettingConfig[] = [
  {
    key: 'downloadLyrics',
    title: '下载歌词',
    description: '保存歌曲时同步缓存歌词',
  },
]

const appearanceSettings: ToggleSettingConfig[] = [
  {
    key: 'dynamicBackground',
    title: '动态背景',
    description: '保留极光光束与柔和流动',
  },
]

const aiSettings: ToggleSettingConfig[] = [
  {
    key: 'aiSmartRecommend',
    title: '智能推荐',
    description: '基于你的听歌习惯推荐',
  },
  {
    key: 'aiPlaylistGeneration',
    title: 'AI 歌单生成',
    description: '根据心情与场景生成歌单',
  },
  {
    key: 'aiSongInsight',
    title: 'AI 歌曲解读',
    description: '生成歌曲背景与歌词解读',
  },
]

const privacySettings: ToggleSettingConfig[] = [
  {
    key: 'rememberListeningPreference',
    title: '记住听歌偏好',
    description: '同步你的播放记录与偏好设置',
  },
  {
    key: 'syncPlaybackProgress',
    title: '同步播放进度',
    description: '在不同设备间同步播放进度',
  },
  {
    key: 'personalizedRecommendation',
    title: '个性化推荐',
    description: '基于收听行为优化推荐内容',
  },
]

const equalizerBands: EqualizerBand[] = [
  { label: '32', value: 42 },
  { label: '64', value: 78 },
  { label: '125', value: 58 },
  { label: '250', value: 54 },
  { label: '500', value: 64 },
  { label: '1K', value: 56 },
  { label: '2K', value: 60 },
  { label: '4K', value: 34 },
  { label: '8K', value: 50 },
  { label: '16K', value: 38 },
]

const accountTitle = computed(() => (loggedIn.value ? '网易云账号已连接' : '连接网易云账号'))
const accountMeta = computed(() => (loggedIn.value ? `${displayName.value} · LV.10` : '扫码登录后同步收藏和偏好'))
const syncStatus = computed(() => (loggedIn.value ? '同步完成 · 1 分钟前' : '等待登录'))
const librarySummary = computed(() => [
  { label: '收藏', value: favoriteCollection.value.length },
  { label: '本地', value: downloadedCollection.value.length },
  { label: '缓存', value: `${cacheUsedGb.value.toFixed(2)} GB` },
])
const presetDescription = computed(() => {
  if (preset.value === '深夜') {
    return '降低低频轰头，提升人声清晰度，适合安静的夜晚。'
  }

  if (preset.value === '通勤') {
    return '增强节奏和中频穿透，适合路上听歌。'
  }

  if (preset.value === '专注') {
    return '压低刺激频段，让背景音乐更稳。'
  }

  return '强化情绪和动态，让歌曲更有现场感。'
})

function handleAccountAction() {
  if (loggedIn.value) {
    void authStore.initialize(true)
    return
  }

  authStore.openLoginDialog('qr')
}

function handleChangeDownloadDir() {
  if (typeof window === 'undefined') {
    return
  }

  const nextDir = window.prompt('设置下载目录', downloadDir.value)

  if (nextDir === null) {
    return
  }

  settingsStore.setDownloadDir(nextDir)
}

function handleLogout() {
  void authStore.logout()
}

// 清空缓存是破坏性操作,采用"二次点击确认"避免误触。
const cacheConfirmPending = ref(false)
let cacheConfirmTimer: number | undefined

function handleClearCache() {
  if (!cacheConfirmPending.value) {
    cacheConfirmPending.value = true
    window.clearTimeout(cacheConfirmTimer)
    cacheConfirmTimer = window.setTimeout(() => {
      cacheConfirmPending.value = false
    }, 4000)
    return
  }

  window.clearTimeout(cacheConfirmTimer)
  cacheConfirmPending.value = false
  settingsStore.clearCache()
}

onBeforeUnmount(() => {
  window.clearTimeout(cacheConfirmTimer)
})
</script>

<template>
  <section class="settings-page">
    <header class="settings-heading">
      <div>
        <h1>设置</h1>
        <p>让 YourMusic 更懂你的听感</p>
      </div>

      <div class="settings-heading__chips" aria-label="设置概览">
        <span v-for="item in librarySummary" :key="item.label">
          {{ item.label }} <strong>{{ item.value }}</strong>
        </span>
      </div>
    </header>

    <section class="account-strip" aria-label="账号状态">
      <div class="account-strip__avatar">
        <img v-if="avatarUrl" :src="avatarUrl" :alt="`${displayName} 头像`" />
        <span v-else>{{ avatarFallback }}</span>
      </div>

      <div class="account-strip__content">
        <h2>{{ accountTitle }}</h2>
        <p>{{ accountMeta }}</p>
        <span class="sync-pill">
          <Check :stroke-width="2.2" />
          {{ syncStatus }}
        </span>
      </div>

      <div class="account-strip__actions">
        <button class="settings-button settings-button--primary" type="button" @click="handleAccountAction">
          <LogIn v-if="!loggedIn" class="settings-button__icon" :stroke-width="1.9" />
          <UserRound v-else class="settings-button__icon" :stroke-width="1.9" />
          <span>{{ loggedIn ? '管理账号' : '扫码登录' }}</span>
        </button>

        <button
          v-if="loggedIn"
          class="settings-button settings-button--ghost"
          type="button"
          :disabled="isSessionLoading"
          @click="handleLogout"
        >
          <LogOut class="settings-button__icon" :stroke-width="1.9" />
          <span>{{ isSessionLoading ? '退出中...' : '退出' }}</span>
        </button>
      </div>

      <span class="account-strip__arrow" aria-hidden="true">›</span>
    </section>

    <div class="settings-dashboard">
      <section class="settings-card settings-card--quality">
        <header class="card-heading">
          <span class="card-heading__icon card-heading__icon--blue">
            <Download :stroke-width="1.9" />
          </span>
          <h2>音质与下载</h2>
        </header>

        <div class="setting-line setting-line--stacked">
          <div class="setting-line__copy">
            <strong>音质优先</strong>
          </div>
          <div class="settings-segment">
            <button
              v-for="option in qualityOptions"
              :key="option"
              type="button"
              :class="{ 'is-active': quality === option }"
              @click="settingsStore.setQuality(option)"
            >
              {{ option }}
            </button>
          </div>
        </div>

        <div class="setting-line">
          <span class="setting-line__copy setting-line__copy--inline">
            <strong>下载目录</strong>
            <small>{{ downloadDir }}</small>
          </span>
          <button class="mini-button" type="button" @click="handleChangeDownloadDir">
            <FolderOpen :stroke-width="1.8" />
            更改
          </button>
        </div>

        <div class="setting-line">
          <span class="setting-line__copy">
            <strong>同时下载任务数</strong>
          </span>
          <select v-model="downloadTaskCount" class="select-pill" aria-label="同时下载任务数">
            <option v-for="option in downloadTaskOptions" :key="option">{{ option }}</option>
          </select>
        </div>

        <div class="setting-line">
          <span class="setting-line__copy">
            <strong>歌曲命名格式</strong>
          </span>
          <select v-model="nameFormat" class="select-pill" aria-label="歌曲命名格式">
            <option v-for="option in nameFormatOptions" :key="option">{{ option }}</option>
          </select>
        </div>

        <button
          v-for="setting in downloadSettings"
          :key="setting.title"
          class="setting-line"
          type="button"
          role="switch"
          :aria-checked="toggles[setting.key]"
          @click="settingsStore.toggleSetting(setting.key)"
        >
          <span class="setting-line__copy">
            <strong>{{ setting.title }}</strong>
            <small>{{ setting.description }}</small>
          </span>
          <span class="settings-switch" :class="{ 'is-on': toggles[setting.key] }" aria-hidden="true"></span>
        </button>
      </section>

      <section class="settings-card settings-card--tuner">
        <header class="card-heading card-heading--split">
          <span class="card-heading__title">
            <span class="card-heading__icon card-heading__icon--pink">
              <SlidersHorizontal :stroke-width="1.9" />
            </span>
            <h2>快速调音</h2>
          </span>
          <button class="mini-button mini-button--soft" type="button" @click="settingsStore.resetTuning">重置</button>
        </header>

        <div class="equalizer" aria-hidden="true">
          <div v-for="band in equalizerBands" :key="band.label" class="equalizer__band">
            <span :style="{ height: `${band.value}%` }"></span>
            <small>{{ band.label }}</small>
          </div>
        </div>

        <div class="preset-row">
          <button
            v-for="presetOption in presetOptions"
            :key="presetOption"
            type="button"
            :class="{ 'is-active': preset === presetOption }"
            @click="settingsStore.setPreset(presetOption)"
          >
            {{ presetOption }}
          </button>
        </div>

        <div class="preset-note">
          <Volume2 :stroke-width="1.8" />
          <div>
            <strong>{{ preset }}</strong>
            <span>{{ presetDescription }}</span>
          </div>
        </div>

        <div class="setting-line setting-line--range">
          <div class="setting-line__copy">
            <strong>均衡强度</strong>
            <small>当前 {{ tuningStrength }}%</small>
          </div>
          <input
            v-model.number="tuningStrength"
            class="settings-range"
            :style="{ '--settings-progress': `${tuningStrength}%` }"
            type="range"
            min="0"
            max="100"
            step="1"
            aria-label="均衡强度"
          />
        </div>
      </section>
    </div>

    <div class="settings-lower-grid">
      <section class="settings-card">
        <header class="card-heading">
          <span class="card-heading__icon card-heading__icon--pink">
            <Palette :stroke-width="1.9" />
          </span>
          <h2>外观</h2>
        </header>

        <div class="setting-line setting-line--stacked">
          <div class="setting-line__copy">
            <strong>主题模式</strong>
          </div>
          <div class="settings-segment">
            <button
            v-for="option in themeOptions"
            :key="option"
            type="button"
              :class="{ 'is-active': theme === option }"
              @click="settingsStore.setTheme(option)"
            >
              {{ option }}
            </button>
          </div>
        </div>

        <button
          v-for="setting in appearanceSettings"
          :key="setting.title"
          class="setting-line"
          type="button"
          role="switch"
          :aria-checked="toggles[setting.key]"
          @click="settingsStore.toggleSetting(setting.key)"
        >
          <span class="setting-line__copy">
            <strong>{{ setting.title }}</strong>
            <small>{{ setting.description }}</small>
          </span>
          <span class="settings-switch" :class="{ 'is-on': toggles[setting.key] }" aria-hidden="true"></span>
        </button>

        <div class="setting-line setting-line--range">
          <div class="setting-line__copy">
            <strong>界面模糊强度</strong>
            <small>{{ blurStrength }}%</small>
          </div>
          <input
            v-model.number="blurStrength"
            class="settings-range"
            :style="{ '--settings-progress': `${blurStrength}%` }"
            type="range"
            min="20"
            max="100"
            step="1"
            aria-label="界面模糊强度"
          />
        </div>

        <div class="setting-line setting-line--stacked">
          <div class="setting-line__copy">
            <strong>字体大小</strong>
          </div>
          <div class="settings-segment">
            <button
            v-for="option in fontSizeOptions"
            :key="option"
            type="button"
              :class="{ 'is-active': fontSize === option }"
              @click="settingsStore.setFontSize(option)"
            >
              {{ option }}
            </button>
          </div>
        </div>
      </section>

      <section class="settings-card">
        <header class="card-heading">
          <span class="card-heading__icon card-heading__icon--blue">
            <Database :stroke-width="1.9" />
          </span>
          <h2>缓存空间</h2>
        </header>

        <div class="cache-panel">
          <div class="cache-panel__head">
            <span>缓存占用</span>
            <strong>{{ cacheUsedGb.toFixed(2) }} GB</strong>
          </div>
          <div class="cache-panel__track">
            <span :style="{ width: `${cachePercent}%` }"></span>
          </div>
          <small>已用 {{ cacheUsedGb.toFixed(2) }} GB / 共 10 GB</small>
        </div>

        <div class="setting-line">
          <span class="setting-line__copy">
            <strong>最大缓存大小</strong>
          </span>
          <span class="select-pill select-pill--static">10 GB</span>
        </div>

        <button
          class="settings-button settings-button--danger"
          type="button"
          :aria-label="cacheConfirmPending ? '再次点击确认清空全部缓存' : '清理缓存'"
          @click="handleClearCache"
        >
          <Trash2 class="settings-button__icon" :stroke-width="1.9" />
          {{ cacheConfirmPending ? '再点一次,确认清空全部缓存' : '清理缓存' }}
        </button>
      </section>

      <section class="settings-card">
        <header class="card-heading">
          <span class="card-heading__icon card-heading__icon--violet">
            <BrainCircuit :stroke-width="1.9" />
          </span>
          <h2>AI 助手</h2>
          <span class="beta-pill">Beta</span>
        </header>

        <button
          v-for="setting in aiSettings"
          :key="setting.title"
          class="setting-line"
          type="button"
          role="switch"
          :aria-checked="toggles[setting.key]"
          @click="settingsStore.toggleSetting(setting.key)"
        >
          <span class="setting-line__copy">
            <strong>{{ setting.title }}</strong>
            <small>{{ setting.description }}</small>
          </span>
          <span class="settings-switch" :class="{ 'is-on': toggles[setting.key] }" aria-hidden="true"></span>
        </button>

        <div class="hint-pill">
          <Sparkles :stroke-width="1.8" />
          <span>关闭全部 AI 项后，AI 点歌入口会暂停响应。</span>
        </div>
      </section>

      <section class="settings-card">
        <header class="card-heading">
          <span class="card-heading__icon card-heading__icon--cyan">
            <ShieldCheck :stroke-width="1.9" />
          </span>
          <h2>隐私与同步</h2>
        </header>

        <button
          v-for="setting in privacySettings"
          :key="setting.title"
          class="setting-line"
          type="button"
          role="switch"
          :aria-checked="toggles[setting.key]"
          @click="settingsStore.toggleSetting(setting.key)"
        >
          <span class="setting-line__copy">
            <strong>{{ setting.title }}</strong>
            <small>{{ setting.description }}</small>
          </span>
          <span class="settings-switch" :class="{ 'is-on': toggles[setting.key] }" aria-hidden="true"></span>
        </button>

      </section>
    </div>
  </section>
</template>

<style scoped lang="scss">
.settings-page {
  width: 100%;
  min-height: 100%;
  padding: 8px 0 12px;
  color: #fff;
}

.settings-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;
  margin-bottom: 18px;
}

.settings-heading h1,
.settings-heading p {
  margin: 0;
}

.settings-heading h1 {
  color: #fff;
  font-size: clamp(30px, 4vw, 42px);
  line-height: 1;
  letter-spacing: -0.08em;
}

.settings-heading p {
  margin-top: 8px;
  color: rgba(231, 236, 255, 0.66);
  font-size: 16px;
}

.settings-heading__chips {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.settings-heading__chips span {
  padding: 7px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.07);
  color: rgba(231, 236, 255, 0.62);
  font-size: 11px;
}

.settings-heading__chips strong {
  margin-left: 5px;
  color: #fff;
}

.account-strip,
.settings-card {
  position: relative;
  overflow: hidden;
  border: 1px solid rgba(226, 216, 184, 0.13);
  background:
    linear-gradient(180deg, rgba(248, 238, 211, 0.075), rgba(248, 238, 211, 0.02)),
    rgba(10, 33, 28, var(--app-glass-alpha));
  backdrop-filter: blur(var(--app-glass-blur));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    0 16px 42px rgba(5, 7, 26, 0.18);
}

.account-strip::before,
.settings-card::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(circle at 44% 12%, rgba(216, 168, 102, 0.13), transparent 32%),
    linear-gradient(90deg, rgba(248, 238, 211, 0.04), transparent 18%, transparent 82%, rgba(248, 238, 211, 0.035));
}

.account-strip {
  min-height: 140px;
  padding: 18px 24px 18px 28px;
  display: grid;
  grid-template-columns: 88px minmax(0, 1fr) auto 24px;
  align-items: center;
  gap: 22px;
  border-radius: 18px;
  background:
    radial-gradient(circle at 46% 50%, rgba(216, 168, 102, 0.08), transparent 22%),
    radial-gradient(circle at 10% 70%, rgba(101, 142, 116, 0.08), transparent 24%),
    linear-gradient(90deg, rgba(16, 45, 39, 0.36), rgba(7, 26, 22, 0.48) 62%, rgba(4, 16, 14, 0.56));
}

.account-strip__avatar,
.account-strip__content,
.account-strip__actions,
.account-strip__arrow {
  position: relative;
  z-index: 1;
}

.account-strip__avatar {
  width: 88px;
  height: 88px;
  display: grid;
  place-items: center;
  overflow: visible;
  border-radius: 999px;
  background:
    radial-gradient(circle at 30% 24%, rgba(255, 246, 220, 0.22), transparent 38%),
    linear-gradient(135deg, rgba(216, 168, 102, 0.62), rgba(101, 142, 116, 0.56));
  color: #10221c;
  font-size: 30px;
  font-weight: 800;
  box-shadow: 0 12px 26px rgba(0, 10, 7, 0.14);
}

.account-strip__avatar::after {
  content: '♪';
  position: absolute;
  right: -4px;
  bottom: 2px;
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  border: 3px solid rgba(8, 25, 21, 0.5);
  border-radius: 999px;
  background: rgba(216, 168, 102, 0.76);
  color: #10221c;
  font-size: 16px;
  font-weight: 900;
}

.account-strip__avatar img {
  width: 100%;
  height: 100%;
  border-radius: inherit;
  object-fit: cover;
}

.account-strip__content h2,
.account-strip__content p {
  margin: 0;
}

.account-strip__content h2 {
  color: rgba(255, 255, 255, 0.96);
  font-size: 25px;
  line-height: 1.1;
  letter-spacing: -0.04em;
}

.account-strip__content p {
  margin-top: 8px;
  color: rgba(231, 236, 255, 0.62);
  font-size: 14px;
}

.sync-pill {
  width: fit-content;
  margin-top: 12px;
  padding: 6px 10px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  border-radius: 999px;
  background: rgba(64, 255, 179, 0.12);
  color: #78f6bf;
  font-size: 12px;
  font-weight: 800;
}

.sync-pill svg {
  width: 14px;
  height: 14px;
}

.account-strip__actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.account-strip__arrow {
  color: rgba(255, 255, 255, 0.62);
  font-size: 30px;
}

.settings-dashboard {
  display: grid;
  grid-template-columns: minmax(320px, 1fr) minmax(340px, 1.08fr);
  gap: 14px;
  margin-top: 14px;
}

.settings-lower-grid {
  display: grid;
  grid-template-columns: 1.06fr 0.95fr 0.82fr 1.02fr;
  gap: 12px;
  margin-top: 12px;
}

.settings-card {
  min-width: 0;
  padding: 16px;
  border-radius: 18px;
}

.settings-card--quality {
  background:
    radial-gradient(circle at 10% 6%, rgba(216, 168, 102, 0.06), transparent 32%),
    rgba(10, 33, 28, 0.34);
}

.settings-card--tuner {
  background:
    radial-gradient(circle at 74% 74%, rgba(216, 168, 102, 0.07), transparent 34%),
    radial-gradient(circle at 28% 16%, rgba(101, 142, 116, 0.07), transparent 28%),
    rgba(10, 33, 28, 0.34);
}

.card-heading,
.card-heading__title,
.setting-line,
.settings-segment,
.equalizer,
.preset-row,
.preset-note,
.cache-panel,
.hint-pill,
.settings-button {
  position: relative;
  z-index: 1;
}

.card-heading {
  display: flex;
  align-items: center;
  gap: 11px;
  min-height: 34px;
  margin-bottom: 12px;
}

.card-heading--split {
  justify-content: space-between;
}

.card-heading__title {
  display: inline-flex;
  align-items: center;
  gap: 11px;
}

.card-heading h2 {
  margin: 0;
  color: rgba(255, 255, 255, 0.96);
  font-size: 18px;
  line-height: 1.2;
  letter-spacing: -0.04em;
}

.card-heading__icon {
  width: 34px;
  height: 34px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 12px;
}

.card-heading__icon svg {
  width: 18px;
  height: 18px;
}

.card-heading__icon--pink {
  color: rgba(255, 242, 204, 0.94);
  background: linear-gradient(135deg, rgba(216, 168, 102, 0.26), rgba(101, 142, 116, 0.24));
}

.card-heading__icon--blue {
  color: rgba(255, 242, 204, 0.94);
  background: linear-gradient(135deg, rgba(101, 142, 116, 0.28), rgba(216, 168, 102, 0.2));
}

.card-heading__icon--violet {
  color: rgba(255, 242, 204, 0.94);
  background: linear-gradient(135deg, rgba(216, 168, 102, 0.22), rgba(101, 142, 116, 0.22));
}

.card-heading__icon--cyan {
  color: rgba(255, 242, 204, 0.94);
  background: linear-gradient(135deg, rgba(101, 142, 116, 0.26), rgba(216, 168, 102, 0.22));
}

.setting-line {
  width: 100%;
  min-height: 42px;
  padding: 8px 10px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 10px;
  align-items: center;
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 11px;
  background: rgba(10, 19, 49, 0.38);
  color: inherit;
  text-align: left;
}

button.setting-line {
  cursor: pointer;
  transition:
    transform 180ms ease,
    border-color 180ms ease,
    background 180ms ease;
}

button.setting-line:hover {
  transform: translateY(-1px);
  border-color: rgba(255, 255, 255, 0.13);
  background: rgba(255, 255, 255, 0.055);
}

.setting-line + .setting-line,
.setting-line + .settings-button,
.cache-panel + .setting-line,
.hint-pill {
  margin-top: 8px;
}

.setting-line--range,
.setting-line--stacked {
  grid-template-columns: minmax(0, 1fr) auto;
}

.setting-line--stacked .settings-segment {
  grid-column: 1 / -1;
}

.setting-line__copy {
  min-width: 0;
}

.setting-line__copy--inline {
  display: flex;
  align-items: center;
  gap: 18px;
}

.setting-line__copy strong,
.setting-line__copy small {
  display: block;
}

.setting-line__copy strong {
  color: rgba(255, 255, 255, 0.9);
  font-size: 13px;
  font-weight: 750;
}

.setting-line__copy small {
  margin-top: 3px;
  color: rgba(220, 229, 255, 0.52);
  font-size: 11px;
  line-height: 1.35;
}

.setting-line__value {
  color: rgba(255, 255, 255, 0.78);
  font-size: 12px;
  font-weight: 800;
}

.settings-switch {
  position: relative;
  width: 38px;
  height: 22px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.15);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.04);
}

.settings-switch::before {
  content: '';
  position: absolute;
  top: 4px;
  left: 4px;
  width: 14px;
  height: 14px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.88);
  transition: transform 180ms ease;
}

.settings-switch.is-on {
  background: linear-gradient(135deg, #d6a866, #85a992);
}

.settings-switch.is-on::before {
  transform: translateX(16px);
}

.settings-range {
  --settings-progress: 0%;
  grid-column: 1 / -1;
  appearance: none;
  width: 100%;
  height: 3px;
  border-radius: 999px;
  outline: none;
  cursor: pointer;
  background:
    linear-gradient(90deg, #d6a866 0%, #85a992 var(--settings-progress), rgba(239, 229, 193, 0.16) var(--settings-progress), rgba(239, 229, 193, 0.16) 100%);
}

.settings-range::-webkit-slider-thumb {
  appearance: none;
  width: 10px;
  height: 10px;
  border: 0;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 0 0 4px rgba(216, 168, 102, 0.16);
}

.settings-range::-moz-range-thumb {
  width: 10px;
  height: 10px;
  border: 0;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 0 0 4px rgba(216, 168, 102, 0.16);
}

.settings-segment {
  display: flex;
  gap: 4px;
  padding: 4px;
  border-radius: 11px;
  background: rgba(255, 255, 255, 0.045);
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.settings-segment button,
.preset-row button {
  min-height: 28px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: rgba(224, 232, 255, 0.6);
  font-size: 11px;
  font-weight: 800;
  cursor: pointer;
}

.settings-segment button {
  flex: 1;
}

.settings-segment button.is-active,
.preset-row button.is-active {
  background: linear-gradient(135deg, rgba(216, 168, 102, 0.28), rgba(101, 142, 116, 0.24));
  color: rgba(255, 242, 204, 0.96);
  box-shadow: 0 8px 18px rgba(0, 10, 7, 0.18);
}

.select-pill,
.mini-button {
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.075);
  color: rgba(255, 255, 255, 0.84);
  font: inherit;
  font-size: 12px;
}

.select-pill {
  min-width: 142px;
  height: 30px;
  padding: 0 10px;
}

.select-pill--static {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.mini-button {
  min-height: 30px;
  padding: 0 11px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}

.mini-button svg {
  width: 14px;
  height: 14px;
}

.mini-button--soft {
  background: rgba(255, 255, 255, 0.09);
}

.equalizer {
  min-height: 150px;
  padding: 18px 14px 12px;
  display: grid;
  grid-template-columns: repeat(10, minmax(0, 1fr));
  gap: 8px;
  border-radius: 15px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.04), rgba(255, 255, 255, 0.015)),
    rgba(6, 12, 38, 0.34);
  border: 1px solid rgba(255, 255, 255, 0.055);
}

.equalizer__band {
  height: 118px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}

.equalizer__band span {
  width: 11px;
  min-height: 24px;
  border-radius: 999px;
  background:
    repeating-linear-gradient(180deg, rgba(255, 255, 255, 0.18) 0 4px, transparent 4px 9px),
    linear-gradient(180deg, #d6a866 0%, #85a992 46%, #5f9994 100%);
  box-shadow: 0 0 16px rgba(95, 153, 148, 0.20);
  animation: meter-float 1.9s ease-in-out infinite alternate;
}

.equalizer__band small {
  color: rgba(226, 233, 255, 0.56);
  font-size: 10px;
}

.preset-row {
  display: flex;
  gap: 7px;
  margin-top: 12px;
}

.preset-row button {
  flex: 1;
  background: rgba(255, 255, 255, 0.07);
}

.preset-note {
  margin-top: 12px;
  padding: 12px;
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr);
  gap: 10px;
  align-items: center;
  border-radius: 13px;
  background:
    linear-gradient(90deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.035)),
    rgba(255, 255, 255, 0.035);
  border: 1px solid rgba(255, 255, 255, 0.055);
}

.preset-note svg {
  width: 22px;
  height: 22px;
  color: rgba(255, 255, 255, 0.78);
}

.preset-note strong,
.preset-note span {
  display: block;
}

.preset-note strong {
  color: #fff;
  font-size: 13px;
}

.preset-note span {
  margin-top: 3px;
  color: rgba(226, 233, 255, 0.57);
  font-size: 11px;
  line-height: 1.45;
}

.settings-button {
  min-height: 36px;
  padding: 0 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 0;
  border-radius: 12px;
  color: #fff;
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;
  transition:
    transform 180ms ease,
    opacity 180ms ease;
}

.settings-button:not(:disabled):hover {
  transform: translateY(-1px);
}

.settings-button:disabled {
  cursor: not-allowed;
  opacity: 0.58;
}

.settings-button--primary {
  background: linear-gradient(135deg, rgba(216, 168, 102, 0.94), rgba(95, 153, 148, 0.90));
  box-shadow: 0 12px 24px rgba(95, 153, 148, 0.18);
}

.settings-button--ghost {
  background: rgba(255, 255, 255, 0.09);
}

.settings-button--danger {
  width: 100%;
  margin-top: 10px;
  background: linear-gradient(135deg, rgba(255, 80, 158, 0.82), rgba(203, 69, 188, 0.74));
}

.settings-button__icon {
  width: 15px;
  height: 15px;
}

.cache-panel {
  padding: 12px;
  border-radius: 13px;
  background: rgba(6, 12, 38, 0.34);
  border: 1px solid rgba(255, 255, 255, 0.055);
}

.cache-panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: rgba(226, 233, 255, 0.62);
  font-size: 12px;
}

.cache-panel__head strong {
  color: #fff;
  font-size: 13px;
}

.cache-panel__track {
  height: 5px;
  margin-top: 11px;
  overflow: hidden;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
}

.cache-panel__track span {
  height: 100%;
  display: block;
  border-radius: inherit;
  background: linear-gradient(90deg, #ed60e8, #5aa9ff);
}

.cache-panel small {
  display: block;
  margin-top: 9px;
  color: rgba(226, 233, 255, 0.5);
  font-size: 11px;
}

.line-arrow {
  color: rgba(255, 255, 255, 0.58);
  font-size: 22px;
}

.beta-pill {
  padding: 3px 7px;
  border-radius: 999px;
  background: rgba(65, 139, 255, 0.13);
  color: #8eb8ff;
  font-size: 11px;
  font-weight: 800;
}

.hint-pill {
  padding: 11px;
  display: flex;
  align-items: center;
  gap: 8px;
  border-radius: 12px;
  background: rgba(112, 105, 255, 0.1);
  color: rgba(226, 233, 255, 0.58);
  font-size: 11px;
  line-height: 1.45;
}

.hint-pill svg {
  width: 15px;
  height: 15px;
  flex: none;
  color: #bd9dff;
}

:global(html[data-music-theme='浅色'] .settings-page){
  color: #263f3d;
}

:global(html[data-music-theme='浅色'] .settings-heading h1){
  color: #263f3d !important;
  letter-spacing: 0 !important;
}

:global(html[data-music-theme='浅色'] .settings-heading p){
  color: rgba(38, 63, 61, 0.62) !important;
}

:global(html[data-music-theme='浅色'] .settings-heading__chips span){
  border: 1px solid rgba(255, 255, 255, 0.58) !important;
  background: rgba(252, 254, 253, 0.48) !important;
  color: rgba(75, 102, 98, 0.62) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.66),
    0 8px 18px rgba(52, 86, 81, 0.06) !important;
}

:global(html[data-music-theme='浅色'] .settings-heading__chips strong){
  color: #263f3d;
}

:global(html[data-music-theme='浅色'] .settings-dashboard),
:global(html[data-music-theme='浅色'] .settings-lower-grid){
  gap: 16px;
}

:global(html[data-music-theme='浅色'] .settings-dashboard){
  margin-top: 18px;
}

:global(html[data-music-theme='浅色'] .settings-lower-grid){
  margin-top: 16px;
}

:global(html[data-music-theme='浅色'] .account-strip),
:global(html[data-music-theme='浅色'] .settings-card){
  border-color: rgba(255, 255, 255, 0.62) !important;
  background:
    radial-gradient(circle at 16% 12%, rgba(255, 255, 255, 0.46), transparent 28%),
    radial-gradient(circle at 88% 86%, rgba(95, 153, 148, 0.10), transparent 32%),
    linear-gradient(180deg, rgba(252, 254, 253, 0.54), rgba(232, 244, 241, 0.34)) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.68),
    0 18px 44px rgba(52, 86, 81, 0.10) !important;
  backdrop-filter: blur(16px) saturate(0.94);
}

:global(html[data-music-theme='浅色'] .account-strip::before),
:global(html[data-music-theme='浅色'] .settings-card::before){
  background:
    radial-gradient(circle at 44% 12%, rgba(255, 255, 255, 0.34), transparent 34%),
    linear-gradient(90deg, rgba(255, 255, 255, 0.14), transparent 20%, transparent 82%, rgba(255, 255, 255, 0.10)) !important;
}

:global(html[data-music-theme='浅色'] .settings-card){
  padding: 18px;
}

:global(html[data-music-theme='浅色'] .account-strip__avatar){
  background:
    radial-gradient(circle at 30% 24%, rgba(255, 255, 255, 0.48), transparent 38%),
    linear-gradient(135deg, rgba(95, 153, 148, 0.72), rgba(145, 187, 181, 0.60)) !important;
  color: #f7fbfa !important;
  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.64),
    0 14px 28px rgba(52, 86, 81, 0.14) !important;
}

:global(html[data-music-theme='浅色'] .account-strip__avatar::after){
  border-color: rgba(252, 254, 253, 0.82) !important;
  background: #5f9994 !important;
  color: #f7fbfa !important;
}

:global(html[data-music-theme='浅色'] .account-strip__content h2),
:global(html[data-music-theme='浅色'] .card-heading h2),
:global(html[data-music-theme='浅色'] .setting-line__copy strong),
:global(html[data-music-theme='浅色'] .preset-note strong),
:global(html[data-music-theme='浅色'] .cache-panel__head strong){
  color: #263f3d !important;
  letter-spacing: 0 !important;
}

:global(html[data-music-theme='浅色'] .account-strip__content p),
:global(html[data-music-theme='浅色'] .setting-line__copy small),
:global(html[data-music-theme='浅色'] .preset-note span),
:global(html[data-music-theme='浅色'] .cache-panel small),
:global(html[data-music-theme='浅色'] .cache-panel__head),
:global(html[data-music-theme='浅色'] .hint-pill){
  color: rgba(75, 102, 98, 0.62) !important;
}

:global(html[data-music-theme='浅色'] .sync-pill),
:global(html[data-music-theme='浅色'] .beta-pill){
  border: 1px solid rgba(95, 153, 148, 0.14) !important;
  background: rgba(95, 153, 148, 0.12) !important;
  color: #2f6f6a !important;
}

:global(html[data-music-theme='浅色'] .account-strip__arrow),
:global(html[data-music-theme='浅色'] .line-arrow){
  color: rgba(75, 102, 98, 0.42) !important;
}

:global(html[data-music-theme='浅色'] .card-heading__icon--pink),
:global(html[data-music-theme='浅色'] .card-heading__icon--blue),
:global(html[data-music-theme='浅色'] .card-heading__icon--violet),
:global(html[data-music-theme='浅色'] .card-heading__icon--cyan){
  color: #2f6f6a !important;
  background:
    radial-gradient(circle at 34% 18%, rgba(255, 255, 255, 0.66), transparent 48%),
    rgba(225, 241, 238, 0.70) !important;
}

:global(html[data-music-theme='浅色'] .setting-line){
  min-height: 46px;
  padding: 12px 2px;
  border: 0 !important;
  border-top: 1px solid rgba(95, 153, 148, 0.10) !important;
  border-radius: 0;
  background: transparent !important;
  box-shadow: none !important;
  color: #263f3d;
}

:global(html[data-music-theme='浅色'] .card-heading + .setting-line),
:global(html[data-music-theme='浅色'] .card-heading + .cache-panel){
  border-top: 0 !important;
}

:global(html[data-music-theme='浅色'] .setting-line + .setting-line),
:global(html[data-music-theme='浅色'] .setting-line + .settings-button),
:global(html[data-music-theme='浅色'] .cache-panel + .setting-line),
:global(html[data-music-theme='浅色'] .hint-pill){
  margin-top: 0;
}

:global(html[data-music-theme='浅色'] button.setting-line:hover){
  transform: none;
  background: rgba(95, 153, 148, 0.08) !important;
  border-color: rgba(95, 153, 148, 0.12) !important;
}

:global(html[data-music-theme='浅色'] .settings-segment),
:global(html[data-music-theme='浅色'] .preset-row){
  border-color: rgba(95, 153, 148, 0.12) !important;
  background: rgba(225, 241, 238, 0.56) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.62),
    0 8px 18px rgba(52, 86, 81, 0.05) !important;
}

:global(html[data-music-theme='浅色'] .preset-row){
  padding: 4px;
  border: 1px solid rgba(95, 153, 148, 0.12);
  border-radius: 11px;
}

:global(html[data-music-theme='浅色'] .settings-segment button),
:global(html[data-music-theme='浅色'] .preset-row button){
  color: rgba(38, 63, 61, 0.58) !important;
}

:global(html[data-music-theme='浅色'] .settings-segment button:hover),
:global(html[data-music-theme='浅色'] .preset-row button:hover){
  color: #263f3d !important;
  background: rgba(255, 255, 255, 0.34) !important;
}

:global(html[data-music-theme='浅色'] .settings-segment button.is-active),
:global(html[data-music-theme='浅色'] .preset-row button.is-active){
  background:
    radial-gradient(circle at 32% 18%, rgba(255, 255, 255, 0.76), transparent 48%),
    rgba(252, 254, 253, 0.86) !important;
  color: #2f6f6a !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.86),
    0 8px 18px rgba(52, 86, 81, 0.08) !important;
}

:global(html[data-music-theme='浅色'] .select-pill),
:global(html[data-music-theme='浅色'] .mini-button){
  border-color: rgba(95, 153, 148, 0.14) !important;
  background: rgba(252, 254, 253, 0.62) !important;
  color: rgba(38, 63, 61, 0.78) !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.68) !important;
}

:global(html[data-music-theme='浅色'] .settings-button){
  color: #f7fbfa !important;
}

:global(html[data-music-theme='浅色'] .settings-button--primary){
  background: linear-gradient(135deg, rgba(95, 153, 148, 0.94), rgba(145, 187, 181, 0.84)) !important;
  box-shadow: 0 10px 22px rgba(95, 153, 148, 0.18) !important;
}

:global(html[data-music-theme='浅色'] .settings-button--ghost){
  border: 1px solid rgba(95, 153, 148, 0.14);
  background: rgba(252, 254, 253, 0.56) !important;
  color: rgba(38, 63, 61, 0.74) !important;
}

:global(html[data-music-theme='浅色'] .settings-button--danger){
  background: linear-gradient(135deg, rgba(168, 95, 89, 0.92), rgba(190, 126, 112, 0.82)) !important;
  box-shadow: 0 10px 22px rgba(168, 95, 89, 0.14) !important;
}

:global(html[data-music-theme='浅色'] .settings-switch){
  background: rgba(95, 153, 148, 0.14) !important;
  box-shadow: inset 0 0 0 1px rgba(95, 153, 148, 0.12) !important;
}

:global(html[data-music-theme='浅色'] .settings-switch::before),
:global(html[data-music-theme='浅色'] .settings-range::-webkit-slider-thumb),
:global(html[data-music-theme='浅色'] .settings-range::-moz-range-thumb){
  background: #f7fbfa !important;
  box-shadow: 0 0 0 4px rgba(95, 153, 148, 0.14) !important;
}

:global(html[data-music-theme='浅色'] .settings-switch.is-on),
:global(html[data-music-theme='浅色'] .cache-panel__track span),
:global(html[data-music-theme='浅色'] .equalizer__band span){
  background: linear-gradient(180deg, #5f9994, #91bbb5) !important;
}

:global(html[data-music-theme='浅色'] .settings-range){
  background:
    linear-gradient(90deg, #5f9994 0%, #91bbb5 var(--settings-progress, 55%), rgba(95, 153, 148, 0.14) var(--settings-progress, 55%), rgba(95, 153, 148, 0.14) 100%) !important;
}

:global(html[data-music-theme='浅色'] .equalizer),
:global(html[data-music-theme='浅色'] .cache-panel),
:global(html[data-music-theme='浅色'] .preset-note),
:global(html[data-music-theme='浅色'] .hint-pill){
  border-color: rgba(255, 255, 255, 0.54) !important;
  background:
    radial-gradient(circle at 16% 12%, rgba(255, 255, 255, 0.36), transparent 30%),
    rgba(252, 254, 253, 0.40) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.58),
    0 10px 24px rgba(52, 86, 81, 0.07) !important;
}

:global(html[data-music-theme='浅色'] .equalizer__band small){
  color: rgba(75, 102, 98, 0.58);
}

:global(html[data-music-theme='浅色'] .preset-note svg),
:global(html[data-music-theme='浅色'] .hint-pill svg){
  color: #5f9994;
}

:global(html[data-music-theme='浅色'] .cache-panel__track){
  background: rgba(95, 153, 148, 0.14);
}

@keyframes meter-float {
  from {
    transform: scaleY(0.88);
  }

  to {
    transform: scaleY(1.04);
  }
}

@media (max-width: 1280px) {
  .settings-dashboard,
  .settings-lower-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .settings-card--tuner {
    grid-column: 1 / -1;
  }
}

@media (max-width: 820px) {
  .settings-heading,
  .account-strip__actions {
    align-items: flex-start;
  }

  .settings-heading {
    flex-direction: column;
  }

  .settings-heading__chips {
    justify-content: flex-start;
  }

  .account-strip,
  .settings-dashboard,
  .settings-lower-grid {
    grid-template-columns: 1fr;
  }

  .account-strip {
    gap: 14px;
  }

  .account-strip__actions {
    justify-content: flex-start;
  }

  .account-strip__arrow {
    display: none;
  }

  .settings-card--tuner {
    grid-column: auto;
  }
}

@media (max-width: 560px) {
  .settings-page {
    padding-top: 0;
  }

  .account-strip,
  .settings-card {
    border-radius: 16px;
  }

  .settings-segment,
  .preset-row {
    flex-wrap: wrap;
  }

  .settings-segment button,
  .preset-row button {
    flex: 1 1 30%;
  }

  .setting-line__copy--inline {
    display: block;
  }

  .select-pill {
    min-width: 112px;
  }
}
</style>
