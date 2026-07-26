<template>
  <section class="block">
    <div class="block__head">
      <div>
        <span class="block__eyebrow">最近关注度很高的声音</span>
        <h2>热门歌手</h2>
      </div>
      <button
        class="block__action"
        type="button"
        @click="openDiscoverPage"
      >
        更多
      </button>
    </div>

    <div class="artist-row">
      <button
        v-for="item in hotArtists.slice(0, 10)"
        :key="item.id"
        class="artist-card"
        type="button"
        @click="openArtist(item.id)"
      >
        <img
          class="artist-card__avatar"
          :src="item.avatarUrl"
          :alt="item.name"
          loading="lazy"
          decoding="async"
          fetchpriority="low"
          referrerpolicy="no-referrer"
        />
        <div class="artist-card__name">{{ item.name }}</div>
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import type { HomeArtist } from '@/api/home'

defineProps<{
  hotArtists: HomeArtist[]
}>()

const router = useRouter()

function openArtist(id: string) {
  if (!id) {
    return
  }

  void router.push({
    name: 'artist-detail',
    params: { id },
  })
}

function openDiscoverPage() {
  void router.push({
    name: 'home-discover',
    params: { section: 'artists' },
  })
}
</script>

<style lang="scss" scoped>
@use '../home-block.scss' as *;

.artist-row {
  display: grid;
  grid-template-columns: repeat(10, minmax(0, 1fr));
  gap: 14px;
  position: relative;
  z-index: 1;
}

.artist-card {
  padding: 12px 8px 10px;
  border: 0;
  border: 1px solid rgba(232, 220, 184, 0.055);
  border-radius: var(--app-radius-lg);
  background:
    radial-gradient(circle at 52% 0%, rgba(214, 168, 102, 0.026), transparent 34%),
    linear-gradient(180deg, rgba(11, 39, 33, 0.14), rgba(5, 19, 16, 0.09));
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  text-align: center;
  color: inherit;
  cursor: pointer;
  box-shadow: inset 0 1px 0 rgba(248, 238, 211, 0.016);
  transition:
    transform 180ms ease,
    border-color 180ms ease,
    background 180ms ease,
    box-shadow 180ms ease;
}

.artist-card:hover,
.artist-card:focus-visible {
  transform: translateY(-2px);
  border-color: rgba(214, 168, 102, 0.13);
  background:
    radial-gradient(circle at 52% 0%, rgba(214, 168, 102, 0.04), transparent 34%),
    linear-gradient(180deg, rgba(12, 45, 38, 0.2), rgba(5, 19, 16, 0.12));
  box-shadow:
    inset 0 1px 0 rgba(248, 238, 211, 0.026),
    0 10px 22px rgba(0, 10, 7, 0.08);
  outline: none;
}

.artist-card__avatar {
  aspect-ratio: 1;
  width: min(100%, 92px);
  border-radius: 50%;
  object-fit: cover;
  border: 1px solid rgba(232, 220, 184, 0.13);
  filter: saturate(0.78) brightness(0.9) contrast(0.96);
  box-shadow:
    0 0 0 6px rgba(214, 168, 102, 0.035),
    0 10px 20px rgba(0, 10, 7, 0.13);
}

.artist-card__name {
  color: rgba(231, 225, 203, 0.76);
  font-size: 12px;
  line-height: 1.4;
}

:global(html[data-music-theme='浅色'] .artist-card) {
  border-color: rgba(255, 255, 255, 0.66);
  background:
    radial-gradient(circle at 52% 0%, rgba(255, 255, 255, 0.34), transparent 34%),
    linear-gradient(180deg, rgba(252, 254, 253, 0.44), rgba(238, 247, 245, 0.36));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.68),
    0 10px 24px rgba(54, 93, 88, 0.07);
}

:global(html[data-music-theme='浅色'] .artist-card:hover),
:global(html[data-music-theme='浅色'] .artist-card:focus-visible) {
  transform: translateY(-4px);
  border-color: rgba(95, 153, 148, 0.20);
  background:
    radial-gradient(circle at 52% 0%, rgba(255, 255, 255, 0.46), transparent 34%),
    linear-gradient(180deg, rgba(252, 254, 253, 0.62), rgba(238, 247, 245, 0.48));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.78),
    0 14px 28px rgba(54, 93, 88, 0.11);
}

:global(html[data-music-theme='浅色'] .artist-card__avatar) {
  border-color: rgba(255, 255, 255, 0.76);
  filter: saturate(0.84) brightness(1.04) contrast(0.96);
  box-shadow:
    0 0 0 6px rgba(95, 153, 148, 0.08),
    0 10px 20px rgba(54, 93, 88, 0.12);
}

:global(html[data-music-theme='浅色'] .artist-card__name) {
  color: #263f3d;
}

@media (max-width: 1180px) {
  .artist-row {
    grid-template-columns: repeat(5, minmax(0, 1fr));
    row-gap: 18px;
  }
}

@media (max-width: 920px) {
  .artist-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .artist-row {
    grid-template-columns: 1fr;
  }
}
</style>
