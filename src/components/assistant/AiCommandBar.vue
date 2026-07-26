<script setup lang="ts">
import { storeToRefs } from 'pinia'
import AiSparkIcon from '@/components/assistant/AiSparkIcon.vue'
import { useAssistantStore } from '@/stores/assistant'

const assistantStore = useAssistantStore()
const { isAssistantEnabled, isPanelOpen, isSending } = storeToRefs(assistantStore)

function handleOpen() {
  assistantStore.openPanel()
}
</script>

<template>
  <button
    class="assistant-entry"
    :class="{
      'assistant-entry--active': isPanelOpen,
      'assistant-entry--disabled': !isAssistantEnabled,
      'assistant-entry--sending': isSending,
    }"
    type="button"
    :aria-disabled="!isAssistantEnabled"
    :aria-label="isAssistantEnabled ? 'AI 点歌' : 'AI 助手已关闭'"
    :disabled="!isAssistantEnabled"
    :title="isAssistantEnabled ? 'AI 点歌' : 'AI 助手已在设置中关闭'"
    @click="handleOpen"
  >
    <AiSparkIcon class="assistant-entry__icon" />
    <span class="assistant-entry__label">问小江</span>
    <span class="assistant-entry__tooltip" role="tooltip">
      {{ isAssistantEnabled ? 'AI 点歌' : 'AI 已关闭' }}
    </span>
  </button>
</template>

<style scoped lang="scss">
.assistant-entry {
  position: relative;
  width: 44px;
  height: 44px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  border: 1px solid rgba(226, 210, 166, 0.09);
  border-radius: var(--app-radius-lg);
  background:
    linear-gradient(180deg, rgba(239, 229, 193, 0.07), rgba(239, 229, 193, 0.022)),
    rgba(10, 32, 28, 0.46);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.026),
    0 12px 24px rgba(0, 10, 7, 0.14);
  backdrop-filter: blur(var(--app-glass-blur));
  cursor: pointer;
  transition:
    transform 180ms ease,
    box-shadow 180ms ease,
    background 180ms ease;
}

.assistant-entry:hover,
.assistant-entry:focus-visible,
.assistant-entry--active {
  outline: none;
  transform: translateY(-1px);
  background:
    linear-gradient(180deg, rgba(239, 229, 193, 0.11), rgba(239, 229, 193, 0.035)),
    rgba(17, 48, 41, 0.6);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.04),
    0 16px 28px rgba(0, 10, 7, 0.18);
}

.assistant-entry--sending .assistant-entry__icon {
  animation: assistant-entry-pulse 1s ease-in-out infinite;
}

.assistant-entry--disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.assistant-entry--disabled:hover,
.assistant-entry--disabled:focus-visible {
  transform: none;
}

.assistant-entry__icon {
  width: 19px;
  height: 19px;
}

.assistant-entry__label {
  color: inherit;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}

.assistant-entry__tooltip {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  min-height: 26px;
  padding: 0 10px;
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  background: rgba(7, 26, 22, 0.78);
  border: 1px solid rgba(226, 210, 166, 0.09);
  color: rgba(239, 229, 197, 0.88);
  font-size: 11px;
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transform: translateY(-3px);
  transition:
    opacity 180ms ease,
    transform 180ms ease;
}

:global(html[data-music-theme='浅色'] .assistant-entry) {
  border-color: rgba(255, 255, 255, 0.64);
  background:
    linear-gradient(180deg, rgba(252, 254, 253, 0.62), rgba(232, 244, 241, 0.42)),
    rgba(252, 254, 253, 0.24);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.68),
    0 10px 22px rgba(52, 86, 81, 0.08);
  color: #3d746f;
  backdrop-filter: none;
}

:global(html[data-music-theme='浅色'] .assistant-entry:hover),
:global(html[data-music-theme='浅色'] .assistant-entry:focus-visible),
:global(html[data-music-theme='浅色'] .assistant-entry--active) {
  background:
    linear-gradient(180deg, rgba(252, 254, 253, 0.78), rgba(232, 244, 241, 0.54)),
    rgba(95, 153, 148, 0.10);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.76),
    0 14px 28px rgba(52, 86, 81, 0.12);
}

:global(html[data-music-theme='浅色'] .assistant-entry__tooltip) {
  border-color: rgba(255, 255, 255, 0.62);
  background: rgba(249, 253, 252, 0.86);
  color: rgba(38, 63, 61, 0.74);
  box-shadow: 0 10px 20px rgba(52, 86, 81, 0.10);
}

.assistant-entry:hover .assistant-entry__tooltip,
.assistant-entry:focus-visible .assistant-entry__tooltip {
  opacity: 1;
  transform: translateY(0);
}

@keyframes assistant-entry-pulse {
  0%,
  100% {
    transform: scale(1);
    opacity: 1;
  }

  50% {
    transform: scale(1.08);
    opacity: 0.82;
  }
}
</style>
