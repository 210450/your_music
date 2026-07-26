<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import {
  ArrowRight,
  ChevronDown,
  Disc3,
  Languages,
  ListRestart,
  MessageSquareText,
  Pause,
  Play,
  Repeat1,
  SkipBack,
  SkipForward,
  Shuffle,
  Volume2,
  VolumeX,
} from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import type { SongCommentSeed } from '@/api/comment'
import { getSongLyrics } from '@/api/player'
import SongCommentsDialog from '@/components/comments/SongCommentsDialog.vue'
import { usePlayerStore } from '@/stores/player'
import type { ArtistRef } from '@/types/music'
import { resolveAlbumRoute } from '@/utils/albumRoute'
import { toFriendlyContentError } from '@/utils/friendlyError'
import { mergeLyrics, type ParsedLyricLine } from '@/utils/lyrics'
import { getPlayerTrackArtists } from '@/utils/playerArtists'
import { buildSearchRoute } from '@/views/Search/utils'

const FALLBACK_COVER_URL = '/jiangnan/jiangnan-cover-bridge-v2.png'
const ACTIVE_LYRIC_LEAD_SECONDS = 0.38
const ENGLISH_LYRIC_PATTERN = /[A-Za-z]/
const CJK_CHARACTER_PATTERN = /[\u3400-\u9fff]/

const router = useRouter()
const playerStore = usePlayerStore()
const {
  currentTime,
  currentTimeSeconds,
  currentTrack,
  durationLabel,
  error: playerError,
  hasNext,
  hasPrevious,
  isDetailVisible,
  isLoading,
  isMuted,
  isPlaying,
  playMode,
  playModeLabel,
  progressPercent,
  volumePercent,
} = storeToRefs(playerStore)

const lyricLines = ref<ParsedLyricLine[]>([])
const lyricsLoading = ref(false)
const lyricsError = ref('')
const showTranslatedLyrics = ref(false)
const activeLineElement = ref<HTMLElement | null>(null)
const detailPanelRef = ref<HTMLElement | null>(null)
const lyricsScrollRef = ref<HTMLElement | null>(null)
const commentsVisible = ref(false)

let requestToken = 0
let previousBodyOverflow = ''

const jiangnanCoverUpgrades: Record<string, string> = {
  '/jiangnan/jiangnan-cover-bridge.png': '/jiangnan/jiangnan-cover-bridge-v2.png',
  '/jiangnan/jiangnan-cover-boat.png': '/jiangnan/jiangnan-cover-boat-v2.png',
  '/jiangnan/jiangnan-cover-alley.png': '/jiangnan/jiangnan-cover-alley-v2.png',
  '/jiangnan/jiangnan-cover-lotus.png': '/jiangnan/jiangnan-cover-lotus-v2.png',
}
const displayCover = computed(() => {
  const coverUrl = currentTrack.value?.coverUrl

  return (coverUrl && jiangnanCoverUpgrades[coverUrl]) || coverUrl || FALLBACK_COVER_URL
})
const coverPoetryText = computed(() => {
  const title = currentTrack.value?.title || ''
  const cjkCharacters = title.match(/[\u3400-\u9fff]/g)?.join('') || title.replace(/\s+/g, '')

  return cjkCharacters.slice(0, 4) || '江南听雨'
})
const displayAlbum = computed(() => currentTrack.value?.album?.trim() || '单曲收藏')
const currentArtists = computed(() => getPlayerTrackArtists(currentTrack.value))
const displayArtist = computed(() => currentArtists.value.map((artist) => artist.name).join(' / ') || '未知歌手')
const panelLabel = computed(() => (currentTrack.value ? `${currentTrack.value.title} 播放详情` : '播放详情'))
const playModeButtonLabel = computed(() => `播放模式：${playModeLabel.value}，点击切换`)
const commentButtonLabel = computed(() => (currentTrack.value ? `查看 ${currentTrack.value.title} 的评论` : '查看歌曲评论'))
const commentSong = computed<SongCommentSeed | null>(() => {
  const track = currentTrack.value

  if (!track) {
    return null
  }

  return {
    id: track.id,
    title: track.title,
    artistNames: currentArtists.value.map((artist) => artist.name),
    albumName: track.album,
    coverUrl: track.coverUrl || FALLBACK_COVER_URL,
    duration: track.durationMs,
  }
})
const detailBackdropStyle = computed(() => ({
  '--player-detail-scene': "url('/jiangnan/jiangnan-moon-white-watercolor.png')",
}))
const activeLyricIndex = computed(() => {
  const lines = lyricLines.value

  if (lines.length === 0) {
    return -1
  }

  // 歌词已按时间升序排列,二分找"最后一个 time <= 当前时间"的行。
  // 该 computed 随 timeupdate 高频重算,O(log n) 优于线性扫描。
  const currentSecond = currentTimeSeconds.value + ACTIVE_LYRIC_LEAD_SECONDS
  let low = 0
  let high = lines.length - 1
  let result = 0

  while (low <= high) {
    const mid = (low + high) >> 1

    if (currentSecond >= lines[mid].time) {
      result = mid
      low = mid + 1
    } else {
      high = mid - 1
    }
  }

  return result
})
const lyricsStateText = computed(() => {
  if (lyricsLoading.value) {
    return '正在加载歌词...'
  }

  if (lyricsError.value) {
    return lyricsError.value
  }

  if (lyricLines.value.length === 0) {
    return '这首歌暂时没有可展示歌词'
  }

  return ''
})
const lyricCountLabel = computed(() => (lyricLines.value.length > 0 ? `${lyricLines.value.length} 行` : '同步歌词'))
const hasManualTranslation = computed(() =>
  lyricLines.value.some((line) => line.translation && isEnglishLyricLine(line.text)),
)
const translationButtonLabel = computed(() => {
  if (!hasManualTranslation.value) {
    return '当前歌曲暂无可用的英文歌词翻译'
  }

  return showTranslatedLyrics.value ? '关闭歌词翻译' : '打开歌词翻译'
})

function isEnglishLyricLine(text: string) {
  const normalizedText = text.replace(/\([^)]*\)|（[^）]*）/g, '').trim()

  return ENGLISH_LYRIC_PATTERN.test(normalizedText) && !CJK_CHARACTER_PATTERN.test(normalizedText)
}

function closeDialog() {
  playerStore.closeDetail()
}

function toggleTranslatedLyrics() {
  if (!hasManualTranslation.value) {
    return
  }

  showTranslatedLyrics.value = !showTranslatedLyrics.value
}

async function openArtist(artist: ArtistRef) {
  const artistName = artist.name.trim()

  if (!artistName) {
    return
  }

  closeDialog()

  if (artist.id) {
    await router.push({
      name: 'artist-detail',
      params: { id: artist.id },
    })
    return
  }

  await router.push(buildSearchRoute(artistName, 'song'))
}

async function openAlbum() {
  const track = currentTrack.value

  if (!track) {
    return
  }

  const targetRoute = await resolveAlbumRoute({
    id: track.id,
    albumId: track.albumId,
    albumName: displayAlbum.value,
  })

  if (!targetRoute) {
    return
  }

  closeDialog()
  await router.push(targetRoute)
}

function setActiveLineRef(element: Element | null, index: number) {
  if (index !== activeLyricIndex.value) {
    return
  }

  activeLineElement.value = element instanceof HTMLElement ? element : null
}

function handleCoverError(event: Event) {
  const image = event.target as HTMLImageElement | null

  if (!image || image.dataset.fallbackApplied === 'true') {
    return
  }

  image.dataset.fallbackApplied = 'true'
  image.src = FALLBACK_COVER_URL
}

function seekFromDetail(event: Event) {
  const input = event.target as HTMLInputElement | null

  if (!input) {
    return
  }

  playerStore.seekToPercent(Number(input.value))
}

function seekToLyricLine(seconds: number) {
  playerStore.seekToSeconds(seconds)
}

function handleShowCurrentComments() {
  if (!currentTrack.value) {
    return
  }

  commentsVisible.value = true
}

function handleKeydown(event: KeyboardEvent) {
  if (commentsVisible.value) {
    return
  }

  if (event.key === 'Escape' && isDetailVisible.value) {
    closeDialog()
  }
}

async function loadLyrics(songId: string) {
  const token = ++requestToken

  lyricLines.value = []
  lyricsError.value = ''
  lyricsLoading.value = true
  showTranslatedLyrics.value = false

  try {
    const payload = await getSongLyrics(songId)

    if (token !== requestToken) {
      return
    }

    if (payload.noLyric) {
      lyricLines.value = []
      lyricsError.value = '这是一首纯音乐，暂无歌词'
      return
    }

    if (payload.uncollected) {
      lyricLines.value = []
      lyricsError.value = '歌词暂未收录'
      return
    }

    lyricLines.value = mergeLyrics(payload.lyric, payload.translatedLyric)
    lyricsError.value = lyricLines.value.length > 0 ? '' : '歌词暂未收录'
  } catch (err) {
    if (token !== requestToken) {
      return
    }

    lyricLines.value = []
    lyricsError.value = toFriendlyContentError('lyrics', err, '歌词加载失败,请稍后重试。')
  } finally {
    if (token === requestToken) {
      lyricsLoading.value = false
    }
  }
}

watch(
  () => isDetailVisible.value,
  (isOpen) => {
    if (typeof document !== 'undefined') {
      if (isOpen) {
        previousBodyOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
      } else {
        document.body.style.overflow = previousBodyOverflow
      }
    }

    if (isOpen && currentTrack.value?.id) {
      void nextTick(() => {
        detailPanelRef.value?.scrollTo({ top: 0 })
      })
      void loadLyrics(currentTrack.value.id)
    }

    if (!isOpen) {
      requestToken += 1
      lyricsLoading.value = false
    }
  },
)

watch(
  () => currentTrack.value?.id,
  (songId) => {
    if (!isDetailVisible.value || !songId) {
      return
    }

    void loadLyrics(songId)
  },
)

watch(hasManualTranslation, (hasTranslation) => {
  if (!hasTranslation) {
    showTranslatedLyrics.value = false
  }
})

watch(activeLyricIndex, async () => {
  await nextTick()
  const container = lyricsScrollRef.value
  const activeLine = activeLineElement.value

  if (!container || !activeLine) {
    return
  }

  const targetTop = activeLine.offsetTop - container.clientHeight / 2 + activeLine.offsetHeight / 2
  container.scrollTo({
    top: Math.max(0, targetTop),
    behavior: 'auto',
  })
})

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
    <Transition name="player-detail-sheet" appear>
      <div v-if="isDetailVisible && currentTrack" class="player-detail">
        <div class="player-detail__backdrop" :style="detailBackdropStyle" @click="closeDialog"></div>

        <section
          ref="detailPanelRef"
          class="player-detail__panel"
          role="dialog"
          aria-modal="true"
          :aria-label="panelLabel"
        >
          <button class="player-detail__collapse" type="button" aria-label="收起播放详情" @click="closeDialog">
            <ChevronDown class="player-detail__collapse-icon" :stroke-width="2.2" />
          </button>

          <div class="player-detail__ambient" aria-hidden="true">
            <span class="player-detail__glow player-detail__glow--pink"></span>
            <span class="player-detail__glow player-detail__glow--blue"></span>
          </div>

          <section class="player-detail__album">
            <div class="player-detail__vinyl-stage">
              <div class="player-detail__turntable-base" aria-hidden="true">
                <span class="player-detail__turntable-ring player-detail__turntable-ring--outer"></span>
                <span class="player-detail__turntable-ring player-detail__turntable-ring--inner"></span>
              </div>

              <div class="player-detail__tonearm" aria-hidden="true">
                <span class="player-detail__tonearm-head"></span>
              </div>

              <div class="player-detail__record-shell" :class="{ 'player-detail__record-shell--playing': isPlaying }">
                <div class="player-detail__record">
                  <img
                    class="player-detail__record-cover"
                    :src="displayCover"
                    :alt="currentTrack.title"
                    referrerpolicy="no-referrer"
                    @error="handleCoverError"
                  />
                  <span class="player-detail__cover-poetry" aria-hidden="true">{{ coverPoetryText }}</span>
                </div>
              </div>
            </div>

            <div class="player-detail__song-copy">
              <div class="player-detail__eyebrow">
                <Disc3 class="player-detail__eyebrow-icon" :stroke-width="1.9" />
                <span>Now Playing</span>
              </div>
              <h2 class="player-detail__title">{{ currentTrack.title }}</h2>
              <div class="player-detail__artist-list" :title="displayArtist">
                <template v-for="(artist, index) in currentArtists" :key="`${artist.id || artist.name}-${index}`">
                  <button
                    class="player-detail__artist-link"
                    type="button"
                    :aria-label="`打开歌手 ${artist.name}`"
                    :title="artist.name"
                    @click="openArtist(artist)"
                  >
                    {{ artist.name }}
                  </button>
                  <span v-if="index < currentArtists.length - 1" class="player-detail__artist-separator">/</span>
                </template>
              </div>
              <button
                class="player-detail__album-name player-detail__album-name--interactive"
                type="button"
                :title="`打开专辑 ${displayAlbum}`"
                @click="openAlbum"
              >
                {{ displayAlbum }}
              </button>
            </div>

            <div class="player-detail__timeline-shell">
              <input
                class="player-detail__range"
                :style="{ '--player-detail-progress': `${progressPercent}%` }"
                type="range"
                min="0"
                max="100"
                step="0.1"
                :value="progressPercent"
                @input="seekFromDetail"
              />
              <div class="player-detail__timeline-labels">
                <span>{{ currentTime }}</span>
                <span>{{ durationLabel }}</span>
              </div>
            </div>

            <div class="player-detail__mini-controls">
              <button
                class="player-detail__mode-button"
                type="button"
                :aria-label="playModeButtonLabel"
                :title="playModeButtonLabel"
                :class="{ 'player-detail__mode-button--active': playMode !== 'sequential' }"
                @click="playerStore.cyclePlayMode()"
              >
                <Repeat1 v-if="playMode === 'single-loop'" class="player-detail__control-icon" :stroke-width="2" />
                <ListRestart v-else-if="playMode === 'list-loop'" class="player-detail__control-icon" :stroke-width="2" />
                <Shuffle v-else-if="playMode === 'shuffle'" class="player-detail__control-icon" :stroke-width="2" />
                <ArrowRight v-else class="player-detail__control-icon" :stroke-width="2" />
              </button>
              <button
                class="player-detail__icon-button"
                type="button"
                aria-label="上一首"
                :disabled="!hasPrevious"
                @click="playerStore.playPreviousTrack()"
              >
                <SkipBack class="player-detail__control-icon" :stroke-width="2.1" />
              </button>
              <button
                class="player-detail__play"
                type="button"
                :aria-label="isPlaying ? '暂停' : '播放'"
                :disabled="!currentTrack"
                @click="playerStore.togglePlay()"
              >
                <span v-if="isLoading" class="player-detail__loader" aria-hidden="true"></span>
                <Pause v-else-if="isPlaying" class="player-detail__play-icon" :stroke-width="2.1" />
                <Play v-else class="player-detail__play-icon player-detail__play-icon--play" :stroke-width="2.1" />
              </button>
              <button
                class="player-detail__icon-button"
                type="button"
                aria-label="下一首"
                :disabled="!hasNext"
                @click="playerStore.playNextTrack()"
              >
                <SkipForward class="player-detail__control-icon" :stroke-width="2.1" />
              </button>
            </div>

            <div class="player-detail__utility-row">
              <button
                class="player-detail__utility-pill player-detail__comment-pill"
                type="button"
                :aria-label="commentButtonLabel"
                :title="commentButtonLabel"
                @click="handleShowCurrentComments"
              >
                <MessageSquareText class="player-detail__utility-icon" :stroke-width="1.9" />
                <span>评论</span>
              </button>

              <div class="player-detail__volume-readout">
                <VolumeX
                  v-if="isMuted || volumePercent === 0"
                  class="player-detail__utility-icon"
                  :stroke-width="1.9"
                />
                <Volume2 v-else class="player-detail__utility-icon" :stroke-width="1.9" />
                <span class="player-detail__volume-track" aria-hidden="true">
                  <span class="player-detail__volume-fill" :style="{ width: `${volumePercent}%` }"></span>
                </span>
              </div>
            </div>

            <p
              v-if="playerError || isLoading"
              class="player-detail__status"
              :class="{ 'player-detail__status--error': playerError }"
            >
              {{ playerError || '正在缓冲音源...' }}
            </p>
          </section>

          <section class="player-detail__lyrics" aria-label="歌词">
            <div class="player-detail__lyrics-head">
              <span>Lyrics</span>
              <div class="player-detail__lyrics-actions">
                <button
                  class="player-detail__translation-toggle"
                  type="button"
                  :aria-label="translationButtonLabel"
                  :aria-pressed="showTranslatedLyrics"
                  :class="{ 'player-detail__translation-toggle--active': showTranslatedLyrics }"
                  :disabled="!hasManualTranslation"
                  :title="translationButtonLabel"
                  @click="toggleTranslatedLyrics"
                >
                  <Languages class="player-detail__translation-toggle-icon" :stroke-width="1.9" />
                  <span>歌词翻译</span>
                </button>
                <span>{{ lyricCountLabel }}</span>
              </div>
            </div>

            <div ref="lyricsScrollRef" class="player-detail__lyrics-scroll">
              <div v-if="lyricsStateText" class="player-detail__lyrics-state">
                {{ lyricsStateText }}
              </div>

              <div
                v-for="(line, index) in lyricLines"
                v-else
                :key="`${line.time}-${index}`"
                :ref="(element) => setActiveLineRef(element, index)"
                class="player-detail__lyric-line"
                :class="{
                  'player-detail__lyric-line--active': index === activeLyricIndex,
                  'player-detail__lyric-line--past': index < activeLyricIndex,
                }"
                role="button"
                tabindex="0"
                @click="seekToLyricLine(line.time)"
                @keydown.enter.prevent="seekToLyricLine(line.time)"
                @keydown.space.prevent="seekToLyricLine(line.time)"
              >
                <div class="player-detail__lyric-text">{{ line.text }}</div>
                <div
                  v-if="showTranslatedLyrics && line.translation && isEnglishLyricLine(line.text)"
                  class="player-detail__lyric-translation"
                >
                  {{ line.translation }}
                </div>
              </div>
            </div>
          </section>
        </section>
      </div>
    </Transition>
  </Teleport>

  <SongCommentsDialog v-model="commentsVisible" :song="commentSong" />
</template>

<style scoped lang="scss">
.player-detail {
  position: fixed;
  inset: 0;
  z-index: 60;
  width: 100%;
  height: 100%;
  min-height: 100dvh;
  overflow: hidden;
  overscroll-behavior: none;
}

.player-detail__backdrop {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  background-image:
    linear-gradient(90deg, rgba(2, 11, 9, 0.42), rgba(2, 13, 11, 0.08) 42%, rgba(2, 11, 9, 0.34)),
    linear-gradient(180deg, rgba(2, 11, 9, 0.22), rgba(2, 11, 9, 0.04) 46%, rgba(2, 11, 9, 0.46)),
    var(--player-detail-scene, url('/jiangnan/jiangnan-banner-3.png'));
  background-position: center;
  background-size: cover;
  background-repeat: no-repeat;
}

.player-detail__backdrop::before {
  content: '';
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 24% 42%, rgba(196, 229, 214, 0.12), transparent 28%),
    radial-gradient(circle at 82% 70%, rgba(216, 179, 108, 0.11), transparent 24%),
    linear-gradient(90deg, rgba(2, 12, 10, 0.18), transparent 18%, transparent 76%, rgba(2, 12, 10, 0.2));
}

.player-detail__backdrop::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    repeating-linear-gradient(102deg, rgba(239, 229, 193, 0.04) 0 1px, transparent 1px 92px),
    linear-gradient(180deg, transparent, rgba(2, 11, 9, 0.26));
  opacity: 0.42;
}

.player-detail__panel {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  min-height: 100dvh;
  display: grid;
  grid-template-columns: minmax(300px, 36vw) minmax(0, 1fr);
  gap: clamp(34px, 4.6vw, 86px);
  align-items: center;
  padding: 54px clamp(34px, 5vw, 92px) 32px;
  background:
    radial-gradient(circle at 28% 40%, rgba(196, 229, 214, 0.08), transparent 23%),
    linear-gradient(90deg, rgba(2, 12, 10, 0.12), rgba(2, 14, 12, 0.03) 54%, rgba(2, 12, 10, 0.18));
  color: rgba(248, 238, 211, 0.96);
}

.player-detail__panel::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(90deg, rgba(2, 12, 10, 0.34), transparent 28%, transparent 74%, rgba(2, 12, 10, 0.2)),
    radial-gradient(ellipse at 30% 84%, rgba(216, 179, 108, 0.1), transparent 34%);
}

.player-detail__collapse {
  position: absolute;
  z-index: 3;
  top: 28px;
  left: 42px;
  width: 58px;
  height: 58px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 999px;
  background: rgba(239, 229, 193, 0.02);
  color: rgba(248, 248, 238, 0.9);
  cursor: pointer;
  opacity: 0.94;
  text-shadow: 0 8px 22px rgba(0, 8, 6, 0.48);
  transition:
    opacity 180ms ease,
    transform 180ms ease;
}

.player-detail__collapse-icon {
  width: 46px;
  height: 46px;
}

.player-detail__collapse:hover,
.player-detail__collapse:focus-visible {
  outline: none;
  opacity: 1;
  transform: translateY(1px);
}

.player-detail__ambient {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}

.player-detail__glow {
  position: absolute;
  border-radius: 999px;
  filter: blur(56px);
  opacity: 0.26;
}

.player-detail__glow--pink {
  width: 300px;
  height: 220px;
  left: 6%;
  bottom: 20%;
  background: rgba(196, 229, 214, 0.22);
}

.player-detail__glow--blue {
  width: 360px;
  height: 240px;
  right: 10%;
  bottom: 8%;
  background: rgba(216, 179, 108, 0.16);
}

.player-detail__album,
.player-detail__lyrics {
  position: relative;
  z-index: 1;
  min-width: 0;
}

.player-detail__album {
  align-self: center;
  justify-self: center;
  width: min(350px, 100%);
  min-width: 300px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 14px 0;
}

.player-detail__vinyl-stage {
  position: relative;
  width: min(340px, 100%);
  aspect-ratio: 1;
  display: grid;
  place-items: center;
}

.player-detail__turntable-base {
  display: none;
}

.player-detail__turntable-ring {
  position: absolute;
  left: 50%;
  top: 50%;
  border-radius: 999px;
  transform: translate(-50%, -50%);
  border: 1px solid rgba(229, 213, 171, 0.1);
}

.player-detail__turntable-ring--outer {
  width: 78%;
  height: 78%;
  border-color: rgba(229, 213, 171, 0.08);
}

.player-detail__turntable-ring--inner {
  width: 56%;
  height: 56%;
  border-color: rgba(229, 213, 171, 0.06);
}

.player-detail__tonearm {
  position: absolute;
  z-index: 4;
  top: 34px;
  right: 38px;
  width: 104px;
  height: 160px;
  transform: rotate(10deg);
  transform-origin: 82px 22px;
  pointer-events: none;
  opacity: 0.86;
}

.player-detail__tonearm::before {
  content: '';
  position: absolute;
  top: 28px;
  left: 72px;
  width: 5px;
  height: 112px;
  border-radius: 999px;
  background: linear-gradient(180deg, #d2a16a, #81583b 72%, #d9b47b);
  box-shadow:
    inset 1px 0 1px rgba(255, 236, 184, 0.46),
    0 10px 22px rgba(0, 8, 6, 0.28);
  transform: rotate(16deg);
  transform-origin: top center;
}

.player-detail__tonearm::after {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  width: 34px;
  height: 34px;
  border-radius: 999px;
  background:
    radial-gradient(circle at 42% 38%, rgba(248, 238, 211, 0.3), transparent 24%),
    radial-gradient(circle, rgba(38, 39, 34, 0.96) 0 38%, rgba(135, 92, 59, 0.92) 39% 45%, rgba(28, 31, 28, 0.94) 46%);
  box-shadow:
    inset 0 0 0 1px rgba(229, 184, 112, 0.36),
    0 10px 24px rgba(0, 8, 6, 0.26);
}

.player-detail__tonearm-head {
  position: absolute;
  left: 50px;
  bottom: 4px;
  width: 26px;
  height: 18px;
  border-radius: 4px;
  transform: rotate(28deg);
  background: linear-gradient(135deg, #d5a66f, #7d563a);
  box-shadow:
    inset 0 1px 0 rgba(255, 236, 184, 0.3),
    0 10px 20px rgba(0, 8, 6, 0.24);
}

.player-detail__record-shell {
  --record-offset: 22px;
  position: relative;
  z-index: 1;
  width: clamp(248px, 21vw, 332px);
  aspect-ratio: 1;
  display: grid;
  place-items: center;
  border-radius: 999px;
  transform: translateX(var(--record-offset));
}

.player-detail__record-shell::before {
  content: '';
  position: absolute;
  z-index: 0;
  top: 50%;
  right: 5%;
  width: 74%;
  aspect-ratio: 1;
  border-radius: 999px;
  transform: translateY(-50%);
  background:
    radial-gradient(circle at 50% 50%, rgba(232, 221, 191, 0.12) 0 7%, rgba(4, 7, 7, 0.9) 8% 12%, transparent 13%),
    repeating-radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.085) 0 1px, rgba(2, 3, 4, 0.88) 2px 5px, rgba(10, 12, 12, 0.95) 6px 8px),
    radial-gradient(circle at 34% 26%, rgba(255, 255, 255, 0.14), transparent 28%),
    #050707;
  box-shadow:
    inset 0 0 0 1px rgba(248, 238, 211, 0.08),
    inset 18px 0 24px rgba(255, 255, 255, 0.035),
    18px 22px 42px rgba(0, 8, 6, 0.34);
}

.player-detail__record-shell::after {
  content: '';
  position: absolute;
  z-index: 3;
  top: 50%;
  right: 40%;
  width: 10px;
  height: 10px;
  border-radius: 999px;
  transform: translate(50%, -50%);
  background: rgba(230, 211, 166, 0.72);
  box-shadow:
    0 0 0 4px rgba(19, 22, 20, 0.86),
    0 0 0 5px rgba(229, 184, 112, 0.22);
}

.player-detail__record-shell--playing {
  animation: recordFloat 6s ease-in-out infinite;
}

.player-detail__record-shell--playing::before {
  animation: vinylSpin 22s linear infinite;
}

.player-detail__record {
  position: absolute;
  z-index: 2;
  left: 3%;
  top: 50%;
  width: 62%;
  aspect-ratio: 1;
  padding: 5px;
  border-radius: 999px;
  overflow: hidden;
  transform: translateY(-50%);
  background:
    radial-gradient(circle at 38% 30%, rgba(255, 255, 255, 0.16), transparent 28%),
    linear-gradient(180deg, rgba(219, 237, 223, 0.28), rgba(12, 40, 34, 0.72));
  box-shadow:
    inset 0 0 0 1px rgba(232, 245, 235, 0.22),
    inset 0 0 0 6px rgba(2, 12, 10, 0.36),
    0 18px 44px rgba(0, 8, 6, 0.34);
  backdrop-filter: blur(8px);
}

.player-detail__record::after {
  content: '';
  position: absolute;
  left: 50%;
  top: 50%;
  width: 16%;
  aspect-ratio: 1;
  border-radius: 999px;
  transform: translate(-50%, -50%);
  background:
    radial-gradient(circle, rgba(232, 221, 191, 0.72) 0 20%, rgba(8, 22, 18, 0.72) 22% 34%, rgba(232, 221, 191, 0.3) 35% 38%, transparent 40%);
  box-shadow: 0 0 0 1px rgba(248, 238, 211, 0.22);
}

.player-detail__record-cover {
  width: 100%;
  height: 100%;
  border-radius: 999px;
  object-fit: cover;
  opacity: 0.88;
  filter: saturate(0.74) contrast(0.92);
}

.player-detail__song-copy {
  width: min(316px, 100%);
  text-align: center;
}

.player-detail__eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 24px;
  padding: 0 9px;
  border-radius: 999px;
  border: 1px solid rgba(229, 213, 171, 0.16);
  background: rgba(2, 12, 10, 0.18);
  color: rgba(232, 221, 191, 0.62);
  font-size: 10px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.player-detail__eyebrow-icon {
  width: 11px;
  height: 11px;
}

.player-detail__title {
  margin: 8px 0 3px;
  color: rgba(248, 238, 211, 0.98);
  font-size: clamp(18px, 1.55vw, 23px);
  line-height: 1.12;
  letter-spacing: 0;
}

.player-detail__artist-list,
.player-detail__status {
  margin: 0;
  color: rgba(232, 221, 191, 0.58);
}

.player-detail__artist-list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 3px 7px;
  font-size: 10px;
  letter-spacing: 0.32em;
  text-transform: uppercase;
}

.player-detail__artist-link {
  max-width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  letter-spacing: inherit;
  text-transform: inherit;
  cursor: pointer;
  transition:
    color 180ms ease,
    transform 180ms ease;
}

.player-detail__artist-link:hover,
.player-detail__artist-link:focus-visible {
  outline: none;
  color: rgba(248, 238, 211, 0.9);
  transform: translateY(-1px);
}

.player-detail__artist-separator {
  color: rgba(232, 221, 191, 0.3);
}

.player-detail__album-name {
  padding: 0;
  border: 0;
  background: transparent;
  margin-top: 4px;
  color: rgba(206, 219, 201, 0.48);
  font-size: 9px;
  font: inherit;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.player-detail__album-name--interactive {
  cursor: pointer;
  transition:
    color 180ms ease,
    transform 180ms ease;
}

.player-detail__album-name--interactive:hover,
.player-detail__album-name--interactive:focus-visible {
  outline: none;
  color: rgba(248, 238, 211, 0.82);
  transform: translateY(-1px);
}

.player-detail__timeline-shell {
  width: min(300px, 100%);
}

.player-detail__mini-controls {
  width: min(310px, 100%);
  display: grid;
  grid-template-columns: minmax(0, 1fr) 34px 56px 34px minmax(0, 1fr);
  align-items: center;
  justify-items: center;
  gap: 14px;
}

.player-detail__mini-controls .player-detail__mode-button {
  grid-column: 1;
  justify-self: end;
}

.player-detail__mini-controls .player-detail__icon-button:first-of-type {
  grid-column: 2;
}

.player-detail__mini-controls .player-detail__play {
  grid-column: 3;
}

.player-detail__mini-controls .player-detail__icon-button:last-of-type {
  grid-column: 4;
}

.player-detail__icon-button,
.player-detail__mode-button,
.player-detail__play {
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 999px;
  cursor: pointer;
}

.player-detail__icon-button,
.player-detail__mode-button {
  width: 34px;
  height: 34px;
  background: transparent;
  color: rgba(232, 221, 191, 0.72);
}

.player-detail__mode-button--active {
  color: #d8b36c;
}

.player-detail__icon-button:disabled,
.player-detail__play:disabled {
  cursor: not-allowed;
  opacity: 0.42;
}

.player-detail__play {
  width: 56px;
  height: 56px;
  color: rgba(248, 248, 238, 0.96);
  background:
    radial-gradient(circle at 34% 24%, rgba(255, 255, 255, 0.36), transparent 36%),
    rgba(225, 241, 232, 0.13);
  box-shadow:
    inset 0 0 0 1px rgba(248, 248, 238, 0.36),
    inset 0 0 36px rgba(255, 255, 255, 0.12),
    0 18px 42px rgba(0, 8, 6, 0.28);
  backdrop-filter: blur(16px);
}

.player-detail__control-icon {
  width: 18px;
  height: 18px;
}

.player-detail__play-icon {
  width: 24px;
  height: 24px;
}

.player-detail__play-icon--play {
  margin-left: 3px;
}

.player-detail__loader {
  width: 14px;
  height: 14px;
  border: 2px solid rgba(16, 34, 28, 0.28);
  border-top-color: #10221c;
  border-radius: 999px;
  animation: spin 0.8s linear infinite;
}

.player-detail__decorative-icon {
  width: 16px;
  height: 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: rgba(232, 221, 191, 0.42);
}

.player-detail__decorative-icon-svg {
  width: 13px;
  height: 13px;
}

.player-detail__timeline-labels {
  margin-top: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: rgba(232, 221, 191, 0.42);
  font-size: 9px;
  font-variant-numeric: tabular-nums;
}

.player-detail__range {
  --player-detail-progress: 0%;
  appearance: none;
  width: 100%;
  height: 3px;
  border-radius: 999px;
  outline: none;
  background:
    linear-gradient(90deg, #b9c4a1 0%, #d6a866 var(--player-detail-progress), rgba(239, 229, 193, 0.16) var(--player-detail-progress), rgba(239, 229, 193, 0.16) 100%);
}

.player-detail__range::-webkit-slider-thumb {
  appearance: none;
  width: 0;
  height: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  box-shadow: none;
}

.player-detail__range::-moz-range-thumb {
  width: 0;
  height: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  box-shadow: none;
}

.player-detail__utility-row {
  width: min(316px, 100%);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: rgba(232, 221, 191, 0.56);
  font-size: 10px;
}

.player-detail__utility-pill,
.player-detail__volume-readout {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.player-detail__utility-pill {
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
  transition:
    color 180ms ease,
    transform 180ms ease;
}

.player-detail__comment-pill:hover,
.player-detail__comment-pill:focus-visible {
  outline: none;
  color: rgba(248, 238, 211, 0.86);
  transform: translateY(-1px);
}

.player-detail__utility-icon {
  width: 12px;
  height: 12px;
  color: rgba(232, 221, 191, 0.6);
}

.player-detail__volume-track {
  width: 64px;
  height: 3px;
  overflow: hidden;
  border-radius: 999px;
  background: rgba(239, 229, 193, 0.14);
}

.player-detail__volume-fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #b9c4a1, #d6a866);
}

.player-detail__status {
  min-height: 17px;
  color: rgba(232, 221, 191, 0.46);
  font-size: 10px;
}

.player-detail__status--error {
  color: #ffd0d8;
}

.player-detail__lyrics {
  min-height: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 22px clamp(8px, 1.4vw, 22px) 8px;
  border-left: 0;
  background:
    radial-gradient(ellipse at 50% 42%, rgba(205, 229, 213, 0.09), transparent 42%),
    linear-gradient(90deg, rgba(2, 12, 10, 0.1), rgba(2, 12, 10, 0.03) 48%, rgba(2, 12, 10, 0.14));
  backdrop-filter: blur(2px);
}

.player-detail__lyrics-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 4px 10px 10px;
  color: rgba(232, 221, 191, 0.52);
  font-size: 10px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.player-detail__lyrics-actions {
  display: inline-flex;
  align-items: center;
  gap: 12px;
}

.player-detail__translation-toggle {
  padding: 6px 12px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid rgba(229, 213, 171, 0.12);
  border-radius: 999px;
  background: rgba(2, 12, 10, 0.16);
  color: rgba(232, 221, 191, 0.72);
  font: inherit;
  letter-spacing: 0.08em;
  text-transform: none;
  cursor: pointer;
  transition:
    background 180ms ease,
    color 180ms ease,
    transform 180ms ease,
    box-shadow 180ms ease;
}

.player-detail__translation-toggle:hover,
.player-detail__translation-toggle:focus-visible {
  outline: none;
  color: rgba(248, 238, 211, 0.92);
  background: rgba(239, 229, 193, 0.13);
  transform: translateY(-1px);
}

.player-detail__translation-toggle--active {
  color: #10221c;
  background:
    linear-gradient(90deg, rgba(232, 194, 111, 0.95), rgba(155, 175, 117, 0.92));
  box-shadow: 0 10px 20px rgba(216, 179, 108, 0.18);
}

.player-detail__translation-toggle:disabled {
  color: rgba(232, 221, 191, 0.34);
  background: rgba(239, 229, 193, 0.04);
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.player-detail__translation-toggle-icon {
  width: 12px;
  height: 12px;
}

.player-detail__lyrics-scroll {
  position: relative;
  min-height: 0;
  height: calc(100vh - 96px);
  min-height: calc(100dvh - 96px);
  overflow-y: auto;
  padding: 29vh 18px;
  scroll-behavior: auto;
  -webkit-mask-image: linear-gradient(180deg, transparent 0%, #000 18%, #000 82%, transparent 100%);
  mask-image: linear-gradient(180deg, transparent 0%, #000 18%, #000 82%, transparent 100%);
}

.player-detail__lyrics-scroll::-webkit-scrollbar {
  width: 8px;
}

.player-detail__lyrics-scroll::-webkit-scrollbar-thumb {
  border: 2px solid transparent;
  border-radius: 999px;
  background: rgba(216, 179, 108, 0.28);
  background-clip: padding-box;
}

.player-detail__lyrics-state {
  min-height: 280px;
  display: grid;
  place-items: center;
  color: rgba(232, 221, 191, 0.56);
  font-size: 15px;
  text-align: center;
}

.player-detail__lyric-line {
  max-width: 620px;
  margin: 0 auto;
  padding: 12px 14px;
  border-radius: 14px;
  color: rgba(216, 226, 206, 0.36);
  cursor: pointer;
  text-align: center;
  transform: scale(0.94);
  transition:
    color 220ms ease,
    background 220ms ease,
    transform 220ms ease,
    opacity 220ms ease;
}

.player-detail__lyric-line:hover,
.player-detail__lyric-line:focus-visible {
  outline: none;
  color: rgba(248, 238, 211, 0.72);
  background: rgba(239, 229, 193, 0.035);
}

.player-detail__lyric-line--past {
  color: rgba(216, 226, 206, 0.25);
}

.player-detail__lyric-line--active {
  color: rgba(248, 238, 211, 0.98);
  background:
    linear-gradient(90deg, transparent, rgba(239, 229, 193, 0.055), transparent);
  transform: scale(1);
  box-shadow: none;
  text-shadow:
    0 0 18px rgba(239, 229, 193, 0.16),
    0 8px 22px rgba(0, 8, 6, 0.52);
}

.player-detail__lyric-text {
  font-size: clamp(15px, 1.8vw, 19px);
  font-weight: 700;
  line-height: 1.55;
}

.player-detail__lyric-translation {
  margin-top: 5px;
  color: rgba(206, 219, 201, 0.58);
  font-size: 12px;
  line-height: 1.6;
}

.player-detail-sheet-enter-active,
.player-detail-sheet-leave-active {
  transition: opacity 320ms ease;
}

.player-detail-sheet-enter-active .player-detail__backdrop,
.player-detail-sheet-leave-active .player-detail__backdrop {
  transition:
    opacity 320ms ease,
    backdrop-filter 320ms ease;
}

.player-detail-sheet-enter-active .player-detail__panel,
.player-detail-sheet-leave-active .player-detail__panel {
  transition:
    transform 420ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 320ms ease,
    box-shadow 320ms ease;
}

.player-detail-sheet-enter-from {
  opacity: 0;
}

.player-detail-sheet-enter-from .player-detail__backdrop,
.player-detail-sheet-leave-to .player-detail__backdrop {
  opacity: 0;
  backdrop-filter: blur(0px);
}

.player-detail-sheet-enter-from .player-detail__panel {
  opacity: 0;
  transform: translateY(100px);
}

.player-detail-sheet-leave-to {
  opacity: 0;
}

.player-detail-sheet-leave-to .player-detail__panel {
  opacity: 0.86;
  transform: translateY(calc(100dvh - 140px));
}

:global(html[data-music-theme='浅色'] .player-detail__panel) {
  background:
    radial-gradient(circle at 28% 40%, rgba(255, 255, 255, 0.16), transparent 25%),
    radial-gradient(circle at 82% 72%, rgba(95, 153, 148, 0.05), transparent 32%),
    linear-gradient(90deg, rgba(246, 251, 250, 0.22), rgba(252, 254, 253, 0.08) 54%, rgba(236, 247, 244, 0.18));
  color: #263f3d;
}

:global(html[data-music-theme='浅色'] .player-detail__backdrop) {
  background-image:
    linear-gradient(90deg, rgba(250, 253, 252, 0.24), rgba(250, 253, 252, 0.03) 43%, rgba(244, 250, 248, 0.20)),
    linear-gradient(180deg, rgba(255, 255, 255, 0.16), rgba(246, 251, 250, 0.02) 46%, rgba(224, 239, 235, 0.14)),
    var(--player-detail-scene);
  filter: saturate(0.88) brightness(0.98) contrast(0.96);
}

:global(html[data-music-theme='浅色'] .player-detail__panel::before) {
  background:
    linear-gradient(90deg, rgba(255, 255, 255, 0.22), transparent 28%, transparent 74%, rgba(255, 255, 255, 0.16)),
    radial-gradient(ellipse at 30% 84%, rgba(95, 153, 148, 0.10), transparent 34%);
}

:global(html[data-music-theme='浅色'] .player-detail__backdrop::before) {
  background:
    radial-gradient(circle at 24% 42%, rgba(255, 255, 255, 0.08), transparent 28%),
    radial-gradient(circle at 82% 70%, rgba(95, 153, 148, 0.08), transparent 26%);
}

:global(html[data-music-theme='浅色'] .player-detail__backdrop::after) {
  background:
    linear-gradient(90deg, rgba(255, 255, 255, 0.03), transparent 22%, transparent 78%, rgba(255, 255, 255, 0.05)),
    linear-gradient(180deg, rgba(255, 255, 255, 0.02), rgba(219, 237, 233, 0.08));
  opacity: 0.38;
}

:global(html[data-music-theme='浅色'] .player-detail__collapse) {
  background: rgba(252, 254, 253, 0.38);
  color: rgba(38, 63, 61, 0.72);
  text-shadow: none;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.62),
    0 12px 28px rgba(52, 86, 81, 0.12);
}

:global(html[data-music-theme='浅色'] .player-detail__title) {
  color: #263f3d;
}

:global(html[data-music-theme='浅色'] .player-detail__artist-list),
:global(html[data-music-theme='浅色'] .player-detail__status),
:global(html[data-music-theme='浅色'] .player-detail__album-name),
:global(html[data-music-theme='浅色'] .player-detail__timeline-labels),
:global(html[data-music-theme='浅色'] .player-detail__utility-row),
:global(html[data-music-theme='浅色'] .player-detail__lyrics-head),
:global(html[data-music-theme='浅色'] .player-detail__lyrics-state),
:global(html[data-music-theme='浅色'] .player-detail__lyric-translation) {
  color: rgba(75, 102, 98, 0.58);
}

:global(html[data-music-theme='浅色'] .player-detail__eyebrow),
:global(html[data-music-theme='浅色'] .player-detail__translation-toggle) {
  border-color: rgba(95, 153, 148, 0.16);
  background: rgba(252, 254, 253, 0.42);
  color: rgba(38, 63, 61, 0.64);
}

:global(html[data-music-theme='浅色'] .player-detail__artist-link:hover),
:global(html[data-music-theme='浅色'] .player-detail__artist-link:focus-visible),
:global(html[data-music-theme='浅色'] .player-detail__album-name--interactive:hover),
:global(html[data-music-theme='浅色'] .player-detail__album-name--interactive:focus-visible),
:global(html[data-music-theme='浅色'] .player-detail__comment-pill:hover),
:global(html[data-music-theme='浅色'] .player-detail__comment-pill:focus-visible),
:global(html[data-music-theme='浅色'] .player-detail__translation-toggle:hover),
:global(html[data-music-theme='浅色'] .player-detail__translation-toggle:focus-visible) {
  color: #2f6f6a;
}

:global(html[data-music-theme='浅色'] .player-detail__icon-button),
:global(html[data-music-theme='浅色'] .player-detail__mode-button),
:global(html[data-music-theme='浅色'] .player-detail__utility-icon) {
  color: rgba(38, 63, 61, 0.68);
}

:global(html[data-music-theme='浅色'] .player-detail__mode-button--active) {
  color: #2f6f6a;
}

:global(html[data-music-theme='浅色'] .player-detail__play),
:global(html[data-music-theme='浅色'] .player-detail__translation-toggle--active) {
  color: #f7fbfa;
  background:
    radial-gradient(circle at 34% 24%, rgba(255, 255, 255, 0.32), transparent 36%),
    linear-gradient(135deg, rgba(95, 153, 148, 0.94), rgba(145, 187, 181, 0.84));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.54),
    0 14px 30px rgba(95, 153, 148, 0.18);
}

:global(html[data-music-theme='浅色'] .player-detail__range) {
  background:
    linear-gradient(90deg, #5f9994 0%, #5f9994 var(--player-detail-progress), rgba(76, 120, 114, 0.16) var(--player-detail-progress), rgba(76, 120, 114, 0.16) 100%);
}

:global(html[data-music-theme='浅色'] .player-detail__volume-track) {
  background: rgba(76, 120, 114, 0.16);
}

:global(html[data-music-theme='浅色'] .player-detail__volume-fill) {
  background: linear-gradient(90deg, #5f9994, #91bbb5);
}

:global(html[data-music-theme='浅色'] .player-detail__lyrics) {
  background:
    radial-gradient(ellipse at 50% 42%, rgba(255, 255, 255, 0.38), transparent 42%),
    linear-gradient(90deg, rgba(253, 255, 254, 0.48), rgba(236, 247, 244, 0.30) 48%, rgba(253, 255, 254, 0.44));
  border: 1px solid rgba(255, 255, 255, 0.72);
  border-radius: 26px;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.82),
    0 22px 48px rgba(54, 93, 88, 0.12);
  backdrop-filter: blur(14px) saturate(0.90);
}

:global(html[data-music-theme='浅色'] .player-detail__record-cover) {
  opacity: 0.94;
  filter: saturate(0.86) brightness(0.99) contrast(0.96);
}

:global(html[data-music-theme='浅色'] .player-detail__cover-poetry) {
  position: absolute;
  z-index: 2;
  top: 12%;
  left: 14%;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  max-height: 64%;
  overflow: hidden;
  color: rgba(27, 59, 55, 0.92);
  font-family: var(--font-display);
  font-size: clamp(24px, 2.15vw, 38px);
  font-weight: 700;
  letter-spacing: 0.18em;
  line-height: 1.1;
  text-orientation: upright;
  writing-mode: vertical-rl;
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.68);
}

:global(html[data-music-theme='浅色'] .player-detail__cover-poetry::after) {
  content: '印';
  width: 18px;
  height: 18px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(171, 77, 67, 0.74);
  color: rgba(171, 77, 67, 0.84);
  font-family: sans-serif;
  font-size: 10px;
  font-weight: 500;
  letter-spacing: 0;
  line-height: 1;
}

:global(html[data-music-theme='浅色'] .player-detail__record) {
  background:
    radial-gradient(circle at 38% 30%, rgba(255, 255, 255, 0.30), transparent 28%),
    linear-gradient(180deg, rgba(239, 249, 246, 0.56), rgba(74, 113, 107, 0.52));
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.52),
    inset 0 0 0 6px rgba(42, 74, 70, 0.20),
    0 18px 44px rgba(54, 93, 88, 0.22);
}

:global(html[data-music-theme='浅色'] .player-detail__record-shell::before) {
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.16),
    inset 18px 0 24px rgba(255, 255, 255, 0.06),
    18px 22px 42px rgba(54, 93, 88, 0.24);
}

@media (min-width: 981px) {
  :global(html[data-music-theme='浅色'] .player-detail__panel) {
    grid-template-columns: 641px 710px;
    gap: 100px;
    justify-content: start;
    padding: 42px clamp(42px, 5vw, 88px) 34px;
  }

  :global(html[data-music-theme='浅色'] .player-detail__album) {
    width: min(470px, 100%);
    gap: 18px;
    justify-self: end;
    transform: translate(-28px, 30px);
  }

  :global(html[data-music-theme='浅色'] .player-detail__vinyl-stage) {
    width: min(540px, 100%);
  }

  :global(html[data-music-theme='浅色'] .player-detail__tonearm) {
    display: none;
  }

  :global(html[data-music-theme='浅色'] .player-detail__record-shell) {
    --record-offset: 0px;
    width: clamp(480px, 32vw, 540px);
    aspect-ratio: 1.18;
    border-radius: 28px;
    transform: none;
  }

  :global(html[data-music-theme='浅色'] .player-detail__record-shell::before) {
    right: 0;
    width: 64%;
    border-radius: 999px;
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.10),
      inset 18px 0 24px rgba(255, 255, 255, 0.06),
      20px 24px 44px rgba(54, 93, 88, 0.26);
  }

  :global(html[data-music-theme='浅色'] .player-detail__record-shell::after) {
    right: 28%;
    opacity: 0.58;
  }

  :global(html[data-music-theme='浅色'] .player-detail__record) {
    left: 0;
    top: 0;
    width: 82%;
    height: 100%;
    padding: 5px;
    border-radius: 28px;
    transform: none;
    background:
      radial-gradient(circle at 36% 20%, rgba(255, 255, 255, 0.68), transparent 30%),
      linear-gradient(180deg, rgba(247, 252, 251, 0.96), rgba(213, 232, 227, 0.70));
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.92),
      0 18px 42px rgba(54, 93, 88, 0.22);
  }

  :global(html[data-music-theme='浅色'] .player-detail__record::after) {
    display: none;
  }

  :global(html[data-music-theme='浅色'] .player-detail__record-cover) {
    border-radius: 23px;
    opacity: 1;
    filter: saturate(0.86) brightness(0.99) contrast(0.96);
  }

  :global(html[data-music-theme='浅色'] .player-detail__song-copy) {
    width: min(360px, 100%);
  }

  :global(html[data-music-theme='浅色'] .player-detail__title) {
    margin-top: 24px;
    font-size: 28px;
    letter-spacing: 0.08em;
  }

  :global(html[data-music-theme='浅色'] .player-detail__timeline-shell),
  :global(html[data-music-theme='浅色'] .player-detail__mini-controls),
  :global(html[data-music-theme='浅色'] .player-detail__utility-row) {
    width: min(360px, 100%);
  }

  :global(html[data-music-theme='浅色'] .player-detail__lyrics) {
    align-self: center;
    height: min(820px, calc(100dvh - 108px));
    padding: 24px clamp(18px, 2vw, 34px) 12px;
    border-radius: 32px;
  }

  :global(html[data-music-theme='浅色'] .player-detail__lyrics-scroll) {
    height: calc(min(820px, 100dvh - 108px) - 68px);
    min-height: calc(min(820px, 100dvh - 108px) - 68px);
    padding: 23vh 20px;
  }

  :global(html[data-music-theme='浅色'] .player-detail__lyric-text) {
    font-size: clamp(17px, 1.55vw, 22px);
  }
}

@media (min-width: 981px) and (max-width: 1439px) {
  :global(html[data-music-theme='浅色'] .player-detail__panel) {
    grid-template-columns: minmax(410px, 0.88fr) minmax(560px, 1.22fr);
    gap: clamp(56px, 6vw, 96px);
  }

  :global(html[data-music-theme='浅色'] .player-detail__album) {
    justify-self: center;
    transform: none;
  }

  :global(html[data-music-theme='浅色'] .player-detail__record-shell) {
    width: clamp(330px, 29vw, 450px);
    aspect-ratio: 1;
  }

  :global(html[data-music-theme='浅色'] .player-detail__record-shell::before) {
    width: 72%;
  }

  :global(html[data-music-theme='浅色'] .player-detail__record) {
    width: 76%;
  }

  :global(html[data-music-theme='浅色'] .player-detail__title) {
    margin-top: 10px;
  }
}

:global(html[data-music-theme='浅色'] .player-detail__lyric-line) {
  color: rgba(75, 102, 98, 0.42);
}

:global(html[data-music-theme='浅色'] .player-detail__lyric-line:hover),
:global(html[data-music-theme='浅色'] .player-detail__lyric-line:focus-visible) {
  color: rgba(38, 63, 61, 0.76);
  background: rgba(95, 153, 148, 0.08);
}

:global(html[data-music-theme='浅色'] .player-detail__lyric-line--active) {
  color: #263f3d;
  background:
    linear-gradient(90deg, transparent, rgba(95, 153, 148, 0.10), transparent);
  text-shadow: none;
}

:global(html[data-music-theme='浅色'] .player-detail__lyrics-scroll::-webkit-scrollbar-thumb) {
  background: rgba(95, 153, 148, 0.24);
  background-clip: padding-box;
}

@keyframes recordFloat {
  0%,
  100% {
    transform: translateX(var(--record-offset)) translateY(0);
  }

  50% {
    transform: translateX(var(--record-offset)) translateY(-4px);
  }
}

@keyframes vinylSpin {
  from {
    transform: translateY(-50%) rotate(0deg);
  }

  to {
    transform: translateY(-50%) rotate(360deg);
  }
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 980px) {
  .player-detail__panel {
    grid-template-columns: 1fr;
    gap: 12px;
    overflow-y: auto;
    padding: 56px 16px 16px;
  }

  .player-detail__album {
    min-width: 0;
    width: 100%;
    padding-top: 0;
  }

  .player-detail__vinyl-stage {
    width: min(320px, 100%);
  }

  .player-detail__record-shell {
    --record-offset: 18px;
    width: min(300px, 72vw);
  }

  .player-detail__record {
    left: 3%;
    width: 62%;
  }

  .player-detail__lyrics {
    min-height: 420px;
    padding: 0;
  }

  .player-detail__lyrics-scroll {
    height: min(460px, calc(100vh - 430px));
    min-height: min(460px, calc(100dvh - 430px));
    max-height: none;
    padding: 148px 10px;
  }
}

@media (max-width: 560px) {
  .player-detail__panel {
    padding: 52px 12px 12px;
  }

  .player-detail__collapse {
    top: 14px;
    left: 18px;
    width: 52px;
    height: 52px;
  }

  .player-detail__collapse-icon {
    width: 42px;
    height: 42px;
  }

  .player-detail__record-shell {
    width: min(280px, 76vw);
    --record-offset: 14px;
  }

  .player-detail__turntable-base {
    inset: 24px;
  }

  .player-detail__record {
    left: 3%;
    width: 62%;
  }

  .player-detail__tonearm {
    top: 30px;
    right: 34px;
    transform: scale(0.78) rotate(10deg);
  }

  .player-detail__album {
    min-width: 0;
  }

  .player-detail__lyrics {
    min-height: 360px;
  }

  .player-detail__lyrics-scroll {
    height: min(360px, calc(100vh - 364px));
    min-height: min(360px, calc(100dvh - 364px));
    padding: 128px 6px;
  }
}

/* 月白雾青播放页：让专辑封面、黑胶与歌词面板在常见桌面首屏中完整共存。 */
@media (min-width: 981px) {
  :global(html[data-music-theme='浅色'] .player-detail__panel) {
    grid-template-columns: minmax(390px, 0.88fr) minmax(500px, 1.22fr);
    gap: clamp(30px, 4.2vw, 72px);
    justify-content: stretch;
    padding: 36px clamp(42px, 5vw, 78px) 30px;
    background:
      radial-gradient(circle at 24% 38%, rgba(255, 255, 255, 0.44), transparent 28%),
      radial-gradient(circle at 82% 72%, rgba(85, 148, 141, 0.08), transparent 32%),
      linear-gradient(90deg, rgba(246, 251, 250, 0.44), rgba(252, 254, 253, 0.16) 54%, rgba(230, 242, 239, 0.28));
  }

  :global(html[data-music-theme='浅色'] .player-detail__backdrop) {
    background-position: center;
    filter: saturate(0.90) brightness(0.97) contrast(0.98);
  }

  :global(html[data-music-theme='浅色'] .player-detail__album) {
    width: min(440px, 100%);
    justify-self: center;
    gap: 12px;
    padding: 8px 0;
    transform: none;
  }

  :global(html[data-music-theme='浅色'] .player-detail__vinyl-stage) {
    width: min(440px, 100%);
  }

  :global(html[data-music-theme='浅色'] .player-detail__record-shell) {
    width: clamp(340px, 29vw, 440px);
    aspect-ratio: 1.18;
  }

  :global(html[data-music-theme='浅色'] .player-detail__record-shell::before) {
    right: 0;
    width: 64%;
  }

  :global(html[data-music-theme='浅色'] .player-detail__record) {
    left: 0;
    top: 0;
    width: 82%;
    height: 100%;
    border-radius: 28px;
    transform: none;
  }

  :global(html[data-music-theme='浅色'] .player-detail__record-cover) {
    border-radius: 23px;
  }

  :global(html[data-music-theme='浅色'] .player-detail__song-copy) {
    width: min(370px, 100%);
  }

  :global(html[data-music-theme='浅色'] .player-detail__title) {
    margin-top: 12px;
    font-size: clamp(23px, 2vw, 29px);
  }

  :global(html[data-music-theme='浅色'] .player-detail__timeline-shell),
  :global(html[data-music-theme='浅色'] .player-detail__mini-controls),
  :global(html[data-music-theme='浅色'] .player-detail__utility-row) {
    width: min(370px, 100%);
  }

  :global(html[data-music-theme='浅色'] .player-detail__lyrics) {
    width: 100%;
    max-width: 730px;
    height: min(820px, calc(100dvh - 72px));
    justify-self: center;
    padding: 24px clamp(20px, 2.2vw, 36px) 14px;
    border: 1px solid rgba(255, 255, 255, 0.90);
    background:
      radial-gradient(ellipse at 50% 34%, rgba(255, 255, 255, 0.68), transparent 48%),
      linear-gradient(180deg, rgba(253, 255, 254, 0.72), rgba(231, 243, 240, 0.56));
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.96),
      0 24px 58px rgba(48, 86, 81, 0.14);
    backdrop-filter: blur(18px) saturate(0.92);
  }

  :global(html[data-music-theme='浅色'] .player-detail__lyrics-scroll) {
    height: calc(min(820px, 100dvh - 72px) - 70px);
    min-height: calc(min(820px, 100dvh - 72px) - 70px);
    padding: 22vh 20px;
  }
}

@media (min-width: 981px) and (max-height: 800px) {
  :global(html[data-music-theme='浅色'] .player-detail__panel) {
    grid-template-columns: minmax(360px, 0.86fr) minmax(500px, 1.24fr);
    gap: clamp(26px, 3.8vw, 54px);
    padding: 22px clamp(34px, 4.2vw, 58px) 20px;
  }

  :global(html[data-music-theme='浅色'] .player-detail__collapse) {
    top: 18px;
    left: 24px;
    width: 48px;
    height: 48px;
  }

  :global(html[data-music-theme='浅色'] .player-detail__collapse-icon) {
    width: 34px;
    height: 34px;
  }

  :global(html[data-music-theme='浅色'] .player-detail__album) {
    width: min(380px, 100%);
    gap: 8px;
    padding: 0;
  }

  :global(html[data-music-theme='浅色'] .player-detail__vinyl-stage) {
    width: min(350px, 100%);
  }

  :global(html[data-music-theme='浅色'] .player-detail__record-shell) {
    width: clamp(300px, 26vw, 350px);
    aspect-ratio: 1.18;
  }

  :global(html[data-music-theme='浅色'] .player-detail__song-copy) {
    width: min(340px, 100%);
  }

  :global(html[data-music-theme='浅色'] .player-detail__eyebrow) {
    min-height: 22px;
  }

  :global(html[data-music-theme='浅色'] .player-detail__title) {
    margin: 7px 0 2px;
    font-size: 23px;
    line-height: 1.12;
  }

  :global(html[data-music-theme='浅色'] .player-detail__timeline-shell),
  :global(html[data-music-theme='浅色'] .player-detail__mini-controls),
  :global(html[data-music-theme='浅色'] .player-detail__utility-row) {
    width: min(340px, 100%);
  }

  :global(html[data-music-theme='浅色'] .player-detail__timeline-labels) {
    margin-top: 4px;
  }

  :global(html[data-music-theme='浅色'] .player-detail__mini-controls) {
    grid-template-columns: minmax(0, 1fr) 32px 48px 32px minmax(0, 1fr);
    gap: 11px;
  }

  :global(html[data-music-theme='浅色'] .player-detail__play) {
    width: 48px;
    height: 48px;
  }

  :global(html[data-music-theme='浅色'] .player-detail__utility-row) {
    min-height: 16px;
  }

  :global(html[data-music-theme='浅色'] .player-detail__status) {
    min-height: 14px;
  }

  :global(html[data-music-theme='浅色'] .player-detail__lyrics) {
    height: calc(100dvh - 44px);
    padding: 18px clamp(18px, 2vw, 30px) 10px;
    border-radius: 28px;
  }

  :global(html[data-music-theme='浅色'] .player-detail__lyrics-scroll) {
    height: calc(100dvh - 106px);
    min-height: calc(100dvh - 106px);
    padding: 20vh 16px;
  }

  :global(html[data-music-theme='浅色'] .player-detail__lyric-line) {
    padding: 9px 12px;
  }
}
</style>
