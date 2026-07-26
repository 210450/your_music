<template>
  <section class="home" :class="{ 'home--static-preview': isStaticPreview }">
    <div v-if="loading" class="home__state home__state--loading">加载中...</div>
    <div v-else-if="error" class="home__state home__state--error">{{ error }}</div>
    <template v-else>
      <div class="home__content" :inert="isStaticPreview || undefined">
        <BannerList :banners="homeData.banners" />
        <RecomendSongs :recommendedPlaylists="homeData.recommendedPlaylists" />
        <Hotsinger :hotArtists="homeData.hotArtists" />
        <HotSongs :hotSongs="homeData.hotSongs" />
        <EmptyState :hotSongs="homeData.hotSongs" />
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { getHomePage, type HomePageData } from '@/api/home'
import { IS_STATIC_PREVIEW } from '@/config/runtime'
import { STATIC_HOME_PAGE_DATA } from '@/mock/home'
import BannerList from './components/BannerList.vue'
import RecomendSongs from './components/RecomendSongs.vue'
import Hotsinger from './components/Hotsinger.vue'
import HotSongs from './components/HotSongs.vue'
import EmptyState from './components/EmptyState.vue'

const INITIAL_SONG_LIMIT = 8

const loading = ref(true)
const error = ref('')
const homeData = ref<HomePageData>({
  banners: [],
  recommendedPlaylists: [],
  hotArtists: [],
  hotSongs: [],
})
const isStaticPreview = IS_STATIC_PREVIEW

function applyJiangnanHomeData() {
  homeData.value = STATIC_HOME_PAGE_DATA
}

async function loadHomePage() {
  loading.value = true
  error.value = ''
  if (IS_STATIC_PREVIEW) {
    applyJiangnanHomeData()
    loading.value = false
    return
  }

  try {
    const apiHomeData = await getHomePage({
      songLimit: INITIAL_SONG_LIMIT,
    })
    homeData.value = {
      ...apiHomeData,
      banners: STATIC_HOME_PAGE_DATA.banners,
    }
  } catch (err) {
    applyJiangnanHomeData()
    console.warn('Home page API fallback:', err)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadHomePage()
})
</script>

<style lang="scss" scoped>
.home {
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 100%;
  min-height: 100%;
  padding-bottom: 16px;
}

.home__state,
.home__empty {
  display: grid;
  place-items: center;
  min-height: 220px;
  padding: 28px;
  border: 1px solid rgba(233, 241, 236, 0.09);
  border-radius: var(--app-radius-xl);
  background:
    radial-gradient(circle at 18% 18%, rgba(255, 255, 255, 0.032), transparent 18%),
    radial-gradient(circle at 84% 16%, rgba(150, 182, 166, 0.14), transparent 22%),
    linear-gradient(180deg, rgba(37, 66, 59, 0.56), rgba(14, 31, 27, 0.76));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.06),
    0 16px 36px rgba(5, 17, 15, 0.18);
  color: var(--app-ink-soft);
  text-align: center;
  backdrop-filter: blur(calc(var(--app-glass-blur) * 0.72)) saturate(1.02);
}

.home__content {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.home__preview-note {
  padding: 16px 18px;
  border: 1px solid rgba(233, 241, 236, 0.08);
  border-radius: var(--app-radius-lg);
  background:
    radial-gradient(circle at 18% 18%, rgba(255, 255, 255, 0.03), transparent 18%),
    radial-gradient(circle at 88% 8%, rgba(150, 182, 166, 0.1), transparent 20%),
    linear-gradient(180deg, rgba(36, 64, 57, 0.46), rgba(15, 33, 29, 0.68));
  color: var(--app-ink-soft);
  font-size: 13px;
  line-height: 1.75;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.05),
    0 12px 28px rgba(5, 17, 15, 0.14);
}

.home__state--error {
  color: #ffd7e4;
}

:global(html[data-music-theme='浅色'] .home__state),
:global(html[data-music-theme='浅色'] .home__empty) {
  border-color: rgba(255, 255, 255, 0.62);
  background:
    radial-gradient(circle at 18% 18%, rgba(255, 255, 255, 0.34), transparent 20%),
    radial-gradient(circle at 84% 16%, rgba(95, 153, 148, 0.08), transparent 24%),
    rgba(252, 254, 253, 0.44);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.64),
    0 14px 30px rgba(54, 93, 88, 0.08);
  color: rgba(38, 63, 61, 0.72);
}

:global(html[data-music-theme='浅色'] .home__preview-note) {
  border-color: rgba(255, 255, 255, 0.58);
  background:
    radial-gradient(circle at 18% 18%, rgba(255, 255, 255, 0.28), transparent 20%),
    radial-gradient(circle at 88% 8%, rgba(95, 153, 148, 0.08), transparent 22%),
    rgba(252, 254, 253, 0.38);
  color: rgba(38, 63, 61, 0.70);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.58),
    0 10px 24px rgba(54, 93, 88, 0.06);
}

:global(html[data-music-theme='浅色'] .home__state--error) {
  color: #a85f59;
}

.home--static-preview .home__content {
  opacity: 0.94;
}

@media (max-width: 960px) {
  .home {
    min-height: 100%;
  }
}
</style>
