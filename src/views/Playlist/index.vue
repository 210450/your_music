<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { Heart, Play, Share2, Shuffle } from 'lucide-vue-next'
import type { CommentTarget, SongCommentSeed } from '@/api/comment'
import SongCommentsDialog from '@/components/comments/SongCommentsDialog.vue'
import SongRowActions from '@/components/SongRowActions.vue'
import { useRoute, useRouter } from 'vue-router'
import { useMusicLibraryStore } from '@/stores/musicLibrary'
import { getPlaylistDetail, type PlaylistDetail, type PlaylistTrack } from '@/api/playlist'
import { usePlayerStore } from '@/stores/player'
import type { ArtistRef } from '@/types/music'
import { resolveAlbumRoute } from '@/utils/albumRoute'
import { buildArtistRoute } from '@/utils/artistRoute'
import { toFriendlyContentError } from '@/utils/friendlyError'
import { buildPlayerTrack, formatDurationMs } from '@/utils/playerTrack'
import { debounce } from '@/utils/timing'
import { IS_STATIC_PREVIEW } from '@/config/runtime'
import { STATIC_PLAYLIST_DETAILS } from '@/mock/home'

const FALLBACK_COVER_URL = '/jiangnan/jiangnan-cover-bridge.png'

const route = useRoute()
const router = useRouter()
const playerStore = usePlayerStore()
const libraryStore = useMusicLibraryStore()
const { currentTrack, isPlaying } = storeToRefs(playerStore)

const loading = ref(true)
const error = ref('')
const playlist = ref<PlaylistDetail | null>(null)
const actionHint = ref('')
const isLiked = ref(false)
const activeSong = ref<SongCommentSeed | null>(null)
const activeCommentTarget = ref<CommentTarget>('song')
const songCommentsVisible = ref(false)

let requestToken = 0
const clearActionHint = debounce(() => {
  actionHint.value = ''
}, 1800)

const playlistId = computed(() => {
  const value = route.params.id

  if (Array.isArray(value)) {
    return value[0] ?? ''
  }

  return typeof value === 'string' ? value : ''
})

const currentTrackId = computed(() => currentTrack.value?.id ?? '')
const displayTags = computed(() => {
  const tags = playlist.value?.tags.filter(Boolean).slice(0, 3) ?? []
  return tags.length > 0 ? tags : ['心动推荐']
})
const updatedAtLabel = computed(() => {
  const timestamp = playlist.value?.updateTime ?? playlist.value?.createTime
  return `更新于 ${formatDate(timestamp)}`
})
const playlistDescription = computed(
  () =>
    playlist.value?.description?.trim() ||
    '把喜欢的旋律收进同一片夜色里，适合戴上耳机从头听到尾。',
)
const heroBackdropStyle = computed(() => {
  const coverUrl = playlist.value?.coverUrl?.trim()

  if (!coverUrl) {
    return undefined
  }

  return {
    backgroundImage: `linear-gradient(120deg, rgba(241, 227, 203, 0.08), rgba(255, 255, 255, 0) 38%), url("${coverUrl}")`,
  }
})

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

function formatDate(value?: number) {
  if (!Number.isFinite(value) || !value) {
    return '最近'
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return '最近'
  }

  return `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, '0')}/${String(
    date.getDate(),
  ).padStart(2, '0')}`
}

function handleCoverError(event: Event) {
  const image = event.target as HTMLImageElement | null

  if (!image || image.dataset.fallbackApplied === 'true') {
    return
  }

  image.dataset.fallbackApplied = 'true'
  image.src = FALLBACK_COVER_URL
}

function showActionHint(message: string) {
  actionHint.value = message
  clearActionHint()
}

function toPlayerTrack(song: PlaylistTrack) {
  return buildPlayerTrack({
    id: song.id,
    title: song.name,
    artists: song.artists,
    artistNames: song.artistNames,
    albumId: song.albumId,
    albumName: song.albumName,
    coverUrl: song.coverUrl,
    durationMs: song.duration,
  })
}

function resolveArtistKey(artist: ArtistRef, index: number) {
  return `${artist.id || artist.name}-${index}`
}

function handleOpenArtist(artist: ArtistRef) {
  const targetRoute = buildArtistRoute(artist)

  if (!targetRoute) {
    return
  }

  void router.push(targetRoute)
}

async function handleOpenAlbum(song: Pick<PlaylistTrack, 'id' | 'albumId' | 'albumName'>) {
  const targetRoute = await resolveAlbumRoute({
    id: song.id,
    albumId: song.albumId,
    albumName: song.albumName,
  })

  if (!targetRoute) {
    return
  }

  await router.push(targetRoute)
}

function createPlayerQueue(tracks: PlaylistTrack[]) {
  return tracks.filter((track) => track.playable !== false).map(toPlayerTrack)
}

function handleTrackSelect(song: PlaylistTrack) {
  if (song.playable === false) {
    return
  }

  if (currentTrack.value?.id === song.id) {
    void playerStore.togglePlay()
    return
  }

  const queue = createPlayerQueue(playlist.value?.tracks ?? [])
  const startIndex = queue.findIndex((track) => track.id === song.id)

  if (startIndex < 0) {
    return
  }

  void playerStore.playQueue(queue, startIndex)
}

function playAll() {
  const queue = createPlayerQueue(playlist.value?.tracks ?? [])

  if (queue.length === 0) {
    showActionHint('这个歌单暂时没有可播放歌曲')
    return
  }

  void playerStore.playQueue(queue, 0)
}

function playRandom() {
  const queue = createPlayerQueue(playlist.value?.tracks ?? [])

  if (queue.length === 0) {
    showActionHint('这个歌单暂时没有可播放歌曲')
    return
  }

  for (let index = queue.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1))
    ;[queue[index], queue[randomIndex]] = [queue[randomIndex], queue[index]]
  }

  void playerStore.playQueue(queue, 0)
}

function toggleLiked() {
  isLiked.value = !isLiked.value
  showActionHint(isLiked.value ? '已加入喜欢' : '已取消喜欢')
}

function openSongComments(song: PlaylistTrack) {
  activeCommentTarget.value = 'song'
  activeSong.value = {
    id: song.id,
    title: song.name,
    artistNames: song.artistNames,
    albumName: song.albumName,
    coverUrl: song.coverUrl || playlist.value?.coverUrl || FALLBACK_COVER_URL,
    duration: song.duration,
  }
  songCommentsVisible.value = true
}

function openPlaylistComments() {
  if (!playlist.value) {
    return
  }

  activeCommentTarget.value = 'playlist'
  activeSong.value = {
    id: playlist.value.id,
    title: playlist.value.name,
    artistNames: [playlist.value.creator.nickname],
    albumName: '推荐歌单',
    coverUrl: playlist.value.coverUrl || FALLBACK_COVER_URL,
  }
  songCommentsVisible.value = true
}

function isFavoriteSong(songId: string) {
  return libraryStore.isFavorite(songId)
}

function isLocalSong(songId: string) {
  return libraryStore.isLocalTrack(songId)
}

function isDownloadingSong(songId: string) {
  return libraryStore.isDownloadingTrack(songId)
}

function toggleFavoriteSong(song: PlaylistTrack) {
  libraryStore.toggleFavorite(toPlayerTrack(song))
}

function playNextSong(song: PlaylistTrack) {
  if (song.playable === false) {
    return
  }

  void playerStore.enqueueNextTrack(toPlayerTrack(song))
  showActionHint('已添加到下一首播放')
}

function downloadSong(song: PlaylistTrack) {
  if (song.playable === false) {
    return
  }

  libraryStore.downloadLocalTrack(toPlayerTrack(song))
  showActionHint('已加入下载队列')
}

async function sharePlaylist() {
  if (typeof window === 'undefined' || !navigator.clipboard) {
    showActionHint('当前环境暂不支持复制链接')
    return
  }

  try {
    await navigator.clipboard.writeText(window.location.href)
    showActionHint('歌单链接已复制')
  } catch {
    showActionHint('复制失败，请稍后再试')
  }
}

async function loadPlaylist(id: string) {
  const token = ++requestToken

  loading.value = true
  error.value = ''

  if (IS_STATIC_PREVIEW) {
    const staticPlaylist = STATIC_PLAYLIST_DETAILS[id] ?? Object.values(STATIC_PLAYLIST_DETAILS)[0] ?? null

    if (token === requestToken) {
      playlist.value = staticPlaylist
      error.value = staticPlaylist ? '' : '歌单不存在'
      loading.value = false
    }
    return
  }

  try {
    const data = await getPlaylistDetail(id)

    if (token !== requestToken) {
      return
    }

    playlist.value = data
  } catch (err) {
    if (token !== requestToken) {
      return
    }

    playlist.value = null
    error.value = toFriendlyContentError('playlist', err, '歌单加载失败,请稍后重试。')
  } finally {
    if (token === requestToken) {
      loading.value = false
    }
  }
}

watch(
  playlistId,
  (id) => {
    if (!id) {
      playlist.value = null
      loading.value = false
      error.value = '歌单不存在'
      return
    }

    void loadPlaylist(id)
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  clearActionHint.cancel()
})
</script>

<template>
  <section class="playlist-detail">
    <div v-if="loading" class="playlist-detail__state">歌单加载中...</div>
    <div v-else-if="error" class="playlist-detail__state playlist-detail__state--error">
      {{ error }}
    </div>
    <template v-else-if="playlist">
      <header class="playlist-hero">
        <div class="playlist-hero__backdrop" :style="heroBackdropStyle"></div>
        <div class="playlist-hero__veil"></div>

        <div class="playlist-hero__cover-shell">
          <img
            class="playlist-hero__cover"
            :src="playlist.coverUrl || FALLBACK_COVER_URL"
            :alt="playlist.name"
            referrerpolicy="no-referrer"
            decoding="async"
            @error="handleCoverError"
          />
        </div>

        <div class="playlist-hero__content">
          <div class="playlist-hero__badges">
            <span class="playlist-hero__badge playlist-hero__badge--type">歌单</span>
            <span v-for="tag in displayTags" :key="tag" class="playlist-hero__badge">
              {{ tag }}
            </span>
          </div>

          <h1 class="playlist-hero__title">{{ playlist.name }}</h1>

          <div class="playlist-hero__meta">
            <img
              class="playlist-hero__avatar"
              :src="playlist.creator.avatarUrl || playlist.coverUrl || FALLBACK_COVER_URL"
              :alt="playlist.creator.nickname"
              referrerpolicy="no-referrer"
              loading="lazy"
              decoding="async"
              @error="handleCoverError"
            />
            <span class="playlist-hero__creator">{{ playlist.creator.nickname }}</span>
            <span class="playlist-hero__dot">·</span>
            <span>{{ updatedAtLabel }}</span>
          </div>

          <p class="playlist-hero__desc">{{ playlistDescription }}</p>

          <div class="playlist-hero__stats">
            <span>{{ playlist.trackCount }} 首歌曲</span>
            <span>{{ formatCount(playlist.playCount) }} 次播放</span>
            <span>{{ formatCount(playlist.subscribedCount) }} 收藏</span>
          </div>

          <div class="playlist-hero__actions">
            <button class="playlist-hero__action playlist-hero__action--primary" type="button" @click="playAll">
              <Play :size="16" :stroke-width="2.25" />
              <span>播放全部</span>
            </button>
            <button class="playlist-hero__action playlist-hero__action--ghost" type="button" @click="playRandom">
              <Shuffle :size="16" :stroke-width="2.2" />
              <span>随机播放</span>
            </button>
            <button
              class="playlist-hero__icon"
              :class="{ 'playlist-hero__icon--active': isLiked }"
              type="button"
              :title="isLiked ? '取消喜欢' : '加入喜欢'"
              @click="toggleLiked"
            >
              <Heart :size="16" :stroke-width="2.2" />
            </button>
            <button class="playlist-hero__icon" type="button" title="复制歌单链接" @click="sharePlaylist">
              <Share2 :size="16" :stroke-width="2.2" />
            </button>
          </div>

          <div v-if="actionHint" class="playlist-hero__hint">{{ actionHint }}</div>
        </div>
      </header>

      <div class="playlist-toolbar">
        <div class="playlist-toolbar__tabs">
          <span class="playlist-toolbar__tab playlist-toolbar__tab--active">歌曲 {{ playlist.trackCount }}</span>
          <button class="playlist-toolbar__tab" type="button" @click="openPlaylistComments">
            评论 {{ formatCount(playlist.commentCount) }}
          </button>
          <span class="playlist-toolbar__tab">分享 {{ formatCount(playlist.shareCount) }}</span>
        </div>
        <div class="playlist-toolbar__sort">默认排序</div>
      </div>

      <section class="playlist-table">
        <div class="playlist-table__row playlist-table__row--head">
          <div class="playlist-table__cell playlist-table__cell--rank">#</div>
          <div class="playlist-table__cell">歌曲</div>
          <div class="playlist-table__cell playlist-table__cell--artist">歌手</div>
          <div class="playlist-table__cell playlist-table__cell--album">专辑</div>
          <div class="playlist-table__cell playlist-table__cell--numeric">时长</div>
          <div class="playlist-table__cell playlist-table__cell--actions">操作</div>
        </div>

        <div v-if="playlist.tracks.length === 0" class="playlist-table__empty">
          这个歌单暂时还没有歌曲。
        </div>

        <div v-else class="playlist-table__body">
          <article
            v-for="(song, index) in playlist.tracks"
            :key="song.id"
            class="playlist-table__row playlist-table__row--interactive song-action-row"
            :class="{
              'playlist-table__row--active': currentTrackId === song.id,
              'playlist-table__row--disabled': song.playable === false,
            }"
            :tabindex="song.playable === false ? -1 : 0"
            role="button"
            :aria-disabled="song.playable === false"
            @click="handleTrackSelect(song)"
            @keydown.enter.prevent="handleTrackSelect(song)"
            @keydown.space.prevent="handleTrackSelect(song)"
          >
            <div class="playlist-table__cell playlist-table__cell--rank">
              <span v-if="currentTrackId !== song.id">{{ index + 1 }}</span>
              <span v-else class="playlist-table__equalizer" :class="{ 'playlist-table__equalizer--paused': !isPlaying }">
                <span></span>
                <span></span>
                <span></span>
              </span>
            </div>

            <div class="playlist-table__cell">
              <div class="playlist-table__main">
                <img
                  class="playlist-table__cover"
                  :src="song.coverUrl || FALLBACK_COVER_URL"
                  :alt="song.name"
                  referrerpolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                  @error="handleCoverError"
                />
                <div class="playlist-table__copy">
                  <div class="playlist-table__title">{{ song.name }}</div>
                  <div class="playlist-table__sub playlist-table__sub--mobile">
                    <template v-if="song.artists.length > 0">
                      <template v-for="(artist, artistIndex) in song.artists" :key="resolveArtistKey(artist, artistIndex)">
                        <button
                          class="playlist-table__artist-link"
                          type="button"
                          :title="artist.name"
                          :aria-label="`打开歌手 ${artist.name}`"
                          @click.stop="handleOpenArtist(artist)"
                        >
                          {{ artist.name }}
                        </button>
                        <span
                          v-if="artistIndex < song.artists.length - 1"
                          class="playlist-table__artist-separator"
                          aria-hidden="true"
                        >
                          /
                        </span>
                      </template>
                    </template>
                    <span v-else>未知歌手</span>
                  </div>
                </div>
              </div>
            </div>

            <div class="playlist-table__cell playlist-table__cell--artist">
              <template v-if="song.artists.length > 0">
                <template v-for="(artist, artistIndex) in song.artists" :key="resolveArtistKey(artist, artistIndex)">
                  <button
                    class="playlist-table__artist-link"
                    type="button"
                    :title="artist.name"
                    :aria-label="`打开歌手 ${artist.name}`"
                    @click.stop="handleOpenArtist(artist)"
                  >
                    {{ artist.name }}
                  </button>
                  <span
                    v-if="artistIndex < song.artists.length - 1"
                    class="playlist-table__artist-separator"
                    aria-hidden="true"
                  >
                    /
                  </span>
                </template>
              </template>
              <span v-else>未知歌手</span>
            </div>
            <div class="playlist-table__cell playlist-table__cell--album">
              <button
                class="playlist-table__album-link"
                type="button"
                :title="song.albumName"
                :aria-label="`打开专辑 ${song.albumName}`"
                @click.stop="handleOpenAlbum(song)"
              >
                {{ song.albumName }}
              </button>
            </div>
            <div class="playlist-table__cell playlist-table__cell--numeric">
              {{ formatDurationMs(song.duration) }}
            </div>
            <div class="playlist-table__cell playlist-table__cell--actions">
              <SongRowActions
                :disabled="song.playable === false"
                :is-downloaded="isLocalSong(song.id)"
                :is-downloading="isDownloadingSong(song.id)"
                :is-favorite="isFavoriteSong(song.id)"
                show-comments
                @comments="openSongComments(song)"
                @download="downloadSong(song)"
                @favorite="toggleFavoriteSong(song)"
                @play="handleTrackSelect(song)"
                @play-next="playNextSong(song)"
              />
            </div>
          </article>
        </div>
      </section>
    </template>

    <SongCommentsDialog
      v-model="songCommentsVisible"
      :empty-text="activeCommentTarget === 'playlist' ? '这个歌单暂时还没有评论。' : undefined"
      :song="activeSong"
      :target="activeCommentTarget"
      :title-label="activeCommentTarget === 'playlist' ? '歌单评论' : '歌曲评论'"
    />
  </section>
</template>

<style scoped lang="scss">
.playlist-detail {
  display: flex;
  flex-direction: column;
  gap: 18px;
  width: 100%;
  min-width: 0;
  padding-bottom: 12px;
}

.playlist-detail__state {
  display: grid;
  place-items: center;
  min-height: 340px;
  padding: 28px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-xl);
  background:
    radial-gradient(circle at 18% 18%, rgba(255, 255, 255, 0.03), transparent 24%),
    radial-gradient(circle at 68% 28%, rgba(150, 182, 166, 0.12), transparent 26%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.018), rgba(255, 255, 255, 0.01)),
    rgba(37, 66, 59, 0.5);
  box-shadow: 0 14px 30px rgba(0, 10, 7, 0.14);
  color: var(--app-ink-soft);
  text-align: center;
}

.playlist-detail__state--error {
  color: #ffd0d8;
}

.playlist-hero {
  position: relative;
  display: grid;
  grid-template-columns: 216px minmax(0, 1fr);
  gap: 24px;
  overflow: hidden;
  padding: 24px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-xl);
  background:
    linear-gradient(135deg, rgba(16, 45, 39, 0.36) 0%, rgba(7, 26, 22, 0.48) 62%, rgba(4, 16, 14, 0.56) 100%);
  box-shadow: 0 16px 38px rgba(0, 10, 7, 0.16);
  isolation: isolate;
}

.playlist-hero__backdrop,
.playlist-hero__veil {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.playlist-hero__backdrop {
  background-position: center;
  background-size: cover;
  filter: blur(34px) saturate(0.9);
  transform: scale(1.16);
  opacity: 0.36;
}

.playlist-hero__veil {
  background:
    radial-gradient(circle at 50% 8%, rgba(216, 168, 102, 0.045), transparent 32%),
    linear-gradient(90deg, rgba(248, 238, 211, 0.018), transparent 22%, transparent 78%, rgba(248, 238, 211, 0.014));
}

.playlist-hero__cover-shell,
.playlist-hero__content {
  position: relative;
  z-index: 1;
}

.playlist-hero__cover-shell {
  width: 216px;
  min-width: 0;
}

.playlist-hero__cover {
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
  border-radius: var(--app-radius-lg);
  border: 1px solid rgba(233, 241, 236, 0.1);
  box-shadow: 0 10px 24px rgba(0, 10, 7, 0.14);
}

.playlist-hero__content {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
}

.playlist-hero__badges {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.playlist-hero__badge {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  background: rgba(239, 229, 193, 0.032);
  border: 1px solid rgba(226, 216, 184, 0.075);
  color: var(--app-ink-soft);
  font-size: 11px;
  letter-spacing: 0;
}

.playlist-hero__badge--type {
  background: rgba(233, 241, 236, 0.08);
  color: rgba(255, 242, 204, 0.94);
}

.playlist-hero__title {
  margin: 14px 0 10px;
  color: var(--app-ink);
  font-size: 34px;
  line-height: 1.14;
  letter-spacing: -0.03em;
  text-wrap: balance;
}

.playlist-hero__meta {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--app-ink-muted);
  font-size: 13px;
}

.playlist-hero__avatar {
  width: 28px;
  height: 28px;
  border-radius: 999px;
  object-fit: cover;
  border: 1px solid rgba(255, 255, 255, 0.18);
}

.playlist-hero__creator {
  color: var(--app-ink-soft);
}

.playlist-hero__dot {
  opacity: 0.5;
}

.playlist-hero__desc {
  display: -webkit-box;
  overflow: hidden;
  margin: 16px 0 18px;
  max-width: 960px;
  color: var(--app-ink-muted);
  font-size: 13px;
  line-height: 1.8;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.playlist-hero__stats {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 18px;
  color: var(--app-ink-soft);
  font-size: 13px;
}

.playlist-hero__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-top: 22px;
}

.playlist-hero__action,
.playlist-hero__icon {
  border: 0;
  cursor: pointer;
  transition:
    transform 180ms ease,
    background 180ms ease,
    box-shadow 180ms ease;
}

.playlist-hero__action:hover,
.playlist-hero__icon:hover {
  transform: translateY(-1px);
}

.playlist-hero__action {
  height: 44px;
  padding: 0 18px;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  border-radius: 999px;
  color: #fff;
  font-weight: 600;
}

.playlist-hero__action--primary {
  background: linear-gradient(135deg, rgba(241, 227, 203, 0.92), rgba(194, 178, 142, 0.86));
  box-shadow: 0 10px 20px rgba(216, 168, 102, 0.1);
}

.playlist-hero__action--ghost {
  background: rgba(233, 241, 236, 0.04);
  color: rgba(245, 248, 246, 0.9);
  border: 1px solid rgba(233, 241, 236, 0.08);
}

.playlist-hero__icon {
  width: 42px;
  height: 42px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  background: rgba(239, 229, 193, 0.03);
  color: rgba(245, 248, 246, 0.82);
  border: 1px solid rgba(226, 216, 184, 0.07);
}

.playlist-hero__icon--active {
  background: rgba(216, 168, 102, 0.075);
  color: #e8c986;
}

.playlist-hero__hint {
  margin-top: 14px;
  color: rgba(241, 227, 203, 0.82);
  font-size: 12px;
}

.playlist-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 4px;
}

.playlist-toolbar__tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  min-width: 0;
}

.playlist-toolbar__tab {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--app-ink-muted);
  cursor: pointer;
  font: inherit;
  font-size: 13px;
  transition: color 180ms ease;
}

.playlist-toolbar__tab:hover,
.playlist-toolbar__tab:focus-visible {
  outline: none;
  color: rgba(250, 251, 255, 0.88);
}

.playlist-toolbar__tab--active {
  color: var(--app-ink);
  font-weight: 600;
}

.playlist-toolbar__sort {
  color: var(--app-ink-muted);
  font-size: 12px;
}

.playlist-table {
  overflow: hidden;
  border: 1px solid rgba(233, 241, 236, 0.05);
  border-radius: var(--app-radius-xl);
  background:
    radial-gradient(circle at 100% 0%, rgba(216, 168, 102, 0.04), transparent 24%),
    linear-gradient(180deg, rgba(10, 33, 28, 0.34), rgba(5, 20, 17, 0.48));
  box-shadow: 0 12px 30px rgba(0, 10, 7, 0.13);
}

.playlist-table__row {
  display: grid;
  grid-template-columns: 42px minmax(280px, 1.9fr) minmax(180px, 1.1fr) minmax(180px, 1fr) 72px 176px;
  align-items: center;
  gap: 16px;
  min-height: 62px;
  padding: 0 20px;
}

.playlist-table__row--head {
  min-height: 50px;
  color: var(--app-ink-muted);
  font-size: 11px;
  letter-spacing: 0.04em;
  background:
    linear-gradient(180deg, rgba(14, 43, 36, 0.34), rgba(7, 25, 21, 0.42)),
    rgba(7, 25, 21, 0.32);
  border-bottom: 1px solid rgba(226, 216, 184, 0.045);
}

.playlist-table__row--head .playlist-table__cell--numeric,
.playlist-table__row--head .playlist-table__cell--actions {
  justify-self: end;
  text-align: right;
}

.playlist-table__body .playlist-table__row {
  border-bottom: 1px solid rgba(233, 241, 236, 0.035);
  color: var(--app-ink-soft);
}

.playlist-table__body .playlist-table__row:last-child {
  border-bottom: 0;
}

.playlist-table__row--interactive {
  cursor: pointer;
  transition:
    background 180ms ease,
    box-shadow 180ms ease;
}

.playlist-table__row--interactive:hover {
  background: rgba(255, 255, 255, 0.04);
}

.playlist-table__row--interactive:focus-visible {
  outline: none;
  background: rgba(239, 229, 193, 0.05);
  box-shadow: inset 0 0 0 1px rgba(216, 168, 102, 0.18);
}

.playlist-table__row--active {
  background:
    linear-gradient(90deg, rgba(216, 168, 102, 0.12), rgba(101, 142, 116, 0.08)),
    rgba(239, 229, 193, 0.03);
}

.playlist-table__row--disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

.playlist-table__cell {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.playlist-table__cell--rank,
.playlist-table__cell--numeric {
  color: var(--app-ink-muted);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.playlist-table__cell--numeric {
  text-align: right;
}

.playlist-table__cell--actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.playlist-table__main {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.playlist-table__cover {
  width: 42px;
  height: 42px;
  flex-shrink: 0;
  object-fit: cover;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.08);
}

.playlist-table__copy {
  min-width: 0;
}

.playlist-table__title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--app-ink);
  font-size: 14px;
  font-weight: 600;
}

.playlist-table__sub,
.playlist-table__cell--artist,
.playlist-table__cell--album {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--app-ink-muted);
  font-size: 12px;
}

.playlist-table__sub {
  margin-top: 4px;
}

.playlist-table__artist-link,
.playlist-table__album-link {
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
  transition: color 180ms ease;
}

.playlist-table__artist-link:hover,
.playlist-table__artist-link:focus-visible,
.playlist-table__album-link:hover,
.playlist-table__album-link:focus-visible {
  outline: none;
  color: rgba(250, 252, 255, 0.92);
}

.playlist-table__artist-separator {
  color: rgba(226, 233, 255, 0.34);
}

.playlist-table__sub--mobile {
  display: none;
}

.playlist-table__action {
  width: 28px;
  height: 28px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.05);
  color: rgba(242, 246, 255, 0.74);
  cursor: pointer;
  transition: background 180ms ease;
}

.playlist-table__action:hover {
  background: rgba(255, 255, 255, 0.1);
}

.playlist-table__action--favorite {
  color: #ff7e9f;
}

.playlist-table__equalizer {
  display: inline-flex;
  align-items: end;
  gap: 2px;
  height: 14px;
  color: var(--app-accent-cool);
}

.playlist-table__equalizer span {
  width: 3px;
  border-radius: 999px;
  background: currentColor;
  animation: equalizer 0.9s ease-in-out infinite alternate;
}

.playlist-table__equalizer span:nth-child(1) {
  height: 7px;
}

.playlist-table__equalizer span:nth-child(2) {
  height: 13px;
  animation-delay: 0.18s;
}

.playlist-table__equalizer span:nth-child(3) {
  height: 9px;
  animation-delay: 0.34s;
}

.playlist-table__equalizer--paused span {
  height: 10px;
  animation: none;
}

.playlist-table__empty {
  display: grid;
  place-items: center;
  min-height: 180px;
  padding: 24px;
  color: var(--app-ink-muted);
  text-align: center;
}

@keyframes equalizer {
  from {
    transform: scaleY(0.45);
    opacity: 0.66;
  }

  to {
    transform: scaleY(1);
    opacity: 1;
  }
}

@media (max-width: 1160px) {
  .playlist-hero {
    grid-template-columns: 188px minmax(0, 1fr);
    gap: 24px;
    padding: 24px;
  }

  .playlist-hero__cover-shell {
    width: 188px;
  }

  .playlist-table__row {
    grid-template-columns: 38px minmax(240px, 1.7fr) minmax(150px, 1fr) minmax(140px, 0.9fr) 66px 168px;
  }
}

@media (max-width: 900px) {
  .playlist-hero {
    grid-template-columns: 1fr;
  }

  .playlist-hero__cover-shell {
    width: min(220px, 100%);
  }

  .playlist-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .playlist-table__row {
    grid-template-columns: 34px minmax(0, 1.7fr) minmax(0, 1fr) 64px 160px;
  }

  .playlist-table__cell--actions {
    gap: 6px;
  }

  .playlist-table__cell--album {
    display: none;
  }
}

@media (max-width: 720px) {
  .playlist-detail {
    gap: 16px;
  }

  .playlist-hero {
    padding: 20px;
    border-radius: var(--app-radius-lg);
  }

  .playlist-hero__title {
    font-size: 26px;
  }

  .playlist-table {
    border-radius: var(--app-radius-lg);
  }

  .playlist-table__row {
    grid-template-columns: 30px minmax(0, 1fr) 60px;
    gap: 12px;
    padding: 0 14px;
  }

  .playlist-table__cell--artist,
  .playlist-table__cell--actions {
    display: none;
  }

  .playlist-table__sub--mobile {
    display: block;
  }
}

@media (max-width: 560px) {
  .playlist-hero__actions {
    gap: 10px;
  }

  .playlist-hero__action {
    height: 42px;
    padding: 0 16px;
  }

  .playlist-table__cell--numeric {
    display: none;
  }

  .playlist-table__row {
    grid-template-columns: 26px minmax(0, 1fr);
  }
}

@media (min-width: 561px) and (max-width: 900px) {
  .playlist-hero {
    grid-template-columns: 160px minmax(0, 1fr);
    gap: 18px;
    padding: 18px;
  }

  .playlist-hero__cover-shell {
    width: 160px;
  }
}

/* 浅色主题只让背景提供江南氛围，正文卡片保持足够的不透明度与对比度。 */
:global(html[data-music-theme='浅色'] .playlist-detail__state) {
  border-color: rgba(255, 255, 255, 0.78);
  border-radius: 24px;
  background: rgba(247, 251, 249, 0.92);
  box-shadow: 0 16px 36px rgba(54, 93, 88, 0.1);
  color: #607a76;
}

:global(html[data-music-theme='浅色'] .playlist-detail__state--error) {
  color: #a35349;
}

:global(html[data-music-theme='浅色'] .playlist-hero) {
  border-color: rgba(255, 255, 255, 0.82);
  border-radius: 24px;
  background: linear-gradient(135deg, rgba(239, 247, 244, 0.97), rgba(215, 232, 228, 0.93));
  box-shadow: 0 18px 42px rgba(54, 93, 88, 0.13);
}

:global(html[data-music-theme='浅色'] .playlist-hero__backdrop) {
  filter: blur(38px) saturate(0.72);
  opacity: 0.14;
}

:global(html[data-music-theme='浅色'] .playlist-hero__veil) {
  background:
    radial-gradient(circle at 88% 8%, rgba(255, 255, 255, 0.72), transparent 36%),
    linear-gradient(90deg, rgba(249, 252, 251, 0.3), rgba(215, 232, 228, 0.12));
}

:global(html[data-music-theme='浅色'] .playlist-hero__cover) {
  border-color: rgba(255, 255, 255, 0.9);
  border-radius: 18px;
  box-shadow: 0 16px 30px rgba(41, 71, 68, 0.18);
}

:global(html[data-music-theme='浅色'] .playlist-hero__badge) {
  border-color: rgba(76, 130, 123, 0.16);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.58);
  color: #607a76;
}

:global(html[data-music-theme='浅色'] .playlist-hero__badge--type) {
  background: rgba(61, 143, 136, 0.12);
  color: #2e6f69;
}

:global(html[data-music-theme='浅色'] .playlist-hero__title),
:global(html[data-music-theme='浅色'] .playlist-table__title) {
  color: #294744;
}

:global(html[data-music-theme='浅色'] .playlist-hero__meta),
:global(html[data-music-theme='浅色'] .playlist-hero__desc),
:global(html[data-music-theme='浅色'] .playlist-hero__stats) {
  color: #607a76;
}

:global(html[data-music-theme='浅色'] .playlist-hero__creator) {
  color: #3d6f69;
}

:global(html[data-music-theme='浅色'] .playlist-hero__action--primary) {
  background: linear-gradient(90deg, #3d8f88, #68aaa4);
  box-shadow: 0 10px 22px rgba(61, 143, 136, 0.2);
}

:global(html[data-music-theme='浅色'] .playlist-hero__action--ghost),
:global(html[data-music-theme='浅色'] .playlist-hero__icon) {
  border-color: rgba(76, 130, 123, 0.18);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.62);
  color: #3d6f69;
}

:global(html[data-music-theme='浅色'] .playlist-hero__icon--active) {
  background: rgba(177, 77, 62, 0.1);
  color: #a35349;
}

:global(html[data-music-theme='浅色'] .playlist-hero__hint) {
  color: #8b5a52;
}

:global(html[data-music-theme='浅色'] .playlist-toolbar__tab:hover),
:global(html[data-music-theme='浅色'] .playlist-toolbar__tab:focus-visible) {
  color: #294744;
}

:global(html[data-music-theme='浅色'] .playlist-table) {
  border-color: rgba(76, 130, 123, 0.12);
  border-radius: 22px;
  background: rgba(247, 251, 249, 0.94);
  box-shadow: 0 14px 32px rgba(54, 93, 88, 0.09);
}

:global(html[data-music-theme='浅色'] .playlist-table__row--head) {
  border-bottom-color: rgba(76, 130, 123, 0.1);
  background: rgba(222, 236, 232, 0.82);
  color: #6f8884;
}

:global(html[data-music-theme='浅色'] .playlist-table__body .playlist-table__row) {
  border-bottom-color: rgba(76, 130, 123, 0.08);
  color: #355651;
}

:global(html[data-music-theme='浅色'] .playlist-table__row--interactive:hover),
:global(html[data-music-theme='浅色'] .playlist-table__row--interactive:focus-visible) {
  background: rgba(61, 143, 136, 0.07);
  box-shadow: inset 3px 0 #3d8f88;
}

:global(html[data-music-theme='浅色'] .playlist-table__row--active) {
  background: linear-gradient(90deg, rgba(61, 143, 136, 0.13), rgba(61, 143, 136, 0.035));
}

:global(html[data-music-theme='浅色'] .playlist-table__cell--rank),
:global(html[data-music-theme='浅色'] .playlist-table__cell--numeric),
:global(html[data-music-theme='浅色'] .playlist-table__sub),
:global(html[data-music-theme='浅色'] .playlist-table__cell--artist),
:global(html[data-music-theme='浅色'] .playlist-table__cell--album),
:global(html[data-music-theme='浅色'] .playlist-table__artist-separator),
:global(html[data-music-theme='浅色'] .playlist-table__empty) {
  color: #6f8884;
}

:global(html[data-music-theme='浅色'] .playlist-table__artist-link:hover),
:global(html[data-music-theme='浅色'] .playlist-table__artist-link:focus-visible),
:global(html[data-music-theme='浅色'] .playlist-table__album-link:hover),
:global(html[data-music-theme='浅色'] .playlist-table__album-link:focus-visible) {
  color: #2e6f69;
}

:global(html[data-music-theme='浅色'] .playlist-table__action) {
  background: rgba(61, 143, 136, 0.08);
  color: #50736e;
}

:global(html[data-music-theme='浅色'] .playlist-table__action:hover) {
  background: rgba(61, 143, 136, 0.15);
}
</style>
