<template>
       <section v-if="!props.hotSongs.length" class="block block--empty">
        <div class="home__empty">
          <span class="home__empty-tag">Next</span>
          <p class="home__empty-text">
            单曲区数据暂时为空时，首页仍会保留完整的导航节奏和内容层级。
          </p>
        </div>
      </section>
</template>

<script setup lang="ts" scoped>
import { type HomeSong } from '@/api/home'
const props = defineProps<{
  hotSongs: HomeSong[]
}>()
</script>

<style lang="scss" scoped>
@use '../home-block.scss' as *;

.home__empty {
  min-height: 0;
  place-items: start;
  gap: 12px;
}

.home__empty-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 64px;
  height: 28px;
  padding: 0 14px;
  border-radius: 999px;
  background: linear-gradient(135deg, var(--app-accent), var(--app-accent-cool));
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.home__empty-text {
  margin: 0;
  color: var(--app-ink-muted);
  font-size: 13px;
  line-height: 1.8;
}
</style>
