<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import {
  ArrowRight,
  Disc3,
  Layers3,
  ListMusic,
  ListX,
  LoaderCircle,
  Play,
  Search,
  SkipForward,
  X,
} from 'lucide-vue-next'
import { useRoute, useRouter } from 'vue-router'
import AiSparkIcon from '@/components/assistant/AiSparkIcon.vue'
import { useAssistantStore, type AssistantUiMessage } from '@/stores/assistant'
import { usePlayerStore } from '@/stores/player'
import type { AssistantSongResult } from '@/types/ai'
import { buildAssistantRouteContext, getAssistantRouteLabel } from '@/utils/assistantContext'
import { ASSISTANT_SEARCH_SOURCE, buildSearchRoute } from '@/views/Search/utils'

const DEFAULT_VISIBLE_RESULT_COUNT = 3
const quickPrompts = [
  '来点深夜通勤适合听的电子乐',
  '播放一首周杰伦的歌',
  '把这首类似风格的歌加入下一首',
]

const route = useRoute()
const router = useRouter()
const assistantStore = useAssistantStore()
const playerStore = usePlayerStore()
const { currentTrack, queue } = storeToRefs(playerStore)
const { error, hasMessages, isAssistantEnabled, isPanelOpen, isSending, isSmartRecommendEnabled, messages } = storeToRefs(assistantStore)
const composerInput = ref('')
const bodyRef = ref<HTMLElement | null>(null)

function isAssistantMessage(message: AssistantUiMessage) {
  return message.role === 'assistant'
}

function getSongList(message: AssistantUiMessage) {
  return message.action?.songs ?? []
}

function getVisibleSongList(message: AssistantUiMessage) {
  return getSongList(message).slice(0, DEFAULT_VISIBLE_RESULT_COUNT)
}

function getMessageSearchKeyword(message: AssistantUiMessage) {
  return message.action?.query?.trim() ?? ''
}

function clampSongIndex(index: number | undefined, length: number) {
  if (length <= 0) {
    return 0
  }

  if (!Number.isFinite(index) || Number(index) < 0) {
    return 0
  }

  return Math.min(Math.floor(Number(index)), length - 1)
}

function canOpenSearchResult(message: AssistantUiMessage) {
  return isAssistantMessage(message) && Boolean(getMessageSearchKeyword(message))
}

function canRunResolvedAction(message: AssistantUiMessage) {
  const intent = message.action?.intent

  return isAssistantMessage(message) && getSongList(message).length > 0 && (intent === 'play_song' || intent === 'enqueue_song')
}

function getResolvedActionLabel(message: AssistantUiMessage) {
  if (message.action?.intent === 'enqueue_song') {
    return '加入下一首'
  }

  return '播放推荐'
}

function getMessageStatusLabel(message: AssistantUiMessage) {
  if (message.status === 'error') {
    return '执行失败'
  }

  if (message.status === 'streaming') {
    return '正在分析'
  }

  if (message.diagnostics?.fallbackReason === 'missing_credentials') {
    return '未配置模型'
  }

  if (message.diagnostics?.fallbackReason === 'model_error') {
    return '模型降级'
  }

  return message.usedModel ? '模型输出' : '本地兜底'
}

function getMessageStatusTitle(message: AssistantUiMessage) {
  const diagnostics = message.diagnostics

  if (!diagnostics?.fallbackReason) {
    return getMessageStatusLabel(message)
  }

  if (diagnostics.fallbackReason === 'missing_credentials') {
    return '缺少模型凭据，已使用本地兜底'
  }

  const parts = [
    diagnostics.modelStage ? `阶段: ${diagnostics.modelStage}` : '',
    diagnostics.modelStatus ? `状态: ${diagnostics.modelStatus}` : '',
    diagnostics.model ? `模型: ${diagnostics.model}` : '',
    diagnostics.modelBaseUrl ? `服务: ${diagnostics.modelBaseUrl}` : '',
    diagnostics.modelError ? `错误: ${diagnostics.modelError}` : '',
  ].filter(Boolean)

  return parts.join(' | ') || '模型请求失败，已使用本地兜底'
}

function getContextTrackLabel() {
  return currentTrack.value ? currentTrack.value.title : '未播放'
}

function getQueuePreviewLabel() {
  if (queue.value.length === 0) {
    return '队列为空'
  }

  return queue.value
    .slice(0, 2)
    .map((track) => track.title)
    .join(' / ')
}

async function scrollToBottom() {
  await nextTick()

  if (!bodyRef.value) {
    return
  }

  bodyRef.value.scrollTop = bodyRef.value.scrollHeight
}

async function handleSend() {
  const text = composerInput.value.trim()

  if (!text) {
    return
  }

  if (!isAssistantEnabled.value) {
    return
  }

  await assistantStore.sendMessage(text, buildAssistantRouteContext(route))
  composerInput.value = ''
}

async function handleQuickPrompt(prompt: string) {
  if (!canUseQuickPrompt(prompt)) {
    return
  }

  composerInput.value = prompt
  await handleSend()
}

async function handlePlaySongs(message: AssistantUiMessage, index = 0) {
  const songs = getSongList(message)

  if (!songs.length) {
    return
  }

  await assistantStore.playResolvedSong(songs, index)
}

async function handleResolvedAction(message: AssistantUiMessage) {
  const action = message.action
  const songs = getSongList(message)

  if (!action || !songs.length) {
    return
  }

  const selectedIndex = clampSongIndex(action.selectedIndex, songs.length)

  if (action.intent === 'play_song') {
    await assistantStore.playResolvedSong(songs, selectedIndex)
    return
  }

  if (action.intent === 'enqueue_song') {
    await assistantStore.enqueueResolvedSong(songs[selectedIndex])
  }
}

async function handleEnqueueSong(song: AssistantSongResult) {
  await assistantStore.enqueueResolvedSong(song)
}

async function handleSimilarPrompt() {
  if (!isAssistantEnabled.value || !isSmartRecommendEnabled.value || isSending.value) {
    return
  }

  if (currentTrack.value) {
    await assistantStore.sendMessage(`来点和${currentTrack.value.title}类似的歌`, buildAssistantRouteContext(route))
    return
  }

  await assistantStore.sendMessage('来点适合现在听的歌', buildAssistantRouteContext(route))
}

async function openSearchResult(message: AssistantUiMessage) {
  const keyword = getMessageSearchKeyword(message)

  if (!keyword) {
    return
  }

  await router.push(buildSearchRoute(keyword, 'song', 1, { source: ASSISTANT_SEARCH_SOURCE }))
  assistantStore.closePanel()
}

function isRecommendPrompt(prompt: string) {
  return /推荐|类似|适合|来点/.test(prompt)
}

function canUseQuickPrompt(prompt: string) {
  if (!isAssistantEnabled.value || isSending.value) {
    return false
  }

  return !isRecommendPrompt(prompt) || isSmartRecommendEnabled.value
}

watch(
  () => [isPanelOpen.value, messages.value.length, isSending.value],
  () => {
    void scrollToBottom()
  },
)
</script>

<template>
  <Transition name="assistant-panel">
    <aside v-if="isPanelOpen" class="assistant-panel" role="dialog" aria-label="AI Music Assistant">
      <header class="assistant-panel__header">
        <div class="assistant-panel__title-block">
          <div class="assistant-panel__title-row">
            <div class="assistant-panel__title">
              <AiSparkIcon class="assistant-panel__title-icon assistant-panel__title-icon--spark" />
              <span>AI 乐府助手</span>
            </div>

            <span class="assistant-panel__live">
              <span class="assistant-panel__live-dot"></span>
              <span>{{ isSending ? '正在响应' : '在线待命' }}</span>
            </span>
          </div>
          <p class="assistant-panel__subtitle">听你一句烟雨心境，替你续上合适的旋律。</p>
        </div>

        <button class="assistant-panel__close" type="button" aria-label="关闭 AI 面板" @click="assistantStore.closePanel()">
          <X class="assistant-panel__close-icon" :stroke-width="2" />
        </button>
      </header>

      <div class="assistant-panel__context-row">
        <div class="assistant-panel__context-card">
          <span class="assistant-panel__context-icon">
            <Disc3 class="assistant-panel__chip-icon" :stroke-width="1.8" />
          </span>
          <div class="assistant-panel__context-copy">
            <span class="assistant-panel__context-label">当前参考</span>
            <span class="assistant-panel__context-value">{{ getContextTrackLabel() }}</span>
          </div>
        </div>

        <div class="assistant-panel__context-card">
          <span class="assistant-panel__context-icon">
            <Layers3 class="assistant-panel__chip-icon" :stroke-width="1.8" />
          </span>
          <div class="assistant-panel__context-copy">
            <span class="assistant-panel__context-label">队列 {{ queue.length }} 首</span>
            <span class="assistant-panel__context-value">{{ getQueuePreviewLabel() }}</span>
          </div>
        </div>

        <div class="assistant-panel__context-actions">
          <span class="assistant-panel__route-pill">
            <ArrowRight class="assistant-panel__chip-icon" :stroke-width="1.8" />
            <span>{{ getAssistantRouteLabel(typeof route.name === 'string' ? route.name : '') }}</span>
          </span>

          <button
            class="assistant-panel__mini-action"
            type="button"
            :disabled="isSending || !isAssistantEnabled || !isSmartRecommendEnabled"
            :title="isSmartRecommendEnabled ? '相似推荐' : '智能推荐已关闭'"
            @click="handleSimilarPrompt"
          >
            相似推荐
          </button>

          <button class="assistant-panel__mini-action assistant-panel__mini-action--ghost" type="button" @click="assistantStore.clearMessages()">
            <ListX class="assistant-panel__mini-action-icon" :stroke-width="1.8" />
            <span>清空</span>
          </button>
        </div>
      </div>

      <div ref="bodyRef" class="assistant-panel__body">
        <div v-if="!hasMessages" class="assistant-panel__empty">
          <section class="assistant-panel__hero">
            <div class="assistant-panel__hero-copy">
              <span class="assistant-panel__hero-eyebrow">江南 AI</span>
              <h3 class="assistant-panel__empty-title">从一句自然语言开始点歌</h3>
              <p class="assistant-panel__empty-copy">
                找歌、播放、加入下一首，都会沿用当前播放器和真实搜索结果。
              </p>
            </div>

            <div class="assistant-panel__hero-art">
              <div class="assistant-panel__hero-core">
                <AiSparkIcon class="assistant-panel__hero-icon" />
              </div>
              <span class="assistant-panel__hero-ring assistant-panel__hero-ring--outer"></span>
              <span class="assistant-panel__hero-ring assistant-panel__hero-ring--inner"></span>
            </div>
          </section>

          <section class="assistant-panel__spotlight">
            <div class="assistant-panel__spotlight-cover">
              <img
                v-if="currentTrack?.coverUrl"
                :src="currentTrack.coverUrl"
                :alt="currentTrack.title"
                referrerpolicy="no-referrer"
              />
              <div v-else class="assistant-panel__spotlight-cover assistant-panel__spotlight-cover--placeholder"></div>
            </div>

            <div class="assistant-panel__spotlight-copy">
              <span class="assistant-panel__spotlight-label">当前播放上下文</span>
              <div class="assistant-panel__spotlight-title">{{ currentTrack ? currentTrack.title : '还没有开始播放' }}</div>
              <div class="assistant-panel__spotlight-meta">
                {{ currentTrack ? currentTrack.artist : '先点一首歌，再让 AI 帮你延展播放' }}
              </div>
            </div>
          </section>

          <div class="assistant-panel__prompt-list">
            <button
              v-for="prompt in quickPrompts"
              :key="prompt"
              class="assistant-panel__prompt"
              type="button"
              @click="handleQuickPrompt(prompt)"
              :disabled="!canUseQuickPrompt(prompt)"
              :title="canUseQuickPrompt(prompt) ? prompt : '智能推荐已关闭'"
            >
              <AiSparkIcon class="assistant-panel__prompt-icon assistant-panel__prompt-icon--spark" />
              <span>{{ prompt }}</span>
              <ArrowRight class="assistant-panel__prompt-arrow" :stroke-width="1.8" />
            </button>
          </div>
        </div>

        <div v-else class="assistant-panel__messages">
          <article
            v-for="message in messages"
            :key="message.id"
            class="assistant-panel__message"
            :class="{
              'assistant-panel__message--assistant': isAssistantMessage(message),
              'assistant-panel__message--error': message.status === 'error',
            }"
          >
            <div class="assistant-panel__bubble">
              <div v-if="isAssistantMessage(message)" class="assistant-panel__bubble-head">
                <span class="assistant-panel__bubble-label">AI 响应</span>
                <span class="assistant-panel__bubble-badge" :title="getMessageStatusTitle(message)">
                  {{ getMessageStatusLabel(message) }}
                </span>
              </div>

              <p class="assistant-panel__text">{{ message.text || (message.status === 'streaming' ? '正在整理结果...' : '') }}</p>

              <div
                v-if="isAssistantMessage(message) && getSongList(message).length > 0"
                class="assistant-panel__result-list"
              >
                <article
                  v-for="(song, index) in getVisibleSongList(message)"
                  :key="`${song.id}-${index}`"
                  class="assistant-panel__song-card"
                >
                  <div class="assistant-panel__song-rank">{{ String(index + 1).padStart(2, '0') }}</div>
                  <img class="assistant-panel__song-cover" :src="song.coverUrl" :alt="song.name" referrerpolicy="no-referrer" />

                  <div class="assistant-panel__song-copy">
                    <div class="assistant-panel__song-name">{{ song.name }}</div>
                    <div class="assistant-panel__song-meta">{{ song.artistNames.join(' / ') || '未知歌手' }}</div>
                    <div class="assistant-panel__song-submeta">
                      <span>{{ song.albumName || '单曲' }}</span>
                      <span v-if="song.duration">· {{ Math.round(song.duration / 1000 / 60) }} min</span>
                    </div>
                  </div>

                  <div class="assistant-panel__song-actions">
                    <button class="assistant-panel__song-button" type="button" @click="handlePlaySongs(message, index)">
                      <Play class="assistant-panel__song-button-icon" :stroke-width="1.9" />
                      <span>播放</span>
                    </button>

                    <button class="assistant-panel__song-button assistant-panel__song-button--ghost" type="button" @click="handleEnqueueSong(song)">
                      <ListMusic class="assistant-panel__song-button-icon" :stroke-width="1.9" />
                      <span>下一首</span>
                    </button>
                  </div>
                </article>
              </div>

              <div
                v-if="isAssistantMessage(message) && (canRunResolvedAction(message) || canOpenSearchResult(message))"
                class="assistant-panel__footer-actions"
              >
                <button
                  v-if="canRunResolvedAction(message)"
                  class="assistant-panel__footer-button"
                  type="button"
                  @click="handleResolvedAction(message)"
                >
                  <SkipForward class="assistant-panel__footer-icon" :stroke-width="1.9" />
                  <span>{{ getResolvedActionLabel(message) }}</span>
                </button>

                <button
                  v-if="canOpenSearchResult(message)"
                  class="assistant-panel__footer-button assistant-panel__footer-button--ghost"
                  type="button"
                  @click="openSearchResult(message)"
                >
                  <Search class="assistant-panel__footer-icon" :stroke-width="1.9" />
                  <span>查看搜索结果</span>
                </button>
              </div>
            </div>
          </article>
        </div>
      </div>

      <div v-if="error" class="assistant-panel__status assistant-panel__status--error">{{ error }}</div>

      <form class="assistant-panel__composer" @submit.prevent="handleSend">
        <label class="assistant-panel__composer-field">
          <textarea
            v-model="composerInput"
            class="assistant-panel__composer-input"
            :disabled="isSending || !isAssistantEnabled"
            rows="1"
            :placeholder="isAssistantEnabled ? '继续说一句，例如：来点今晚适合循环的歌' : 'AI 助手已在设置中关闭'"
          ></textarea>
        </label>

        <div class="assistant-panel__composer-actions">
          <button
            v-if="isSending"
            class="assistant-panel__composer-button assistant-panel__composer-button--ghost"
            type="button"
            @click="assistantStore.stopCurrentResponse()"
          >
            停止
          </button>

          <button class="assistant-panel__composer-button" type="submit" :disabled="!composerInput.trim() || isSending || !isAssistantEnabled">
            <LoaderCircle
              v-if="isSending"
              class="assistant-panel__composer-icon assistant-panel__composer-icon--spinning"
              :stroke-width="1.9"
            />
            <ArrowRight v-else class="assistant-panel__composer-icon" :stroke-width="2" />
            <span>{{ isSending ? '处理中' : '发送' }}</span>
          </button>
        </div>
      </form>
    </aside>
  </Transition>
</template>

<style scoped lang="scss">
.assistant-panel {
  position: fixed;
  top: 22px;
  right: 24px;
  bottom: calc(var(--layout-player-height, 62px) + 18px);
  width: min(408px, calc(100vw - 48px));
  display: grid;
  grid-template-rows: auto auto minmax(0, 1fr) auto auto;
  gap: 12px;
  padding: 16px;
  border-radius: 24px;
  background:
    radial-gradient(circle at top right, rgba(216, 168, 102, 0.08), transparent 30%),
    radial-gradient(circle at top left, rgba(101, 142, 116, 0.1), transparent 28%),
    linear-gradient(180deg, rgba(9, 35, 30, 0.56), rgba(5, 20, 17, 0.62));
  border: 1px solid rgba(226, 216, 184, 0.085);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    0 24px 52px rgba(0, 10, 7, 0.2);
  backdrop-filter: blur(20px);
  z-index: 7;
}

.assistant-panel::before {
  content: '';
  position: absolute;
  top: 0;
  left: 20px;
  right: 20px;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.18), transparent);
  pointer-events: none;
}

.assistant-panel__header,
.assistant-panel__context-row,
.assistant-panel__composer,
.assistant-panel__status {
  position: relative;
  z-index: 1;
}

.assistant-panel__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.assistant-panel__title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.assistant-panel__title {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: rgba(248, 241, 220, 0.96);
  font-size: 17px;
  font-weight: 700;
}

.assistant-panel__live {
  min-height: 24px;
  padding: 0 9px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.06);
  color: rgba(232, 224, 198, 0.72);
  font-size: 10px;
}

.assistant-panel__live-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: linear-gradient(180deg, #d6a866, #85a992);
  box-shadow: 0 0 0 3px rgba(216, 168, 102, 0.11);
}

.assistant-panel__title-icon,
.assistant-panel__chip-icon,
.assistant-panel__footer-icon,
.assistant-panel__composer-icon,
.assistant-panel__song-button-icon,
.assistant-panel__close-icon,
.assistant-panel__prompt-icon,
.assistant-panel__prompt-arrow {
  width: 16px;
  height: 16px;
}

.assistant-panel__title-icon--spark {
  width: 18px;
  height: 18px;
  flex: 0 0 auto;
}

.assistant-panel__subtitle,
.assistant-panel__empty-copy,
.assistant-panel__status {
  margin: 0;
  color: rgba(186, 198, 178, 0.7);
  font-size: 11px;
  line-height: 1.55;
}

.assistant-panel__close {
  width: 32px;
  height: 32px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.86);
  cursor: pointer;
  transition:
    background 180ms ease,
    transform 180ms ease;
}

.assistant-panel__close:hover {
  transform: translateY(-1px);
  background: rgba(255, 255, 255, 0.1);
}

.assistant-panel__context-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.assistant-panel__context-card {
  min-width: 0;
  min-height: 48px;
  padding: 8px;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 8px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.045);
  border: 1px solid rgba(255, 255, 255, 0.055);
  color: rgba(232, 224, 198, 0.84);
}

.assistant-panel__context-icon {
  width: 28px;
  height: 28px;
  display: inline-grid;
  place-items: center;
  border-radius: 50%;
  background: rgba(216, 168, 102, 0.1);
  color: rgba(248, 241, 220, 0.82);
}

.assistant-panel__context-copy {
  min-width: 0;
  display: grid;
  gap: 3px;
}

.assistant-panel__context-label {
  color: rgba(180, 192, 174, 0.5);
  font-size: 10px;
}

.assistant-panel__context-value {
  overflow: hidden;
  color: rgba(248, 241, 220, 0.9);
  font-size: 11px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.assistant-panel__context-actions {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.assistant-panel__route-pill,
.assistant-panel__mini-action {
  min-height: 28px;
  padding: 0 9px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border-radius: 999px;
  border: 0;
  background: rgba(255, 255, 255, 0.055);
  color: rgba(232, 224, 198, 0.84);
  font-size: 11px;
}

.assistant-panel__mini-action {
  cursor: pointer;
  font-weight: 700;
  transition:
    opacity 180ms ease,
    transform 180ms ease,
    background 180ms ease;
}

.assistant-panel__mini-action:hover:not(:disabled) {
  transform: translateY(-1px);
  background: rgba(255, 255, 255, 0.08);
}

.assistant-panel__mini-action:disabled {
  cursor: default;
  opacity: 0.56;
}

.assistant-panel__mini-action--ghost {
  color: rgba(186, 198, 178, 0.68);
}

.assistant-panel__mini-action-icon {
  width: 14px;
  height: 14px;
}

.assistant-panel__body {
  min-height: 0;
  overflow-y: auto;
  padding-right: 4px;
}

.assistant-panel__body::-webkit-scrollbar {
  width: 10px;
}

.assistant-panel__body::-webkit-scrollbar-thumb {
  border: 2px solid transparent;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  background-clip: padding-box;
}

.assistant-panel__empty {
  min-height: 100%;
  display: grid;
  align-content: start;
  gap: 12px;
  padding: 6px 0 10px;
}

.assistant-panel__hero {
  position: relative;
  padding: 14px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 92px;
  align-items: center;
  gap: 14px;
  border-radius: 20px;
  background:
    radial-gradient(circle at top left, rgba(216, 168, 102, 0.08), transparent 28%),
    radial-gradient(circle at bottom right, rgba(101, 142, 116, 0.09), transparent 30%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.03));
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.assistant-panel__hero-eyebrow,
.assistant-panel__spotlight-label,
.assistant-panel__bubble-label {
  color: rgba(180, 192, 174, 0.5);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.assistant-panel__empty-title {
  margin: 6px 0 0;
  color: rgba(248, 241, 220, 0.96);
  font-size: 18px;
  font-weight: 700;
}

.assistant-panel__hero-art {
  position: relative;
  width: 92px;
  height: 92px;
  display: grid;
  place-items: center;
}

.assistant-panel__hero-core {
  position: relative;
  z-index: 1;
  width: 46px;
  height: 46px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: rgba(216, 168, 102, 0.08);
  box-shadow:
    inset 0 0 0 1px rgba(226, 216, 184, 0.12),
    0 12px 24px rgba(0, 10, 7, 0.12);
}

.assistant-panel__hero-icon {
  width: 24px;
  height: 24px;
}

.assistant-panel__hero-ring {
  position: absolute;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.12);
}

.assistant-panel__hero-ring--outer {
  inset: 4px;
}

.assistant-panel__hero-ring--inner {
  inset: 18px;
}

.assistant-panel__spotlight {
  padding: 10px;
  display: grid;
  grid-template-columns: 58px minmax(0, 1fr);
  gap: 10px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.06);
}

.assistant-panel__spotlight-cover {
  width: 58px;
  height: 58px;
  border-radius: 16px;
  object-fit: cover;
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.14), rgba(255, 255, 255, 0.04)),
    linear-gradient(135deg, rgba(216, 168, 102, 0.16), rgba(101, 142, 116, 0.16));
}

.assistant-panel__spotlight-cover img {
  width: 100%;
  height: 100%;
  border-radius: inherit;
  object-fit: cover;
}

.assistant-panel__spotlight-cover--placeholder {
  display: block;
}

.assistant-panel__spotlight-copy {
  min-width: 0;
}

.assistant-panel__spotlight-title,
.assistant-panel__spotlight-meta {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.assistant-panel__spotlight-title {
  margin-top: 5px;
  color: rgba(248, 241, 220, 0.96);
  font-size: 14px;
  font-weight: 700;
}

.assistant-panel__spotlight-meta {
  margin-top: 4px;
  color: rgba(186, 198, 178, 0.68);
  font-size: 11px;
}

.assistant-panel__prompt-list,
.assistant-panel__messages {
  display: grid;
  gap: 10px;
}

.assistant-panel__prompt {
  width: 100%;
  min-height: 40px;
  padding: 0 13px;
  border: 0;
  border-radius: 14px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.03)),
    rgba(255, 255, 255, 0.03);
  color: rgba(232, 224, 198, 0.86);
  font-size: 12px;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  text-align: left;
  cursor: pointer;
  transition:
    transform 180ms ease,
    background 180ms ease;
}

.assistant-panel__prompt:hover {
  transform: translateY(-1px);
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.04)),
    rgba(255, 255, 255, 0.05);
}

.assistant-panel__prompt-icon,
.assistant-panel__prompt-arrow {
  color: rgba(216, 168, 102, 0.86);
}

.assistant-panel__prompt-icon--spark {
  width: 18px;
  height: 18px;
}

.assistant-panel__message {
  display: flex;
  justify-content: flex-end;
}

.assistant-panel__message--assistant {
  justify-content: flex-start;
}

.assistant-panel__bubble {
  max-width: 100%;
  padding: 12px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.06);
}

.assistant-panel__bubble-head {
  margin-bottom: 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.assistant-panel__bubble-badge {
  min-height: 22px;
  padding: 0 8px;
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.06);
  color: rgba(232, 224, 198, 0.68);
  font-size: 10px;
}

.assistant-panel__message:not(.assistant-panel__message--assistant) .assistant-panel__bubble {
  max-width: 86%;
  background:
    linear-gradient(180deg, rgba(216, 168, 102, 0.13), rgba(101, 142, 116, 0.075)),
    rgba(7, 25, 21, 0.26);
}

.assistant-panel__message--assistant .assistant-panel__bubble {
  width: min(100%, 100%);
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.03)),
    rgba(255, 255, 255, 0.03);
}

.assistant-panel__message--error .assistant-panel__bubble {
  background: rgba(120, 61, 54, 0.18);
  border-color: rgba(230, 168, 142, 0.16);
}

.assistant-panel__text {
  margin: 0;
  color: rgba(248, 241, 220, 0.94);
  font-size: 13px;
  line-height: 1.58;
  white-space: pre-wrap;
}

.assistant-panel__result-list {
  margin-top: 10px;
  display: grid;
  gap: 8px;
}

.assistant-panel__song-card {
  padding: 9px;
  display: grid;
  grid-template-columns: 28px 48px minmax(0, 1fr);
  gap: 9px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.05);
}

.assistant-panel__song-rank {
  color: rgba(180, 192, 174, 0.46);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  align-self: center;
}

.assistant-panel__song-cover {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  object-fit: cover;
}

.assistant-panel__song-copy {
  min-width: 0;
}

.assistant-panel__song-name,
.assistant-panel__song-meta,
.assistant-panel__song-submeta {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.assistant-panel__song-name {
  color: rgba(248, 241, 220, 0.96);
  font-size: 12px;
  font-weight: 700;
}

.assistant-panel__song-meta {
  margin-top: 4px;
  color: rgba(186, 198, 178, 0.68);
  font-size: 11px;
}

.assistant-panel__song-submeta {
  margin-top: 4px;
  color: rgba(180, 192, 174, 0.46);
  font-size: 10px;
}

.assistant-panel__song-actions,
.assistant-panel__footer-actions,
.assistant-panel__composer-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.assistant-panel__song-actions {
  grid-column: 1 / -1;
  margin-top: 2px;
}

.assistant-panel__song-button,
.assistant-panel__footer-button,
.assistant-panel__composer-button {
  min-height: 32px;
  padding: 0 11px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 0;
  border-radius: 999px;
  background: linear-gradient(135deg, rgba(216, 168, 102, 0.82), rgba(111, 142, 114, 0.72));
  color: #10221c;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  transition:
    transform 180ms ease,
    opacity 180ms ease;
}

.assistant-panel__song-button:hover,
.assistant-panel__footer-button:hover,
.assistant-panel__composer-button:hover:not(:disabled) {
  transform: translateY(-1px);
}

.assistant-panel__song-button--ghost,
.assistant-panel__footer-button--ghost,
.assistant-panel__composer-button--ghost {
  background: rgba(255, 255, 255, 0.08);
}

.assistant-panel__footer-actions {
  margin-top: 10px;
}

.assistant-panel__status--error {
  padding: 0 2px;
  color: #ffd4df;
}

.assistant-panel__composer {
  display: grid;
  gap: 9px;
}

.assistant-panel__composer-field {
  min-height: 84px;
  padding: 9px 11px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.assistant-panel__composer-field:focus-within {
  border-color: rgba(216, 168, 102, 0.2);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
}

.assistant-panel__composer-input {
  width: 100%;
  min-height: 62px;
  resize: none;
  border: 0;
  background: transparent;
  color: rgba(248, 241, 220, 0.94);
  outline: none;
  font-size: 13px;
  line-height: 1.55;
}

.assistant-panel__composer-input::placeholder {
  color: rgba(180, 192, 174, 0.58);
}

.assistant-panel__composer-button:disabled {
  cursor: default;
  opacity: 0.66;
}

.assistant-panel__composer-icon--spinning {
  animation: assistant-panel-spin 0.9s linear infinite;
}

.assistant-panel-enter-active,
.assistant-panel-leave-active {
  transition:
    opacity 200ms ease,
    transform 220ms ease;
}

.assistant-panel-enter-from,
.assistant-panel-leave-to {
  opacity: 0;
  transform: translateX(18px);
}

@keyframes assistant-panel-spin {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}

/* Jiangnan Yuefu AI drawer skin. Keeps the assistant functional while blending it into the rainy-water-town background. */
.assistant-panel {
  overflow: hidden;
  border: 1px solid rgba(226, 216, 184, 0.085);
  background:
    radial-gradient(circle at 78% 6%, rgba(216, 168, 102, 0.08), transparent 30%),
    radial-gradient(circle at 18% 90%, rgba(126, 154, 130, 0.1), transparent 34%),
    linear-gradient(180deg, rgba(9, 35, 30, 0.58), rgba(5, 20, 17, 0.66));
  box-shadow:
    inset 0 1px 0 rgba(248, 238, 211, 0.045),
    -18px 22px 54px rgba(0, 10, 7, 0.2);
  backdrop-filter: blur(22px) saturate(0.86);
  isolation: isolate;
}

.assistant-panel::before {
  inset: 0;
  height: auto;
  left: 0;
  right: 0;
  background:
    linear-gradient(90deg, rgba(248, 238, 211, 0.035), transparent 18%, transparent 82%, rgba(248, 238, 211, 0.025)),
    repeating-linear-gradient(112deg, rgba(248, 238, 211, 0.025) 0 1px, transparent 1px 52px),
    linear-gradient(180deg, rgba(3, 13, 11, 0.06), rgba(3, 13, 11, 0.22));
  opacity: 0.76;
  pointer-events: none;
  z-index: 0;
}

.assistant-panel::after {
  content: '';
  position: absolute;
  inset: auto 0 0;
  height: 42%;
  background:
    linear-gradient(180deg, transparent, rgba(3, 13, 11, 0.18)),
    linear-gradient(90deg, transparent, rgba(216, 168, 102, 0.055) 68%, transparent);
  pointer-events: none;
  z-index: 0;
}

.assistant-panel__header,
.assistant-panel__context-row,
.assistant-panel__body,
.assistant-panel__composer,
.assistant-panel__status {
  position: relative;
  z-index: 1;
}

.assistant-panel__title {
  color: rgba(248, 241, 220, 0.96);
  font-size: 16px;
  letter-spacing: 0;
}

.assistant-panel__subtitle,
.assistant-panel__empty-copy,
.assistant-panel__status,
.assistant-panel__spotlight-meta,
.assistant-panel__song-meta {
  color: rgba(186, 198, 178, 0.7);
}

.assistant-panel__live,
.assistant-panel__route-pill,
.assistant-panel__mini-action,
.assistant-panel__context-card,
.assistant-panel__hero,
.assistant-panel__spotlight,
.assistant-panel__prompt,
.assistant-panel__bubble,
.assistant-panel__song-card,
.assistant-panel__composer-field {
  border: 1px solid rgba(226, 216, 184, 0.07);
  background:
    linear-gradient(180deg, rgba(248, 238, 211, 0.048), rgba(248, 238, 211, 0.018)),
    rgba(7, 25, 21, 0.22);
  box-shadow:
    inset 0 1px 0 rgba(248, 238, 211, 0.032),
    0 10px 24px rgba(0, 10, 7, 0.08);
}

.assistant-panel__live {
  color: rgba(232, 224, 198, 0.72);
}

.assistant-panel__live-dot {
  background: #d6a866;
  box-shadow:
    0 0 0 3px rgba(216, 168, 102, 0.11),
    0 0 12px rgba(216, 168, 102, 0.24);
}

.assistant-panel__close {
  border: 1px solid rgba(226, 216, 184, 0.075);
  background: rgba(239, 229, 193, 0.04);
  color: rgba(232, 224, 198, 0.82);
}

.assistant-panel__close:hover {
  background: rgba(239, 229, 193, 0.07);
}

.assistant-panel__context-icon,
.assistant-panel__hero-core {
  background:
    radial-gradient(circle at 30% 22%, rgba(255, 246, 220, 0.2), transparent 42%),
    linear-gradient(135deg, rgba(216, 168, 102, 0.18), rgba(101, 142, 116, 0.14));
  color: rgba(248, 241, 220, 0.86);
  box-shadow: inset 0 0 0 1px rgba(226, 216, 184, 0.08);
}

.assistant-panel__context-label,
.assistant-panel__hero-eyebrow,
.assistant-panel__spotlight-label,
.assistant-panel__bubble-label,
.assistant-panel__song-rank,
.assistant-panel__song-submeta {
  color: rgba(180, 192, 174, 0.5);
  letter-spacing: 0.08em;
  text-transform: none;
}

.assistant-panel__context-value,
.assistant-panel__empty-title,
.assistant-panel__spotlight-title,
.assistant-panel__song-name,
.assistant-panel__text {
  color: rgba(248, 241, 220, 0.94);
}

.assistant-panel__hero {
  grid-template-columns: minmax(0, 1fr) 84px;
  background:
    radial-gradient(circle at 82% 16%, rgba(216, 168, 102, 0.08), transparent 32%),
    radial-gradient(circle at 12% 100%, rgba(101, 142, 116, 0.09), transparent 34%),
    linear-gradient(180deg, rgba(248, 238, 211, 0.045), rgba(248, 238, 211, 0.016)),
    rgba(7, 25, 21, 0.22);
}

.assistant-panel__empty-title {
  font-size: 17px;
  line-height: 1.35;
}

.assistant-panel__hero-art {
  width: 84px;
  height: 84px;
}

.assistant-panel__hero-ring {
  border-color: rgba(226, 216, 184, 0.12);
}

.assistant-panel__spotlight-cover {
  border: 1px solid rgba(226, 216, 184, 0.08);
  background:
    linear-gradient(180deg, rgba(7, 25, 21, 0.08), rgba(3, 13, 11, 0.24)),
    url('/jiangnan/jiangnan-cover-bridge.png') center / cover;
  box-shadow: 0 8px 18px rgba(0, 10, 7, 0.12);
}

.assistant-panel__prompt {
  border-radius: 15px;
  color: rgba(232, 224, 198, 0.86);
}

.assistant-panel__prompt:hover {
  background:
    linear-gradient(180deg, rgba(248, 238, 211, 0.07), rgba(248, 238, 211, 0.026)),
    rgba(7, 25, 21, 0.28);
}

.assistant-panel__prompt-icon,
.assistant-panel__prompt-arrow,
.assistant-panel__chip-icon {
  color: rgba(216, 168, 102, 0.86);
}

.assistant-panel__message:not(.assistant-panel__message--assistant) .assistant-panel__bubble {
  background:
    linear-gradient(180deg, rgba(216, 168, 102, 0.13), rgba(101, 142, 116, 0.075)),
    rgba(7, 25, 21, 0.26);
  border-color: rgba(226, 216, 184, 0.085);
}

.assistant-panel__message--assistant .assistant-panel__bubble {
  background:
    linear-gradient(180deg, rgba(248, 238, 211, 0.045), rgba(248, 238, 211, 0.018)),
    rgba(7, 25, 21, 0.22);
}

.assistant-panel__bubble-badge {
  background: rgba(239, 229, 193, 0.045);
  color: rgba(232, 224, 198, 0.68);
}

.assistant-panel__message--error .assistant-panel__bubble {
  background: rgba(120, 61, 54, 0.18);
  border-color: rgba(230, 168, 142, 0.16);
}

.assistant-panel__song-cover {
  border: 1px solid rgba(226, 216, 184, 0.08);
  box-shadow: 0 6px 14px rgba(0, 10, 7, 0.12);
}

.assistant-panel__song-button,
.assistant-panel__footer-button,
.assistant-panel__composer-button {
  background:
    radial-gradient(circle at 24% 16%, rgba(255, 246, 220, 0.16), transparent 34%),
    linear-gradient(135deg, rgba(216, 168, 102, 0.82), rgba(111, 142, 114, 0.72));
  color: #10221c;
  box-shadow: 0 10px 20px rgba(216, 168, 102, 0.1);
}

.assistant-panel__song-button--ghost,
.assistant-panel__footer-button--ghost,
.assistant-panel__composer-button--ghost,
.assistant-panel__mini-action--ghost {
  background: rgba(239, 229, 193, 0.04);
  color: rgba(232, 224, 198, 0.72);
}

.assistant-panel__composer-field:focus-within {
  border-color: rgba(216, 168, 102, 0.2);
  box-shadow:
    inset 0 1px 0 rgba(248, 238, 211, 0.045),
    0 0 0 1px rgba(216, 168, 102, 0.04);
}

.assistant-panel__composer-input {
  color: rgba(248, 241, 220, 0.94);
}

.assistant-panel__composer-input::placeholder {
  color: rgba(180, 192, 174, 0.58);
}

.assistant-panel__body::-webkit-scrollbar-thumb {
  background: rgba(216, 168, 102, 0.22);
  background-clip: padding-box;
}

:global(html[data-music-theme='浅色'] .assistant-panel) {
  border-color: rgba(255, 255, 255, 0.68);
  background:
    radial-gradient(circle at 82% 8%, rgba(255, 255, 255, 0.42), transparent 28%),
    radial-gradient(circle at 18% 92%, rgba(95, 153, 148, 0.12), transparent 34%),
    linear-gradient(180deg, rgba(250, 254, 253, 0.74), rgba(229, 242, 239, 0.60));
  color: #263f3d;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.76),
    -18px 22px 46px rgba(52, 86, 81, 0.14);
  backdrop-filter: blur(18px) saturate(0.94);
}

:global(html[data-music-theme='浅色'] .assistant-panel::before) {
  background:
    linear-gradient(90deg, rgba(255, 255, 255, 0.18), transparent 22%, transparent 78%, rgba(255, 255, 255, 0.12)),
    linear-gradient(180deg, rgba(255, 255, 255, 0.12), transparent 42%);
  opacity: 0.62;
}

:global(html[data-music-theme='浅色'] .assistant-panel::after) {
  background:
    linear-gradient(180deg, transparent, rgba(216, 235, 231, 0.18)),
    linear-gradient(90deg, transparent, rgba(95, 153, 148, 0.06) 68%, transparent);
}

:global(html[data-music-theme='浅色'] .assistant-panel__title),
:global(html[data-music-theme='浅色'] .assistant-panel__context-value),
:global(html[data-music-theme='浅色'] .assistant-panel__empty-title),
:global(html[data-music-theme='浅色'] .assistant-panel__spotlight-title),
:global(html[data-music-theme='浅色'] .assistant-panel__song-name),
:global(html[data-music-theme='浅色'] .assistant-panel__text) {
  color: #263f3d;
}

:global(html[data-music-theme='浅色'] .assistant-panel__subtitle),
:global(html[data-music-theme='浅色'] .assistant-panel__empty-copy),
:global(html[data-music-theme='浅色'] .assistant-panel__status),
:global(html[data-music-theme='浅色'] .assistant-panel__spotlight-meta),
:global(html[data-music-theme='浅色'] .assistant-panel__song-meta),
:global(html[data-music-theme='浅色'] .assistant-panel__context-card),
:global(html[data-music-theme='浅色'] .assistant-panel__prompt),
:global(html[data-music-theme='浅色'] .assistant-panel__route-pill),
:global(html[data-music-theme='浅色'] .assistant-panel__mini-action),
:global(html[data-music-theme='浅色'] .assistant-panel__live),
:global(html[data-music-theme='浅色'] .assistant-panel__bubble-badge) {
  color: rgba(75, 102, 98, 0.64);
}

:global(html[data-music-theme='浅色'] .assistant-panel__context-label),
:global(html[data-music-theme='浅色'] .assistant-panel__hero-eyebrow),
:global(html[data-music-theme='浅色'] .assistant-panel__spotlight-label),
:global(html[data-music-theme='浅色'] .assistant-panel__bubble-label),
:global(html[data-music-theme='浅色'] .assistant-panel__song-rank),
:global(html[data-music-theme='浅色'] .assistant-panel__song-submeta) {
  color: rgba(75, 102, 98, 0.48);
}

:global(html[data-music-theme='浅色'] .assistant-panel__live),
:global(html[data-music-theme='浅色'] .assistant-panel__route-pill),
:global(html[data-music-theme='浅色'] .assistant-panel__mini-action),
:global(html[data-music-theme='浅色'] .assistant-panel__context-card),
:global(html[data-music-theme='浅色'] .assistant-panel__hero),
:global(html[data-music-theme='浅色'] .assistant-panel__spotlight),
:global(html[data-music-theme='浅色'] .assistant-panel__prompt),
:global(html[data-music-theme='浅色'] .assistant-panel__bubble),
:global(html[data-music-theme='浅色'] .assistant-panel__song-card),
:global(html[data-music-theme='浅色'] .assistant-panel__composer-field) {
  border-color: rgba(255, 255, 255, 0.58);
  background:
    linear-gradient(180deg, rgba(252, 254, 253, 0.52), rgba(232, 244, 241, 0.32)),
    rgba(252, 254, 253, 0.24);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.66),
    0 10px 24px rgba(52, 86, 81, 0.07);
}

:global(html[data-music-theme='浅色'] .assistant-panel__context-icon),
:global(html[data-music-theme='浅色'] .assistant-panel__hero-core) {
  background:
    radial-gradient(circle at 30% 22%, rgba(255, 255, 255, 0.38), transparent 42%),
    linear-gradient(135deg, rgba(95, 153, 148, 0.26), rgba(145, 187, 181, 0.20));
  color: #2f6f6a;
}

:global(html[data-music-theme='浅色'] .assistant-panel__close) {
  border-color: rgba(255, 255, 255, 0.54);
  background: rgba(252, 254, 253, 0.46);
  color: rgba(38, 63, 61, 0.72);
}

:global(html[data-music-theme='浅色'] .assistant-panel__prompt:hover) {
  background:
    linear-gradient(180deg, rgba(252, 254, 253, 0.68), rgba(232, 244, 241, 0.44)),
    rgba(95, 153, 148, 0.08);
}

:global(html[data-music-theme='浅色'] .assistant-panel__prompt-icon),
:global(html[data-music-theme='浅色'] .assistant-panel__prompt-arrow),
:global(html[data-music-theme='浅色'] .assistant-panel__chip-icon) {
  color: #5f9994;
}

:global(html[data-music-theme='浅色'] .assistant-panel__message:not(.assistant-panel__message--assistant) .assistant-panel__bubble) {
  max-width: 86%;
  border-color: rgba(95, 153, 148, 0.20);
  background:
    linear-gradient(180deg, rgba(191, 222, 217, 0.62), rgba(220, 239, 235, 0.48)),
    rgba(95, 153, 148, 0.12);
}

:global(html[data-music-theme='浅色'] .assistant-panel__message--assistant .assistant-panel__bubble) {
  background:
    linear-gradient(180deg, rgba(252, 254, 253, 0.66), rgba(232, 244, 241, 0.42)),
    rgba(252, 254, 253, 0.30);
}

:global(html[data-music-theme='浅色'] .assistant-panel__message--error .assistant-panel__bubble) {
  background: rgba(168, 95, 89, 0.10);
  border-color: rgba(168, 95, 89, 0.22);
}

:global(html[data-music-theme='浅色'] .assistant-panel__status--error) {
  color: #a85f59;
}

:global(html[data-music-theme='浅色'] .assistant-panel__song-button),
:global(html[data-music-theme='浅色'] .assistant-panel__footer-button),
:global(html[data-music-theme='浅色'] .assistant-panel__composer-button) {
  background:
    radial-gradient(circle at 24% 16%, rgba(255, 255, 255, 0.22), transparent 34%),
    linear-gradient(135deg, rgba(95, 153, 148, 0.94), rgba(145, 187, 181, 0.82));
  color: #f7fbfa;
  box-shadow: 0 10px 22px rgba(95, 153, 148, 0.16);
}

:global(html[data-music-theme='浅色'] .assistant-panel__song-button--ghost),
:global(html[data-music-theme='浅色'] .assistant-panel__footer-button--ghost),
:global(html[data-music-theme='浅色'] .assistant-panel__composer-button--ghost),
:global(html[data-music-theme='浅色'] .assistant-panel__mini-action--ghost) {
  background: rgba(252, 254, 253, 0.48);
  color: rgba(38, 63, 61, 0.68);
}

:global(html[data-music-theme='浅色'] .assistant-panel__composer-input) {
  color: #263f3d;
}

:global(html[data-music-theme='浅色'] .assistant-panel__composer-input::placeholder) {
  color: rgba(75, 102, 98, 0.48);
}

:global(html[data-music-theme='浅色'] .assistant-panel__body::-webkit-scrollbar-thumb) {
  background: rgba(95, 153, 148, 0.22);
  background-clip: padding-box;
}

@media (max-width: 960px) {
  .assistant-panel {
    top: auto;
    left: 14px;
    right: 14px;
    bottom: calc(var(--layout-player-height, 62px) + 14px);
    width: auto;
    max-height: min(72vh, 680px);
  }
}

@media (max-width: 640px) {
  .assistant-panel {
    left: 12px;
    right: 12px;
    bottom: 12px;
    top: auto;
    max-height: min(78vh, 720px);
    padding: 16px;
  }

  .assistant-panel__hero {
    grid-template-columns: 1fr;
  }

  .assistant-panel__song-card {
    grid-template-columns: 24px 44px minmax(0, 1fr);
  }

  .assistant-panel__song-cover {
    width: 44px;
    height: 44px;
  }
}
</style>
