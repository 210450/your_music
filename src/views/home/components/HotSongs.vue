<template>
     <section class="block">
    <div class="block__head">
      <div>
        <span class="block__eyebrow">今天值得直接点开的曲目</span>
        <h2>热门歌曲榜单</h2>
      </div>
          <button
            class="block__action"
            type="button"
            @click="openDiscoverPage"
          >
            更多
          </button>
        </div>

        <div class="song-list">
          <article
            v-for="item in props.hotSongs.slice(0, 8)"
            :key="item.id"
            class="song-item song-action-row"
            :class="{
              'song-item--active': currentTrack?.id === item.id,
              'song-item--disabled': item.playable === false,
            }"
            :tabindex="item.playable === false ? -1 : 0"
            role="button"
            :aria-disabled="item.playable === false"
            @click="handleTrackSelect(item)"
            @keydown.enter.prevent="handleTrackSelect(item)"
            @keydown.space.prevent="handleTrackSelect(item)"
          >
            <img
              class="song-item__cover"
              :src="item.coverUrl"
              :alt="item.name"
              loading="lazy"
              decoding="async"
              fetchpriority="low"
            />
            <div class="song-item__body">
              <div class="song-item__name">{{ item.name }}</div>
              <div class="song-item__artists">
                <template v-if="item.artists.length > 0">
                  <template v-for="(artist, artistIndex) in item.artists" :key="resolveArtistKey(artist, artistIndex)">
                    <button
                      class="song-item__artist-link"
                      type="button"
                      :title="artist.name"
                      :aria-label="`打开歌手 ${artist.name}`"
                      @click.stop="openArtist(artist)"
                    >
                      {{ artist.name }}
                    </button>
                    <span
                      v-if="artistIndex < item.artists.length - 1"
                      class="song-item__artist-separator"
                      aria-hidden="true"
                    >
                      /
                    </span>
                  </template>
                </template>
                <span v-else>未知歌手</span>
              </div>
            </div>
            <div class="song-item__duration">{{ formatDurationMs(item.duration) }}</div>
            <div class="song-item__actions">
              <SongRowActions
                :disabled="item.playable === false"
                :is-downloaded="isLocalSong(item.id)"
                :is-downloading="isDownloadingSong(item.id)"
                :is-favorite="isFavoriteSong(item.id)"
                show-comments
                @comments="openSongComments(item)"
                @download="downloadSong(item)"
                @favorite="toggleFavoriteSong(item)"
                @play="handleTrackSelect(item)"
                @play-next="playNextSong(item)"
              />
            </div>
          </article>
        </div>

        <SongCommentsDialog v-model="songCommentsVisible" :song="activeSong" />
      </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import type { SongCommentSeed } from '@/api/comment'
import { type HomeSong } from '@/api/home'
import { storeToRefs } from 'pinia'
import SongCommentsDialog from '@/components/comments/SongCommentsDialog.vue'
import SongRowActions from '@/components/SongRowActions.vue'
import { useMusicLibraryStore } from '@/stores/musicLibrary'
import { usePlayerStore } from '@/stores/player'
import type { ArtistRef } from '@/types/music'
import { buildArtistRoute } from '@/utils/artistRoute'
import { buildPlayerTrack, formatDurationMs } from '@/utils/playerTrack'

const router = useRouter()
const playerStore = usePlayerStore()
const libraryStore = useMusicLibraryStore()
// 取出当前正在播放的歌曲，用来给列表里的对应项做高亮。
const { currentTrack } = storeToRefs(playerStore)

const props = defineProps<{
  hotSongs: HomeSong[]
}>()
const activeSong = ref<SongCommentSeed | null>(null)
const songCommentsVisible = ref(false)

// 点击热门歌曲时的交互规则：
// 1. 不可播放则直接返回
// 2. 如果点的是当前歌曲，则切换播放/暂停
// 3. 否则把热门歌曲列表映射成一个播放队列，并从当前点击项开始播放
function handleTrackSelect(song: HomeSong) {
  if (song.playable === false) {
    return
  }

  if (currentTrack.value?.id === song.id) {
    void playerStore.togglePlay()
    return
  }

  const queue = props.hotSongs.filter((item) => item.playable !== false).map(mapSongToPlayerTrack)
  const startIndex = queue.findIndex((item) => item.id === song.id)

  if (startIndex < 0) {
    return
  }

  void playerStore.playQueue(queue, startIndex)
}

function playNextSong(song: HomeSong) {
  if (song.playable === false) {
    return
  }

  void playerStore.enqueueNextTrack(mapSongToPlayerTrack(song))
}

function downloadSong(song: HomeSong) {
  if (song.playable === false) {
    return
  }

  libraryStore.downloadLocalTrack(mapSongToPlayerTrack(song))
}

function toggleFavoriteSong(song: HomeSong) {
  libraryStore.toggleFavorite(mapSongToPlayerTrack(song))
}

function openSongComments(song: HomeSong) {
  activeSong.value = {
    id: song.id,
    title: song.name,
    artistNames: song.artistNames,
    albumName: song.albumName,
    coverUrl: song.coverUrl,
    duration: song.duration,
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

// 首页热门歌曲的结构和播放器队列结构并不一致，
// 这里通过统一的 buildPlayerTrack 做一次转换，保证后面所有入口都走同一套映射逻辑。
function mapSongToPlayerTrack(song: HomeSong) {
  return {
    ...buildPlayerTrack({
      id: song.id,
      title: song.name,
      artists: song.artists,
      artistNames: song.artistNames,
      albumId: song.albumId,
      albumName: song.albumName,
      coverUrl: song.coverUrl,
      durationMs: song.duration,
    }),
  }
}

function resolveArtistKey(artist: ArtistRef, index: number) {
  return `${artist.id || artist.name}-${index}`
}

function openArtist(artist: ArtistRef) {
  const targetRoute = buildArtistRoute(artist)

  if (!targetRoute) {
    return
  }

  void router.push(targetRoute)
}

function openDiscoverPage() {
  void router.push({
    name: 'home-discover',
    params: { section: 'songs' },
  })
}
</script>

<style lang="scss" scoped>
@use '../home-block.scss' as *;

// 热门歌曲使用两列网格，桌面端能同时展示更多曲目，
// 移动端再降为单列，保持阅读和点击体验。
.song-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  position: relative;
  z-index: 1;
}

// 每首歌做成整块按钮，而不是只让播放图标可点，
// 这样操作路径更短，列表型内容的点击体验也更自然。
.song-item {
  display: grid;
  grid-template-columns: 50px minmax(0, 1fr) 46px 164px;
  align-items: center;
  gap: 10px;
  padding: 10px;
  width: 100%;
  border: 0;
  border: 1px solid rgba(232, 220, 184, 0.055);
  border-radius: var(--app-radius-lg);
  background:
    radial-gradient(circle at 8% 0%, rgba(214, 168, 102, 0.026), transparent 34%),
    linear-gradient(180deg, rgba(10, 38, 32, 0.16), rgba(5, 19, 16, 0.1));
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    transform 180ms ease,
    border-color 180ms ease,
    background 180ms ease,
    box-shadow 180ms ease;
}

.song-item:hover {
  transform: translateY(-2px);
  background:
    radial-gradient(circle at 8% 0%, rgba(214, 168, 102, 0.044), transparent 34%),
    linear-gradient(180deg, rgba(12, 46, 39, 0.22), rgba(5, 19, 16, 0.12));
  box-shadow: 0 10px 22px rgba(0, 10, 7, 0.11);
}

// 当前播放歌曲高亮，形成“列表选择”和“底部播放器”之间的联动。
.song-item--active {
  background:
    linear-gradient(90deg, rgba(214, 168, 102, 0.075), rgba(133, 169, 146, 0.05)),
    rgba(15, 47, 39, 0.2);
  border-color: rgba(214, 168, 102, 0.18);
  box-shadow:
    inset 0 0 0 1px rgba(226, 216, 184, 0.025),
    0 9px 20px rgba(0, 10, 7, 0.12);
}

.song-item--disabled {
  cursor: not-allowed;
  opacity: 0.56;
  transform: none;
  box-shadow: none;
}

.song-item:focus-visible {
  outline: 2px solid rgba(214, 168, 102, 0.72);
  outline-offset: 2px;
}

.song-item__cover {
  width: 50px;
  height: 50px;
  border-radius: var(--app-radius-md);
  border: 1px solid rgba(232, 220, 184, 0.08);
  filter: saturate(0.76) brightness(0.88) contrast(0.94);
  object-fit: cover;
}

.song-item__body {
  min-width: 0;
}

.song-item__name,
.song-item__artists {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.song-item__name {
  color: rgba(248, 241, 220, 0.9);
  font-size: 14px;
  font-weight: 600;
}

.song-item__artists {
  margin-top: 5px;
  color: rgba(180, 192, 174, 0.62);
  font-size: 12px;
}

.song-item__artist-link {
  max-width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
  transition: color 180ms ease;
}

.song-item__artist-link:hover,
.song-item__artist-link:focus-visible {
  outline: none;
  color: rgba(255, 241, 204, 0.9);
}

.song-item__artist-separator {
  color: rgba(213, 198, 156, 0.34);
}

.song-item__duration {
  color: rgba(180, 192, 174, 0.58);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.song-item__actions {
  display: flex;
  justify-content: flex-end;
}

:global(html[data-music-theme='浅色'] .song-item) {
  border-color: rgba(255, 255, 255, 0.60);
  background:
    radial-gradient(circle at 8% 0%, rgba(255, 255, 255, 0.22), transparent 34%),
    linear-gradient(180deg, rgba(252, 254, 253, 0.36), rgba(238, 247, 245, 0.24));
}

:global(html[data-music-theme='浅色'] .song-item:hover),
:global(html[data-music-theme='浅色'] .song-item:focus-visible) {
  transform: translateY(-3px);
  border-color: rgba(95, 153, 148, 0.18);
  background:
    radial-gradient(circle at 8% 0%, rgba(255, 255, 255, 0.30), transparent 34%),
    linear-gradient(180deg, rgba(95, 153, 148, 0.12), rgba(238, 247, 245, 0.34));
  box-shadow: 0 10px 22px rgba(54, 93, 88, 0.09);
}

:global(html[data-music-theme='浅色'] .song-item--active) {
  border-color: rgba(95, 153, 148, 0.24);
  background:
    linear-gradient(90deg, rgba(95, 153, 148, 0.18), rgba(255, 255, 255, 0.18)),
    rgba(229, 243, 240, 0.46);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.48),
    0 10px 22px rgba(54, 93, 88, 0.10);
}

:global(html[data-music-theme='浅色'] .song-item:focus-visible) {
  outline-color: rgba(95, 153, 148, 0.42);
}

:global(html[data-music-theme='浅色'] .song-item__cover) {
  border-color: rgba(255, 255, 255, 0.68);
  filter: saturate(0.76) brightness(1.04) contrast(0.96);
}

:global(html[data-music-theme='浅色'] .song-item__name) {
  color: #263f3d;
}

:global(html[data-music-theme='浅色'] .song-item__artists),
:global(html[data-music-theme='浅色'] .song-item__duration) {
  color: rgba(75, 102, 98, 0.58);
}

:global(html[data-music-theme='浅色'] .song-item__artist-link:hover),
:global(html[data-music-theme='浅色'] .song-item__artist-link:focus-visible) {
  color: #315f5a;
}

:global(html[data-music-theme='浅色'] .song-item__artist-separator) {
  color: rgba(75, 102, 98, 0.32);
}

@media (max-width: 640px) {
  // 小屏幕时收缩为单列，并隐藏时长，优先保留歌名和歌手信息。
  .song-list {
    grid-template-columns: 1fr;
  }

  .song-item {
    grid-template-columns: 52px minmax(0, 1fr);
  }

  .song-item__duration,
  .song-item__actions {
    display: none;
  }
}
</style>
