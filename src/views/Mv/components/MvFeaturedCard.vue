<script setup lang="ts">
import { computed } from 'vue'
import { Play, Video } from 'lucide-vue-next'
import type { MvFeaturedItem } from '@/api/mv'
import { formatDurationMs } from '@/utils/playerTrack'

const FALLBACK_COVER_URL = '/jiangnan/jiangnan-banner-2.png'

const props = defineProps<{
  mv: MvFeaturedItem
}>()

const emit = defineEmits<{
  select: [mv: MvFeaturedItem]
}>()

// artistLabel / playCountLabel 都是“展示态衍生数据”。
// 提前在 script 里算好，模板会更干净，也方便后面统一修改展示规则。
const artistLabel = computed(() => props.mv.artistNames.filter(Boolean).join(' / ') || '未知歌手')
const playCountLabel = computed(() => formatPlayCount(props.mv.playCount))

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

// 只替换一次 fallback，避免 fallback 本身异常时进入无限 error 循环。
function handleCoverError(event: Event) {
  const image = event.target as HTMLImageElement | null

  if (!image || image.dataset.fallbackApplied === 'true') {
    return
  }

  image.dataset.fallbackApplied = 'true'
  image.src = FALLBACK_COVER_URL
}
</script>

<template>
  <button class="mv-card" type="button" @click="emit('select', mv)">
    <div class="mv-card__media">
      <img
        class="mv-card__cover"
        :src="mv.coverUrl || FALLBACK_COVER_URL"
        :alt="mv.title"
        loading="lazy"
        decoding="async"
        fetchpriority="low"
        referrerpolicy="no-referrer"
        @error="handleCoverError"
      />

      <div class="mv-card__metrics">
        <span class="mv-card__metric">
          <Video class="mv-card__metric-icon" :stroke-width="1.9" />
          <span>{{ playCountLabel }}</span>
        </span>

        <span class="mv-card__metric mv-card__metric--time">
          {{ formatDurationMs(mv.duration) }}
        </span>
      </div>

      <div class="mv-card__spotlight"></div>
      <div class="mv-card__shadow"></div>
    </div>

    <div class="mv-card__body">
      <div class="mv-card__eyebrow">
        <span class="mv-card__badge">{{ mv.badge }}</span>
        <span class="mv-card__hint">立即播放</span>
      </div>

      <h3 class="mv-card__title">{{ mv.title }}</h3>
      <p class="mv-card__artist">{{ artistLabel }}</p>

      <div class="mv-card__footer">
        <span class="mv-card__subline">{{ mv.subtitle || '点击封面后即可打开 MV 播放器。' }}</span>
        <span class="mv-card__action">
          <Play class="mv-card__action-icon" :stroke-width="2.1" />
        </span>
      </div>
    </div>
  </button>
</template>

<style scoped lang="scss">
.mv-card {
  width: 100%;
  min-width: 0;
  padding: 0;
  border: 1px solid rgba(229, 213, 171, 0.14);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  text-align: left;
  cursor: pointer;
  border-radius: 0;
  background:
    linear-gradient(180deg, rgba(239, 229, 193, 0.062), rgba(239, 229, 193, 0.022)),
    rgba(5, 23, 20, 0.72);
  box-shadow:
    inset 0 1px 0 rgba(239, 229, 193, 0.06),
    0 18px 36px rgba(2, 13, 10, 0.22);
  backdrop-filter: blur(14px);
  transition:
    transform 180ms ease,
    box-shadow 180ms ease,
    filter 180ms ease;
}

.mv-card:hover,
.mv-card:focus-visible {
  transform: translateY(-4px);
  border-color: rgba(216, 179, 108, 0.28);
  box-shadow:
    inset 0 1px 0 rgba(239, 229, 193, 0.1),
    0 24px 42px rgba(2, 13, 10, 0.3);
  filter: saturate(0.98);
  outline: none;
}

.mv-card__media {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
}

.mv-card__cover {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: saturate(0.9) contrast(0.96);
}

.mv-card__metrics {
  position: absolute;
  top: 10px;
  left: 10px;
  right: 10px;
  z-index: 2;
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.mv-card__metric {
  height: 20px;
  padding: 0 7px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border-radius: 999px;
  background: rgba(3, 13, 12, 0.62);
  border: 1px solid rgba(229, 213, 171, 0.14);
  color: rgba(248, 238, 211, 0.92);
  font-size: 10px;
  font-variant-numeric: tabular-nums;
  backdrop-filter: blur(12px);
}

.mv-card__metric--time {
  margin-left: auto;
}

.mv-card__metric-icon {
  width: 10px;
  height: 10px;
  flex: none;
}

.mv-card__spotlight,
.mv-card__shadow {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.mv-card__spotlight {
  background:
    radial-gradient(circle at 20% 10%, rgba(239, 229, 193, 0.13), transparent 24%),
    linear-gradient(180deg, rgba(5, 20, 18, 0.02) 0%, rgba(5, 20, 18, 0.16) 46%, rgba(3, 13, 12, 0.74) 100%);
}

.mv-card__shadow {
  background:
    linear-gradient(180deg, rgba(4, 16, 14, 0) 48%, rgba(4, 16, 14, 0.24) 66%, rgba(3, 13, 12, 0.82) 100%),
    linear-gradient(90deg, rgba(216, 179, 108, 0.13), rgba(115, 153, 117, 0.08));
  mix-blend-mode: screen;
}

.mv-card__body {
  min-height: 112px;
  padding: 11px 12px 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  background:
    radial-gradient(circle at 20% 0%, rgba(216, 179, 108, 0.1), transparent 32%),
    radial-gradient(circle at 82% 10%, rgba(115, 153, 117, 0.11), transparent 28%),
    linear-gradient(180deg, rgba(9, 34, 29, 0.92), rgba(5, 21, 18, 0.96));
}

.mv-card__eyebrow,
.mv-card__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.mv-card__badge,
.mv-card__hint {
  display: inline-flex;
  align-items: center;
  min-height: 18px;
  padding: 0 6px;
  border-radius: 999px;
  font-size: 9px;
}

.mv-card__badge {
  background: rgba(216, 179, 108, 0.1);
  border: 1px solid rgba(216, 179, 108, 0.16);
  color: rgba(239, 223, 174, 0.82);
}

.mv-card__hint {
  color: rgba(206, 219, 201, 0.48);
}

.mv-card__title {
  display: -webkit-box;
  overflow: hidden;
  margin: 0;
  color: rgba(248, 238, 211, 0.98);
  font-size: 15px;
  line-height: 1.25;
  letter-spacing: 0;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.mv-card__artist,
.mv-card__subline {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mv-card__artist {
  margin: 0;
  color: rgba(232, 221, 191, 0.68);
  font-size: 11px;
}

.mv-card__subline {
  color: rgba(206, 219, 201, 0.42);
  font-size: 10px;
}

.mv-card__action {
  width: 22px;
  height: 22px;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  background: rgba(239, 229, 193, 0.08);
  color: rgba(248, 238, 211, 0.88);
}

.mv-card__action-icon {
  width: 11px;
  height: 11px;
  margin-left: 1px;
}

:global(html[data-music-theme='浅色'] .mv-card){
  border-color: rgba(255, 255, 255, 0.58);
  background:
    radial-gradient(circle at 16% 12%, rgba(255, 255, 255, 0.38), transparent 28%),
    linear-gradient(180deg, rgba(252, 254, 253, 0.50), rgba(232, 244, 241, 0.30));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.62),
    0 14px 34px rgba(52, 86, 81, 0.10);
}

:global(html[data-music-theme='浅色'] .mv-card:hover),
:global(html[data-music-theme='浅色'] .mv-card:focus-visible){
  border-color: rgba(95, 153, 148, 0.18);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.72),
    0 20px 40px rgba(52, 86, 81, 0.14);
}

:global(html[data-music-theme='浅色'] .mv-card__cover){
  filter: saturate(0.78) brightness(1.04) contrast(0.94);
}

:global(html[data-music-theme='浅色'] .mv-card__metric){
  border-color: rgba(255, 255, 255, 0.24);
  background: rgba(5, 18, 16, 0.50);
  color: rgba(255, 255, 255, 0.92);
}

:global(html[data-music-theme='浅色'] .mv-card__spotlight){
  background:
    radial-gradient(circle at 20% 10%, rgba(255, 255, 255, 0.12), transparent 24%),
    linear-gradient(180deg, rgba(5, 20, 18, 0.01) 0%, rgba(5, 20, 18, 0.08) 46%, rgba(3, 13, 12, 0.58) 100%);
}

:global(html[data-music-theme='浅色'] .mv-card__shadow){
  background:
    linear-gradient(180deg, rgba(4, 16, 14, 0) 48%, rgba(4, 16, 14, 0.16) 66%, rgba(3, 13, 12, 0.64) 100%),
    linear-gradient(90deg, rgba(95, 153, 148, 0.10), rgba(145, 187, 181, 0.08));
}

:global(html[data-music-theme='浅色'] .mv-card__body){
  background:
    radial-gradient(circle at 18% 0%, rgba(255, 255, 255, 0.40), transparent 32%),
    radial-gradient(circle at 82% 10%, rgba(95, 153, 148, 0.10), transparent 28%),
    linear-gradient(180deg, rgba(252, 254, 253, 0.62), rgba(232, 244, 241, 0.46));
}

:global(html[data-music-theme='浅色'] .mv-card__badge){
  border-color: rgba(95, 153, 148, 0.16);
  background: rgba(95, 153, 148, 0.10);
  color: #2f6f6a;
}

:global(html[data-music-theme='浅色'] .mv-card__hint),
:global(html[data-music-theme='浅色'] .mv-card__artist),
:global(html[data-music-theme='浅色'] .mv-card__subline){
  color: rgba(75, 102, 98, 0.58);
}

:global(html[data-music-theme='浅色'] .mv-card__title){
  color: #263f3d;
}

:global(html[data-music-theme='浅色'] .mv-card__action){
  background: rgba(95, 153, 148, 0.12);
  color: #2f6f6a;
}

@media (max-width: 640px) {
  .mv-card__body {
    min-height: 110px;
    padding: 11px;
  }

  .mv-card__title {
    font-size: 15px;
  }
}
</style>
