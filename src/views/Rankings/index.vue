<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { BarChart3, Crown, Play, RefreshCw, TrendingUp } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import type { SongCommentSeed } from '@/api/comment'
import {
  getRankingDetail,
  getRankings,
  type RankingDetail,
  type RankingSummary,
  type RankingTrack,
} from '@/api/ranking'
import SongCommentsDialog from '@/components/comments/SongCommentsDialog.vue'
import SongRowActions from '@/components/SongRowActions.vue'
import { useMusicLibraryStore } from '@/stores/musicLibrary'
import { usePlayerStore } from '@/stores/player'
import type { ArtistRef } from '@/types/music'
import { resolveAlbumRoute } from '@/utils/albumRoute'
import { buildArtistRoute } from '@/utils/artistRoute'
import {
  FRIENDLY_CONTENT_DISCOVER_LABEL,
  FRIENDLY_CONTENT_ERROR_DESCRIPTION,
  FRIENDLY_CONTENT_ERROR_TITLE,
  FRIENDLY_CONTENT_RETRY_LABEL,
  logFriendlyContentError,
} from '@/utils/friendlyError'
import { buildPlayerTrack, formatDurationMs } from '@/utils/playerTrack'

const FALLBACK_COVER_URL = '/jiangnan/jiangnan-cover-bridge.png'
const DETAIL_TRACK_LIMIT = 100

const router = useRouter()
const playerStore = usePlayerStore()
const libraryStore = useMusicLibraryStore()
const { currentTrack, isPlaying } = storeToRefs(playerStore)

const rankings = ref<RankingSummary[]>([])
const rankingDetail = ref<RankingDetail | null>(null)
const activeRankingId = ref('')
const rankingsLoading = ref(true)
const detailLoading = ref(false)
const rankingsError = ref('')
const rankingsErrorDescription = ref('')
const detailError = ref('')
const detailErrorDescription = ref('')
const activeSong = ref<SongCommentSeed | null>(null)
const songCommentsVisible = ref(false)

let detailRequestToken = 0

const activeSummary = computed(() =>
  rankings.value.find((item) => item.id === activeRankingId.value) ?? rankings.value[0] ?? null,
)
const activeRanking = computed<RankingDetail | RankingSummary | null>(() => rankingDetail.value ?? activeSummary.value)
const activeRankingIndex = computed(() => {
  const index = rankings.value.findIndex((item) => item.id === activeRankingId.value)

  return index >= 0 ? index : 0
})
const activeTracks = computed(() => rankingDetail.value?.tracks ?? [])
const activeDescription = computed(() => {
  const description = activeRanking.value?.description?.trim()

  return description || '收录当前平台热度最高的歌曲，适合直接从第一首开始播放。'
})
const hasPlayableTracks = computed(() => activeTracks.value.some((track) => track.playable !== false))
const updatedAtLabel = computed(() => formatDate(activeRanking.value?.updateTime))

function formatDate(value?: number) {
  if (!Number.isFinite(value) || !value) {
    return '最近更新'
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return '最近更新'
  }

  return `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, '0')}/${String(
    date.getDate(),
  ).padStart(2, '0')}`
}

function formatPlayCount(value?: number) {
  if (!Number.isFinite(value) || !value || value <= 0) {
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

function formatRank(index: number) {
  return String(index + 1).padStart(2, '0')
}

const rankingToneClasses = [
  'ranking-tone--mist',
  'ranking-tone--leaf',
  'ranking-tone--ink',
  'ranking-tone--warm',
  'ranking-tone--celadon',
  'ranking-tone--rain',
] as const

function rankingToneClass(index: number) {
  return rankingToneClasses[index % rankingToneClasses.length]
}

function handleCoverError(event: Event) {
  const image = event.target as HTMLImageElement | null

  if (!image || image.dataset.fallbackApplied === 'true') {
    return
  }

  image.dataset.fallbackApplied = 'true'
  image.src = FALLBACK_COVER_URL
}

function toPlayerTrack(song: RankingTrack) {
  return buildPlayerTrack({
    id: song.id,
    title: song.name,
    artists: song.artists,
    artistNames: song.artistNames,
    albumId: song.albumId,
    albumName: song.albumName,
    coverUrl: song.coverUrl || activeRanking.value?.coverUrl || FALLBACK_COVER_URL,
    durationMs: song.duration,
  })
}

function createPlayerQueue() {
  return activeTracks.value.filter((track) => track.playable !== false).map(toPlayerTrack)
}

function selectRanking(id: string) {
  if (!id || id === activeRankingId.value) {
    return
  }

  activeRankingId.value = id
}

function handleTrackSelect(song: RankingTrack) {
  if (song.playable === false) {
    return
  }

  if (currentTrack.value?.id === song.id) {
    void playerStore.togglePlay()
    return
  }

  const queue = createPlayerQueue()
  const startIndex = queue.findIndex((track) => track.id === song.id)

  if (startIndex < 0) {
    return
  }

  void playerStore.playQueue(queue, startIndex)
}

function playAll() {
  const queue = createPlayerQueue()

  if (queue.length === 0) {
    return
  }

  void playerStore.playQueue(queue, 0)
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

function toggleFavoriteSong(song: RankingTrack) {
  libraryStore.toggleFavorite(toPlayerTrack(song))
}

function playNextSong(song: RankingTrack) {
  if (song.playable === false) {
    return
  }

  void playerStore.enqueueNextTrack(toPlayerTrack(song))
}

function downloadSong(song: RankingTrack) {
  if (song.playable === false) {
    return
  }

  libraryStore.downloadLocalTrack(toPlayerTrack(song))
}

function openSongComments(song: RankingTrack) {
  activeSong.value = {
    id: song.id,
    title: song.name,
    artistNames: song.artistNames,
    albumName: song.albumName,
    coverUrl: song.coverUrl || activeRanking.value?.coverUrl || FALLBACK_COVER_URL,
    duration: song.duration,
  }
  songCommentsVisible.value = true
}

function handleOpenArtist(artist: ArtistRef) {
  const targetRoute = buildArtistRoute(artist)

  if (!targetRoute) {
    return
  }

  void router.push(targetRoute)
}

async function handleOpenAlbum(song: Pick<RankingTrack, 'id' | 'albumId' | 'albumName'>) {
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

function goDiscover() {
  void router.push({ name: 'home' })
}

async function loadRankings() {
  rankingsLoading.value = true
  rankingsError.value = ''
  rankingsErrorDescription.value = ''

  try {
    const data = await getRankings()

    rankings.value = data
    activeRankingId.value = data[0]?.id ?? ''
  } catch (error) {
    rankings.value = []
    activeRankingId.value = ''
    logFriendlyContentError('rankings-page', error)
    rankingsError.value = FRIENDLY_CONTENT_ERROR_TITLE
    rankingsErrorDescription.value = FRIENDLY_CONTENT_ERROR_DESCRIPTION
  } finally {
    rankingsLoading.value = false
  }
}

async function loadRankingDetail(id: string) {
  const token = ++detailRequestToken

  rankingDetail.value = null
  detailLoading.value = true
  detailError.value = ''
  detailErrorDescription.value = ''

  try {
    const data = await getRankingDetail(id, DETAIL_TRACK_LIMIT)

    if (token !== detailRequestToken) {
      return
    }

    const summary = rankings.value.find((item) => item.id === id)

    rankingDetail.value = {
      ...summary,
      ...data,
      coverUrl: data.coverUrl || summary?.coverUrl || '',
      description: data.description || summary?.description || '',
      updateFrequency: data.updateFrequency || summary?.updateFrequency || '',
      previewTracks: data.previewTracks.length ? data.previewTracks : summary?.previewTracks ?? [],
    }
  } catch (error) {
    if (token === detailRequestToken) {
      logFriendlyContentError('ranking-detail', error)
      detailError.value = FRIENDLY_CONTENT_ERROR_TITLE
      detailErrorDescription.value = FRIENDLY_CONTENT_ERROR_DESCRIPTION
    }
  } finally {
    if (token === detailRequestToken) {
      detailLoading.value = false
    }
  }
}

watch(activeRankingId, (id) => {
  if (!id) {
    rankingDetail.value = null
    detailError.value = ''
    detailErrorDescription.value = ''
    detailLoading.value = false
    return
  }

  void loadRankingDetail(id)
})

onMounted(() => {
  void loadRankings()
})
</script>

<template>
  <section class="rankings-page">
    <div v-if="rankingsLoading" class="rankings-state">排行榜加载中...</div>
    <div v-else-if="rankingsError" class="rankings-state rankings-state--error">
      <div class="rankings-state__copy">
        <strong>{{ rankingsError }}</strong>
        <span>{{ rankingsErrorDescription }}</span>
      </div>
      <div class="rankings-state__actions">
        <button class="rankings-state__action rankings-state__action--primary" type="button" @click="loadRankings">
          <RefreshCw :size="14" :stroke-width="2" />
          <span>{{ FRIENDLY_CONTENT_RETRY_LABEL }}</span>
        </button>
        <button class="rankings-state__action" type="button" @click="goDiscover">
          <span>{{ FRIENDLY_CONTENT_DISCOVER_LABEL }}</span>
        </button>
      </div>
    </div>
    <div v-else-if="rankings.length === 0" class="rankings-state">暂时没有可用榜单。</div>

    <template v-else>
      <aside class="ranking-nav" aria-label="排行榜列表">
        <header class="ranking-nav__head">
          <div class="ranking-nav__icon">
            <BarChart3 :size="18" :stroke-width="2.2" />
          </div>
          <div>
            <h1>排行榜</h1>
            <p>共 {{ rankings.length }} 个榜单</p>
          </div>
        </header>

        <div class="ranking-nav__list">
          <button
            v-for="(ranking, index) in rankings"
            :key="ranking.id"
            class="ranking-nav__item"
            :class="{ 'ranking-nav__item--active': ranking.id === activeRankingId }"
            type="button"
            @click="selectRanking(ranking.id)"
          >
            <div
              class="ranking-nav__cover"
              :class="rankingToneClass(index)"
              aria-hidden="true"
            >
              <Crown v-if="index === 0" :size="16" :stroke-width="2" />
              <span v-else>{{ formatRank(index) }}</span>
            </div>
            <div class="ranking-nav__copy">
              <div class="ranking-nav__name">
                <Crown v-if="index === 0" class="ranking-nav__crown" :stroke-width="2" />
                <span>{{ ranking.name }}</span>
              </div>
              <div class="ranking-nav__meta">{{ ranking.updateFrequency || '最近更新' }}</div>
              <div v-if="ranking.previewTracks.length" class="ranking-nav__preview">
                {{ ranking.previewTracks.map((track) => track.title).join(' / ') }}
              </div>
            </div>
          </button>
        </div>
      </aside>

      <section class="ranking-main">
        <header class="ranking-hero">
          <div
            class="ranking-hero__cover ranking-hero__cover--motif"
            :class="rankingToneClass(activeRankingIndex)"
            aria-hidden="true"
          >
            <TrendingUp :size="32" :stroke-width="1.8" />
            <span>{{ activeRanking?.name?.slice(0, 2) || '榜单' }}</span>
          </div>

          <div class="ranking-hero__content">
            <div class="ranking-hero__badges">
              <span class="ranking-hero__badge ranking-hero__badge--accent">
                <TrendingUp :size="13" :stroke-width="2.2" />
                <span>{{ activeRanking?.updateFrequency || '榜单' }}</span>
              </span>
              <span class="ranking-hero__badge">{{ updatedAtLabel }}</span>
            </div>

            <h2>{{ activeRanking?.name || '排行榜' }}</h2>
            <p>{{ activeDescription }}</p>

            <div class="ranking-hero__stats">
              <span>{{ activeRanking?.trackCount || activeTracks.length }} 首歌曲</span>
              <span>{{ formatPlayCount(activeRanking?.playCount) }} 次播放</span>
              <span>{{ formatPlayCount(activeRanking?.subscribedCount) }} 收藏</span>
            </div>

            <button class="ranking-hero__play" type="button" :disabled="!hasPlayableTracks" @click="playAll">
              <Play :size="16" :stroke-width="2.3" />
              <span>播放全部</span>
            </button>
          </div>
        </header>

        <section class="ranking-table" aria-label="榜单歌曲">
          <div class="ranking-table__row ranking-table__row--head">
            <div class="ranking-table__cell ranking-table__cell--rank">#</div>
            <div class="ranking-table__cell">歌曲</div>
            <div class="ranking-table__cell ranking-table__cell--artist">歌手</div>
            <div class="ranking-table__cell ranking-table__cell--album">专辑</div>
            <div class="ranking-table__cell ranking-table__cell--time">时长</div>
            <div class="ranking-table__cell ranking-table__cell--actions">操作</div>
          </div>

          <div v-if="detailLoading && activeTracks.length === 0" class="ranking-table__state">
            正在加载榜单歌曲...
          </div>
          <div v-else-if="detailError && activeTracks.length === 0" class="ranking-table__state ranking-table__state--error">
            <strong>{{ detailError }}</strong>
            <span>{{ detailErrorDescription }}</span>
            <button class="ranking-table__reload ranking-table__reload--primary" type="button" @click="loadRankingDetail(activeRankingId)">
              <RefreshCw :size="14" :stroke-width="2" />
              <span>{{ FRIENDLY_CONTENT_RETRY_LABEL }}</span>
            </button>
          </div>
          <div v-else-if="activeTracks.length === 0" class="ranking-table__state">这个榜单暂时没有歌曲。</div>

          <div v-else class="ranking-table__body">
            <article
              v-for="(song, index) in activeTracks"
              :key="song.id"
              class="ranking-table__row ranking-table__row--song song-action-row"
              :class="{
                'ranking-table__row--active': currentTrack?.id === song.id,
                'ranking-table__row--disabled': song.playable === false,
              }"
              :tabindex="song.playable === false ? -1 : 0"
              role="button"
              :aria-disabled="song.playable === false"
              @click="handleTrackSelect(song)"
              @keydown.enter.prevent="handleTrackSelect(song)"
              @keydown.space.prevent="handleTrackSelect(song)"
            >
              <div class="ranking-table__cell ranking-table__cell--rank">
                <span v-if="currentTrack?.id !== song.id" :class="{ 'ranking-table__top-rank': index < 3 }">
                  {{ formatRank(index) }}
                </span>
                <span v-else class="ranking-table__equalizer" :class="{ 'ranking-table__equalizer--paused': !isPlaying }">
                  <span></span>
                  <span></span>
                  <span></span>
                </span>
              </div>

              <div class="ranking-table__cell">
                <div class="ranking-table__song">
                  <img
                    class="ranking-table__cover"
                    :src="song.coverUrl || activeRanking?.coverUrl || FALLBACK_COVER_URL"
                    :alt="song.name"
                    loading="lazy"
                    decoding="async"
                    referrerpolicy="no-referrer"
                    @error="handleCoverError"
                  />
                  <div class="ranking-table__copy">
                    <div class="ranking-table__title">{{ song.name }}</div>
                    <div class="ranking-table__mobile-artists">
                      <template v-if="song.artists.length">
                        <template v-for="(artist, artistIndex) in song.artists" :key="`${artist.id || artist.name}-${artistIndex}`">
                          <button
                            class="ranking-table__artist-link"
                            type="button"
                            :title="artist.id ? `打开歌手 ${artist.name}` : `搜索歌手 ${artist.name}`"
                            @click.stop="handleOpenArtist(artist)"
                          >
                            {{ artist.name }}
                          </button>
                          <span v-if="artistIndex < song.artists.length - 1" class="ranking-table__artist-separator"> / </span>
                        </template>
                      </template>
                      <span v-else>未知歌手</span>
                    </div>
                  </div>
                </div>
              </div>

              <div class="ranking-table__cell ranking-table__cell--artist">
                <template v-if="song.artists.length">
                  <template v-for="(artist, artistIndex) in song.artists" :key="`${artist.id || artist.name}-${artistIndex}`">
                    <button
                      class="ranking-table__artist-link"
                      type="button"
                      :title="artist.id ? `打开歌手 ${artist.name}` : `搜索歌手 ${artist.name}`"
                      @click.stop="handleOpenArtist(artist)"
                    >
                      {{ artist.name }}
                    </button>
                    <span v-if="artistIndex < song.artists.length - 1" class="ranking-table__artist-separator"> / </span>
                  </template>
                </template>
                <span v-else>未知歌手</span>
              </div>

              <div class="ranking-table__cell ranking-table__cell--album">
                <button
                  class="ranking-table__album-link"
                  type="button"
                  :title="song.albumName"
                  :aria-label="`打开专辑 ${song.albumName}`"
                  @click.stop="handleOpenAlbum(song)"
                >
                  {{ song.albumName }}
                </button>
              </div>
              <div class="ranking-table__cell ranking-table__cell--time">{{ formatDurationMs(song.duration) }}</div>
              <div class="ranking-table__cell ranking-table__cell--actions">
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
      </section>
    </template>

    <SongCommentsDialog v-model="songCommentsVisible" :song="activeSong" />
  </section>
</template>

<style scoped lang="scss">
.rankings-page {
  --ranking-rice: rgba(247, 238, 211, 0.96);
  --ranking-rice-soft: rgba(233, 221, 190, 0.72);
  --ranking-muted: rgba(204, 218, 199, 0.54);
  --ranking-gold: #d6b16a;
  --ranking-gold-soft: rgba(214, 177, 106, 0.22);
  --ranking-green: #8fb79b;
  --ranking-glow: rgba(230, 185, 103, 0.18);
  --ranking-glass: rgba(9, 31, 27, 0.72);
  --ranking-glass-deep: rgba(5, 21, 18, 0.84);
  --ranking-border: rgba(229, 213, 171, 0.14);

  width: 100%;
  min-width: 0;
  min-height: 100%;
  display: grid;
  grid-template-columns: 260px minmax(0, 1fr);
  gap: 14px;
  color: var(--ranking-rice);
}

.rankings-state {
  grid-column: 1 / -1;
  min-height: 340px;
  padding: 28px;
  display: grid;
  place-items: center;
  gap: 14px;
  border: 1px solid var(--ranking-border);
  border-radius: 18px;
  background:
    radial-gradient(circle at 20% 20%, rgba(214, 177, 106, 0.13), transparent 25%),
    linear-gradient(180deg, rgba(239, 229, 193, 0.07), rgba(239, 229, 193, 0.02)),
    var(--ranking-glass);
  color: var(--ranking-rice-soft);
  text-align: center;
  box-shadow: 0 22px 54px rgba(2, 12, 10, 0.28);
  backdrop-filter: blur(18px);
}

.rankings-state--error {
  color: #ffd0d8;
}

.rankings-state__copy {
  display: grid;
  gap: 6px;
}

.rankings-state__copy strong,
.ranking-table__state strong {
  font-size: 15px;
  line-height: 1.35;
}

.rankings-state__copy span,
.ranking-table__state span {
  font-size: 13px;
  line-height: 1.6;
}

.rankings-state__actions {
  display: inline-flex;
  justify-content: center;
  gap: 10px;
  flex-wrap: wrap;
}

.rankings-state__action,
.ranking-table__reload {
  min-height: 34px;
  padding: 0 14px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 1px solid rgba(230, 214, 174, 0.16);
  border-radius: 999px;
  background: rgba(230, 214, 174, 0.08);
  color: var(--ranking-rice);
  cursor: pointer;
}

.rankings-state__action--primary,
.ranking-table__reload--primary {
  border-color: rgba(249, 224, 159, 0.2);
  background:
    linear-gradient(90deg, rgba(232, 194, 111, 0.95), rgba(155, 175, 117, 0.92)),
    rgba(26, 67, 52, 0.78);
  color: #10221c;
}

.ranking-nav,
.ranking-main {
  min-width: 0;
}

.ranking-nav {
  position: sticky;
  top: 0;
  align-self: start;
  max-height: calc(100dvh - var(--layout-player-height, 78px) - 72px);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--ranking-border);
  border-radius: 0;
  background:
    linear-gradient(180deg, rgba(239, 229, 193, 0.08), rgba(239, 229, 193, 0.025)),
    radial-gradient(circle at 18% 18%, var(--ranking-glow), transparent 24%),
    url('/jiangnan/jiangnan-banner-3.png') 40% 75% / cover no-repeat,
    var(--ranking-glass-deep);
  background-blend-mode: normal, normal, soft-light, normal;
  box-shadow: 0 18px 44px rgba(2, 14, 11, 0.28);
  backdrop-filter: blur(18px) saturate(1.05);
}

.ranking-nav::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(180deg, rgba(7, 24, 21, 0.34), rgba(5, 20, 18, 0.82)),
    radial-gradient(circle at 88% 82%, rgba(222, 171, 91, 0.16), transparent 22%);
}

.ranking-nav > * {
  position: relative;
  z-index: 1;
}

.ranking-nav__head {
  min-height: 60px;
  padding: 14px 12px;
  display: flex;
  align-items: center;
  gap: 12px;
  border-bottom: 1px solid rgba(229, 213, 171, 0.12);
}

.ranking-nav__icon {
  width: 34px;
  height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  border: 1px solid rgba(214, 177, 106, 0.24);
  background:
    radial-gradient(circle at 45% 30%, rgba(239, 213, 144, 0.22), transparent 48%),
    rgba(13, 49, 40, 0.76);
  color: #d8c27e;
  box-shadow: 0 10px 22px rgba(1, 10, 8, 0.26);
}

.ranking-nav__head h1 {
  margin: 0;
  font-size: 18px;
  line-height: 1.2;
}

.ranking-nav__head p {
  margin: 4px 0 0;
  color: var(--ranking-muted);
  font-size: 12px;
}

.ranking-nav__list {
  min-height: 0;
  overflow: auto;
  padding: 8px;
}

.ranking-nav__list::-webkit-scrollbar,
.ranking-table__body::-webkit-scrollbar {
  width: 10px;
}

.ranking-nav__list::-webkit-scrollbar-thumb,
.ranking-table__body::-webkit-scrollbar-thumb {
  border: 2px solid transparent;
  border-radius: 999px;
  background: rgba(214, 177, 106, 0.34);
  background-clip: padding-box;
}

.ranking-nav__item {
  width: 100%;
  min-height: 58px;
  padding: 6px;
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr);
  align-items: center;
  gap: 9px;
  border: 1px solid transparent;
  border-radius: 12px;
  background: rgba(239, 229, 193, 0.025);
  color: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    background 180ms ease,
    transform 180ms ease;
}

.ranking-nav__item:hover,
.ranking-nav__item:focus-visible,
.ranking-nav__item--active {
  outline: none;
  border-color: rgba(214, 177, 106, 0.22);
  background:
    linear-gradient(90deg, rgba(214, 177, 106, 0.16), rgba(239, 229, 193, 0.045)),
    rgba(22, 55, 44, 0.42);
}

.ranking-nav__item:hover {
  transform: translateY(-1px);
}

.ranking-nav__item--active {
  box-shadow:
    inset 0 0 0 1px rgba(239, 216, 156, 0.12),
    0 10px 24px rgba(2, 13, 10, 0.22);
}

.ranking-nav__cover {
  position: relative;
  width: 42px;
  height: 42px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: 10px;
  isolation: isolate;
  background:
    radial-gradient(circle at 28% 18%, rgba(255, 255, 255, 0.26), transparent 34%),
    linear-gradient(135deg, var(--ranking-tone-start, #314c5d), var(--ranking-tone-end, #183b36));
  color: rgba(248, 245, 231, 0.90);
  font-size: 12px;
  font-weight: 800;
  box-shadow: 0 8px 18px rgba(1, 10, 8, 0.28);
}

.ranking-nav__cover::before,
.ranking-hero__cover::before {
  content: '';
  position: absolute;
  inset: -30%;
  z-index: -1;
  background:
    radial-gradient(ellipse at 22% 72%, rgba(255, 255, 255, 0.22), transparent 24%),
    repeating-linear-gradient(135deg, rgba(255, 255, 255, 0.12) 0 1px, transparent 1px 13px);
  opacity: 0.38;
  transform: rotate(-8deg);
}

.ranking-nav__cover::after,
.ranking-hero__cover::after {
  content: '';
  position: absolute;
  inset: 4px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: inherit;
  pointer-events: none;
}

.ranking-nav__cover svg,
.ranking-nav__cover span,
.ranking-hero__cover svg,
.ranking-hero__cover span {
  position: relative;
  z-index: 1;
}

.ranking-tone--mist {
  --ranking-tone-start: #a0abc2;
  --ranking-tone-end: #7784a4;
}

.ranking-tone--leaf {
  --ranking-tone-start: #9bc8b3;
  --ranking-tone-end: #6fa88d;
}

.ranking-tone--ink {
  --ranking-tone-start: #9fc3c9;
  --ranking-tone-end: #6895a0;
}

.ranking-tone--warm {
  --ranking-tone-start: #cfaaa0;
  --ranking-tone-end: #b87c72;
}

.ranking-tone--celadon {
  --ranking-tone-start: #91bbb5;
  --ranking-tone-end: #5f9994;
}

.ranking-tone--rain {
  --ranking-tone-start: #a7c8a0;
  --ranking-tone-end: #79aa75;
}

.ranking-nav__copy {
  min-width: 0;
}

.ranking-nav__name {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--ranking-rice);
  font-size: 12px;
  font-weight: 700;
}

.ranking-nav__name span,
.ranking-nav__meta,
.ranking-nav__preview {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ranking-nav__crown {
  width: 13px;
  height: 13px;
  flex: none;
  color: var(--ranking-gold);
}

.ranking-nav__meta {
  margin-top: 3px;
  color: var(--ranking-rice-soft);
  font-size: 11px;
}

.ranking-nav__preview {
  margin-top: 3px;
  color: var(--ranking-muted);
  font-size: 11px;
}

.ranking-main {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-bottom: 12px;
}

.ranking-hero {
  position: relative;
  display: grid;
  grid-template-columns: 128px minmax(0, 1fr);
  gap: 16px;
  overflow: hidden;
  padding: 16px;
  border: 1px solid var(--ranking-border);
  background:
    linear-gradient(90deg, rgba(6, 25, 22, 0.9), rgba(9, 34, 29, 0.72) 48%, rgba(5, 19, 18, 0.74)),
    radial-gradient(circle at 78% 18%, rgba(214, 177, 106, 0.18), transparent 24%),
    url('/jiangnan/jiangnan-banner-1.png') center 58% / cover no-repeat,
    var(--ranking-glass-deep);
  background-blend-mode: normal, screen, soft-light, normal;
  box-shadow: 0 22px 52px rgba(2, 13, 10, 0.3);
  backdrop-filter: blur(18px);
}

.ranking-hero::before,
.ranking-hero::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.ranking-hero::before {
  background:
    linear-gradient(90deg, rgba(4, 17, 15, 0.48), rgba(4, 17, 15, 0.12) 55%, rgba(4, 17, 15, 0.54)),
    radial-gradient(circle at 12% 82%, rgba(221, 166, 79, 0.16), transparent 18%);
}

.ranking-hero::after {
  opacity: 0.2;
  background:
    linear-gradient(110deg, transparent 0 66%, rgba(233, 221, 190, 0.08) 66% 67%, transparent 67%),
    repeating-linear-gradient(90deg, transparent 0 88px, rgba(239, 229, 193, 0.045) 89px, transparent 90px);
  mix-blend-mode: screen;
}

.ranking-hero > * {
  position: relative;
  z-index: 1;
}

.ranking-hero__cover {
  position: relative;
  width: 128px;
  aspect-ratio: 1;
  flex: none;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  overflow: hidden;
  border-radius: 18px;
  border: 1px solid rgba(239, 229, 193, 0.18);
  isolation: isolate;
  background:
    radial-gradient(circle at 28% 18%, rgba(255, 255, 255, 0.30), transparent 34%),
    linear-gradient(135deg, var(--ranking-tone-start, #314c5d), var(--ranking-tone-end, #183b36));
  color: rgba(248, 245, 231, 0.94);
  box-shadow:
    0 18px 36px rgba(1, 10, 8, 0.38),
    0 0 0 8px rgba(239, 229, 193, 0.035);
}

.ranking-hero__cover span {
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.ranking-hero__content {
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.ranking-hero__badges {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.ranking-hero__badge {
  min-height: 22px;
  padding: 0 9px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border-radius: 999px;
  border: 1px solid rgba(229, 213, 171, 0.16);
  background: rgba(239, 229, 193, 0.075);
  color: var(--ranking-rice-soft);
  font-size: 11px;
}

.ranking-hero__badge--accent {
  background: rgba(102, 139, 103, 0.24);
  color: #dbe7c2;
}

.ranking-hero h2 {
  margin: 10px 0 6px;
  color: var(--ranking-rice);
  font-size: 28px;
  line-height: 1.16;
}

.ranking-hero p {
  max-width: 820px;
  margin: 0;
  color: var(--ranking-rice-soft);
  font-size: 12px;
  line-height: 1.6;
}

.ranking-hero__stats {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 10px 18px;
  color: rgba(220, 230, 203, 0.78);
  font-size: 12px;
}

.ranking-hero__play {
  width: fit-content;
  height: 34px;
  margin-top: 12px;
  padding: 0 14px;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  border: 1px solid rgba(249, 224, 159, 0.2);
  border-radius: 999px;
  background:
    linear-gradient(90deg, rgba(232, 194, 111, 0.95), rgba(155, 175, 117, 0.92)),
    rgba(26, 67, 52, 0.78);
  color: #10221c;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 12px 26px rgba(2, 14, 11, 0.28);
  transition:
    opacity 180ms ease,
    transform 180ms ease;
}

.ranking-hero__play:disabled {
  cursor: not-allowed;
  opacity: 0.48;
}

.ranking-hero__play:not(:disabled):hover {
  transform: translateY(-1px);
}

.ranking-table {
  overflow: hidden;
  border: 1px solid var(--ranking-border);
  background:
    linear-gradient(135deg, rgba(239, 229, 193, 0.052), rgba(239, 229, 193, 0.018)),
    radial-gradient(circle at 22% 56%, rgba(214, 177, 106, 0.09), transparent 22%),
    radial-gradient(circle at 54% 18%, rgba(114, 143, 101, 0.12), transparent 20%),
    rgba(5, 21, 18, 0.83);
  box-shadow: 0 20px 54px rgba(2, 12, 10, 0.26);
  backdrop-filter: blur(18px);
}

.ranking-table__row {
  display: grid;
  grid-template-columns: 40px minmax(0, 1.6fr) minmax(0, 0.85fr) minmax(0, 0.85fr) 62px 164px;
  align-items: center;
  gap: 12px;
  min-height: 50px;
  padding: 0 14px;
}

.ranking-table__row--head {
  min-height: 40px;
  color: rgba(223, 212, 180, 0.56);
  font-size: 11px;
  background: rgba(4, 16, 14, 0.84);
  border-bottom: 1px solid rgba(229, 213, 171, 0.1);
}

.ranking-table__row--head .ranking-table__cell--time,
.ranking-table__row--head .ranking-table__cell--actions {
  justify-self: end;
  text-align: right;
}

.ranking-table__body {
  max-height: 820px;
  overflow: auto;
}

.ranking-table__row--song {
  border-bottom: 1px solid rgba(229, 213, 171, 0.06);
  cursor: pointer;
  transition: background 180ms ease;
}

.ranking-table__row--song:last-child {
  border-bottom: 0;
}

.ranking-table__row--song:hover,
.ranking-table__row--song:focus-visible {
  outline: none;
  background:
    linear-gradient(90deg, rgba(214, 177, 106, 0.1), rgba(239, 229, 193, 0.032)),
    rgba(20, 58, 47, 0.34);
}

.ranking-table__row--active {
  background:
    linear-gradient(90deg, rgba(214, 177, 106, 0.16), rgba(143, 183, 155, 0.08)),
    rgba(19, 55, 44, 0.38);
}

.ranking-table__row--disabled {
  cursor: not-allowed;
  opacity: 0.46;
}

.ranking-table__cell {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ranking-table__cell--rank,
.ranking-table__cell--time {
  color: var(--ranking-muted);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.ranking-table__cell--time,
.ranking-table__cell--actions {
  justify-self: end;
}

.ranking-table__top-rank {
  color: #cfc17f;
  font-weight: 800;
}

.ranking-table__song {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 12px;
}

.ranking-table__cover {
  width: 34px;
  height: 34px;
  flex: none;
  border-radius: 10px;
  object-fit: cover;
  background: rgba(239, 229, 193, 0.08);
  box-shadow: 0 8px 18px rgba(1, 10, 8, 0.22);
}

.ranking-table__copy {
  min-width: 0;
}

.ranking-table__title,
.ranking-table__mobile-artists {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ranking-table__title {
  color: var(--ranking-rice);
  font-size: 13px;
  font-weight: 700;
}

.ranking-table__mobile-artists {
  display: none;
  margin-top: 5px;
  color: var(--ranking-muted);
  font-size: 12px;
}

.ranking-table__cell--artist,
.ranking-table__cell--album {
  color: var(--ranking-muted);
  font-size: 11px;
}

.ranking-table__artist-link {
  max-width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
  transition: color 180ms ease;
}

.ranking-table__artist-link:hover,
.ranking-table__artist-link:focus-visible {
  color: rgba(247, 238, 211, 0.96);
  outline: none;
}

.ranking-table__album-link {
  max-width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
  transition: color 180ms ease;
}

.ranking-table__album-link:hover,
.ranking-table__album-link:focus-visible {
  color: rgba(247, 238, 211, 0.96);
  outline: none;
}

.ranking-table__artist-separator {
  color: rgba(204, 218, 199, 0.32);
}

.ranking-table__action {
  width: 30px;
  height: 30px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(229, 213, 171, 0.1);
  border-radius: 10px;
  background: rgba(239, 229, 193, 0.05);
  color: var(--ranking-rice-soft);
  cursor: pointer;
}

.ranking-table__action:hover {
  background: rgba(239, 229, 193, 0.1);
}

.ranking-table__action--favorite {
  color: #e0b36c;
}

.ranking-table__state {
  min-height: 220px;
  padding: 24px;
  display: grid;
  place-items: center;
  gap: 12px;
  color: var(--ranking-muted);
  text-align: center;
}

.ranking-table__state--error {
  color: #ffd0d8;
}

.ranking-table__equalizer {
  display: inline-flex;
  align-items: end;
  gap: 2px;
  height: 14px;
  color: #d6b16a;
}

.ranking-table__equalizer span {
  width: 3px;
  border-radius: 999px;
  background: currentColor;
  animation: equalizer 0.9s ease-in-out infinite alternate;
}

.ranking-table__equalizer span:nth-child(1) {
  height: 7px;
}

.ranking-table__equalizer span:nth-child(2) {
  height: 13px;
  animation-delay: 0.18s;
}

.ranking-table__equalizer span:nth-child(3) {
  height: 9px;
  animation-delay: 0.34s;
}

.ranking-table__equalizer--paused span {
  height: 10px;
  animation: none;
}

:global(html[data-music-theme='浅色'] .rankings-page){
  --ranking-rice: #263f3d;
  --ranking-rice-soft: rgba(38, 63, 61, 0.70);
  --ranking-muted: rgba(75, 102, 98, 0.56);
  --ranking-gold: #b7924d;
  --ranking-gold-soft: rgba(183, 146, 77, 0.16);
  --ranking-green: #5f9994;
  --ranking-glow: rgba(95, 153, 148, 0.12);
  --ranking-glass: rgba(252, 254, 253, 0.52);
  --ranking-glass-deep: rgba(232, 244, 241, 0.42);
  --ranking-border: rgba(255, 255, 255, 0.58);
  color: #263f3d;
}

:global(html[data-music-theme='浅色'] .rankings-state){
  border-color: rgba(255, 255, 255, 0.60);
  background:
    radial-gradient(circle at 20% 18%, rgba(255, 255, 255, 0.46), transparent 28%),
    radial-gradient(circle at 78% 82%, rgba(95, 153, 148, 0.12), transparent 30%),
    linear-gradient(180deg, rgba(252, 254, 253, 0.56), rgba(232, 244, 241, 0.34));
  color: rgba(38, 63, 61, 0.72);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.66),
    0 18px 44px rgba(52, 86, 81, 0.10);
}

:global(html[data-music-theme='浅色'] .rankings-state--error),
:global(html[data-music-theme='浅色'] .ranking-table__state--error){
  color: #a85f59;
}

:global(html[data-music-theme='浅色'] .rankings-state__copy strong),
:global(html[data-music-theme='浅色'] .ranking-table__state strong){
  color: #263f3d;
}

:global(html[data-music-theme='浅色'] .rankings-state__action),
:global(html[data-music-theme='浅色'] .ranking-table__reload){
  border-color: rgba(95, 153, 148, 0.16);
  background: rgba(252, 254, 253, 0.58);
  color: rgba(38, 63, 61, 0.76);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.66);
}

:global(html[data-music-theme='浅色'] .rankings-state__action--primary),
:global(html[data-music-theme='浅色'] .ranking-table__reload--primary),
:global(html[data-music-theme='浅色'] .ranking-hero__play){
  border-color: rgba(95, 153, 148, 0.24);
  background: linear-gradient(135deg, rgba(95, 153, 148, 0.94), rgba(145, 187, 181, 0.84));
  color: #f7fbfa;
  box-shadow: 0 10px 22px rgba(95, 153, 148, 0.18);
}

:global(html[data-music-theme='浅色'] .ranking-nav),
:global(html[data-music-theme='浅色'] .ranking-main){
  color: #263f3d;
}

:global(html[data-music-theme='浅色'] .ranking-nav){
  border-color: rgba(255, 255, 255, 0.62);
  background:
    radial-gradient(circle at 18% 12%, rgba(255, 255, 255, 0.46), transparent 28%),
    radial-gradient(circle at 86% 88%, rgba(95, 153, 148, 0.14), transparent 32%),
    linear-gradient(180deg, rgba(252, 254, 253, 0.56), rgba(232, 244, 241, 0.36)),
    url('/jiangnan/jiangnan-banner-3.png') 42% 74% / cover no-repeat;
  background-blend-mode: normal, normal, normal, soft-light;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.66),
    0 16px 38px rgba(52, 86, 81, 0.11);
  backdrop-filter: blur(16px) saturate(0.92);
}

:global(html[data-music-theme='浅色'] .ranking-nav::before){
  background:
    linear-gradient(180deg, rgba(252, 254, 253, 0.42), rgba(232, 244, 241, 0.56)),
    radial-gradient(circle at 88% 82%, rgba(95, 153, 148, 0.12), transparent 24%);
}

:global(html[data-music-theme='浅色'] .ranking-nav__head){
  border-bottom-color: rgba(95, 153, 148, 0.12);
}

:global(html[data-music-theme='浅色'] .ranking-nav__icon){
  border-color: rgba(95, 153, 148, 0.18);
  background:
    radial-gradient(circle at 45% 30%, rgba(255, 255, 255, 0.50), transparent 48%),
    rgba(225, 241, 238, 0.62);
  color: #467f7a;
  box-shadow: 0 8px 18px rgba(52, 86, 81, 0.10);
}

:global(html[data-music-theme='浅色'] .ranking-nav__head h1),
:global(html[data-music-theme='浅色'] .ranking-nav__name),
:global(html[data-music-theme='浅色'] .ranking-hero h2),
:global(html[data-music-theme='浅色'] .ranking-table__title){
  color: #263f3d;
}

:global(html[data-music-theme='浅色'] .ranking-nav__head p),
:global(html[data-music-theme='浅色'] .ranking-nav__meta),
:global(html[data-music-theme='浅色'] .ranking-nav__preview),
:global(html[data-music-theme='浅色'] .ranking-hero p),
:global(html[data-music-theme='浅色'] .ranking-hero__stats),
:global(html[data-music-theme='浅色'] .ranking-table__cell--artist),
:global(html[data-music-theme='浅色'] .ranking-table__cell--album),
:global(html[data-music-theme='浅色'] .ranking-table__cell--rank),
:global(html[data-music-theme='浅色'] .ranking-table__cell--time),
:global(html[data-music-theme='浅色'] .ranking-table__mobile-artists){
  color: rgba(75, 102, 98, 0.58);
}

:global(html[data-music-theme='浅色'] .ranking-nav__crown),
:global(html[data-music-theme='浅色'] .ranking-table__top-rank){
  color: #b7924d;
}

:global(html[data-music-theme='浅色'] .ranking-nav__item){
  background: transparent;
}

:global(html[data-music-theme='浅色'] .ranking-nav__item:hover),
:global(html[data-music-theme='浅色'] .ranking-nav__item:focus-visible),
:global(html[data-music-theme='浅色'] .ranking-nav__item--active){
  border-color: rgba(95, 153, 148, 0.16);
  background:
    linear-gradient(90deg, rgba(95, 153, 148, 0.14), rgba(255, 255, 255, 0.28)),
    rgba(232, 244, 241, 0.42);
}

:global(html[data-music-theme='浅色'] .ranking-nav__item--active){
  box-shadow:
    inset 3px 0 0 rgba(95, 153, 148, 0.56),
    0 8px 18px rgba(52, 86, 81, 0.08);
}

:global(html[data-music-theme='浅色'] .ranking-nav__cover),
:global(html[data-music-theme='浅色'] .ranking-hero__cover){
  border-color: rgba(255, 255, 255, 0.66);
  background:
    radial-gradient(circle at 28% 18%, rgba(255, 255, 255, 0.42), transparent 34%),
    linear-gradient(135deg, var(--ranking-tone-start), var(--ranking-tone-end));
  color: rgba(255, 255, 255, 0.94);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.46),
    0 10px 24px rgba(52, 86, 81, 0.12);
}

:global(html[data-music-theme='浅色'] .ranking-table__cover){
  border-color: rgba(255, 255, 255, 0.60);
  background: rgba(252, 254, 253, 0.62);
  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.52),
    0 10px 24px rgba(52, 86, 81, 0.12);
}

:global(html[data-music-theme='浅色'] .ranking-hero){
  border-color: rgba(255, 255, 255, 0.60);
  background:
    linear-gradient(90deg, rgba(252, 254, 253, 0.62), rgba(232, 244, 241, 0.46)),
    radial-gradient(circle at 78% 18%, rgba(95, 153, 148, 0.14), transparent 26%),
    url('/jiangnan/jiangnan-banner-1.png') center 58% / cover no-repeat;
  background-blend-mode: normal, normal, soft-light;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.66),
    0 18px 44px rgba(52, 86, 81, 0.12);
}

:global(html[data-music-theme='浅色'] .ranking-hero::before){
  background:
    linear-gradient(90deg, rgba(252, 254, 253, 0.70), rgba(252, 254, 253, 0.30) 58%, rgba(232, 244, 241, 0.56)),
    radial-gradient(circle at 12% 82%, rgba(183, 146, 77, 0.10), transparent 18%);
}

:global(html[data-music-theme='浅色'] .ranking-hero::after){
  opacity: 0.16;
}

:global(html[data-music-theme='浅色'] .ranking-hero__badge){
  border-color: rgba(95, 153, 148, 0.14);
  background: rgba(252, 254, 253, 0.52);
  color: rgba(38, 63, 61, 0.70);
}

:global(html[data-music-theme='浅色'] .ranking-hero__badge--accent){
  background: rgba(95, 153, 148, 0.14);
  color: #2f6f6a;
}

:global(html[data-music-theme='浅色'] .ranking-table){
  border-color: rgba(255, 255, 255, 0.58);
  background:
    radial-gradient(circle at 94% 0%, rgba(255, 255, 255, 0.36), transparent 24%),
    radial-gradient(circle at 16% 100%, rgba(95, 153, 148, 0.10), transparent 30%),
    linear-gradient(180deg, rgba(252, 254, 253, 0.50), rgba(232, 244, 241, 0.32));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.62),
    0 16px 38px rgba(52, 86, 81, 0.10);
}

:global(html[data-music-theme='浅色'] .ranking-table__row--head){
  color: rgba(75, 102, 98, 0.54);
  background:
    linear-gradient(180deg, rgba(252, 254, 253, 0.78), rgba(232, 244, 241, 0.50));
  border-bottom-color: rgba(95, 153, 148, 0.12);
}

:global(html[data-music-theme='浅色'] .ranking-table__row--song){
  border-bottom-color: rgba(95, 153, 148, 0.09);
}

:global(html[data-music-theme='浅色'] .ranking-table__row--song:hover),
:global(html[data-music-theme='浅色'] .ranking-table__row--song:focus-visible){
  background: rgba(95, 153, 148, 0.10);
}

:global(html[data-music-theme='浅色'] .ranking-table__row--active){
  background:
    linear-gradient(90deg, rgba(95, 153, 148, 0.16), rgba(255, 255, 255, 0.28)),
    rgba(232, 244, 241, 0.42);
  box-shadow: inset 3px 0 0 rgba(95, 153, 148, 0.56);
}

:global(html[data-music-theme='浅色'] .ranking-table__artist-link:hover),
:global(html[data-music-theme='浅色'] .ranking-table__artist-link:focus-visible),
:global(html[data-music-theme='浅色'] .ranking-table__album-link:hover),
:global(html[data-music-theme='浅色'] .ranking-table__album-link:focus-visible){
  color: #2f6f6a;
}

:global(html[data-music-theme='浅色'] .ranking-table__artist-separator){
  color: rgba(75, 102, 98, 0.30);
}

:global(html[data-music-theme='浅色'] .ranking-table__action){
  border-color: rgba(95, 153, 148, 0.12);
  background: rgba(252, 254, 253, 0.52);
  color: rgba(38, 63, 61, 0.66);
}

:global(html[data-music-theme='浅色'] .ranking-table__action:hover){
  background: rgba(95, 153, 148, 0.12);
  color: #2f6f6a;
}

:global(html[data-music-theme='浅色'] .ranking-table__action--favorite){
  color: #a85f59;
}

:global(html[data-music-theme='浅色'] .ranking-table__state){
  color: rgba(75, 102, 98, 0.62);
}

:global(html[data-music-theme='浅色'] .ranking-table__equalizer){
  color: #5f9994;
}

:global(html[data-music-theme='浅色'] .ranking-nav__list::-webkit-scrollbar-thumb),
:global(html[data-music-theme='浅色'] .ranking-table__body::-webkit-scrollbar-thumb){
  background: rgba(95, 153, 148, 0.24);
  background-clip: padding-box;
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
  /* 761–1160px 区间侧栏仍在,双列布局会把表格压到不足行宽,
     操作列被 overflow:hidden 裁掉;改为榜单导航置顶的单列布局。 */
  .rankings-page {
    grid-template-columns: 1fr;
  }

  .ranking-nav {
    position: static;
    max-height: none;
  }

  .ranking-nav__list {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    overflow: visible;
  }

  .ranking-table__row {
    grid-template-columns: 38px minmax(0, 1.5fr) minmax(0, 0.9fr) 62px 160px;
  }

  .ranking-table__cell--album {
    display: none;
  }
}

@media (max-width: 900px) {
  .ranking-hero {
    grid-template-columns: 116px minmax(0, 1fr);
  }

  .ranking-hero__cover {
    width: 116px;
  }

  .ranking-hero h2 {
    font-size: 24px;
  }

  .ranking-table__row {
    grid-template-columns: 34px minmax(0, 1fr) 60px 128px;
  }

  .ranking-table__cell--artist {
    display: none;
  }

  .ranking-table__mobile-artists {
    display: block;
  }
}

@media (max-width: 640px) {
  .ranking-nav__list {
    grid-template-columns: 1fr;
  }

  .ranking-hero {
    grid-template-columns: 1fr;
    padding: 18px;
  }

  .ranking-hero__cover {
    width: min(140px, 100%);
  }

  .ranking-table__row {
    grid-template-columns: 30px minmax(0, 1fr) 128px;
    gap: 12px;
    padding: 0 12px;
  }

  .ranking-table__cell--time {
    display: none;
  }

  .ranking-table__row--head .ranking-table__cell--actions {
    justify-self: end;
  }
}
</style>
