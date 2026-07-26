<script setup lang="ts">
import { ChevronLeft, ChevronRight, Clapperboard, Disc3, LibraryBig, Play } from 'lucide-vue-next'
import type { SearchCategory } from '@/api/search'
import type { SearchTypeOption } from '../types'

// 工具栏只负责展示当前状态并向外派发交互事件，
// 不直接依赖路由或请求逻辑，保持为纯展示组件。
defineProps<{
  activeType: SearchCategory
  canPlayAll: boolean
  currentPage: number
  formattedTotalCount: string
  hasKeyword: boolean
  hasNextPage: boolean
  hasPreviousPage: boolean
  options: SearchTypeOption[]
  searchKeyword: string
  totalPages: number
}>()

const emit = defineEmits<{
  (event: 'change-page', page: number): void
  (event: 'play-all'): void
  (event: 'switch-type', type: SearchCategory): void
}>()
</script>

<template>
  <header class="search-toolbar">
    <div class="search-toolbar__left">
      <div class="search-tabs" role="tablist" aria-label="搜索类型">
        <button
          v-for="option in options"
          :key="option.value"
          class="search-tabs__item"
          :class="{ 'search-tabs__item--active': option.value === activeType }"
          :aria-selected="option.value === activeType"
          role="tab"
          type="button"
          @click="emit('switch-type', option.value)"
        >
          <Disc3 v-if="option.value === 'song'" class="search-tabs__icon" :stroke-width="1.85" />
          <LibraryBig v-else-if="option.value === 'playlist'" class="search-tabs__icon" :stroke-width="1.85" />
          <Clapperboard v-else class="search-tabs__icon" :stroke-width="1.85" />
          <span>{{ option.label }}</span>
        </button>
      </div>
    </div>

    <div v-if="hasKeyword" class="search-toolbar__right">
      <button
        v-if="activeType === 'song'"
        class="search-toolbar__play-all"
        type="button"
        :disabled="!canPlayAll"
        @click="emit('play-all')"
      >
        <Play class="search-toolbar__play-icon" :stroke-width="2" />
        <span>播放全部</span>
      </button>

      <div class="search-toolbar__query">
        <span>搜索</span>
        <strong>"{{ searchKeyword }}"</strong>
      </div>
      <div class="search-toolbar__count">{{ formattedTotalCount }} 条结果</div>

      <div class="search-pager" aria-label="分页">
        <button
          class="search-pager__button"
          type="button"
          :disabled="!hasPreviousPage"
          @click="emit('change-page', currentPage - 1)"
        >
          <ChevronLeft :stroke-width="1.9" />
        </button>
        <span class="search-pager__label">{{ currentPage }} / {{ totalPages }}</span>
        <button
          class="search-pager__button"
          type="button"
          :disabled="!hasNextPage"
          @click="emit('change-page', currentPage + 1)"
        >
          <ChevronRight :stroke-width="1.9" />
        </button>
      </div>
    </div>
  </header>
</template>

<style scoped lang="scss">
.search-toolbar {
  position: relative;
  z-index: 1;
  display: flex;
  justify-content: space-between;
  gap: 18px;
  align-items: center;
  padding-bottom: 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.search-toolbar__left,
.search-toolbar__right {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 14px;
}

.search-tabs {
  display: inline-flex;
  align-items: center;
  width: 196px;
  gap: 4px;
  padding: 4px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.06);
}

.search-tabs__item {
  height: 32px;
  min-width: 0;
  flex: 1;
  padding: 0 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--app-ink-muted);
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition:
    color 180ms ease,
    background 180ms ease,
    box-shadow 180ms ease;
}

.search-tabs__item:hover {
  color: rgba(250, 252, 255, 0.9);
}

.search-tabs__item--active {
  color: rgba(255, 242, 204, 0.96);
  background: linear-gradient(135deg, rgba(216, 168, 102, 0.28), rgba(101, 142, 116, 0.24));
  box-shadow: 0 8px 18px rgba(0, 10, 7, 0.18);
}

.search-tabs__icon {
  width: 12px;
  height: 12px;
  flex: none;
}

.search-toolbar__right {
  flex-wrap: wrap;
  justify-content: flex-end;
}

.search-toolbar__play-all {
  height: 34px;
  padding: 0 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border: 0;
  border-radius: 999px;
  background: linear-gradient(135deg, #d6a866, #6f8e72);
  color: #10221c;
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  box-shadow: 0 10px 18px rgba(216, 168, 102, 0.18);
}

.search-toolbar__play-all:disabled {
  cursor: not-allowed;
  opacity: 0.45;
  box-shadow: none;
}

.search-toolbar__play-icon {
  width: 12px;
  height: 12px;
  flex: none;
}

.search-toolbar__query,
.search-toolbar__count {
  color: var(--app-ink-soft);
  font-size: 12px;
  white-space: nowrap;
}

.search-toolbar__query {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: min(28vw, 220px);
  overflow: hidden;
}

.search-toolbar__query strong {
  color: #fff;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  line-height: 1.2;
  letter-spacing: -0.01em;
}

.search-pager {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.06);
}

.search-pager__button {
  width: 28px;
  height: 28px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: rgba(240, 244, 255, 0.82);
  cursor: pointer;
}

.search-pager__button:disabled {
  cursor: not-allowed;
  opacity: 0.28;
}

.search-pager__label {
  min-width: 52px;
  color: rgba(244, 247, 255, 0.88);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  text-align: center;
}

:global(html[data-music-theme='浅色'] .search-toolbar){
  border-bottom-color: rgba(95, 153, 148, 0.12);
}

:global(html[data-music-theme='浅色'] .search-tabs),
:global(html[data-music-theme='浅色'] .search-pager){
  border-color: rgba(255, 255, 255, 0.62) !important;
  background: rgba(225, 241, 238, 0.52) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.66),
    0 8px 20px rgba(52, 86, 81, 0.06) !important;
}

:global(html[data-music-theme='浅色'] .search-tabs__item){
  color: rgba(38, 63, 61, 0.58) !important;
}

:global(html[data-music-theme='浅色'] .search-tabs__item:hover){
  color: #263f3d !important;
  background: rgba(255, 255, 255, 0.32);
}

:global(html[data-music-theme='浅色'] .search-tabs__item--active){
  color: #2f6f6a !important;
  background:
    radial-gradient(circle at 32% 18%, rgba(255, 255, 255, 0.78), transparent 48%),
    rgba(252, 254, 253, 0.86) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.86),
    0 8px 18px rgba(52, 86, 81, 0.08) !important;
}

:global(html[data-music-theme='浅色'] .search-toolbar__play-all){
  background: linear-gradient(135deg, rgba(95, 153, 148, 0.94), rgba(145, 187, 181, 0.84)) !important;
  color: #f7fbfa !important;
  box-shadow: 0 10px 22px rgba(95, 153, 148, 0.18) !important;
}

:global(html[data-music-theme='浅色'] .search-toolbar__query),
:global(html[data-music-theme='浅色'] .search-toolbar__count),
:global(html[data-music-theme='浅色'] .search-pager__label){
  color: rgba(38, 63, 61, 0.62) !important;
}

:global(html[data-music-theme='浅色'] .search-toolbar__query strong){
  color: #263f3d !important;
}

:global(html[data-music-theme='浅色'] .search-pager__button){
  color: rgba(38, 63, 61, 0.68) !important;
}

:global(html[data-music-theme='浅色'] .search-pager__button:hover:not(:disabled)),
:global(html[data-music-theme='浅色'] .search-pager__button:focus-visible:not(:disabled)){
  background: rgba(252, 254, 253, 0.78) !important;
  color: #2f6f6a !important;
}

@media (max-width: 1200px) {
  .search-toolbar {
    align-items: start;
  }

  .search-toolbar,
  .search-toolbar__right {
    display: grid;
  }

  .search-toolbar__right {
    justify-content: start;
  }
}

@media (max-width: 960px) {
  .search-tabs {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .search-tabs__item {
    justify-content: center;
  }
}

@media (max-width: 720px) {
  .search-toolbar__query strong {
    font-size: 14px;
  }
}

@media (max-width: 560px) {
  .search-toolbar__query,
  .search-toolbar__count {
    font-size: 12px;
  }

  .search-toolbar__query strong {
    font-size: 14px;
  }

  .search-toolbar__right {
    gap: 10px;
  }

  .search-pager {
    width: 100%;
    justify-content: space-between;
  }
}
</style>
