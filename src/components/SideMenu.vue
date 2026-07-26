<script setup lang="ts">
import {
  Compass,
  Clock,
  FolderOpened,
  Setting,
  TrendCharts,
  VideoPlay,
} from '@element-plus/icons-vue'
import { Heart } from 'lucide-vue-next'
import type { Component } from 'vue'
import { useRoute } from 'vue-router'

// 侧边栏菜单项的数据模型。
// to 表示这是一个可跳转路由;match 是额外的高亮前缀,
// 用于让详情页(歌单/歌手/专辑/搜索等)仍然点亮所属的菜单项。
type MenuItem = {
  label: string
  icon: Component
  to: string
  match?: string[]
}

const route = useRoute()

// 侧边栏不是把每个按钮直接写死在模板里，
// 而是先整理成分组数据，再通过 v-for 渲染。
// 这样后面增加菜单、调整顺序时，只改配置数据就够了。
const sections: Array<{ title: string; items: MenuItem[] }> = [
  {
    title: '平台首页',
    items: [
      {
        label: '发现',
        icon: Compass,
        to: '/home',
        match: ['/discover', '/playlist', '/artist', '/album', '/search'],
      },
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
  {
    title: '系统',
    items: [{ label: '设置', icon: Setting, to: '/settings' }],
  },
]

// 精确命中或命中 match 前缀时高亮,让详情页也能保留"当前位置"。
const isActive = (item: MenuItem) =>
  route.path === item.to ||
  (item.match?.some((prefix) => route.path.startsWith(prefix)) ?? false)
</script>

<template>
  <nav class="menu" aria-label="侧边导航">
    <div class="menu__panel">
      <div class="menu__brand">
        <span class="menu__brand-mark" aria-hidden="true">
          <svg viewBox="0 0 64 64" role="img">
            <circle cx="32" cy="32" r="29" class="menu__brand-ring" />
            <path class="menu__brand-moon" d="M40.5 15.5c-8.2 2.6-13 11.2-10.4 19.4 2 6.4 7.8 10.7 14.3 11.2A18.5 18.5 0 1 1 40.5 15.5Z" />
            <path class="menu__brand-water" d="M15 40.5c5.6-3.4 11.3-3.4 17 0s11.4 3.4 17 0M18 47c4.6-2.6 9.3-2.6 14 0s9.4 2.6 14 0" />
            <path class="menu__brand-note" d="M35 23v13.5a4.5 4.5 0 1 1-2-3.7V26l10-2.5v10a4.5 4.5 0 1 1-2-3.7V21Z" />
          </svg>
        </span>
        <span class="menu__brand-name">江南乐府</span>
        <span class="menu__brand-sub">JIANGNAN YUEFU</span>
      </div>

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
              :class="{ 'is-active': isActive(item) }"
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
  padding: 18px 18px 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  text-align: center;
  color: rgba(247, 236, 204, 0.96);
  text-shadow: 0 2px 18px rgba(0, 0, 0, 0.3);
}

.menu__brand-mark {
  width: 56px;
  height: 56px;
  margin-bottom: 4px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(243, 224, 180, 0.3);
  border-radius: 50%;
  background:
    radial-gradient(circle at 40% 28%, rgba(255, 241, 208, 0.14), transparent 30%),
    linear-gradient(145deg, rgba(29, 67, 55, 0.98), rgba(7, 27, 23, 0.98));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.1),
    inset 0 -12px 20px rgba(0, 0, 0, 0.2),
    0 18px 36px rgba(0, 10, 7, 0.34);
}

.menu__brand-mark svg {
  width: 48px;
  height: 48px;
  overflow: visible;
}

.menu__brand-ring {
  fill: none;
  stroke: rgba(239, 218, 169, 0.48);
  stroke-width: 1;
}

.menu__brand-moon {
  fill: rgba(238, 215, 161, 0.13);
  stroke: rgba(247, 228, 183, 0.74);
  stroke-width: 1.2;
  stroke-linejoin: round;
}

.menu__brand-water {
  fill: none;
  stroke: rgba(247, 228, 183, 0.82);
  stroke-width: 1.4;
  stroke-linecap: round;
}

.menu__brand-note {
  fill: none;
  stroke: rgba(255, 235, 188, 0.96);
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  filter: drop-shadow(0 0 5px rgba(238, 211, 149, 0.22));
}

.menu__brand-name {
  font-size: 23px;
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
  position: relative;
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

.menu__item::before {
  content: '';
  position: absolute;
  left: 0;
  top: 11px;
  bottom: 11px;
  width: 3px;
  border-radius: 999px;
  opacity: 0;
  transform: scaleY(0.72);
  transition:
    opacity 180ms ease,
    transform 180ms ease;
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

:global(html[data-music-theme='浅色'] .menu__brand) {
  align-items: center;
  padding: 20px 10px 18px;
  gap: 6px;
  color: #2f4d49;
  text-shadow: none;
  text-align: center;
}

:global(html[data-music-theme='浅色'] .menu__brand-mark) {
  width: 56px;
  height: 56px;
  margin-bottom: 4px;
  display: grid;
  border-color: rgba(95, 153, 148, 0.34);
  background:
    radial-gradient(circle at 38% 28%, rgba(255, 255, 255, 0.92), transparent 34%),
    linear-gradient(145deg, rgba(249, 253, 252, 0.82), rgba(224, 241, 237, 0.66));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.92),
    0 12px 26px rgba(54, 93, 88, 0.12);
}

:global(html[data-music-theme='浅色'] .menu__brand-name) {
  font-family: var(--font-display);
  font-size: 24px;
  font-weight: 600;
  letter-spacing: 0.14em;
}

:global(html[data-music-theme='浅色'] .menu__brand-sub) {
  order: initial;
  color: rgba(60, 88, 84, 0.56);
  font-size: 9px;
  letter-spacing: 0.28em;
  opacity: 1;
}

:global(html[data-music-theme='浅色'] .menu__brand-ring) {
  stroke: rgba(56, 101, 95, 0.30);
}

:global(html[data-music-theme='浅色'] .menu__brand-moon) {
  fill: rgba(95, 153, 148, 0.10);
  stroke: rgba(56, 101, 95, 0.62);
}

:global(html[data-music-theme='浅色'] .menu__brand-water),
:global(html[data-music-theme='浅色'] .menu__brand-note) {
  stroke: rgba(56, 101, 95, 0.78);
  filter: none;
}

:global(html[data-music-theme='浅色'] .menu__panel) {
  margin: 0 0 8px;
  padding: 0 8px 18px;
  border-color: rgba(255, 255, 255, 0.64);
  border-radius: 20px;
  background:
    linear-gradient(180deg, rgba(247, 251, 249, 0.88), rgba(228, 240, 236, 0.84)),
    rgba(239, 247, 244, 0.86);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.86),
    inset 0 -1px 0 rgba(255, 255, 255, 0.34),
    0 14px 30px rgba(54, 93, 88, 0.08);
  backdrop-filter: blur(18px) saturate(0.92);
}

:global(html[data-music-theme='浅色'] .menu__panel::before) {
  background:
    linear-gradient(115deg, transparent 18%, rgba(255, 255, 255, 0.34) 22%, transparent 28%),
    linear-gradient(170deg, rgba(77, 128, 121, 0.06) 0 1px, transparent 1px 36px),
    radial-gradient(circle at 22% 14%, rgba(255, 255, 255, 0.24), transparent 16%);
  opacity: 0.18;
}

:global(html[data-music-theme='浅色'] .menu__panel::after) {
  background:
    linear-gradient(180deg, rgba(224, 239, 235, 0) 0%, rgba(218, 235, 230, 0.16) 38%, rgba(180, 211, 203, 0.34) 100%),
    url('/jiangnan/jiangnan-moon-white-watercolor.png') center bottom / cover no-repeat;
  opacity: 0.28;
  filter: saturate(0.80) brightness(0.98) contrast(1.02);
  mix-blend-mode: normal;
}

:global(html[data-music-theme='浅色'] .menu__section--tail) {
  border-top-color: rgba(62, 104, 98, 0.10);
}

:global(html[data-music-theme='浅色'] .menu__title) {
  color: rgba(61, 91, 87, 0.56);
  font-size: 10px;
  letter-spacing: 0.16em;
}

:global(html[data-music-theme='浅色'] .menu__group) {
  gap: 5px;
}

:global(html[data-music-theme='浅色'] .menu__item) {
  min-height: 42px;
  padding: 0 12px;
  border-color: transparent;
  background: transparent;
  color: #506d69;
  font-weight: 650;
  box-shadow: none;
}

:global(html[data-music-theme='浅色'] .menu__item:hover),
:global(html[data-music-theme='浅色'] .menu__item:focus-visible) {
  color: #315f5a;
  background: rgba(95, 153, 148, 0.10);
  border-color: rgba(95, 153, 148, 0.12);
}

:global(html[data-music-theme='浅色'] .menu__item.is-active) {
  color: #294744;
  background: rgba(61, 143, 136, 0.14);
  border-color: rgba(61, 143, 136, 0.16);
  font-weight: 750;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.68),
    0 8px 16px rgba(54, 93, 88, 0.08);
}

:global(html[data-music-theme='浅色'] .menu__item.is-active::before) {
  opacity: 0;
}

:global(html[data-music-theme='浅色'] .menu__icon),
:global(html[data-music-theme='浅色'] .menu__item svg) {
  color: rgba(70, 127, 122, 0.78);
}

:global(html[data-music-theme='浅色'] .menu__item.is-active .menu__icon),
:global(html[data-music-theme='浅色'] .menu__item.is-active svg) {
  color: #467f7a;
}

@media (max-width: 760px) {
  .menu {
    position: static;
    height: auto;
    gap: 10px;
    padding-top: 0;
    overflow: visible;
  }

  .menu__brand {
    min-height: 58px;
    padding: 2px 68px 2px;
    flex-direction: row;
    gap: 10px;
  }

  .menu__brand-mark {
    width: 42px;
    height: 42px;
    margin-bottom: 0;
  }

  .menu__brand-mark svg {
    width: 36px;
    height: 36px;
  }

  .menu__brand-name {
    font-size: 20px;
  }

  .menu__brand-sub {
    display: none;
  }

  .menu__panel {
    flex: none;
    margin: 0;
    padding: 10px;
  }

  .menu__section + .menu__section {
    margin-top: 8px;
  }

  .menu__title {
    display: none;
  }

  .menu__group {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }

  .menu__item {
    min-height: 36px;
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
