<template>
  <section class="hero-shell" @mouseenter="stopAutoplay" @mouseleave="startAutoplay">
    <section class="hero" :class="heroClassName">
      <button
        class="hero__nav hero__nav--prev"
        type="button"
        aria-label="上一张 Banner"
        @click="showPrevBanner"
      >
        <span>‹</span>
      </button>

      <button class="hero__card" type="button" @click="goToBanner(currentIndex)">
        <img
          class="hero__image"
          :src="currentBanner.imageUrl"
          :alt="currentBanner.title"
          loading="eager"
          decoding="async"
          fetchpriority="high"
          referrerpolicy="no-referrer"
        />
        <div class="hero__scrim"></div>
      </button>

      <button
        class="hero__nav hero__nav--next"
        type="button"
        aria-label="下一张 Banner"
        @click="showNextBanner"
      >
        <span>›</span>
      </button>
    </section>

    <div v-if="hasMultipleBanners" class="hero-controls">
      <div class="hero-controls__dots" aria-label="Banner indicators">
        <button
          v-for="(banner, index) in props.banners"
          :key="`${banner.id}-${index}`"
          class="hero-controls__dot"
          :class="{ 'hero-controls__dot--active': currentIndex === index }"
          type="button"
          :aria-label="`切换到第 ${index + 1} 张 Banner`"
          @click="goToBanner(index)"
        ></button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { HomeBanner } from '@/api/home'

const props = defineProps<{
  banners: HomeBanner[]
}>()

const currentIndex = ref(0)

const AUTOPLAY_INTERVAL_MS = 4200
const totalBanners = computed(() => props.banners.length)
const hasMultipleBanners = computed(() => totalBanners.value > 1)
const heroClassName = computed(() => ({
  'hero--single': totalBanners.value <= 1,
}))
const currentBanner = computed(() => props.banners[currentIndex.value] ?? props.banners[0])

let autoplayTimer: number | undefined

function normalizeIndex(index: number) {
  if (totalBanners.value === 0) {
    return 0
  }

  return (index + totalBanners.value) % totalBanners.value
}

function goToBanner(index: number) {
  currentIndex.value = normalizeIndex(index)
}

function showPrevBanner() {
  if (!hasMultipleBanners.value) {
    return
  }

  currentIndex.value = normalizeIndex(currentIndex.value - 1)
}

function showNextBanner() {
  if (!hasMultipleBanners.value) {
    return
  }

  currentIndex.value = normalizeIndex(currentIndex.value + 1)
}

function stopAutoplay() {
  if (autoplayTimer !== undefined) {
    window.clearInterval(autoplayTimer)
    autoplayTimer = undefined
  }
}

function startAutoplay() {
  stopAutoplay()

  if (!hasMultipleBanners.value || typeof window === 'undefined') {
    return
  }

  autoplayTimer = window.setInterval(() => {
    showNextBanner()
  }, AUTOPLAY_INTERVAL_MS)
}

watch(
  totalBanners,
  (total) => {
    if (total === 0) {
      currentIndex.value = 0
      stopAutoplay()
      return
    }

    currentIndex.value = normalizeIndex(currentIndex.value)
    startAutoplay()
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  stopAutoplay()
})
</script>

<style lang="scss" scoped>
.hero-shell {
  position: relative;
  width: 100%;
}

.hero {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 288px;
}

.hero--single {
  justify-content: center;
}

.hero__card {
  position: relative;
  width: 100%;
  min-height: 288px;
  padding: 0;
  overflow: hidden;
  border: 1px solid rgba(233, 241, 236, 0.1);
  border-radius: var(--app-radius-xl);
  background: rgba(18, 40, 35, 0.4);
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.06),
    0 20px 48px rgba(5, 17, 15, 0.24);
  isolation: isolate;
  transition:
    transform 180ms ease,
    box-shadow 180ms ease,
    border-color 180ms ease,
    opacity 180ms ease;
}

.hero__card:hover {
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    0 24px 52px rgba(5, 17, 15, 0.3);
}

.hero__card:focus-visible {
  outline: 2px solid rgba(241, 227, 203, 0.56);
  outline-offset: 2px;
}

.hero__nav {
  position: absolute;
  top: 50%;
  width: 42px;
  height: 42px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(233, 241, 236, 0.14);
  border-radius: 999px;
  background: rgba(17, 35, 31, 0.58);
  color: rgba(245, 248, 246, 0.9);
  transform: translateY(-50%);
  cursor: pointer;
  z-index: 2;
  backdrop-filter: blur(14px);
  transition:
    background 180ms ease,
    transform 180ms ease;
}

.hero__nav:hover,
.hero__nav:focus-visible {
  outline: none;
  background: rgba(233, 241, 236, 0.12);
  transform: translateY(-50%) scale(1.04);
}

.hero__nav--prev {
  left: 14px;
}

.hero__nav--next {
  right: 14px;
}

.hero__image,
.playlist-card__cover img,
.artist-card__avatar,
.song-item__cover {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.hero__image {
  position: absolute;
  inset: 0;
  object-position: center center;
  opacity: 0.74;
  filter: saturate(0.78) brightness(0.82) contrast(0.96);
}

.hero__scrim {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse at 50% 42%, rgba(255, 255, 255, 0.08), transparent 26%),
    linear-gradient(180deg, rgba(5, 13, 12, 0.06) 0%, rgba(5, 13, 12, 0.22) 42%, rgba(7, 18, 16, 0.56) 100%),
    linear-gradient(90deg, rgba(7, 18, 16, 0.42), transparent 22%, transparent 78%, rgba(7, 18, 16, 0.36));
}

.hero-controls {
  margin-top: 10px;
  display: flex;
  justify-content: center;
}

.hero-controls__dots {
  display: flex;
  align-items: center;
  gap: 8px;
}

.hero-controls__dot {
  width: 6px;
  height: 6px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: rgba(233, 241, 236, 0.24);
  cursor: pointer;
  transition:
    width 180ms ease,
    background 180ms ease,
    transform 180ms ease;
}

.hero-controls__dot:hover {
  transform: scale(1.05);
  background: rgba(233, 241, 236, 0.42);
}

.hero-controls__dot--active {
  width: 20px;
  background: linear-gradient(90deg, var(--app-accent), var(--app-accent-strong));
}

@media (max-width: 920px) {
  .hero {
    min-height: 220px;
  }

  .hero__card {
    min-height: 220px;
  }

  .hero__nav {
    width: 34px;
    height: 34px;
  }
}

@media (max-width: 640px) {
  .hero,
  .hero__card {
    min-height: 196px;
  }
}
</style>
