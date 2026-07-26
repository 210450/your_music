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
        <span class="entry-page__brand-mark" aria-hidden="true">
          <span class="entry-page__brand-disc">
            <span class="entry-page__brand-disc-core"></span>
            <span class="entry-page__brand-disc-hole"></span>
          </span>
        </span>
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
        <span class="entry-page__eyebrow">JIANGNAN MUSIC COLLECTION</span>
        <h1>江南乐府</h1>
        <p class="entry-page__subtitle">在诗意的江南，聆听岁月的声音</p>

        <p class="entry-page__lead">
          一叶轻舟，一段旧梦。以月白雾青收拢江南声景，
          在水墨与旋律之间，找到属于此刻的安静。
        </p>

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

      <aside class="entry-page__featured" aria-label="今日雅集">
        <div class="entry-page__featured-head">
          <div>
            <span>今日雅集</span>
            <strong>水墨江南</strong>
          </div>
          <span class="entry-page__featured-index">01 / 03</span>
        </div>

        <button class="entry-page__featured-art" type="button" @click="openPlayer">
          <img src="/jiangnan/jiangnan-home-banner-v2.png" alt="江南水乡与石拱桥" />
          <span class="entry-page__featured-art-copy">
            <small>EDITOR'S PICK</small>
            <strong>烟雨入江南，轻舟过画桥</strong>
          </span>
          <span class="entry-page__featured-play" aria-hidden="true">
            <Play />
          </span>
        </button>

        <div class="entry-page__track-list">
          <button type="button" @click="openPlayer">
            <img src="/jiangnan/jiangnan-cover-bridge-v2.png" alt="江南听雨封面" />
            <span><strong>江南听雨</strong><small>古桥 · 雨声 · 轻舟</small></span>
            <em>04:36</em>
          </button>
          <button type="button" @click="openPlayer">
            <img src="/jiangnan/jiangnan-cover-lotus-v2.png" alt="荷塘月色封面" />
            <span><strong>荷塘月色</strong><small>荷香 · 清风 · 月白</small></span>
            <em>03:58</em>
          </button>
        </div>
      </aside>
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
  width: 46px;
  height: 46px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(233, 241, 236, 0.18);
  border-radius: 50%;
  background:
    radial-gradient(circle at 32% 28%, rgba(255, 255, 255, 0.18), transparent 18%),
    linear-gradient(135deg, rgba(20, 41, 36, 0.92), rgba(10, 22, 19, 0.96));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    0 10px 24px rgba(5, 17, 15, 0.22);
}

.entry-page__brand-disc {
  position: relative;
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background:
    radial-gradient(circle at 50% 50%, rgba(245, 248, 246, 0.92) 0 14%, transparent 14% 16%, rgba(233, 241, 236, 0.12) 16% 17%, transparent 17% 23%, rgba(233, 241, 236, 0.08) 23% 24%, transparent 24% 100%),
    conic-gradient(from 210deg, rgba(241, 227, 203, 0.9), rgba(150, 182, 166, 0.84), rgba(241, 227, 203, 0.9));
  box-shadow:
    inset 0 0 0 5px rgba(10, 22, 19, 0.96),
    inset 0 0 0 9px rgba(233, 241, 236, 0.05);
}

.entry-page__brand-disc::before {
  content: '';
  position: absolute;
  inset: 5px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.12);
  opacity: 0.8;
}

.entry-page__brand-disc-core {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: linear-gradient(135deg, rgba(241, 227, 203, 0.98), rgba(194, 178, 142, 0.84));
  box-shadow: 0 0 0 4px rgba(8, 18, 16, 0.9);
}

.entry-page__brand-disc-hole {
  position: absolute;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: rgba(10, 22, 19, 0.94);
}

.entry-page__brand strong {
  display: block;
  color: rgba(248, 241, 220, 0.96);
  font-size: clamp(18px, 1.6vw, 24px);
  letter-spacing: 0.08em;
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

/* 月白雾青概念稿：入口页与播放器内页共用同一套玻璃与水墨语言。 */
.entry-page {
  background:
    radial-gradient(circle at 74% 10%, rgba(255, 255, 255, 0.88), transparent 30%),
    radial-gradient(circle at 12% 86%, rgba(105, 159, 151, 0.12), transparent 34%),
    linear-gradient(135deg, #f6f9f8 0%, #edf5f3 52%, #e5efed 100%);
  color: #234745;
}

.entry-page::before,
.entry-page::after {
  content: '';
  position: absolute;
  z-index: 0;
  pointer-events: none;
}

.entry-page::before {
  inset: 0;
  background:
    linear-gradient(90deg, rgba(255, 255, 255, 0.48), transparent 28%, transparent 72%, rgba(255, 255, 255, 0.26)),
    linear-gradient(180deg, rgba(255, 255, 255, 0.26), transparent 34%, rgba(208, 229, 225, 0.14));
}

.entry-page::after {
  right: -9vw;
  bottom: -13vw;
  width: 38vw;
  aspect-ratio: 1;
  border: 1px solid rgba(70, 127, 122, 0.08);
  border-radius: 50%;
  box-shadow:
    0 0 0 54px rgba(255, 255, 255, 0.05),
    0 0 0 108px rgba(70, 127, 122, 0.025);
}

.entry-page__bg {
  background-image:
    linear-gradient(90deg, rgba(249, 252, 251, 0.68) 0%, rgba(249, 252, 251, 0.18) 42%, rgba(247, 251, 250, 0.10) 72%, rgba(240, 248, 246, 0.30) 100%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.20), rgba(231, 242, 239, 0.08)),
    url('/jiangnan/jiangnan-moon-white-watercolor.png');
  background-position: center;
  background-size: cover;
  filter: saturate(0.86) brightness(1.01) contrast(0.96);
  transform: scale(1.01);
  animation: entry-scene-breathe-light 28s ease-in-out infinite alternate;
}

.entry-page__rain {
  background-image: repeating-linear-gradient(
    106deg,
    transparent 0 78px,
    rgba(66, 119, 112, 0.05) 79px 80px,
    transparent 81px 176px
  );
  opacity: 0.03;
}

.entry-page__rain--far {
  opacity: 0.018;
}

.entry-page__light {
  background: rgba(255, 255, 255, 0.72);
  filter: blur(72px);
  opacity: 0.62;
}

.entry-page__water {
  background:
    repeating-linear-gradient(0deg, transparent 0 20px, rgba(70, 127, 122, 0.035) 21px, transparent 23px),
    radial-gradient(ellipse at 52% 42%, rgba(126, 178, 170, 0.10), transparent 32%),
    linear-gradient(180deg, transparent, rgba(199, 222, 218, 0.16));
  opacity: 0.42;
  mix-blend-mode: normal;
}

.entry-page__willow {
  opacity: 0.08;
  filter: saturate(0.74);
}

.entry-page__header {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  min-height: 68px;
  padding: 9px 12px 9px 14px;
  border: 1px solid rgba(255, 255, 255, 0.84);
  border-radius: 28px;
  background: rgba(252, 254, 253, 0.56);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.92),
    0 18px 42px rgba(54, 93, 88, 0.09);
  backdrop-filter: blur(18px) saturate(0.90);
}

.entry-page__brand {
  display: inline-flex;
  align-items: center;
  gap: 11px;
}

.entry-page__brand-mark {
  width: 46px;
  height: 46px;
  border-color: rgba(255, 255, 255, 0.92);
  background:
    radial-gradient(circle at 32% 28%, rgba(255, 255, 255, 0.88), transparent 24%),
    linear-gradient(135deg, rgba(243, 250, 248, 0.96), rgba(212, 232, 228, 0.90));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.94),
    0 10px 24px rgba(54, 93, 88, 0.12);
}

.entry-page__brand-disc {
  background:
    radial-gradient(circle at 50% 50%, #f8fcfb 0 14%, transparent 14% 16%, rgba(47, 111, 106, 0.16) 16% 17%, transparent 17% 23%, rgba(47, 111, 106, 0.10) 23% 24%, transparent 24% 100%),
    conic-gradient(from 210deg, #4b918b, #8db9b3, #4b918b);
  box-shadow:
    inset 0 0 0 5px rgba(248, 252, 251, 0.96),
    inset 0 0 0 9px rgba(47, 111, 106, 0.08);
}

.entry-page__brand-disc-core {
  background: linear-gradient(135deg, #f8fcfb, #cde3df);
  box-shadow: 0 0 0 4px rgba(60, 126, 120, 0.86);
}

.entry-page__brand-disc-hole {
  background: #3c7e78;
}

.entry-page__brand strong {
  color: #224844;
  font-family: var(--font-display);
}

.entry-page__brand small {
  color: rgba(47, 94, 89, 0.56);
}

.entry-page__nav {
  color: rgba(52, 84, 80, 0.62);
}

.entry-page__nav a:first-child {
  color: #285d58;
}

.entry-page__nav a:first-child::after {
  background: #5b9994;
}

.entry-page__nav a:hover,
.entry-page__nav a:focus-visible {
  outline: none;
  color: #2f6f6a;
}

.entry-page__search,
.entry-page__account {
  border-color: rgba(255, 255, 255, 0.86);
  background: rgba(252, 254, 253, 0.68);
  color: rgba(42, 86, 81, 0.68);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.92),
    0 8px 20px rgba(54, 93, 88, 0.08);
}

.entry-page__content {
  display: grid;
  grid-template-columns: minmax(0, 1.04fr) minmax(380px, 0.86fr);
  gap: clamp(44px, 6vw, 104px);
  padding-inline: clamp(20px, 5vw, 92px);
}

.entry-page__copy {
  max-width: 650px;
  padding-bottom: 0;
}

.entry-page__eyebrow {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 12px;
  border: 1px solid rgba(76, 137, 130, 0.14);
  border-radius: 999px;
  background: rgba(252, 254, 253, 0.54);
  color: rgba(47, 111, 106, 0.70);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 10px;
  letter-spacing: 0.18em;
  box-shadow: 0 8px 20px rgba(54, 93, 88, 0.06);
  backdrop-filter: blur(12px);
}

.entry-page__copy h1 {
  margin-top: 22px;
  color: #1f4743;
  font-family: var(--font-display);
  font-size: clamp(58px, 6.4vw, 104px);
  font-weight: 700;
  letter-spacing: 0.06em;
  text-shadow: 0 4px 18px rgba(255, 255, 255, 0.62);
}

.entry-page__subtitle {
  margin-top: 18px;
  color: rgba(37, 76, 72, 0.78);
  font-family: var(--font-display);
  font-size: clamp(18px, 1.7vw, 27px);
  letter-spacing: 0.12em;
}

.entry-page__lead {
  max-width: 540px;
  margin: 22px 0 0;
  color: rgba(53, 86, 82, 0.58);
  font-size: 14px;
  line-height: 2;
  letter-spacing: 0.04em;
}

.entry-page__actions {
  margin-top: 30px;
}

.entry-page__primary {
  min-width: 158px;
  border: 1px solid rgba(255, 255, 255, 0.72);
  border-radius: 999px;
  background:
    radial-gradient(circle at 30% 20%, rgba(255, 255, 255, 0.34), transparent 32%),
    linear-gradient(135deg, #69a7a1, #3f8580);
  color: #f8fcfb;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.54),
    0 16px 32px rgba(61, 132, 126, 0.20);
}

.entry-page__listen {
  padding: 0 15px 0 8px;
  border: 1px solid rgba(255, 255, 255, 0.78);
  border-radius: 999px;
  background: rgba(252, 254, 253, 0.50);
  color: rgba(38, 79, 75, 0.76);
  box-shadow: 0 10px 24px rgba(54, 93, 88, 0.07);
  backdrop-filter: blur(14px);
}

.entry-page__listen-icon {
  border-color: rgba(74, 137, 130, 0.16);
  background: rgba(92, 158, 151, 0.10);
  color: #397d77;
}

.entry-page__featured {
  width: min(470px, 100%);
  justify-self: end;
  padding: 18px;
  border: 1px solid rgba(255, 255, 255, 0.86);
  border-radius: 30px;
  background:
    radial-gradient(circle at 86% 4%, rgba(255, 255, 255, 0.72), transparent 34%),
    linear-gradient(180deg, rgba(252, 254, 253, 0.72), rgba(232, 244, 241, 0.52));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.94),
    0 30px 64px rgba(54, 93, 88, 0.14);
  backdrop-filter: blur(18px) saturate(0.90);
}

.entry-page__featured-head {
  min-height: 48px;
  padding: 0 3px 13px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.entry-page__featured-head > div {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.entry-page__featured-head span,
.entry-page__featured-head strong {
  display: block;
}

.entry-page__featured-head span {
  color: rgba(56, 104, 98, 0.54);
  font-size: 10px;
  letter-spacing: 0.16em;
}

.entry-page__featured-head strong {
  color: #264c48;
  font-family: var(--font-display);
  font-size: 20px;
  letter-spacing: 0.08em;
}

.entry-page__featured-index {
  font-family: Georgia, 'Times New Roman', serif;
  font-variant-numeric: tabular-nums;
}

.entry-page__featured-art {
  position: relative;
  width: 100%;
  aspect-ratio: 1.62;
  padding: 0;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.90);
  border-radius: 22px;
  background: rgba(226, 241, 237, 0.62);
  color: inherit;
  cursor: pointer;
  box-shadow: 0 18px 34px rgba(54, 93, 88, 0.12);
}

.entry-page__featured-art::after {
  content: '';
  position: absolute;
  inset: 0;
  background:
    linear-gradient(90deg, rgba(235, 246, 243, 0.88), rgba(235, 246, 243, 0.12) 60%),
    linear-gradient(180deg, transparent 50%, rgba(39, 78, 73, 0.18));
}

.entry-page__featured-art img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: saturate(0.84) brightness(1.01) contrast(0.96);
  transition: transform 500ms ease;
}

.entry-page__featured-art:hover img {
  transform: scale(1.035);
}

.entry-page__featured-art-copy,
.entry-page__featured-play {
  position: absolute;
  z-index: 2;
}

.entry-page__featured-art-copy {
  left: 22px;
  bottom: 22px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  text-align: left;
}

.entry-page__featured-art-copy small {
  color: rgba(47, 111, 106, 0.68);
  font-size: 9px;
  letter-spacing: 0.16em;
}

.entry-page__featured-art-copy strong {
  max-width: 230px;
  color: #214844;
  font-family: var(--font-display);
  font-size: 17px;
  line-height: 1.55;
}

.entry-page__featured-play {
  right: 18px;
  bottom: 18px;
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(255, 255, 255, 0.72);
  border-radius: 50%;
  background: rgba(67, 139, 133, 0.86);
  color: white;
  box-shadow: 0 10px 22px rgba(54, 105, 100, 0.22);
  backdrop-filter: blur(10px);
}

.entry-page__featured-play svg {
  width: 17px;
  height: 17px;
  margin-left: 2px;
}

.entry-page__track-list {
  display: grid;
  gap: 5px;
  margin-top: 10px;
}

.entry-page__track-list button {
  min-width: 0;
  min-height: 58px;
  padding: 7px 9px;
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  border: 0;
  border-radius: 16px;
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;
  transition: background 180ms ease, transform 180ms ease;
}

.entry-page__track-list button:hover,
.entry-page__track-list button:focus-visible {
  outline: none;
  background: rgba(88, 151, 144, 0.09);
  transform: translateY(-1px);
}

.entry-page__track-list img {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  object-fit: cover;
  box-shadow: 0 8px 18px rgba(54, 93, 88, 0.12);
}

.entry-page__track-list button > span {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.entry-page__track-list strong,
.entry-page__track-list small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.entry-page__track-list strong {
  color: #2b504c;
  font-size: 13px;
}

.entry-page__track-list small,
.entry-page__track-list em {
  color: rgba(58, 94, 90, 0.52);
  font-size: 10px;
  font-style: normal;
}

.entry-page__footer {
  color: rgba(47, 94, 89, 0.52);
}

@keyframes entry-scene-breathe-light {
  from { transform: scale(1.01) translate3d(-0.2%, 0, 0); }
  to { transform: scale(1.025) translate3d(0.25%, -0.15%, 0); }
}

@media (max-width: 1040px) {
  .entry-page__header {
    grid-template-columns: auto auto;
  }

  .entry-page__content {
    grid-template-columns: minmax(0, 1fr) minmax(330px, 0.72fr);
    gap: 28px;
    padding-inline: 14px;
  }

  .entry-page__lead {
    max-width: 480px;
  }
}

@media (max-width: 780px) {
  .entry-page {
    height: auto;
    min-height: 100dvh;
    overflow-y: auto;
  }

  .entry-page__content {
    grid-template-columns: 1fr;
    align-content: center;
    gap: 34px;
    padding: 26px 4px 34px;
  }

  .entry-page__copy {
    text-align: center;
  }

  .entry-page__lead {
    margin-inline: auto;
  }

  .entry-page__actions {
    justify-content: center;
  }

  .entry-page__featured {
    width: min(520px, 100%);
    justify-self: center;
  }
}

@media (max-height: 760px) and (min-width: 781px) {
  .entry-page__content {
    gap: 36px;
  }

  .entry-page__copy h1 {
    margin-top: 12px;
    font-size: clamp(50px, 5.4vw, 78px);
  }

  .entry-page__subtitle {
    margin-top: 12px;
  }

  .entry-page__lead {
    margin-top: 14px;
    line-height: 1.75;
  }

  .entry-page__actions {
    margin-top: 18px;
  }

  .entry-page__featured {
    width: min(410px, 100%);
    padding: 14px;
  }

  .entry-page__featured-head {
    min-height: 40px;
    padding-bottom: 9px;
  }

  .entry-page__featured-art {
    aspect-ratio: 1.82;
  }

  .entry-page__track-list button {
    min-height: 50px;
  }

  .entry-page__track-list img {
    width: 38px;
    height: 38px;
  }
}
</style>
