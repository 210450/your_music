<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { Disc3, MessageSquareMore, X } from 'lucide-vue-next'
import { getComments, type CommentItem, type CommentTarget, type SongCommentSeed } from '@/api/comment'
import { toFriendlyContentError } from '@/utils/friendlyError'
import { formatDurationMs } from '@/utils/playerTrack'
import CommentsPanel from './CommentsPanel.vue'

const FALLBACK_COVER_URL =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240' viewBox='0 0 240 240'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%231d473c'/%3E%3Cstop offset='1' stop-color='%23071613'/%3E%3C/linearGradient%3E%3CradialGradient id='l' cx='.72' cy='.24' r='.52'%3E%3Cstop offset='0' stop-color='%23d6a866' stop-opacity='.58'/%3E%3Cstop offset='1' stop-color='%23d6a866' stop-opacity='0'/%3E%3C/radialGradient%3E%3C/defs%3E%3Crect width='240' height='240' rx='42' fill='url(%23g)'/%3E%3Crect width='240' height='240' rx='42' fill='url(%23l)'/%3E%3Ccircle cx='120' cy='102' r='38' fill='%23e8dfbd' fill-opacity='.24'/%3E%3Cpath d='M58 164c30-34 55-48 79-42 18 5 30 20 45 42' fill='%2385a992' fill-opacity='.24'/%3E%3C/svg%3E"

const COMMENT_PAGE_SIZE = 12

const props = defineProps<{
  emptyText?: string
  modelValue: boolean
  target?: CommentTarget
  titleLabel?: string
  song: SongCommentSeed | null
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const comments = ref<CommentItem[]>([])
const hotComments = ref<CommentItem[]>([])
const total = ref(0)
const nextOffset = ref(0)
const hasMore = ref(false)
const loading = ref(false)
const loadingMore = ref(false)
const error = ref('')

let requestToken = 0
let previousBodyOverflow = ''

const displayTitle = computed(() => props.song?.title || '')
const displayArtist = computed(() => props.song?.artistNames.join(' / ') || '未知歌手')
const displayAlbum = computed(() => props.song?.albumName?.trim() || '单曲')
const displayDuration = computed(() => formatDurationMs(props.song?.duration))
const displayCover = computed(() => props.song?.coverUrl || FALLBACK_COVER_URL)
const hasDuration = computed(() => Number.isFinite(props.song?.duration) && (props.song?.duration ?? 0) > 0)
const commentTarget = computed(() => props.target ?? 'song')
const dialogTitleLabel = computed(() => props.titleLabel ?? (commentTarget.value === 'playlist' ? '歌单评论' : '歌曲评论'))
const emptyCopy = computed(() => props.emptyText ?? (commentTarget.value === 'playlist' ? '这个歌单暂时还没有评论。' : '这首歌暂时还没有评论。'))

function formatCount(value?: number) {
  if (!Number.isFinite(value) || value === undefined || value <= 0) {
    return '0'
  }

  if (value >= 100_000_000) {
    return `${(value / 100_000_000).toFixed(1).replace(/\.0$/, '')}亿`
  }

  if (value >= 10_000) {
    return `${(value / 10_000).toFixed(1).replace(/\.0$/, '')}万`
  }

  return String(Math.round(value))
}

function closeDialog() {
  emit('update:modelValue', false)
}

function resetCommentsState() {
  comments.value = []
  hotComments.value = []
  total.value = 0
  nextOffset.value = 0
  hasMore.value = false
  error.value = ''
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.modelValue) {
    closeDialog()
  }
}

async function requestComments(songId: string, offset: number, append: boolean, token = requestToken) {
  const updateLoading = append ? loadingMore : loading

  updateLoading.value = true

  try {
    const payload = await getComments(commentTarget.value, songId, {
      limit: COMMENT_PAGE_SIZE,
      offset,
    })

    if (token !== requestToken) {
      return
    }

    total.value = payload.total
    hasMore.value = payload.hasMore
    nextOffset.value = payload.nextOffset
    error.value = ''

    if (append) {
      comments.value = [...comments.value, ...payload.comments]
      return
    }

    hotComments.value = payload.hotComments
    comments.value = payload.comments
  } catch (err) {
    if (token !== requestToken) {
      return
    }

    error.value = toFriendlyContentError('song-comments', err, '歌曲评论加载失败,请稍后重试。')
  } finally {
    if (token === requestToken) {
      updateLoading.value = false
    }
  }
}

async function loadDialogData(songId: string) {
  const token = ++requestToken

  resetCommentsState()
  await requestComments(songId, 0, false, token)
}

async function retryLoad() {
  const songId = props.song?.id

  if (!songId || loading.value || loadingMore.value) {
    return
  }

  await loadDialogData(songId)
}

async function loadMoreComments() {
  const songId = props.song?.id

  if (!songId || loading.value || loadingMore.value || !hasMore.value) {
    return
  }

  await requestComments(songId, nextOffset.value, true, requestToken)
}

watch(
  () => props.modelValue,
  (isOpen) => {
    if (typeof document !== 'undefined') {
      if (isOpen) {
        previousBodyOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
      } else {
        document.body.style.overflow = previousBodyOverflow
      }
    }

    if (isOpen && props.song?.id) {
      void loadDialogData(props.song.id)
    }

    if (!isOpen) {
      requestToken += 1
      resetCommentsState()
    }
  },
)

watch(
  () => [props.song?.id, commentTarget.value],
  ([songId]) => {
    if (props.modelValue && songId) {
      void loadDialogData(songId)
    }
  },
)

if (typeof window !== 'undefined') {
  window.addEventListener('keydown', handleKeydown)
}

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleKeydown)
  }

  if (typeof document !== 'undefined') {
    document.body.style.overflow = previousBodyOverflow
  }
})
</script>

<template>
  <Teleport to="body">
    <div v-if="modelValue" class="song-comments-dialog">
      <div class="song-comments-dialog__backdrop" @click="closeDialog"></div>

      <section
        class="song-comments-dialog__panel"
        role="dialog"
        aria-modal="true"
        :aria-label="displayTitle || dialogTitleLabel"
      >
        <button class="song-comments-dialog__close" type="button" aria-label="关闭歌曲评论" @click="closeDialog">
          <X :size="16" :stroke-width="2.2" />
        </button>

        <header class="song-comments-dialog__hero">
          <img
            class="song-comments-dialog__cover"
            :src="displayCover"
            :alt="displayTitle"
            referrerpolicy="no-referrer"
          />

          <div class="song-comments-dialog__copy">
            <div class="song-comments-dialog__eyebrow">{{ dialogTitleLabel }}</div>
            <h2 class="song-comments-dialog__title">{{ displayTitle || dialogTitleLabel }}</h2>
            <p class="song-comments-dialog__artist">{{ displayArtist }}</p>

            <div class="song-comments-dialog__badges">
              <span class="song-comments-dialog__badge">
                <Disc3 :size="13" :stroke-width="2" />
                <span>{{ displayAlbum }}</span>
              </span>
              <span v-if="hasDuration" class="song-comments-dialog__badge">{{ displayDuration }}</span>
              <span class="song-comments-dialog__badge">
                <MessageSquareMore :size="13" :stroke-width="2" />
                <span>{{ formatCount(total) }} 条评论</span>
              </span>
            </div>
          </div>
        </header>

        <CommentsPanel
          :comments="comments"
          :error="error"
          :has-more="hasMore"
          :hot-comments="hotComments"
          :loading="loading"
          :loading-more="loadingMore"
          :empty-text="emptyCopy"
          @load-more="loadMoreComments"
          @retry="retryLoad"
        />
      </section>
    </div>
  </Teleport>
</template>

<style scoped lang="scss">
.song-comments-dialog {
  position: fixed;
  inset: 0;
  z-index: 90;
  display: grid;
  place-items: center;
  padding: 22px;
}

.song-comments-dialog__backdrop {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 22% 18%, rgba(214, 168, 102, 0.08), transparent 24%),
    radial-gradient(circle at 78% 14%, rgba(133, 169, 146, 0.1), transparent 26%),
    rgba(2, 13, 11, 0.72);
  backdrop-filter: blur(16px) saturate(0.86);
}

.song-comments-dialog__panel {
  position: relative;
  z-index: 1;
  width: min(920px, 100%);
  max-height: calc(100dvh - 44px);
  overflow: auto;
  display: flex;
  flex-direction: column;
  gap: 22px;
  padding: 24px;
  border: 1px solid rgba(226, 216, 184, 0.105);
  border-radius: 24px;
  background:
    radial-gradient(circle at 14% 12%, rgba(214, 168, 102, 0.06), transparent 25%),
    radial-gradient(circle at 80% 18%, rgba(133, 169, 146, 0.07), transparent 28%),
    linear-gradient(135deg, rgba(12, 42, 35, 0.76), rgba(5, 22, 19, 0.82));
  box-shadow:
    inset 0 1px 0 rgba(248, 238, 211, 0.044),
    0 24px 56px rgba(0, 10, 7, 0.28);
  backdrop-filter: blur(22px) saturate(0.88);
}

.song-comments-dialog__close {
  position: absolute;
  top: 14px;
  right: 14px;
  width: 36px;
  height: 36px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 999px;
  background: rgba(4, 18, 15, 0.55);
  color: rgba(248, 241, 220, 0.88);
  cursor: pointer;
}

.song-comments-dialog__hero {
  display: grid;
  grid-template-columns: 148px minmax(0, 1fr);
  gap: 18px;
  align-items: center;
}

.song-comments-dialog__cover {
  width: 148px;
  aspect-ratio: 1;
  object-fit: cover;
  border: 1px solid rgba(232, 220, 184, 0.12);
  border-radius: 18px;
  background: rgba(239, 229, 193, 0.04);
  filter: saturate(0.76) brightness(0.9) contrast(0.94);
  box-shadow: 0 12px 26px rgba(0, 10, 7, 0.16);
}

.song-comments-dialog__copy {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.song-comments-dialog__eyebrow {
  color: rgba(214, 190, 133, 0.62);
  font-size: 11px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.song-comments-dialog__title {
  margin: 0;
  color: rgba(248, 241, 220, 0.96);
  font-size: clamp(28px, 4vw, 34px);
  line-height: 1.12;
}

.song-comments-dialog__artist {
  margin: 0;
  color: rgba(180, 192, 174, 0.72);
  font-size: 14px;
}

.song-comments-dialog__badges {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.song-comments-dialog__badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 34px;
  padding: 0 12px;
  border-radius: 999px;
  background: rgba(239, 229, 193, 0.042);
  border: 1px solid rgba(226, 216, 184, 0.075);
  color: rgba(231, 225, 203, 0.78);
  font-size: 12px;
}

@media (max-width: 720px) {
  .song-comments-dialog__panel {
    padding: 18px;
    border-radius: 24px;
  }

  .song-comments-dialog__hero {
    grid-template-columns: 1fr;
  }

  .song-comments-dialog__cover {
    width: min(180px, 100%);
  }

  .song-comments-dialog__title {
    font-size: 24px;
  }
}
</style>
