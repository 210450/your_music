<script setup lang="ts">
import { computed } from 'vue'
import { Download, Heart, ListPlus, MessageSquareMore, MoreVertical, Play } from 'lucide-vue-next'
import type { RecentPlayerTrack } from '@/stores/player'
import type { ArtistRef } from '@/types/music'
import {
  formatIndex,
  formatPlayCount,
} from '../utils'

const props = defineProps<{
  index: number
  isCurrent: boolean
  track: RecentPlayerTrack
}>()

const emit = defineEmits<{
  (event: 'download-track', track: RecentPlayerTrack): void
  (event: 'open-album', track: RecentPlayerTrack): void
  (event: 'open-artist', artist: ArtistRef): void
  (event: 'play-next', track: RecentPlayerTrack): void
  (event: 'show-comments', track: RecentPlayerTrack): void
  (event: 'remove-track', trackId: string): void
  (event: 'resume-track', track: RecentPlayerTrack): void
  (event: 'toggle-favorite', trackId: string): void
}>()

const favoriteTitle = computed(() => (props.track.isFavorite ? '取消喜欢' : '加入喜欢'))
const isDownloaded = computed(() => Boolean((props.track as RecentPlayerTrack & { isDownloaded?: boolean }).isDownloaded))
const isDownloading = computed(() => Boolean((props.track as RecentPlayerTrack & { isDownloading?: boolean }).isDownloading))
const trackArtists = computed<ArtistRef[]>(() => {
  const artists = props.track.artists
    ?.map((artist) => ({
      id: String(artist.id ?? '').trim(),
      name: String(artist.name ?? '').trim(),
    }))
    .filter((artist) => artist.name)

  if (artists?.length) {
    return artists
  }

  return String(props.track.artist ?? '')
    .split(/\s*(?:\/|、|,|，)\s*/)
    .map((name) => name.trim())
    .filter(Boolean)
    .map((name) => ({
      id: '',
      name,
    }))
})
const artistTitle = computed(() => trackArtists.value.map((artist) => artist.name).join(' / ') || '未知歌手')
</script>

<template>
  <article class="history-row song-action-row" :class="{ 'history-row--active': isCurrent }">
    <div class="history-row__index">
      <span v-if="!isCurrent">{{ formatIndex(index) }}</span>
      <span v-else class="history-row__equalizer" aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
      </span>
    </div>

    <button class="history-row__song" type="button" @click="emit('resume-track', track)">
      <img
        v-if="track.coverUrl"
        class="history-row__cover"
        :src="track.coverUrl"
        :alt="track.title"
        referrerpolicy="no-referrer"
      />
      <div v-else class="history-row__cover history-row__cover--placeholder" aria-hidden="true"></div>

      <div class="history-row__copy">
        <div class="history-row__titleline">
          <span class="history-row__title">{{ track.title }}</span>
          <span v-if="isCurrent" class="history-row__playing-dot" aria-hidden="true"></span>
        </div>
      </div>
    </button>

    <div class="history-row__artist" :title="artistTitle">
      <template v-if="trackArtists.length">
        <template v-for="(artist, artistIndex) in trackArtists" :key="`${artist.id || artist.name}-${artistIndex}`">
          <button
            class="history-row__artist-link"
            type="button"
            :title="artist.id ? `打开歌手 ${artist.name}` : `搜索歌手 ${artist.name}`"
            @click.stop="emit('open-artist', artist)"
          >
            {{ artist.name }}
          </button>
          <span v-if="artistIndex < trackArtists.length - 1" class="history-row__artist-separator"> / </span>
        </template>
      </template>
      <span v-else>未知歌手</span>
    </div>
    <div class="history-row__album" :title="track.album || '单曲收藏'">
      <button
        class="history-row__album-link"
        type="button"
        :title="track.album || '单曲收藏'"
        @click.stop="emit('open-album', track)"
      >
        {{ track.album || '单曲收藏' }}
      </button>
    </div>

    <div class="history-row__duration" :title="formatPlayCount(track.playCount)">{{ track.duration }}</div>

    <div class="history-row__actions song-actions">
      <button
        class="history-row__icon song-action song-action--on-hover"
        type="button"
        title="播放"
        aria-label="播放"
        @click.stop="emit('resume-track', track)"
      >
        <Play :stroke-width="2.1" />
      </button>

      <button
        class="history-row__icon song-action song-action--on-hover"
        type="button"
        title="下一首播放"
        aria-label="下一首播放"
        @click.stop="emit('play-next', track)"
      >
        <ListPlus :stroke-width="2" />
      </button>

      <button
        class="history-row__icon song-action song-action--on-hover"
        :class="{ 'song-action--downloaded': isDownloaded || isDownloading }"
        type="button"
        :title="isDownloaded ? '已在本地音乐' : isDownloading ? '下载中...' : '下载到本地音乐'"
        :aria-label="isDownloaded ? '已在本地音乐' : isDownloading ? '下载中...' : '下载到本地音乐'"
        :disabled="isDownloading"
        @click.stop="emit('download-track', track)"
      >
        <Download :stroke-width="2" />
      </button>

      <button
        class="history-row__icon song-action song-action--favorite"
        :class="{ 'history-row__icon--favorite': track.isFavorite, 'is-active': track.isFavorite }"
        type="button"
        :title="favoriteTitle"
        :aria-label="favoriteTitle"
        @click.stop="emit('toggle-favorite', track.id)"
      >
        <Heart :stroke-width="2" :fill="track.isFavorite ? 'currentColor' : 'none'" />
      </button>

      <button
        class="history-row__icon song-action"
        type="button"
        title="查看歌曲评论"
        aria-label="查看歌曲评论"
        @click.stop="emit('show-comments', track)"
      >
        <MessageSquareMore :stroke-width="1.95" />
      </button>

      <button
        class="history-row__icon song-action"
        type="button"
        title="从列表移除"
        aria-label="从列表移除"
        @click.stop="emit('remove-track', track.id)"
      >
        <MoreVertical :stroke-width="2" />
      </button>
    </div>
  </article>
</template>

<style scoped lang="scss">
.history-row {
  display: grid;
  grid-template-columns: 38px minmax(0, 2.5fr) minmax(0, 1.65fr) minmax(0, 1.6fr) 74px 202px;
  align-items: center;
  gap: 14px;
  min-height: 64px;
  padding: 6px 20px;
  border-radius: 16px;
  transition:
    background 180ms ease,
    border-color 180ms ease,
    transform 180ms ease;
}

.history-row + .history-row {
  margin-top: 2px;
}

.history-row:hover {
  background: rgba(83, 145, 138, 0.07);
}

.history-row--active {
  background:
    linear-gradient(90deg, rgba(216, 168, 102, 0.12), rgba(101, 142, 116, 0.08)),
    rgba(239, 229, 193, 0.035);
  box-shadow:
    inset 0 0 0 1px rgba(226, 216, 184, 0.07),
    0 10px 18px rgba(0, 10, 7, 0.16);
}

.history-row__index {
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(245, 248, 255, 0.38);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}

.history-row__equalizer {
  display: inline-flex;
  align-items: end;
  gap: 2px;
  height: 14px;
  color: #d6a866;
}

.history-row__equalizer span {
  width: 3px;
  border-radius: 999px;
  background: currentColor;
  animation: equalizer 0.9s ease-in-out infinite alternate;
}

.history-row__equalizer span:nth-child(1) {
  height: 8px;
}

.history-row__equalizer span:nth-child(2) {
  height: 14px;
  animation-delay: 0.16s;
}

.history-row__equalizer span:nth-child(3) {
  height: 10px;
  animation-delay: 0.32s;
}

.history-row__song {
  min-width: 0;
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;
}

.history-row__cover {
  width: 42px;
  height: 42px;
  border-radius: 11px;
  object-fit: cover;
  background: rgba(255, 255, 255, 0.08);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.14),
    0 6px 12px rgba(11, 8, 34, 0.12);
}

.history-row__cover--placeholder {
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.18), rgba(255, 255, 255, 0.04)),
    linear-gradient(135deg, rgba(255, 118, 209, 0.62), rgba(79, 141, 255, 0.68));
}

.history-row__copy {
  min-width: 0;
}

.history-row__titleline {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.history-row__title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: rgba(252, 249, 255, 0.92);
  font-size: 14px;
  font-weight: 650;
}

.history-row__playing-dot {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: linear-gradient(180deg, #ff8edd, #6eb5ff);
  box-shadow: 0 0 10px rgba(255, 142, 221, 0.42);
}

.history-row__artist,
.history-row__album,
.history-row__duration {
  color: rgba(228, 235, 255, 0.62);
  font-size: 12px;
}

.history-row__artist,
.history-row__album {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.history-row__artist-link {
  max-width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
  transition: color 180ms ease;
}

.history-row__artist-link:hover,
.history-row__artist-link:focus-visible {
  color: rgba(255, 255, 255, 0.9);
  outline: none;
}

.history-row__album-link {
  max-width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
  transition: color 180ms ease;
}

.history-row__album-link:hover,
.history-row__album-link:focus-visible {
  color: rgba(255, 255, 255, 0.9);
  outline: none;
}

.history-row__artist-separator {
  color: rgba(228, 235, 255, 0.34);
}

.history-row__duration {
  justify-self: end;
  color: rgba(244, 247, 255, 0.88);
  font-variant-numeric: tabular-nums;
}

.history-row__actions {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 5px;
}

.history-row__icon {
  width: 28px;
  height: 28px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.06);
  color: rgba(239, 243, 255, 0.62);
}

.history-row__icon--favorite {
  color: #ff7aa7;
}

.history-row__icon svg {
  width: 14px;
  height: 14px;
}

:global(html[data-music-theme='浅色'] .local-page .history-row){
  color: #263f3d !important;
  border-bottom-color: rgba(95, 153, 148, 0.08) !important;
}

:global(html[data-music-theme='浅色'] .local-page .history-row:hover){
  background: rgba(95, 153, 148, 0.08) !important;
}

:global(html[data-music-theme='浅色'] .local-page .history-row--active){
  background:
    linear-gradient(90deg, rgba(95, 153, 148, 0.16), rgba(255, 255, 255, 0.28)),
    rgba(232, 244, 241, 0.40) !important;
  box-shadow:
    inset 3px 0 0 rgba(95, 153, 148, 0.56),
    0 8px 18px rgba(52, 86, 81, 0.08) !important;
}

:global(html[data-music-theme='浅色'] .local-page .history-row__index),
:global(html[data-music-theme='浅色'] .local-page .history-row__artist),
:global(html[data-music-theme='浅色'] .local-page .history-row__album),
:global(html[data-music-theme='浅色'] .local-page .history-row__duration){
  color: rgba(75, 102, 98, 0.58) !important;
}

:global(html[data-music-theme='浅色'] .local-page .history-row__title){
  color: #263f3d !important;
  font-weight: 650;
}

:global(html[data-music-theme='浅色'] .local-page .history-row__cover){
  background: rgba(252, 254, 253, 0.64) !important;
  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.62),
    0 8px 18px rgba(52, 86, 81, 0.10) !important;
}

:global(html[data-music-theme='浅色'] .local-page .history-row__cover--placeholder){
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.26), rgba(255, 255, 255, 0.08)),
    linear-gradient(135deg, rgba(95, 153, 148, 0.70), rgba(145, 187, 181, 0.66)) !important;
}

:global(html[data-music-theme='浅色'] .local-page .history-row__artist-link:hover),
:global(html[data-music-theme='浅色'] .local-page .history-row__artist-link:focus-visible),
:global(html[data-music-theme='浅色'] .local-page .history-row__album-link:hover),
:global(html[data-music-theme='浅色'] .local-page .history-row__album-link:focus-visible){
  color: #2f6f6a !important;
}

:global(html[data-music-theme='浅色'] .local-page .history-row__artist-separator){
  color: rgba(75, 102, 98, 0.30) !important;
}

:global(html[data-music-theme='浅色'] .local-page .history-row__icon){
  background: rgba(252, 254, 253, 0.54) !important;
  color: rgba(38, 63, 61, 0.62) !important;
}

:global(html[data-music-theme='浅色'] .local-page .history-row__icon:hover){
  background: rgba(95, 153, 148, 0.12) !important;
  color: #2f6f6a !important;
}

:global(html[data-music-theme='浅色'] .local-page .history-row__icon--favorite){
  color: #a85f59 !important;
}

:global(html[data-music-theme='浅色'] .local-page .history-row__equalizer){
  color: #5f9994 !important;
}

:global(html[data-music-theme='浅色'] .local-page .history-row__equalizer span),
:global(html[data-music-theme='浅色'] .local-page .history-row__playing-dot){
  background: #5f9994 !important;
  box-shadow: 0 0 12px rgba(95, 153, 148, 0.22) !important;
}

:global(html[data-music-theme='浅色'] .recent-page .history-row){
  color: #244542 !important;
  border-bottom-color: rgba(95, 153, 148, 0.08) !important;
}

:global(html[data-music-theme='浅色'] .recent-page .history-row:hover){
  background: rgba(83, 145, 138, 0.09) !important;
}

:global(html[data-music-theme='浅色'] .recent-page .history-row--active){
  background:
    linear-gradient(90deg, rgba(83, 145, 138, 0.17), rgba(247, 251, 250, 0.74)),
    rgba(232, 244, 241, 0.54) !important;
  box-shadow:
    inset 3px 0 0 rgba(68, 134, 128, 0.78),
    inset 0 1px 0 rgba(255, 255, 255, 0.86),
    0 5px 14px rgba(52, 86, 81, 0.06) !important;
}

:global(html[data-music-theme='浅色'] .recent-page .history-row__index),
:global(html[data-music-theme='浅色'] .recent-page .history-row__artist),
:global(html[data-music-theme='浅色'] .recent-page .history-row__album),
:global(html[data-music-theme='浅色'] .recent-page .history-row__duration){
  color: rgba(45, 76, 72, 0.66) !important;
}

:global(html[data-music-theme='浅色'] .recent-page .history-row__title){
  color: #203f3c !important;
  font-weight: 700 !important;
}

:global(html[data-music-theme='浅色'] .recent-page .history-row__cover){
  background: rgba(252, 254, 253, 0.82) !important;
  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.86),
    0 7px 16px rgba(52, 86, 81, 0.10) !important;
}

:global(html[data-music-theme='浅色'] .recent-page .history-row__cover--placeholder){
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.26), rgba(255, 255, 255, 0.08)),
    linear-gradient(135deg, rgba(95, 153, 148, 0.70), rgba(145, 187, 181, 0.66));
}

:global(html[data-music-theme='浅色'] .recent-page .history-row__artist-link:hover),
:global(html[data-music-theme='浅色'] .recent-page .history-row__artist-link:focus-visible),
:global(html[data-music-theme='浅色'] .recent-page .history-row__album-link:hover),
:global(html[data-music-theme='浅色'] .recent-page .history-row__album-link:focus-visible){
  color: #286d67 !important;
}

:global(html[data-music-theme='浅色'] .recent-page .history-row__artist-separator){
  color: rgba(45, 76, 72, 0.30) !important;
}

:global(html[data-music-theme='浅色'] .recent-page .history-row__icon){
  background: rgba(248, 252, 251, 0.76) !important;
  color: rgba(36, 78, 73, 0.68) !important;
  box-shadow: inset 0 0 0 1px rgba(77, 132, 126, 0.06);
}

:global(html[data-music-theme='浅色'] .recent-page .history-row__icon:hover){
  background: rgba(83, 145, 138, 0.14) !important;
  color: #286d67 !important;
}

:global(html[data-music-theme='浅色'] .recent-page .history-row__icon--favorite){
  color: #a85f59 !important;
}

:global(html[data-music-theme='浅色'] .recent-page .history-row__equalizer){
  color: #4d918b !important;
}

:global(html[data-music-theme='浅色'] .recent-page .history-row__equalizer span),
:global(html[data-music-theme='浅色'] .recent-page .history-row__playing-dot){
  background: #4d918b !important;
  box-shadow: 0 0 10px rgba(77, 145, 139, 0.24) !important;
}

@keyframes equalizer {
  from {
    transform: scaleY(0.42);
    opacity: 0.66;
  }

  to {
    transform: scaleY(1);
    opacity: 1;
  }
}

@media (max-width: 1200px) {
  .history-row {
    grid-template-columns: 38px minmax(0, 2.1fr) minmax(0, 1.4fr) minmax(0, 1.3fr) 74px 194px;
  }
}

@media (max-width: 960px) {
  .history-row {
    grid-template-columns: 34px minmax(0, 2.2fr) minmax(0, 1.2fr) 74px 184px;
  }

  .history-row__actions {
    gap: 4px;
  }

  .history-row__icon {
    width: 26px;
    height: 26px;
  }

  .history-row__album {
    display: none;
  }
}

@media (max-width: 720px) {
  .history-row {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 10px;
    padding: 8px 14px;
  }

  .history-row__index,
  .history-row__artist,
  .history-row__album {
    display: none;
  }

  .history-row__song {
    grid-column: 1 / 2;
  }

  .history-row__duration,
  .history-row__actions {
    grid-column: 2 / 3;
    justify-self: end;
  }

  .history-row__actions {
    margin-top: 0;
  }
}

@media (max-width: 560px) {
  .history-row {
    grid-template-columns: 1fr;
  }

  .history-row__duration,
  .history-row__actions {
    grid-column: auto;
    justify-self: start;
  }
}
</style>
