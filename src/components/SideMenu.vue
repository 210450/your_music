<script setup lang="ts">
import {
  Compass,
  Clock,
  FolderOpened,
  TrendCharts,
  VideoPlay,
} from '@element-plus/icons-vue'
import { Heart } from 'lucide-vue-next'
import type { Component } from 'vue'
import { useRoute } from 'vue-router'

// 侧边栏菜单项的数据模型。
// to 表示这是一个可跳转路由。
type MenuItem = {
  label: string
  icon: Component
  to: string
}

const route = useRoute()

// 侧边栏不是把每个按钮直接写死在模板里，
// 而是先整理成分组数据，再通过 v-for 渲染。
// 这样后面增加菜单、调整顺序时，只改配置数据就够了。
const sections: Array<{ title: string; items: MenuItem[] }> = [
  {
    title: '平台首页',
    items: [
      { label: '发现', icon: Compass, to: '/home' },
      { label: '排行榜', icon: TrendCharts, to: '/rankings' },
      { label: '视频', icon: VideoPlay, to: '/mv' },
    ],
  },
  {
    title: '我的音乐',
    items: [
      { label: '本地音乐', icon: FolderOpened, to: '/local-music' },
      { label: '最近播放', icon: Clock, to: '/mini-player' },
      { label: '我的收藏', icon: Heart, to: '/favorite-music' },
    ],
  },
]

// 当前路径与菜单目标路径一致时，高亮对应项。
const isActive = (to: string) => route.path === to
</script>

<template>
  <nav class="menu" aria-label="Sidebar">
    <div class="menu__brand">
      <span class="menu__brand-name">江南乐府</span>
      <span class="menu__brand-sub">JIANGNAN YUEFU</span>
    </div>

    <div class="menu__panel">
      <section
        v-for="section in sections"
        :key="section.title"
        class="menu__section"
        :class="{ 'menu__section--tail': section.title === '系统' }"
      >
        <p class="menu__title">{{ section.title }}</p>

        <div class="menu__group">
          <template v-for="item in section.items" :key="item.label">
            <RouterLink
              :to="item.to"
              class="menu__item"
              :class="{ 'is-active': isActive(item.to) }"
            >
              <component :is="item.icon" class="menu__icon" />
              <span>{{ item.label }}</span>
            </RouterLink>
          </template>
        </div>
      </section>

    </div>
  </nav>
</template>

<style scoped lang="scss">
.menu {
  position: sticky;
  top: 0;
  height: calc(100dvh - var(--layout-player-height, 78px) - var(--layout-player-bottom, 18px) - 34px);
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding-top: 6px;
  overflow: hidden;
}

.menu__brand {
  position: relative;
  padding: 24px 18px 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  text-align: center;
  color: rgba(247, 236, 204, 0.96);
  text-shadow: 0 2px 18px rgba(0, 0, 0, 0.3);
}

.menu__brand::before {
  content: '';
  width: 54px;
  height: 54px;
  margin-bottom: 4px;
  border-radius: 50%;
  border: 1px solid rgba(231, 209, 154, 0.34);
  background:
    radial-gradient(circle at 56% 38%, rgba(232, 206, 143, 0.2), transparent 34%),
    linear-gradient(180deg, rgba(25, 58, 48, 0.9), rgba(8, 30, 26, 0.92));
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.04),
    0 14px 32px rgba(0, 10, 7, 0.34);
}

.menu__brand::after {
  content: '';
  position: absolute;
  top: 39px;
  width: 34px;
  height: 22px;
  border: 2px solid rgba(234, 214, 161, 0.74);
  border-top: 0;
  border-radius: 0 0 14px 14px;
  box-shadow:
    0 -10px 0 -8px rgba(234, 214, 161, 0.88),
    0 -15px 0 -13px rgba(234, 214, 161, 0.62);
  opacity: 0.78;
}

.menu__brand-name {
  font-size: 25px;
  font-weight: 600;
  letter-spacing: 0.16em;
  line-height: 1.1;
}

.menu__brand-sub {
  font-size: 10px;
  font-weight: 500;
  letter-spacing: 0.38em;
  line-height: 1;
  opacity: 0.72;
}

.menu__panel {
  position: relative;
  flex: 1;
  min-height: 0;
  margin: 0 12px 8px;
  padding: 22px 14px 18px;
  display: flex;
  flex-direction: column;
  border-radius: var(--app-radius-xl);
  background:
    linear-gradient(180deg, rgba(21, 50, 43, 0.28), rgba(7, 27, 23, 0.4)),
    radial-gradient(circle at 28% 8%, rgba(218, 195, 133, 0.052), transparent 20%),
    radial-gradient(circle at 84% 22%, rgba(115, 157, 120, 0.062), transparent 24%);
  border: 1px solid rgba(226, 215, 181, 0.08);
  box-shadow:
    0 14px 34px rgba(0, 10, 7, 0.18),
    inset 0 1px 0 rgba(255, 255, 255, 0.04);
  overflow: hidden;
  backdrop-filter: blur(var(--app-glass-blur));
}

.menu__panel::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background:
    linear-gradient(115deg, transparent 18%, rgba(232, 221, 187, 0.05) 22%, transparent 28%),
    linear-gradient(170deg, rgba(142, 167, 137, 0.055) 0 1px, transparent 1px 36px),
    radial-gradient(circle at 22% 14%, rgba(191, 219, 190, 0.06), transparent 16%),
    radial-gradient(circle at 68% 68%, rgba(255, 255, 255, 0.02), transparent 26%);
  background-size: auto, 100% 36px, auto, auto;
  opacity: 0.48;
}

.menu__panel::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 0;
  height: min(46%, 280px);
  pointer-events: none;
  background:
    linear-gradient(180deg, rgba(7, 27, 23, 0) 0%, rgba(6, 24, 20, 0.12) 28%, rgba(3, 13, 11, 0.58) 100%),
    linear-gradient(90deg, rgba(3, 14, 12, 0.36), rgba(6, 27, 22, 0.08) 48%, rgba(3, 13, 11, 0.42)),
    url('/jiangnan/jiangnan-banner-3.png') 43% 74% / cover no-repeat;
  opacity: 0.66;
  filter: saturate(0.82) brightness(0.94) contrast(1.02);
  -webkit-mask-image: linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.82) 18%, #000 100%);
  mask-image: linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.82) 18%, #000 100%);
  mix-blend-mode: screen;
}

.menu__section + .menu__section {
  margin-top: 18px;
}

.menu__section {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
}

.menu__section--tail {
  margin-top: auto;
  padding-top: 20px;
  border-top: 1px solid rgba(216, 225, 210, 0.12);
}

.menu__title {
  margin: 0 0 12px;
  padding: 0 10px;
  color: rgba(229, 213, 170, 0.78);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.14em;
}

.menu__group {
  display: grid;
  gap: 10px;
}

.menu__item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 14px;
  min-height: 46px;
  padding: 0 14px 0 12px;
  color: rgba(235, 229, 205, 0.84);
  border-radius: var(--app-radius-lg);
  border: 1px solid rgba(232, 219, 182, 0.06);
  background: rgba(238, 225, 188, 0.012);
  font-size: 15px;
  font-weight: 600;
  text-decoration: none;
  transition:
    background-color 0.2s ease,
    border-color 0.2s ease,
    color 0.2s ease,
    transform 0.2s ease,
    box-shadow 0.2s ease;
}

.menu__item:hover,
.menu__item:focus-visible,
.menu__item.is-active {
  color: rgba(255, 244, 209, 0.98);
  background:
    linear-gradient(90deg, rgba(207, 175, 104, 0.2), rgba(238, 225, 188, 0.034));
  border-color: rgba(230, 211, 159, 0.2);
  outline: none;
}

.menu__item:hover {
  transform: translateX(2px);
}

.menu__item.is-active {
  background:
    linear-gradient(90deg, rgba(214, 168, 102, 0.24), rgba(232, 221, 187, 0.055));
  box-shadow:
    inset 0 0 0 1px rgba(230, 211, 159, 0.12),
    0 8px 22px rgba(0, 10, 7, 0.2);
}

.menu__icon {
  width: 18px;
  height: 18px;
  flex: none;
  color: rgba(240, 220, 176, 0.95);
}

.menu__item :deep(svg) {
  width: 18px;
  height: 18px;
}

.menu__item span {
  line-height: 1;
}

@media (max-width: 960px) {
  .menu {
    position: static;
    height: auto;
    gap: 10px;
    padding-top: 0;
    overflow: visible;
  }

  .menu__brand {
    padding: 8px 12px 2px;
    gap: 4px;
  }

  .menu__brand::before {
    width: 42px;
    height: 42px;
    margin-bottom: 2px;
  }

  .menu__brand::after {
    top: 27px;
    width: 26px;
    height: 16px;
    border-radius: 0 0 10px 10px;
  }

  .menu__brand-name {
    font-size: 22px;
  }

  .menu__brand-sub {
    font-size: 9px;
    letter-spacing: 0.3em;
  }

  .menu__panel {
    flex: none;
    margin: 0;
    padding: 14px;
  }

  .menu__section + .menu__section {
    margin-top: 12px;
  }

  .menu__title {
    margin-bottom: 8px;
    padding: 0 4px;
    font-size: 11px;
  }

  .menu__group {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }

  .menu__item {
    min-height: 40px;
    justify-content: center;
    gap: 8px;
    padding: 0 8px;
    border-radius: var(--app-radius-md);
    font-size: 13px;
  }

  .menu__item:hover {
    transform: translateY(-1px);
  }

  .menu__icon,
  .menu__item :deep(svg) {
    width: 15px;
    height: 15px;
  }
}

@media (max-width: 420px) {
  .menu__item {
    font-size: 12px;
  }
}
</style>
