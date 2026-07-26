<template>
   <section class="block">
        <div class="block__head">
          <div>
            <span class="block__eyebrow">编辑精选与情绪歌单</span>
            <h2>推荐歌单</h2>
          </div>
          <button
            class="block__action"
            type="button"
            @click="openDiscoverPage"
          >
            更多
          </button>
        </div>

        <div class="playlist-grid">
          <article
            v-for="item in props.recommendedPlaylists.slice(0, 6)"
            :key="item.id"
            class="playlist-card"
            role="button"
            tabindex="0"
            @click="openPlaylistDetail(item.id)"
            @keydown.enter.prevent="openPlaylistDetail(item.id)"
            @keydown.space.prevent="openPlaylistDetail(item.id)"
          >
            <div class="playlist-card__cover">
              <img
                :src="item.coverUrl || FALLBACK_PLAYLIST_COVER"
                :alt="item.title"
                loading="lazy"
                decoding="async"
                fetchpriority="low"
                referrerpolicy="no-referrer"
              />
              <span class="playlist-card__count">{{ formatPlayCount(item.playCount) }}</span>
            </div>
            <div class="playlist-card__title">{{ item.title }}</div>
            <div class="playlist-card__meta">{{ item.description || '猜你喜欢' }}</div>
          </article>
        </div>
      </section>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { type HomePlaylist } from '@/api/home'

const router = useRouter()
const FALLBACK_PLAYLIST_COVER = '/jiangnan/jiangnan-cover-bridge-v2.png'

function formatPlayCount(value?: number) {
  if (!value) {
    return '0'
  }

  if (value >= 100000000) {
    return `${(value / 100000000).toFixed(1).replace(/\.0$/, '')}亿`
  }

  if (value >= 10000) {
    return `${(value / 10000).toFixed(1).replace(/\.0$/, '')}万`
  }

  return String(value)
}
const props = defineProps<{
  recommendedPlaylists: HomePlaylist[]
}>()

function openPlaylistDetail(id: string) {
  void router.push(`/playlist/${id}`)
}

function openDiscoverPage() {
  void router.push({
    name: 'home-discover',
    params: { section: 'playlists' },
  })
}
</script>

<style lang="scss" scoped>
@use '../home-block.scss' as *;
.playlist-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 16px 13px;
  position: relative;
  z-index: 1;
}

.playlist-card {
  padding: 9px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  border: 1px solid rgba(233, 241, 236, 0.08);
  border-radius: var(--app-radius-lg);
  background:
    radial-gradient(circle at 16% 12%, rgba(255, 255, 255, 0.03), transparent 22%),
    radial-gradient(circle at 84% 92%, rgba(150, 182, 166, 0.12), transparent 28%),
    linear-gradient(180deg, rgba(34, 60, 54, 0.54), rgba(17, 36, 32, 0.7));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.05),
    0 12px 28px rgba(5, 17, 15, 0.14);
  cursor: pointer;
  transition:
    transform 200ms ease,
    border-color 200ms ease,
    background 200ms ease,
    box-shadow 200ms ease,
    opacity 200ms ease;
}

.playlist-card:hover {
  transform: translateY(-2px);
  border-color: rgba(236, 243, 238, 0.16);
  background:
    radial-gradient(circle at 16% 12%, rgba(255, 255, 255, 0.045), transparent 22%),
    radial-gradient(circle at 84% 92%, rgba(150, 182, 166, 0.16), transparent 28%),
    linear-gradient(180deg, rgba(39, 68, 61, 0.62), rgba(17, 36, 32, 0.76));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.075),
    0 16px 34px rgba(5, 17, 15, 0.18);
}

.playlist-card:focus-visible {
  outline: none;
  transform: translateY(-4px);
}

.playlist-card__cover {
  position: relative;
  aspect-ratio: 1;
  overflow: hidden;
  border-radius: var(--app-radius-md);
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.04), rgba(150, 182, 166, 0.06)),
    rgba(18, 39, 35, 0.2);
  box-shadow: 0 10px 22px rgba(5, 17, 15, 0.16);
}

.playlist-card__cover::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(180deg, rgba(5, 13, 12, 0.04) 0%, rgba(5, 13, 12, 0.18) 100%),
    radial-gradient(circle at 84% 14%, rgba(255, 255, 255, 0.08), transparent 26%);
}

.playlist-card__cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: saturate(0.8) brightness(0.88) contrast(0.96);
  transition:
    filter 220ms ease,
    transform 220ms ease;
}

.playlist-card:hover .playlist-card__cover img {
  filter: saturate(0.88) brightness(0.94) contrast(0.98);
  transform: scale(1.06);
}

.playlist-card__count {
  position: absolute;
  top: 10px;
  right: 10px;
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 10px;
  border-radius: var(--app-radius-sm);
  background: rgba(13, 26, 23, 0.56);
  border: 1px solid rgba(233, 241, 236, 0.1);
  font-size: 11px;
  color: rgba(245, 248, 246, 0.84);
  backdrop-filter: blur(10px);
}

.playlist-card__title {
  display: -webkit-box;
  overflow: hidden;
  min-height: 42px;
  color: rgba(245, 248, 246, 0.94);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.5;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.playlist-card__meta {
  color: rgba(184, 197, 191, 0.68);
  font-size: 12px;
}

:global(html[data-music-theme='浅色'] .playlist-card) {
  padding: 9px;
  gap: 8px;
  border-color: rgba(61, 112, 106, 0.10);
  border-radius: 16px;
  background: rgba(249, 252, 250, 0.96);
  box-shadow: 0 8px 20px rgba(54, 93, 88, 0.08);
  backdrop-filter: none;
}

:global(html[data-music-theme='浅色'] .playlist-card:hover) {
  transform: translateY(-4px);
  border-color: rgba(61, 143, 136, 0.20);
  background: #fbfdfc;
  box-shadow: 0 14px 28px rgba(54, 93, 88, 0.12);
}

:global(html[data-music-theme='浅色'] .playlist-card:focus-visible) {
  outline: 2px solid rgba(95, 153, 148, 0.38);
  outline-offset: 2px;
}

:global(html[data-music-theme='浅色'] .playlist-card__cover) {
  border-radius: 12px;
  background: #dceae6;
  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.72),
    0 12px 22px rgba(54, 93, 88, 0.12);
}

:global(html[data-music-theme='浅色'] .playlist-card__cover::after) {
  background:
    linear-gradient(180deg, rgba(45, 102, 95, 0.10) 0%, rgba(32, 75, 70, 0.22) 100%),
    radial-gradient(circle at 84% 14%, rgba(255, 255, 255, 0.10), transparent 28%);
}

:global(html[data-music-theme='浅色'] .playlist-card__cover img) {
  opacity: 1;
  filter: saturate(0.60) brightness(0.94) contrast(1.06);
}

:global(html[data-music-theme='浅色'] .playlist-card:hover .playlist-card__cover img) {
  opacity: 1;
  filter: saturate(0.90) brightness(1.01) contrast(0.98);
}

:global(html[data-music-theme='浅色'] .playlist-card__count) {
  border-color: rgba(255, 255, 255, 0.26);
  background: rgba(41, 71, 68, 0.72);
  color: #f6faf8;
  box-shadow: 0 6px 14px rgba(54, 93, 88, 0.08);
}

:global(html[data-music-theme='浅色'] .playlist-card__title) {
  color: #294744;
  font-weight: 700;
  line-height: 1.45;
  min-height: 0;
  -webkit-line-clamp: 1;
}

:global(html[data-music-theme='浅色'] .playlist-card__meta) {
  color: #6f8884;
}

@media (max-width: 1180px) {
  .playlist-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .playlist-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 420px) {
  .playlist-grid {
    grid-template-columns: 1fr;
  }
}

</style>
