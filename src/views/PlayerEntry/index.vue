<template>
  <main class="entry-page" aria-label="江南乐府主入口">
    <div class="entry-page__scene" aria-hidden="true">
      <span class="entry-page__bg"></span>
      <span class="entry-page__willow entry-page__willow--left"></span>
      <span class="entry-page__willow entry-page__willow--right"></span>
      <span class="entry-page__rain entry-page__rain--near"></span>
      <span class="entry-page__rain entry-page__rain--far"></span>
      <span class="entry-page__light"></span>
      <span class="entry-page__water"></span>
    </div>

    <header class="entry-page__header">
      <RouterLink class="entry-page__brand" to="/home" aria-label="进入江南乐府首页">
        <span class="entry-page__brand-mark">府</span>
        <span>
          <strong>江南乐府</strong>
          <small>JIANGNAN YUEFU</small>
        </span>
      </RouterLink>

      <nav class="entry-page__nav" aria-label="入口导航">
        <RouterLink to="/home">发现音乐</RouterLink>
        <RouterLink to="/home">精选歌单</RouterLink>
        <RouterLink to="/rankings">排行榜</RouterLink>
        <RouterLink to="/home">音乐人</RouterLink>
        <RouterLink to="/mv">视频</RouterLink>
      </nav>

      <div class="entry-page__tools">
        <RouterLink class="entry-page__search" to="/search" aria-label="搜索音乐、歌手、专辑">
          <Search aria-hidden="true" />
          <span>搜索音乐、歌手、专辑</span>
        </RouterLink>
        <RouterLink class="entry-page__account" to="/home" aria-label="登录或进入账号">
          <UserRound aria-hidden="true" />
        </RouterLink>
      </div>
    </header>

    <section class="entry-page__content">
      <div class="entry-page__copy">
        <h1>江南乐府</h1>
        <p class="entry-page__subtitle">在诗意的江南，聆听岁月的声音</p>

        <div class="entry-page__actions">
          <button class="entry-page__primary" type="button" @click="enterHome">
            进入江南
            <ArrowRight class="entry-page__button-icon" aria-hidden="true" />
          </button>
          <button class="entry-page__listen" type="button" @click="openPlayer">
            <Play class="entry-page__listen-icon" aria-hidden="true" />
            试听片段
          </button>
        </div>
      </div>

    </section>

    <footer class="entry-page__footer" aria-label="入口状态">
      <span>雨落江南 · 琴声潺潺 · 心随乐动</span>
    </footer>
  </main>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import {
  ArrowRight,
  Play,
  Search,
  UserRound,
} from 'lucide-vue-next'
import { STATIC_HOME_PAGE_DATA } from '@/mock/home'
import { usePlayerStore } from '@/stores/player'
import { buildPlayerTrack } from '@/utils/playerTrack'

const router = useRouter()
const playerStore = usePlayerStore()

const playableSongs = computed(() => STATIC_HOME_PAGE_DATA.hotSongs.filter((song) => song.playable !== false))

function buildQueue() {
  return playableSongs.value.map((song) =>
    buildPlayerTrack({
      id: song.id,
      title: song.name,
      artists: song.artists,
      artistNames: song.artistNames,
      albumId: song.albumId,
      albumName: song.albumName,
      coverUrl: song.coverUrl,
      durationMs: song.duration,
    }),
  )
}

async function enterHome() {
  await router.push('/home')
}

async function openPlayer() {
  if (!playerStore.currentTrack) {
    const queue = buildQueue()

    if (queue.length > 0) {
      void playerStore.playQueue(queue, 0)
    }
  }

  await enterHome()
  playerStore.openDetail()
}
</script>

<style scoped lang="scss">
.entry-page {
  position: relative;
  width: 100%;
  height: 100dvh;
  min-height: 100vh;
  padding: clamp(18px, 2.7vw, 44px);
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  gap: clamp(14px, 1.8vw, 26px);
  overflow: hidden;
  isolation: isolate;
  background:
    radial-gradient(circle at 80% 16%, rgba(255, 255, 255, 0.04), transparent 16%),
    radial-gradient(circle at 20% 78%, rgba(95, 128, 112, 0.28), transparent 26%),
    linear-gradient(180deg, #1e3b35 0%, #15302b 48%, #081613 100%);
  color: rgba(248, 241, 220, 0.94);
}

.entry-page__scene,
.entry-page__scene span {
  position: absolute;
  pointer-events: none;
}

.entry-page__scene {
  inset: 0;
  z-index: -1;
  overflow: hidden;
}

.entry-page__bg {
  inset: 0;
  background-image:
    linear-gradient(90deg, rgba(2, 14, 11, 0.52), rgba(6, 44, 39, 0.05) 45%, rgba(2, 14, 11, 0.28)),
    linear-gradient(180deg, rgba(5, 38, 31, 0.08), rgba(3, 18, 15, 0.26)),
    url('/jiangnan/jiangnan-entry-bg-designed.png');
  background-position: center;
  background-size: cover;
  filter: saturate(1.06) brightness(0.92) contrast(0.98);
  transform: scale(1.04);
  animation: entry-scene-breathe 26s ease-in-out infinite alternate;
}

.entry-page__light {
  left: 18%;
  top: 8%;
  width: 44vw;
  height: 42vh;
  border-radius: 50%;
  background: rgba(145, 179, 160, 0.18);
  filter: blur(48px);
  opacity: 0.22;
  mix-blend-mode: screen;
}

.entry-page__rain {
  inset: -18% -8%;
  background-image:
    repeating-linear-gradient(
      106deg,
      transparent 0 52px,
      rgba(219, 239, 230, 0.08) 53px 54px,
      transparent 55px 138px
    );
  background-size: 220px 340px;
  opacity: 0.06;
  transform: translate3d(3%, -18%, 0);
  animation: entry-rain-fall 5.8s linear infinite;
}

.entry-page__rain--far {
  opacity: 0.03;
  background-size: 320px 460px;
  animation-duration: 8.4s;
  animation-delay: -2.4s;
}

.entry-page__willow {
  top: -10%;
  width: 28vw;
  height: 50vh;
  min-width: 280px;
  opacity: 0.14;
  transform-origin: 12% 0;
  background:
    linear-gradient(98deg, transparent 0 18%, rgba(7, 39, 31, 0.34) 18.2%, transparent 19.2%),
    linear-gradient(92deg, transparent 0 32%, rgba(11, 52, 42, 0.26) 32.2%, transparent 33.1%),
    linear-gradient(86deg, transparent 0 47%, rgba(12, 61, 48, 0.22) 47.2%, transparent 48.1%),
    linear-gradient(78deg, transparent 0 62%, rgba(12, 61, 48, 0.18) 62.2%, transparent 63%),
    radial-gradient(ellipse at 0 0, rgba(14, 74, 58, 0.28), transparent 62%);
  animation: entry-willow-sway 8.8s ease-in-out infinite alternate;
}

.entry-page__water {
  left: 0;
  right: 0;
  bottom: -9%;
  height: 32%;
  background:
    repeating-linear-gradient(0deg, transparent 0 20px, rgba(194, 227, 213, 0.03) 21px, transparent 23px),
    radial-gradient(ellipse at 52% 42%, rgba(165, 218, 197, 0.1), transparent 32%),
    linear-gradient(180deg, transparent, rgba(2, 12, 10, 0.28));
  opacity: 0.28;
  mix-blend-mode: screen;
  animation: entry-water-shimmer 6.8s ease-in-out infinite alternate;
}

.entry-page__header,
.entry-page__footer {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 18px;
}

.entry-page__brand-mark,
.entry-page__search,
.entry-page__account,
.entry-page__primary,
.entry-page__listen-icon {
  backdrop-filter: blur(14px);
}

.entry-page__brand-mark {
  width: 38px;
  height: 38px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(233, 241, 236, 0.18);
  border-radius: 50%;
  color: rgba(247, 236, 204, 0.96);
  background: rgba(12, 34, 30, 0.42);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
  font-size: 17px;
  font-weight: 700;
}

.entry-page__brand strong {
  display: block;
  color: rgba(248, 241, 220, 0.96);
  font-size: clamp(18px, 1.6vw, 24px);
  letter-spacing: 0.04em;
}

.entry-page__brand small {
  display: block;
  margin-top: 2px;
  color: rgba(231, 222, 190, 0.62);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 9px;
  letter-spacing: 0.24em;
}

.entry-page__nav {
  min-height: 40px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: clamp(18px, 2.8vw, 48px);
  color: rgba(234, 226, 201, 0.68);
  font-size: 13px;
}

.entry-page__nav a {
  position: relative;
  padding: 9px 0;
  white-space: nowrap;
}

.entry-page__nav a:first-child {
  color: rgba(248, 241, 220, 0.94);
}

.entry-page__nav a:first-child::after {
  content: '';
  position: absolute;
  left: 6px;
  right: 6px;
  bottom: 0;
  height: 2px;
  border-radius: 999px;
  background: rgba(224, 188, 124, 0.88);
}

.entry-page__tools {
  min-width: 300px;
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
}

.entry-page__search,
.entry-page__account {
  display: inline-flex;
  align-items: center;
  border: 1px solid rgba(233, 241, 236, 0.14);
  background: rgba(8, 26, 22, 0.34);
  color: rgba(232, 224, 198, 0.72);
}

.entry-page__search {
  min-width: 200px;
  min-height: 36px;
  padding: 0 15px;
  gap: 9px;
  border-radius: 999px;
  font-size: 12px;
}

.entry-page__search svg {
  width: 15px;
  height: 15px;
}

.entry-page__account {
  width: 38px;
  height: 38px;
  justify-content: center;
  border-radius: 50%;
  color: rgba(247, 236, 204, 0.88);
}

.entry-page__content {
  position: relative;
  z-index: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  padding-inline: clamp(10px, 4vw, 84px);
}

.entry-page__copy {
  max-width: 620px;
  padding-bottom: clamp(24px, 5vh, 72px);
}

.entry-page__copy h1 {
  margin: 0;
  color: rgba(247, 238, 211, 0.98);
  font-size: clamp(54px, 6.8vw, 112px);
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0;
  text-shadow: 0 5px 22px rgba(0, 10, 7, 0.32);
}

.entry-page__subtitle {
  margin: 24px 0 0;
  color: rgba(244, 238, 216, 0.86);
  font-size: clamp(18px, 2vw, 28px);
  line-height: 1.55;
  letter-spacing: 0.16em;
}

.entry-page__actions {
  margin-top: 40px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 20px;
}

.entry-page__primary,
.entry-page__listen {
  border: 0;
  color: inherit;
  cursor: pointer;
  font: inherit;
}

.entry-page__primary {
  min-width: 150px;
  min-height: 54px;
  padding: 0 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 22px;
  border-radius: 8px;
  background:
    linear-gradient(135deg, rgba(241, 225, 198, 0.98), rgba(194, 178, 142, 0.94));
  color: #12241f;
  box-shadow: 0 18px 34px rgba(0, 10, 7, 0.22);
  font-size: 17px;
  font-weight: 700;
  transition:
    transform 180ms ease,
    background 180ms ease;
}

.entry-page__button-icon {
  width: 18px;
  height: 18px;
}

.entry-page__listen {
  min-height: 54px;
  display: inline-flex;
  align-items: center;
  gap: 12px;
  background: transparent;
  color: rgba(238, 230, 204, 0.86);
  font-size: 15px;
}

.entry-page__listen-icon {
  width: 38px;
  height: 38px;
  padding: 9px;
  border: 1px solid rgba(233, 241, 236, 0.18);
  border-radius: 50%;
  background: rgba(8, 26, 22, 0.28);
}

.entry-page__primary:hover,
.entry-page__primary:focus-visible,
.entry-page__listen:hover,
.entry-page__listen:focus-visible {
  outline: none;
  transform: translateY(-1px);
}

.entry-page__footer {
  justify-content: flex-start;
  padding-left: clamp(6px, 4vw, 78px);
  color: rgba(232, 224, 198, 0.58);
  font-size: 13px;
  letter-spacing: 0.12em;
}

@keyframes entry-scene-breathe {
  from {
    transform: scale(1.04) translate3d(-0.25%, 0, 0);
  }

  to {
    transform: scale(1.055) translate3d(0.35%, -0.25%, 0);
  }
}

@keyframes entry-rain-fall {
  from {
    transform: translate3d(3%, -18%, 0);
  }

  to {
    transform: translate3d(-3%, 8%, 0);
  }
}

@keyframes entry-willow-sway {
  from {
    transform: translate3d(-0.4%, 0, 0) rotate(-1deg) skewX(-0.3deg);
  }

  to {
    transform: translate3d(0.8%, 0.5%, 0) rotate(1.1deg) skewX(0.4deg);
  }
}

@keyframes entry-water-shimmer {
  from {
    opacity: 0.34;
    transform: translate3d(-0.8%, 0, 0) skewX(-0.5deg);
  }

  to {
    opacity: 0.5;
    transform: translate3d(0.8%, -0.8%, 0) skewX(0.5deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .entry-page__bg,
  .entry-page__rain,
  .entry-page__willow,
  .entry-page__water {
    animation: none;
  }
}

@media (max-width: 1280px) {
  .entry-page__tools {
    min-width: auto;
  }

  .entry-page__search span {
    display: none;
  }

  .entry-page__search {
    min-width: 38px;
    width: 38px;
    padding: 0;
    justify-content: center;
  }

  .entry-page__content {
    padding-inline: 12px;
  }
}

@media (max-width: 1040px) {
  .entry-page__nav {
    display: none;
  }

  .entry-page__copy {
    max-width: 650px;
    padding-bottom: 0;
  }
}

@media (max-width: 720px) {
  .entry-page {
    padding: 16px;
  }

  .entry-page__brand {
    min-width: 0;
  }

  .entry-page__tools {
    display: none;
  }

  .entry-page__copy h1 {
    font-size: clamp(48px, 18vw, 76px);
  }

  .entry-page__subtitle {
    margin-top: 18px;
    font-size: clamp(16px, 5vw, 22px);
    letter-spacing: 0.08em;
  }

  .entry-page__actions {
    margin-top: 30px;
    gap: 14px;
  }

  .entry-page__primary {
    min-height: 48px;
    padding: 0 22px;
    font-size: 15px;
  }

  .entry-page__listen {
    min-height: 48px;
    font-size: 14px;
  }

  .entry-page__footer {
    display: none;
  }
}

@media (max-height: 720px) and (min-width: 1041px) {
  .entry-page {
    padding-block: 18px;
  }

  .entry-page__copy h1 {
    font-size: clamp(48px, 5.7vw, 88px);
  }

  .entry-page__subtitle {
    margin-top: 18px;
    font-size: clamp(17px, 1.8vw, 24px);
  }

  .entry-page__actions {
    margin-top: 28px;
  }
}
</style>
