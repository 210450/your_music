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
            v-for="item in props.recommendedPlaylists.slice(0, 12)"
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
                :src="item.coverUrl"
                :alt="item.title"
                loading="lazy"
                decoding="async"
                fetchpriority="low"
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
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  border: 1px solid rgba(232, 220, 184, 0.06);
  border-radius: var(--app-radius-lg);
  background:
    radial-gradient(circle at 18% 10%, rgba(214, 168, 102, 0.03), transparent 34%),
    radial-gradient(circle at 88% 92%, rgba(133, 169, 146, 0.038), transparent 36%),
    linear-gradient(180deg, rgba(10, 42, 35, 0.16), rgba(5, 20, 17, 0.1));
  box-shadow: inset 0 1px 0 rgba(248, 238, 211, 0.018);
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
  border-color: rgba(214, 168, 102, 0.14);
  background:
    radial-gradient(circle at 18% 10%, rgba(214, 168, 102, 0.052), transparent 34%),
    radial-gradient(circle at 88% 92%, rgba(133, 169, 146, 0.056), transparent 36%),
    linear-gradient(180deg, rgba(12, 48, 40, 0.22), rgba(5, 20, 17, 0.14));
  box-shadow:
    inset 0 1px 0 rgba(248, 238, 211, 0.034),
    0 10px 24px rgba(0, 10, 7, 0.1);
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
    linear-gradient(135deg, rgba(239, 229, 193, 0.035), rgba(128, 167, 136, 0.035)),
    rgba(5, 20, 17, 0.18);
  box-shadow: 0 10px 22px rgba(0, 10, 7, 0.16);
}

.playlist-card__cover::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(180deg, rgba(3, 13, 11, 0.02) 0%, rgba(3, 13, 11, 0.18) 100%),
    radial-gradient(circle at 84% 14%, rgba(236, 211, 154, 0.08), transparent 28%);
}

.playlist-card__cover img {
  filter: saturate(0.78) brightness(0.9) contrast(0.94);
  transition:
    filter 220ms ease,
    transform 220ms ease;
}

.playlist-card:hover .playlist-card__cover img {
  filter: saturate(0.86) brightness(0.96) contrast(0.96);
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
  background: rgba(4, 18, 15, 0.58);
  border: 1px solid rgba(232, 220, 184, 0.09);
  font-size: 11px;
  color: rgba(247, 236, 204, 0.82);
  backdrop-filter: blur(10px);
}

.playlist-card__title {
  display: -webkit-box;
  overflow: hidden;
  min-height: 42px;
  color: rgba(248, 241, 220, 0.9);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.5;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.playlist-card__meta {
  color: rgba(180, 192, 174, 0.62);
  font-size: 12px;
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
