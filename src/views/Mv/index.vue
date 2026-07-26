<script setup lang="ts">
import { ChevronLeft, ChevronRight, Compass, Play, RefreshCw, Video } from 'lucide-vue-next'
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  getFeaturedMvs,
  type MvFeaturedCategory,
  type MvFeaturedCollection,
  type MvFeaturedCollectionInfo,
  type MvFeaturedItem,
} from '@/api/mv'
import MvFeaturedCard from './components/MvFeaturedCard.vue'
import MvPlayerDialog from './components/MvPlayerDialog.vue'
import {
  FRIENDLY_CONTENT_DISCOVER_LABEL,
  FRIENDLY_CONTENT_ERROR_DESCRIPTION,
  FRIENDLY_CONTENT_ERROR_TITLE,
  FRIENDLY_CONTENT_RETRY_LABEL,
  logFriendlyContentError,
} from '@/utils/friendlyError'
import { formatDurationMs } from '@/utils/playerTrack'

// 这一组默认分类有两个作用：
// 1. 首屏渲染时，在接口还没回来之前先让顶部 tab 和文案有稳定骨架
// 2. 即使后端接口异常，页面也不会因为分类为空而完全失去结构
const DEFAULT_CATEGORIES: MvFeaturedCategory[] = [
  {
    key: 'all',
    label: '全部',
    description: '热门 MV 一次看全，适合先逛一圈找今天的第一支视频。',
  },
  {
    key: 'official',
    label: '官方',
    description: '更完整的主视觉和叙事表达，适合看完整制作感。',
  },
  {
    key: 'live',
    label: '现场',
    description: '收一点现场呼吸感，把舞台和掌声都带回来。',
  },
  {
    key: 'exclusive',
    label: '网易出品',
    description: '平台精选企划和独家内容，更适合慢慢挑着看。',
  },
]

// categories / collectionInfo / activeCollection 共同描述“当前 MV 精选页顶部状态”。
// categories: 所有可切换分组
// collectionInfo: 当前分组文案
// activeCollection: 当前真正处于激活状态的分组 key
const categories = ref<MvFeaturedCategory[]>(DEFAULT_CATEGORIES)
const collectionInfo = ref<MvFeaturedCollectionInfo>({
  key: 'all',
  label: '全部',
  description: DEFAULT_CATEGORIES[0]?.description ?? '',
})
const activeCollection = ref<MvFeaturedCollection>('all')
const items = ref<MvFeaturedItem[]>([])
const loading = ref(true)
const error = ref('')
const errorDescription = ref('')
const activeMv = ref<MvFeaturedItem | null>(null)
const playerVisible = ref(false)
const currentPage = ref(1)
const hasMore = ref(false)
const gridBodyRef = ref<HTMLElement | null>(null)

const PAGE_SIZE = 20
const FALLBACK_MV_COVER_URL = '/jiangnan/jiangnan-banner-2.png'
const router = useRouter()

const featuredMv = computed(() => items.value[0] ?? null)
const latestMvs = computed(() => items.value.slice(1, 5))
const gridMvs = computed(() => items.value.slice(featuredMv.value ? 5 : 0))
const featuredArtistLabel = computed(() => featuredMv.value?.artistNames.filter(Boolean).join(' / ') || '未知歌手')

// requestToken 用来防止“旧请求覆盖新请求”。
// 比如用户连续快速点“全部 -> 官方 -> 现场”，最慢返回的旧请求不应该把最新页面状态冲掉。
let requestToken = 0

// loadFeatured 是当前页面的核心加载函数：
// 传入目标分组 -> 拉接口 -> 刷新顶部文案和卡片列表。
// 它不直接依赖点击事件，因此后面如果要做路由同步或记忆上次分组，也只需要继续复用这里。
async function loadFeatured(collection: MvFeaturedCollection) {
  await loadFeaturedPage(collection, 1)
}

async function loadFeaturedPage(collection: MvFeaturedCollection, page: number) {
  const token = ++requestToken
  const safePage = Math.max(1, Math.floor(page))
  const offset = (safePage - 1) * PAGE_SIZE

  loading.value = true
  error.value = ''
  errorDescription.value = ''

  try {
    const data = await getFeaturedMvs(collection, {
      limit: PAGE_SIZE,
      offset,
    })

    if (token !== requestToken) {
      return
    }

    categories.value = data.categories
    collectionInfo.value = data.collection
    activeCollection.value = data.collection.key
    currentPage.value = safePage
    hasMore.value = data.hasMore
    items.value = data.items
    await nextTick()
    gridBodyRef.value?.scrollTo({ top: 0, behavior: 'auto' })
  } catch (err) {
    if (token !== requestToken) {
      return
    }

    logFriendlyContentError('mv-page', err)
    error.value = FRIENDLY_CONTENT_ERROR_TITLE
    errorDescription.value = FRIENDLY_CONTENT_ERROR_DESCRIPTION
    hasMore.value = false
  } finally {
    if (token === requestToken) {
      loading.value = false
    }
  }
}

// 用户切换顶部分类时，先做一个“小优化”：
// 如果点的就是当前分组，且页面已经有数据，就直接返回，避免重复请求和闪烁。
function switchCollection(collection: MvFeaturedCollection) {
  if (collection === activeCollection.value && items.value.length > 0) {
    return
  }

  activeCollection.value = collection
  currentPage.value = 1
  void loadFeaturedPage(collection, 1)
}

function goToPreviousPage() {
  if (loading.value || currentPage.value <= 1) {
    return
  }

  void loadFeaturedPage(activeCollection.value, currentPage.value - 1)
}

function goToNextPage() {
  if (loading.value || !hasMore.value) {
    return
  }

  void loadFeaturedPage(activeCollection.value, currentPage.value + 1)
}

function reloadCurrentCollection() {
  void loadFeaturedPage(activeCollection.value, currentPage.value)
}

function goDiscover() {
  void router.push({ name: 'home' })
}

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

function formatArtistLabel(mv: MvFeaturedItem) {
  return mv.artistNames.filter(Boolean).join(' / ') || '未知歌手'
}

function handleCoverError(event: Event) {
  const image = event.target as HTMLImageElement | null

  if (!image || image.dataset.fallbackApplied === 'true') {
    return
  }

  image.dataset.fallbackApplied = 'true'
  image.src = FALLBACK_MV_COVER_URL
}

// 点击卡片时这里只做一件事：把当前选中的 MV 放进播放器弹层状态里。
// 具体详情拉取、清晰度选择、视频播放都交给 MvPlayerDialog 自己处理。
function openMvResult(mv: MvFeaturedItem) {
  activeMv.value = mv
  playerVisible.value = true
}

// 首屏进入时默认加载“全部”分组。
onMounted(() => {
  void loadFeatured(activeCollection.value)
})
</script>

<template>
  <section class="mv-page">
    <article class="mv-stage" :class="`mv-stage--${activeCollection}`">
      <div class="mv-stage__aurora">
        <span class="mv-stage__light mv-stage__light--pink"></span>
        <span class="mv-stage__light mv-stage__light--blue"></span>
        <span class="mv-stage__light mv-stage__light--violet"></span>
      </div>

      <header class="mv-stage__hero">
        <div class="mv-stage__copy">
          <span class="mv-stage__eyebrow">{{ collectionInfo.label }}</span>
          <h1 class="mv-stage__title">视频</h1>
          <p class="mv-stage__desc">{{ collectionInfo.description }}</p>
        </div>

        <div class="mv-stage__filters" aria-label="MV 分类">
          <button
            v-for="category in categories"
            :key="category.key"
            class="mv-stage__filter"
            :class="{ 'mv-stage__filter--active': category.key === activeCollection }"
            type="button"
            @click="switchCollection(category.key)"
          >
            <span class="mv-stage__filter-dot"></span>
            <span>{{ category.label }}</span>
          </button>
        </div>
      </header>

      <div ref="gridBodyRef" class="mv-stage__body">
        <div v-if="error" class="mv-stage__state mv-stage__state--error">
          <strong>{{ error }}</strong>
          <span>{{ errorDescription }}</span>
          <div class="mv-stage__state-actions">
            <button class="mv-stage__state-button mv-stage__state-button--primary" type="button" @click="reloadCurrentCollection">
              <RefreshCw :size="14" :stroke-width="2" />
              <span>{{ FRIENDLY_CONTENT_RETRY_LABEL }}</span>
            </button>
            <button class="mv-stage__state-button" type="button" @click="goDiscover">
              <Compass :size="14" :stroke-width="2" />
              <span>{{ FRIENDLY_CONTENT_DISCOVER_LABEL }}</span>
            </button>
          </div>
        </div>

        <div v-else-if="loading && items.length === 0" class="mv-grid mv-grid--skeleton" aria-hidden="true">
          <div v-for="item in 10" :key="item" class="mv-skeleton">
            <div class="mv-skeleton__media"></div>
            <div class="mv-skeleton__body">
              <div class="mv-skeleton__line mv-skeleton__line--short"></div>
              <div class="mv-skeleton__line"></div>
              <div class="mv-skeleton__line mv-skeleton__line--tiny"></div>
            </div>
          </div>
        </div>

        <div v-else-if="items.length === 0" class="mv-stage__state">这一组 MV 暂时还没有内容。</div>

        <section v-else class="mv-grid">
          <section v-if="featuredMv" class="mv-showcase">
            <button class="mv-showcase__poster" type="button" @click="openMvResult(featuredMv)">
              <img
                class="mv-showcase__image"
                :src="featuredMv.coverUrl || FALLBACK_MV_COVER_URL"
                :alt="featuredMv.title"
                decoding="async"
                fetchpriority="high"
                referrerpolicy="no-referrer"
                @error="handleCoverError"
              />
              <span class="mv-showcase__play">
                <Play class="mv-showcase__play-icon" :stroke-width="2.2" />
              </span>
              <span class="mv-showcase__duration">{{ formatDurationMs(featuredMv.duration) }}</span>
            </button>

            <div class="mv-showcase__copy">
              <span class="mv-showcase__stamp">{{ featuredMv.badge || collectionInfo.label }}</span>
              <h2>{{ featuredMv.title }}</h2>
              <p>{{ featuredArtistLabel }}</p>
              <div class="mv-showcase__stats">
                <span>
                  <Video :size="13" :stroke-width="2" />
                  {{ formatPlayCount(featuredMv.playCount) }} 次播放
                </span>
                <span>{{ formatDurationMs(featuredMv.duration) }}</span>
              </div>
            </div>

            <aside v-if="latestMvs.length" class="mv-showcase__latest" aria-label="最新视频">
              <div class="mv-showcase__latest-head">
                <span>最新上架</span>
              </div>
              <button
                v-for="mv in latestMvs"
                :key="mv.id"
                class="mv-showcase__latest-item"
                type="button"
                @click="openMvResult(mv)"
              >
                <img
                  class="mv-showcase__latest-cover"
                  :src="mv.coverUrl || FALLBACK_MV_COVER_URL"
                  :alt="mv.title"
                  loading="lazy"
                  decoding="async"
                  referrerpolicy="no-referrer"
                  @error="handleCoverError"
                />
                <span class="mv-showcase__latest-copy">
                  <strong>{{ mv.title }}</strong>
                  <span>{{ formatArtistLabel(mv) }}</span>
                </span>
                <span class="mv-showcase__latest-duration">{{ formatDurationMs(mv.duration) }}</span>
              </button>
            </aside>
          </section>

          <section v-if="gridMvs.length" class="mv-stage__section" aria-label="精选 MV">
            <div class="mv-stage__section-head">
              <h2>精选 MV</h2>
              <span>第 {{ currentPage }} 页</span>
            </div>
            <div class="mv-grid__cards">
              <MvFeaturedCard v-for="mv in gridMvs" :key="mv.id" :mv="mv" @select="openMvResult" />
            </div>
          </section>
        </section>
      </div>

      <footer class="mv-stage__footer">
        <div v-if="loading && items.length > 0" class="mv-stage__loading-note">
          正在切换到 {{ collectionInfo.label }}...
        </div>
        <div v-else class="mv-stage__loading-note"></div>

        <div v-if="!error" class="mv-stage__pager" aria-label="MV 分页">
          <button
            class="mv-stage__pager-button"
            type="button"
            :disabled="loading || currentPage <= 1"
            @click="goToPreviousPage"
          >
            <ChevronLeft class="mv-stage__pager-icon" :stroke-width="2" />
            <span>上一页</span>
          </button>
          <span class="mv-stage__pager-label">第 {{ currentPage }} 页</span>
          <button
            class="mv-stage__pager-button"
            type="button"
            :disabled="loading || !hasMore"
            @click="goToNextPage"
          >
            <span>下一页</span>
            <ChevronRight class="mv-stage__pager-icon" :stroke-width="2" />
          </button>
        </div>
      </footer>
    </article>

    <MvPlayerDialog v-model="playerVisible" :mv="activeMv" />
  </section>
</template>

<style scoped lang="scss">
.mv-page {
  width: 100%;
  height: 100%;
  min-height: 0;
  display: flex;
}

.mv-stage {
  --mv-rice: rgba(248, 238, 211, 0.96);
  --mv-rice-soft: rgba(232, 221, 191, 0.7);
  --mv-muted: rgba(206, 219, 201, 0.55);
  --mv-gold: #d8b36c;
  --mv-gold-soft: rgba(216, 179, 108, 0.22);
  --mv-green: #88aa91;
  --mv-border: rgba(229, 213, 171, 0.14);
  --mv-glass: rgba(7, 27, 24, 0.76);
  --mv-deep: rgba(4, 18, 16, 0.88);
  --mv-accent-1: rgba(216, 179, 108, 0.18);
  --mv-accent-2: rgba(126, 161, 128, 0.16);
  --mv-accent-strong: #d8b36c;
  position: relative;
  overflow: hidden;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 16px 14px 12px;
  border: 1px solid var(--mv-border);
  border-radius: 0;
  background:
    linear-gradient(90deg, rgba(5, 22, 19, 0.86), rgba(9, 34, 29, 0.7) 50%, rgba(5, 20, 18, 0.82)),
    radial-gradient(circle at 28% 0%, rgba(216, 179, 108, 0.16), transparent 30%),
    url('/jiangnan/jiangnan-banner-2.png') center 56% / cover no-repeat,
    var(--mv-deep);
  background-blend-mode: normal, screen, soft-light, normal;
  box-shadow:
    inset 0 1px 0 rgba(239, 229, 193, 0.06),
    0 24px 60px rgba(2, 12, 10, 0.28);
  isolation: isolate;
  backdrop-filter: blur(18px);
}

.mv-stage--official {
  --mv-accent-1: rgba(222, 178, 101, 0.18);
  --mv-accent-2: rgba(143, 171, 133, 0.16);
  --mv-accent-strong: #dec070;
}

.mv-stage--live {
  --mv-accent-1: rgba(224, 151, 79, 0.18);
  --mv-accent-2: rgba(161, 124, 79, 0.14);
  --mv-accent-strong: #d49a55;
}

.mv-stage--exclusive {
  --mv-accent-1: rgba(188, 200, 154, 0.17);
  --mv-accent-2: rgba(92, 128, 100, 0.18);
  --mv-accent-strong: #b8c58e;
}

.mv-stage__aurora {
  position: absolute;
  inset: -12% -8%;
  z-index: 0;
  pointer-events: none;
}

.mv-stage__light {
  position: absolute;
  top: -6%;
  bottom: -6%;
  width: 320px;
  border-radius: 999px;
  filter: blur(84px);
  opacity: 0.18;
  mix-blend-mode: screen;
}

.mv-stage__light--pink {
  left: -2%;
  background: linear-gradient(90deg, rgba(216, 179, 108, 0), rgba(216, 179, 108, 0.58), rgba(216, 179, 108, 0));
}

.mv-stage__light--blue {
  left: 42%;
  width: 420px;
  background: linear-gradient(90deg, rgba(135, 170, 145, 0), rgba(135, 170, 145, 0.44), rgba(135, 170, 145, 0));
}

.mv-stage__light--violet {
  right: 6%;
  background: linear-gradient(90deg, rgba(239, 229, 193, 0), rgba(239, 229, 193, 0.34), rgba(239, 229, 193, 0));
}

.mv-stage__hero,
.mv-stage__body,
.mv-stage__footer,
.mv-grid,
.mv-stage__state,
.mv-stage__loading-note {
  position: relative;
  z-index: 1;
}

.mv-stage__hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 14px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(229, 213, 171, 0.1);
}

.mv-stage__body {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  padding-right: 6px;
}

.mv-stage__body::-webkit-scrollbar {
  width: 10px;
}

.mv-stage__body::-webkit-scrollbar-thumb {
  border: 2px solid transparent;
  border-radius: 999px;
  background: rgba(216, 179, 108, 0.34);
  background-clip: padding-box;
}

.mv-stage__copy {
  min-width: 0;
}

.mv-stage__eyebrow {
  display: inline-flex;
  align-items: center;
  min-height: 18px;
  padding: 0 8px;
  border-radius: 999px;
  border: 1px solid rgba(229, 213, 171, 0.16);
  background: rgba(239, 229, 193, 0.07);
  color: var(--mv-rice-soft);
  font-size: 9px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.mv-stage__title {
  margin: 6px 0 3px;
  color: var(--mv-rice);
  font-size: clamp(22px, 2.7vw, 30px);
  line-height: 1.1;
  letter-spacing: 0;
}

.mv-stage__desc {
  margin: 0;
  color: var(--mv-rice-soft);
  font-size: 12px;
  line-height: 1.6;
}

.mv-stage__filters {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.mv-stage__filter {
  min-height: 28px;
  padding: 0 11px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid rgba(229, 213, 171, 0.12);
  border-radius: 999px;
  background: rgba(7, 30, 25, 0.42);
  color: var(--mv-rice-soft);
  font-size: 11px;
  cursor: pointer;
  transition:
    transform 180ms ease,
    background 180ms ease,
    border-color 180ms ease,
    color 180ms ease,
    box-shadow 180ms ease;
}

.mv-stage__filter:hover,
.mv-stage__filter:focus-visible {
  transform: translateY(-1px);
  color: var(--mv-rice);
  border-color: rgba(216, 179, 108, 0.28);
  background: rgba(239, 229, 193, 0.09);
  outline: none;
}

.mv-stage__filter--active {
  color: #10221c;
  border-color: rgba(249, 224, 159, 0.22);
  background:
    linear-gradient(90deg, rgba(232, 194, 111, 0.95), rgba(155, 175, 117, 0.92)),
    rgba(26, 67, 52, 0.78);
  box-shadow: 0 10px 22px rgba(2, 14, 11, 0.28);
}

.mv-stage__filter-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: currentColor;
  opacity: 0.8;
}

.mv-grid {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.mv-grid--skeleton {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
  pointer-events: none;
}

.mv-showcase {
  display: grid;
  grid-template-columns: minmax(340px, 1.12fr) minmax(220px, 0.58fr) minmax(260px, 0.72fr);
  gap: 14px;
  align-items: stretch;
}

.mv-showcase__poster,
.mv-showcase__latest,
.mv-stage__section {
  border: 1px solid var(--mv-border);
  background:
    linear-gradient(180deg, rgba(239, 229, 193, 0.075), rgba(239, 229, 193, 0.026)),
    rgba(5, 23, 20, 0.66);
  box-shadow: 0 18px 42px rgba(2, 13, 10, 0.24);
  backdrop-filter: blur(16px);
}

.mv-showcase__poster {
  position: relative;
  min-width: 0;
  padding: 10px;
  overflow: hidden;
  border-radius: 0;
  cursor: pointer;
}

.mv-showcase__poster::before {
  content: '';
  position: absolute;
  inset: 8px;
  z-index: 1;
  pointer-events: none;
  border: 1px solid rgba(229, 213, 171, 0.18);
  box-shadow:
    inset 0 0 0 1px rgba(3, 14, 12, 0.56),
    inset 0 -60px 90px rgba(4, 16, 14, 0.42);
}

.mv-showcase__image {
  width: 100%;
  height: 100%;
  min-height: 310px;
  object-fit: cover;
  filter: saturate(0.9) contrast(0.96);
}

.mv-showcase__play {
  position: absolute;
  inset: 50% auto auto 50%;
  z-index: 2;
  width: 70px;
  height: 70px;
  transform: translate(-50%, -50%);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(239, 229, 193, 0.3);
  border-radius: 999px;
  background: rgba(8, 34, 29, 0.58);
  color: var(--mv-rice);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.1),
    0 18px 36px rgba(2, 13, 10, 0.34);
  backdrop-filter: blur(16px);
}

.mv-showcase__play-icon {
  width: 24px;
  height: 24px;
  margin-left: 4px;
}

.mv-showcase__duration {
  position: absolute;
  right: 18px;
  bottom: 18px;
  z-index: 2;
  min-height: 24px;
  padding: 0 8px;
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  background: rgba(3, 13, 12, 0.72);
  color: var(--mv-rice);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.mv-showcase__copy {
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 12px;
  padding: 18px;
  border: 1px solid var(--mv-border);
  background:
    radial-gradient(circle at 80% 12%, rgba(216, 179, 108, 0.14), transparent 26%),
    linear-gradient(180deg, rgba(239, 229, 193, 0.062), rgba(239, 229, 193, 0.02)),
    rgba(6, 25, 22, 0.68);
  box-shadow: 0 18px 42px rgba(2, 13, 10, 0.22);
  backdrop-filter: blur(16px);
}

.mv-showcase__stamp {
  width: fit-content;
  min-height: 22px;
  padding: 0 9px;
  display: inline-flex;
  align-items: center;
  border: 1px solid rgba(216, 179, 108, 0.22);
  border-radius: 999px;
  background: rgba(216, 179, 108, 0.1);
  color: #e2cd94;
  font-size: 11px;
}

.mv-showcase__copy h2 {
  margin: 0;
  color: var(--mv-rice);
  font-size: clamp(24px, 3vw, 38px);
  line-height: 1.12;
  letter-spacing: 0;
}

.mv-showcase__copy p {
  margin: 0;
  color: var(--mv-rice-soft);
  font-size: 13px;
}

.mv-showcase__stats {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 16px;
  color: rgba(220, 230, 203, 0.75);
  font-size: 12px;
}

.mv-showcase__stats span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.mv-showcase__latest {
  min-width: 0;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.mv-showcase__latest-head,
.mv-stage__section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: var(--mv-rice);
}

.mv-showcase__latest-head span {
  font-size: 15px;
  font-weight: 700;
}

.mv-showcase__latest-item {
  min-width: 0;
  display: grid;
  grid-template-columns: 86px minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  padding: 7px;
  border: 1px solid transparent;
  border-radius: 12px;
  background: rgba(239, 229, 193, 0.025);
  color: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    transform 180ms ease,
    border-color 180ms ease,
    background 180ms ease;
}

.mv-showcase__latest-item:hover,
.mv-showcase__latest-item:focus-visible {
  transform: translateY(-1px);
  border-color: rgba(216, 179, 108, 0.2);
  background: rgba(239, 229, 193, 0.07);
  outline: none;
}

.mv-showcase__latest-cover {
  width: 86px;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  filter: saturate(0.9);
}

.mv-showcase__latest-copy {
  min-width: 0;
  display: grid;
  gap: 5px;
}

.mv-showcase__latest-copy strong,
.mv-showcase__latest-copy span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mv-showcase__latest-copy strong {
  color: var(--mv-rice);
  font-size: 12px;
}

.mv-showcase__latest-copy span,
.mv-showcase__latest-duration {
  color: var(--mv-muted);
  font-size: 11px;
}

.mv-showcase__latest-duration {
  align-self: end;
  padding-bottom: 4px;
  font-variant-numeric: tabular-nums;
}

.mv-stage__section {
  padding: 14px;
}

.mv-stage__section-head {
  margin-bottom: 12px;
}

.mv-stage__section-head h2 {
  margin: 0;
  font-size: 18px;
  line-height: 1.2;
}

.mv-stage__section-head span {
  color: var(--mv-muted);
  font-size: 12px;
}

.mv-grid__cards {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
}

.mv-skeleton {
  overflow: hidden;
  border: 1px solid var(--mv-border);
  border-radius: 0;
  background:
    linear-gradient(180deg, rgba(239, 229, 193, 0.055), rgba(239, 229, 193, 0.018)),
    rgba(5, 23, 20, 0.72);
  box-shadow: inset 0 1px 0 rgba(239, 229, 193, 0.06);
}

.mv-skeleton__media,
.mv-skeleton__line {
  position: relative;
  overflow: hidden;
}

.mv-skeleton__media::after,
.mv-skeleton__line::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent, rgba(239, 229, 193, 0.12), transparent);
  transform: translateX(-100%);
  animation: mv-skeleton-shine 1.4s ease infinite;
}

.mv-skeleton__media {
  aspect-ratio: 16 / 9;
  background:
    radial-gradient(circle at 20% 18%, var(--mv-accent-1), transparent 28%),
    linear-gradient(135deg, rgba(19, 52, 43, 0.92), rgba(5, 20, 18, 0.92));
}

.mv-skeleton__body {
  padding: 16px;
}

.mv-skeleton__line {
  height: 12px;
  border-radius: 999px;
  background: rgba(239, 229, 193, 0.08);
}

.mv-skeleton__line + .mv-skeleton__line {
  margin-top: 12px;
}

.mv-skeleton__line--short {
  width: 34%;
}

.mv-skeleton__line--tiny {
  width: 48%;
}

.mv-stage__state {
  display: grid;
  place-items: center;
  gap: 8px;
  min-height: 320px;
  padding: 26px;
  border: 1px solid var(--mv-border);
  border-radius: 0;
  background: rgba(5, 23, 20, 0.62);
  color: var(--mv-rice-soft);
  text-align: center;
}

.mv-stage__state--error {
  color: #ffd0d8;
}

.mv-stage__state strong,
.mv-stage__state span {
  display: block;
}

.mv-stage__state strong {
  font-size: 15px;
  line-height: 1.35;
}

.mv-stage__state span {
  font-size: 13px;
  line-height: 1.6;
}

.mv-stage__state-actions {
  margin-top: 8px;
  display: inline-flex;
  justify-content: center;
  gap: 10px;
  flex-wrap: wrap;
}

.mv-stage__state-button {
  min-height: 34px;
  padding: 0 13px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  border: 1px solid rgba(229, 213, 171, 0.12);
  border-radius: 999px;
  background: rgba(239, 229, 193, 0.06);
  color: var(--mv-rice-soft);
  cursor: pointer;
}

.mv-stage__state-button--primary {
  border-color: rgba(249, 224, 159, 0.2);
  background:
    linear-gradient(90deg, rgba(232, 194, 111, 0.95), rgba(155, 175, 117, 0.92)),
    rgba(26, 67, 52, 0.78);
  color: #10221c;
}

.mv-stage__loading-note {
  min-height: 16px;
  color: var(--mv-muted);
  font-size: 11px;
}

.mv-stage__footer {
  margin-top: 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.mv-stage__pager {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.mv-stage__pager-button {
  min-height: 30px;
  padding: 0 12px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid rgba(229, 213, 171, 0.12);
  border-radius: 999px;
  background: rgba(239, 229, 193, 0.06);
  color: var(--mv-rice-soft);
  cursor: pointer;
  transition:
    transform 180ms ease,
    background 180ms ease,
    opacity 180ms ease;
}

.mv-stage__pager-button:hover:not(:disabled) {
  transform: translateY(-1px);
  border-color: rgba(216, 179, 108, 0.24);
  background: rgba(239, 229, 193, 0.1);
}

.mv-stage__pager-button:disabled {
  cursor: not-allowed;
  opacity: 0.38;
}

.mv-stage__pager-label {
  color: var(--mv-muted);
  font-size: 12px;
  white-space: nowrap;
}

.mv-stage__pager-icon {
  width: 14px;
  height: 14px;
}

:global(html[data-music-theme='浅色'] .mv-stage){
  --mv-rice: #263f3d;
  --mv-rice-soft: rgba(38, 63, 61, 0.70);
  --mv-muted: rgba(75, 102, 98, 0.56);
  --mv-gold: #b7924d;
  --mv-gold-soft: rgba(183, 146, 77, 0.14);
  --mv-green: #5f9994;
  --mv-border: rgba(255, 255, 255, 0.58);
  --mv-glass: rgba(252, 254, 253, 0.52);
  --mv-deep: rgba(232, 244, 241, 0.40);
  --mv-accent-1: rgba(95, 153, 148, 0.12);
  --mv-accent-2: rgba(145, 187, 181, 0.12);
  --mv-accent-strong: #5f9994;
  background:
    linear-gradient(90deg, rgba(252, 254, 253, 0.64), rgba(232, 244, 241, 0.48)),
    radial-gradient(circle at 28% 0%, rgba(255, 255, 255, 0.42), transparent 30%),
    url('/jiangnan/jiangnan-banner-2.png') center 56% / cover no-repeat,
    rgba(232, 244, 241, 0.40);
  background-blend-mode: normal, normal, soft-light, normal;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.68),
    0 18px 44px rgba(52, 86, 81, 0.10);
  backdrop-filter: blur(16px) saturate(0.94);
}

:global(html[data-music-theme='浅色'] .mv-stage__aurora){
  opacity: 0.56;
}

:global(html[data-music-theme='浅色'] .mv-stage__light){
  opacity: 0.14;
  mix-blend-mode: multiply;
}

:global(html[data-music-theme='浅色'] .mv-stage__hero){
  border-bottom-color: rgba(95, 153, 148, 0.12);
}

:global(html[data-music-theme='浅色'] .mv-stage__body::-webkit-scrollbar-thumb){
  background: rgba(95, 153, 148, 0.24);
  background-clip: padding-box;
}

:global(html[data-music-theme='浅色'] .mv-stage__eyebrow),
:global(html[data-music-theme='浅色'] .mv-showcase__stamp),
:global(html[data-music-theme='浅色'] .mv-stage__pager),
:global(html[data-music-theme='浅色'] .mv-stage__pager-button){
  border-color: rgba(95, 153, 148, 0.14);
  background: rgba(252, 254, 253, 0.52);
  color: rgba(38, 63, 61, 0.68);
}

:global(html[data-music-theme='浅色'] .mv-stage__title),
:global(html[data-music-theme='浅色'] .mv-showcase__copy h2),
:global(html[data-music-theme='浅色'] .mv-showcase__latest-head),
:global(html[data-music-theme='浅色'] .mv-stage__section-head),
:global(html[data-music-theme='浅色'] .mv-showcase__latest-copy strong){
  color: #263f3d;
}

:global(html[data-music-theme='浅色'] .mv-stage__desc),
:global(html[data-music-theme='浅色'] .mv-showcase__copy p),
:global(html[data-music-theme='浅色'] .mv-showcase__stats),
:global(html[data-music-theme='浅色'] .mv-showcase__latest-copy span),
:global(html[data-music-theme='浅色'] .mv-showcase__latest-duration),
:global(html[data-music-theme='浅色'] .mv-stage__section-head span),
:global(html[data-music-theme='浅色'] .mv-stage__loading-note),
:global(html[data-music-theme='浅色'] .mv-stage__pager-label){
  color: rgba(75, 102, 98, 0.58);
}

:global(html[data-music-theme='浅色'] .mv-stage__filter),
:global(html[data-music-theme='浅色'] .mv-stage__pager-button),
:global(html[data-music-theme='浅色'] .mv-stage__state-button){
  border-color: rgba(95, 153, 148, 0.14);
  background: rgba(252, 254, 253, 0.56);
  color: rgba(38, 63, 61, 0.68);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.66);
}

:global(html[data-music-theme='浅色'] .mv-stage__filter:hover),
:global(html[data-music-theme='浅色'] .mv-stage__filter:focus-visible),
:global(html[data-music-theme='浅色'] .mv-stage__pager-button:hover:not(:disabled)){
  border-color: rgba(95, 153, 148, 0.22);
  background: rgba(95, 153, 148, 0.10);
  color: #2f6f6a;
}

:global(html[data-music-theme='浅色'] .mv-stage__filter--active),
:global(html[data-music-theme='浅色'] .mv-stage__state-button--primary){
  border-color: rgba(95, 153, 148, 0.24);
  background: linear-gradient(135deg, rgba(95, 153, 148, 0.94), rgba(145, 187, 181, 0.84));
  color: #f7fbfa;
  box-shadow: 0 10px 22px rgba(95, 153, 148, 0.18);
}

:global(html[data-music-theme='浅色'] .mv-showcase__poster),
:global(html[data-music-theme='浅色'] .mv-showcase__latest),
:global(html[data-music-theme='浅色'] .mv-stage__section),
:global(html[data-music-theme='浅色'] .mv-showcase__copy),
:global(html[data-music-theme='浅色'] .mv-skeleton),
:global(html[data-music-theme='浅色'] .mv-stage__state){
  border-color: rgba(255, 255, 255, 0.58);
  background:
    radial-gradient(circle at 16% 12%, rgba(255, 255, 255, 0.38), transparent 28%),
    linear-gradient(180deg, rgba(252, 254, 253, 0.50), rgba(232, 244, 241, 0.30));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.62),
    0 14px 34px rgba(52, 86, 81, 0.10);
}

:global(html[data-music-theme='浅色'] .mv-showcase__poster::before){
  border-color: rgba(255, 255, 255, 0.26);
  box-shadow:
    inset 0 0 0 1px rgba(5, 18, 16, 0.16),
    inset 0 -60px 90px rgba(5, 18, 16, 0.30);
}

:global(html[data-music-theme='浅色'] .mv-showcase__image),
:global(html[data-music-theme='浅色'] .mv-showcase__latest-cover){
  filter: saturate(0.78) brightness(1.04) contrast(0.94);
}

:global(html[data-music-theme='浅色'] .mv-showcase__play){
  border-color: rgba(255, 255, 255, 0.34);
  background: rgba(5, 18, 16, 0.48);
  color: rgba(255, 255, 255, 0.96);
}

:global(html[data-music-theme='浅色'] .mv-showcase__duration){
  background: rgba(5, 18, 16, 0.56);
  color: rgba(255, 255, 255, 0.94);
}

:global(html[data-music-theme='浅色'] .mv-showcase__latest-item){
  background: transparent;
}

:global(html[data-music-theme='浅色'] .mv-showcase__latest-item:hover),
:global(html[data-music-theme='浅色'] .mv-showcase__latest-item:focus-visible){
  border-color: rgba(95, 153, 148, 0.16);
  background: rgba(95, 153, 148, 0.09);
}

:global(html[data-music-theme='浅色'] .mv-skeleton__media){
  background:
    radial-gradient(circle at 20% 18%, rgba(255, 255, 255, 0.32), transparent 28%),
    linear-gradient(135deg, rgba(232, 244, 241, 0.82), rgba(217, 233, 229, 0.78));
}

:global(html[data-music-theme='浅色'] .mv-skeleton__line){
  background: rgba(95, 153, 148, 0.12);
}

:global(html[data-music-theme='浅色'] .mv-stage__state--error){
  color: #a85f59;
}

:global(html[data-music-theme='浅色'] .mv-stage__state strong){
  color: #263f3d;
}

@keyframes mv-skeleton-shine {
  from {
    transform: translateX(-100%);
  }

  to {
    transform: translateX(100%);
  }
}

@media (max-width: 1180px) {
  .mv-grid--skeleton,
  .mv-grid__cards {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .mv-showcase {
    grid-template-columns: minmax(0, 1.2fr) minmax(220px, 0.8fr);
  }

  .mv-showcase__latest {
    grid-column: 1 / -1;
  }
}

@media (max-width: 920px) {
  .mv-page {
    height: auto;
    min-height: 100%;
    display: block;
    padding-bottom: 10px;
  }

  .mv-stage {
    min-height: calc(100vh - 176px);
    height: auto;
    padding: 16px 14px 14px;
  }

  .mv-stage__hero {
    flex-direction: column;
  }

  .mv-stage__filters {
    justify-content: flex-start;
  }

  .mv-showcase {
    grid-template-columns: 1fr;
  }

  .mv-showcase__image {
    min-height: 260px;
  }

  .mv-grid--skeleton,
  .mv-grid__cards {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 620px) {
  .mv-stage {
    min-height: calc(100vh - 156px);
  }

  .mv-stage__filter {
    min-height: 28px;
    padding: 0 10px;
  }

  .mv-grid--skeleton,
  .mv-grid__cards {
    grid-template-columns: 1fr;
  }

  .mv-showcase__latest-item {
    grid-template-columns: 74px minmax(0, 1fr);
  }

  .mv-showcase__latest-duration {
    display: none;
  }

  .mv-stage__footer {
    flex-direction: column;
    align-items: stretch;
  }

  .mv-stage__pager {
    width: 100%;
    justify-content: space-between;
  }
}
</style>
