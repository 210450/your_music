<script setup lang="ts">
import { ArrowLeft } from 'lucide-vue-next'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'
import AiAssistantPanel from '@/components/assistant/AiAssistantPanel.vue'
import SideMenu from '@/components/SideMenu.vue'
import PlayerBar from '@/components/PlayerBar.vue'
import PlayerDetailDialog from '@/components/PlayerDetailDialog.vue'
import GlobalSearchDock from '@/components/GlobalSearchDock.vue'
import AuthDialog from '@/components/AuthDialog.vue'
import { useAssistantStore } from '@/stores/assistant'
import { useAuthStore } from '@/stores/auth'
import { usePlayerStore } from '@/stores/player'
import { IS_STATIC_PREVIEW } from '@/config/runtime'

const router = useRouter()
const authStore = useAuthStore()
const assistantStore = useAssistantStore()
const playerStore = usePlayerStore()
const { isPanelOpen } = storeToRefs(assistantStore)
const { isDetailVisible } = storeToRefs(playerStore)

if (!IS_STATIC_PREVIEW) {
  void authStore.initialize()
}

function goBack() {
  if (typeof window !== 'undefined' && window.history.length > 1) {
    router.back()
    return
  }

  void router.push({ name: 'home' })
}
</script>

<template>
  <div class="layout">
    <button
      class="layout__back-button"
      type="button"
      aria-label="返回上一页"
      title="返回上一页"
      @click="goBack"
    >
      <ArrowLeft class="layout__back-icon" :stroke-width="2.2" />
    </button>

    <div class="layout__aurora">
      <span class="light light--willow"></span>
      <span class="light light--lantern"></span>
      <span class="light light--mist"></span>
      <span class="light light--water"></span>
    </div>

    <aside class="layout__aside">
      <SideMenu />
    </aside>

    <section class="layout__main">
      <div class="layout__dock">
        <GlobalSearchDock />
      </div>

      <div class="layout__view">
        <div class="layout__view-scroll">
          <RouterView />
        </div>
      </div>
    </section>

    <div v-if="!isDetailVisible" class="layout__player">
      <PlayerBar />
    </div>

    <Transition name="assistant-backdrop">
      <button
        v-if="isPanelOpen"
        class="layout__assistant-backdrop"
        type="button"
        aria-label="关闭 AI 面板"
        @click="assistantStore.closePanel()"
      ></button>
    </Transition>
    <AiAssistantPanel />

    <AuthDialog />
    <PlayerDetailDialog />
  </div>
</template>

<style scoped lang="scss">
.layout {
  --layout-scene-image: url('/jiangnan/jiangnan-moon-white-watercolor.png');
  --layout-player-height: 82px;
  --layout-player-bottom: 0px;
  position: relative;
  height: 100dvh;
  min-height: 100vh;
  padding: 18px 22px 0;
  display: grid;
  grid-template-columns: 208px minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  grid-template-areas: 'aside main';
  column-gap: 22px;
  row-gap: 0;
  align-items: stretch;
  overflow: hidden;
  isolation: isolate;
  background: var(--app-bg-color);
}

.layout__back-button {
  position: absolute;
  top: 30px;
  left: 252px;
  z-index: 8;
  width: 54px;
  height: 54px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--app-border);
  border-radius: 50%;
  background: rgba(9, 28, 24, 0.74);
  backdrop-filter: blur(12px);
  color: rgba(235, 226, 198, 0.72);
  cursor: pointer;
  transition:
    background 180ms ease,
    color 180ms ease,
    opacity 180ms ease,
    transform 180ms ease;
}

.layout__back-button:hover,
.layout__back-button:focus-visible {
  outline: none;
  transform: translateY(-1px);
  background: rgba(21, 53, 44, 0.92);
  color: rgba(255, 242, 209, 0.92);
  opacity: 1;
}

.layout__back-icon {
  width: 20px;
  height: 20px;
}

.layout::before {
  content: '';
  position: absolute;
  inset: -6%;
  z-index: 0;
  pointer-events: none;
  background:
    linear-gradient(90deg, rgba(2, 11, 9, 0.58) 0%, rgba(4, 20, 16, 0.16) 42%, rgba(2, 10, 8, 0.58) 100%),
    linear-gradient(180deg, rgba(4, 17, 15, 0.08) 0%, rgba(5, 20, 17, 0.18) 52%, rgba(1, 8, 7, 0.68) 100%),
    var(--layout-scene-image) center center / cover no-repeat;
  transform-origin: center center;
  opacity: 0.78;
  filter: blur(16px) saturate(0.68) brightness(0.56) contrast(1.06);
  transform: scale(1.02);
}

.layout::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background:
    radial-gradient(ellipse at 77% 19%, rgba(224, 162, 79, 0.1), transparent 16%),
    radial-gradient(ellipse at 35% 88%, rgba(182, 196, 161, 0.08), transparent 24%),
    linear-gradient(90deg, rgba(3, 15, 13, 0.34) 0%, rgba(3, 16, 13, 0.03) 34%, rgba(3, 14, 12, 0.32) 100%),
    linear-gradient(180deg, rgba(7, 27, 23, 0.08) 0%, rgba(6, 23, 20, 0.01) 40%, rgba(1, 9, 8, 0.56) 100%),
    var(--layout-scene-image) center center / contain no-repeat;
  opacity: 0.98;
  filter: saturate(0.82) brightness(0.84) contrast(0.98);
}

.layout__aurora {
  position: absolute;
  inset: -14% -12%;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
  filter: saturate(0.84);
}

.layout__aurora::before {
  content: '';
  position: absolute;
  inset: 0;
  background:
    linear-gradient(175deg, rgba(226, 232, 205, 0.08) 0 1px, transparent 1px 40px),
    repeating-linear-gradient(0deg, rgba(214, 227, 207, 0.035) 0 1px, transparent 1px 16px),
    radial-gradient(ellipse at 76% 14%, rgba(224, 168, 84, 0.16), transparent 20%),
    radial-gradient(circle at 12% 82%, rgba(97, 133, 109, 0.18), transparent 22%);
  background-size: 100% 40px, 100% 16px, auto, auto;
  opacity: 0.52;
}

.layout__aurora::after {
  content: '';
  position: absolute;
  inset: -10%;
  background:
    linear-gradient(112deg, transparent 32%, rgba(202, 218, 190, 0.11) 48%, transparent 64%),
    linear-gradient(132deg, transparent 56%, rgba(214, 164, 84, 0.1) 72%, transparent 88%),
    radial-gradient(ellipse at 48% 72%, rgba(159, 190, 170, 0.09), transparent 30%);
  filter: blur(34px);
  opacity: 0.34;
}

.light {
  position: absolute;
  top: -18%;
  bottom: -18%;
  width: 240px;
  border-radius: 999px;
  filter: blur(96px);
  opacity: 0.1;
  mix-blend-mode: screen;
}

.light::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(
    180deg,
    transparent 0%,
    rgba(255, 255, 255, 0.1) 18%,
    rgba(255, 255, 255, 0.94) 50%,
    rgba(255, 255, 255, 0.1) 82%,
    transparent 100%
  );
  filter: blur(16px);
  opacity: 0.42;
  -webkit-mask-image: linear-gradient(
    180deg,
    transparent 0%,
    rgba(0, 0, 0, 0.82) 14%,
    #000 28%,
    #000 74%,
    rgba(0, 0, 0, 0.82) 88%,
    transparent 100%
  );
  mask-image: linear-gradient(
    180deg,
    transparent 0%,
    rgba(0, 0, 0, 0.82) 14%,
    #000 28%,
    #000 74%,
    rgba(0, 0, 0, 0.82) 88%,
    transparent 100%
  );
}

.light--willow {
  left: -4%;
  width: 380px;
  opacity: 0.12;
  background: linear-gradient(90deg, rgba(78, 120, 92, 0), rgba(104, 145, 112, 0.7) 50%, rgba(78, 120, 92, 0));
}

.light--lantern {
  right: -3%;
  width: 300px;
  opacity: 0.16;
  background: linear-gradient(90deg, rgba(219, 166, 86, 0), rgba(219, 166, 86, 0.68) 50%, rgba(219, 166, 86, 0));
}

.light--mist {
  left: 46%;
  width: 520px;
  opacity: 0.07;
  background: linear-gradient(90deg, rgba(205, 215, 197, 0), rgba(205, 215, 197, 0.44) 50%, rgba(205, 215, 197, 0));
}

.light--water {
  left: 58%;
  width: 520px;
  opacity: 0.08;
  background: linear-gradient(90deg, rgba(56, 103, 96, 0), rgba(74, 121, 112, 0.44) 50%, rgba(56, 103, 96, 0));
}

.layout__aside,
.layout__main {
  position: relative;
  z-index: 1;
}

.layout__aside {
  grid-area: aside;
  min-height: 0;
  height: 100%;
  padding-bottom: calc(var(--layout-player-height) + var(--layout-player-bottom) + 10px);
  padding-top: 0;
}

.layout__main {
  grid-area: main;
  display: flex;
  flex-direction: column;
  gap: 21px;
  min-width: 0;
  min-height: 0;
  width: min(1320px, 100%);
  justify-self: start;
  padding-bottom: calc(var(--layout-player-height) + var(--layout-player-bottom) + 10px);
  padding-top: 0;
  padding-right: 0;
  overflow: hidden;
}

.layout__dock {
  position: relative;
  z-index: 4;
  display: flex;
  justify-content: flex-end;
  flex: 0 0 auto;
  padding: 0;
}

.layout__player {
  position: fixed;
  left: 22px;
  right: 22px;
  bottom: var(--layout-player-bottom);
  z-index: 3;
}

.layout__assistant-backdrop {
  position: fixed;
  inset: 0;
  z-index: 6;
  border: 0;
  background: rgba(4, 7, 22, 0.34);
  backdrop-filter: blur(4px);
  cursor: default;
}

.layout__view {
  width: 100%;
  min-width: 0;
  min-height: 0;
  flex: 1 1 auto;
  overflow: hidden;
}

.layout__view-scroll {
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  padding-right: 8px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
}

.layout__view-scroll::-webkit-scrollbar {
  width: 10px;
}

.layout__view-scroll::-webkit-scrollbar-thumb {
  border: 2px solid transparent;
  border-radius: 999px;
  background: rgba(222, 207, 166, 0.16);
  background-clip: padding-box;
}

.layout__notice {
  margin: 0 0 18px;
  padding: 14px 18px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  background:
    linear-gradient(180deg, rgba(239, 228, 191, 0.045), rgba(239, 228, 191, 0.015)),
    rgba(10, 31, 27, 0.72);
  color: var(--app-ink-soft);
  font-size: 13px;
  line-height: 1.65;
  box-shadow: 0 10px 24px rgba(0, 10, 7, 0.18);
}

:global(html[data-music-theme='浅色'] .layout) {
  background: var(--app-bg-outer);
}

:global(html[data-music-theme='浅色'] .layout::before) {
  background:
    linear-gradient(
      90deg,
      rgba(238, 247, 244, 0.08) 0%,
      rgba(238, 247, 244, 0.01) 34%,
      transparent 66%,
      rgba(221, 237, 232, 0.06) 100%
    ),
    linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.04) 0%,
      transparent 42%,
      rgba(204, 226, 220, 0.05) 100%
    ),
    var(--layout-scene-image) right center / cover no-repeat;
  opacity: 0.29;
  filter: saturate(0.78) brightness(0.98) contrast(0.92);
  transform: scale(1.004);
}

:global(html[data-music-theme='浅色'] .layout::after) {
  background:
    radial-gradient(ellipse at 74% 10%, rgba(255, 255, 255, 0.06), transparent 32%),
    radial-gradient(ellipse at 8% 82%, rgba(224, 239, 235, 0.08), transparent 30%),
    linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.01) 0%,
      transparent 44%,
      rgba(188, 216, 209, 0.06) 100%
    );
  opacity: 0.30;
  filter: none;
}

/* 浅色主题不再叠加极光，避免整页继续泛白、发灰。 */
:global(html[data-music-theme='浅色'] .layout__aurora) {
  display: none;
}

:global(html[data-music-theme='浅色'] .layout__back-button) {
  border-color: var(--app-glass-border);
  background: rgba(236, 246, 243, 0.72);
  color: var(--app-ink-soft);
  box-shadow: var(--app-shadow-sm);
}

:global(html[data-music-theme='浅色'] .layout__back-button:hover),
:global(html[data-music-theme='浅色'] .layout__back-button:focus-visible) {
  background: var(--app-panel-bg-strong);
  color: var(--app-accent-strong);
}

:global(html[data-music-theme='浅色'] .layout__notice) {
  border-color: var(--app-glass-border);
  background: rgba(232, 244, 240, 0.72);
  color: var(--app-ink-soft);
  box-shadow: var(--app-shadow-sm);
  backdrop-filter: blur(var(--jn-blur-sm));
}

:global(html[data-music-theme='浅色'] .layout__assistant-backdrop) {
  background: rgba(44, 72, 68, 0.12);
  backdrop-filter: blur(3px);
}

:global(html[data-music-theme='浅色'] .layout__view-scroll::-webkit-scrollbar-thumb) {
  background: rgba(81, 128, 121, 0.20);
  background-clip: padding-box;
}

@media (max-width: 760px) {
  .layout {
    --layout-player-bottom: 0px;
    height: auto;
    padding-bottom: calc(var(--layout-player-height) + 24px);
    overflow-x: hidden;
    overflow-y: visible;
    grid-template-columns: 1fr;
    grid-template-rows: auto;
    grid-template-areas:
      'aside'
      'main'
      'player';
    row-gap: 12px;
    padding: 14px 12px 18px;
  }

  .layout__aurora {
    inset: 0;
    overflow: hidden;
  }

  .light {
    filter: blur(72px);
  }

  .layout__back-button {
    top: 12px;
    left: 12px;
  }

  .layout__main {
    width: 100%;
    min-height: auto;
    padding-bottom: 0;
    padding-right: 0;
    overflow: visible;
  }

  .layout__dock {
    position: sticky;
    top: 0;
    padding: 0 0 8px;
  }

  .layout__view {
    flex: none;
    min-height: auto;
    overflow: visible;
  }

  .layout__view-scroll {
    height: auto;
    padding-right: 0;
    overflow: visible;
  }

  .layout__notice {
    margin-bottom: 14px;
  }

  .layout__aside {
    padding-bottom: 0;
    padding-top: 0;
  }

  .layout__player {
    position: fixed;
    left: 12px;
    right: 12px;
    bottom: 0;
    z-index: 5;
  }
}

.assistant-backdrop-enter-active,
.assistant-backdrop-leave-active {
  transition: opacity 180ms ease;
}

.assistant-backdrop-enter-from,
.assistant-backdrop-leave-to {
  opacity: 0;
}

</style>
