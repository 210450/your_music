<template>
  <form class="home-search" @submit.prevent="submitSearch">
    <Search class="home-search__icon" :stroke-width="1.9" aria-hidden="true" />
    <input
      v-model="keywordInput"
      class="home-search__input"
      type="search"
      placeholder="搜索音乐，歌手，专辑"
      aria-label="搜索音乐，歌手，专辑"
      autocomplete="off"
    />
  </form>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { Search } from 'lucide-vue-next'
import { useRouter } from 'vue-router'

// 首页独立搜索入口。
// 它不再跟轮播图混在同一个容器里，而是作为单独区域存在，
// 这样轮播和搜索的职责更清晰，视觉上也更利落。
const router = useRouter()
const keywordInput = ref('')

async function submitSearch() {
  const keyword = keywordInput.value.trim()

  await router.push(
    keyword
      ? {
          path: '/search',
          query: { q: keyword },
        }
      : {
          path: '/search',
        },
  )
}
</script>

<style scoped lang="scss">
.home-search {
  width: min(224px, 100%);
  margin-left: auto;
  display: grid;
  grid-template-columns: 14px minmax(0, 1fr);
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  border: 1px solid rgba(226, 216, 184, 0.075);
  border-radius: 12px;
  background:
    radial-gradient(circle at 10% 0%, rgba(214, 168, 102, 0.035), transparent 32%),
    linear-gradient(180deg, rgba(239, 229, 193, 0.025), rgba(239, 229, 193, 0.006)),
    rgba(7, 30, 26, 0.28);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.026),
    0 8px 20px rgba(0, 10, 7, 0.08);
  backdrop-filter: blur(14px) saturate(0.9);
}

.home-search:focus-within {
  border-color: rgba(214, 168, 102, 0.18);
}

.home-search__icon {
  width: 14px;
  height: 14px;
  color: rgba(232, 224, 198, 0.68);
}

.home-search__input {
  width: 100%;
  min-width: 0;
  height: 18px;
  padding: 0 4px 0 0;
  border: 0;
  background: transparent;
  color: rgba(248, 241, 220, 0.9);
  outline: none;
  font-size: 12px;
}

.home-search__input::placeholder {
  color: rgba(180, 192, 174, 0.54);
}

@media (max-width: 920px) {
  .home-search {
    width: 100%;
  }
}
</style>
