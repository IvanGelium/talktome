<script setup lang="tsx" vapor>
import { useDark, useToggle } from '@vueuse/core'
import logoSymbol from '@/assets/brand/talktome-symbol.svg'
import DesktopWindowControls from '@/components/layout/DesktopWindowControls.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import IdbImage from '@/components/ui/IdbImage.vue'
import { useNavigationStore } from '@/store/useNavigationStore'
import { useUserStore } from '@/store/useUserStore'

const { openSettings, openAbout } = useNavigationStore()
const isDark = useDark({
  selector: 'html',
  attribute: 'data-theme',
  valueDark: 'dark',
  valueLight: 'light',
})
const toggleDark = useToggle(isDark)
const { profile } = useUserStore()
const isDesktop = '__TAURI_INTERNALS__' in window
</script>

<template>
  <div class="main-header" :class="{ 'main-header--desktop': isDesktop }" data-tauri-drag-region>
    <div class="header-logo" data-tauri-drag-region>
      <img :src="logoSymbol" alt="" class="header-logo__mark" draggable="false">
      TalkToMe
    </div>
    <div class="user-block">
      <div class="user-data">
        <p>{{ profile?.nickname }}</p>
        <AppIcon v-if="!profile?.avatarId" name="user" :size="32" />
        <div v-else class="user-avatar">
          <IdbImage :file-key="profile.avatarId" store-type="assets" />
        </div>
      </div>
      <div class="header-icons">
        <div class="icon-button" @click="() => openSettings()">
          <AppIcon name="settings" :size="32" />
        </div>
        <div class="icon-button" @click="() => openAbout()">
          <AppIcon name="circle-question-mark" :size="32" />
        </div>
        <div class="icon-button" @click="() => toggleDark()">
          <AppIcon :name="isDark ? 'sun' : 'moon'" :size="32" />
        </div>
      </div>
    </div>
    <DesktopWindowControls v-if="isDesktop" />
  </div>
</template>

<style scoped>
.main-header {
  height: 60px;
  padding-left: 14px;
  padding-right: 14px;
  background-color: var(--bg-surface);
  background-image: linear-gradient(180deg, transparent 0%, var(--primary-subtle) 100%);
  background-repeat: no-repeat;
  background-position: center top;
  background-size: 100% 300%;
  border: 1px solid var(--border-color);
  display: flex;
  justify-content: space-between;
  align-items: center;
  user-select: none;
}

.main-header--desktop {
  padding-right: 0;
}

.header-logo {
  font-size: var(--text-2xl);
  display: flex;
  gap: 8px;
  font-weight: bold;
  cursor: default;
}

.header-logo :deep(.app-icon) {
  pointer-events: none;
}

.header-logo__mark {
  width: 40px;
  height: 40px;
  object-fit: contain;
  pointer-events: none;
  user-select: none;
}

.header-icons {
  display: flex;
  align-items: center;
  gap: 16px;
  cursor: pointer;
}

.user-block {
  display: flex;
  gap: 16px;
  align-items: center;
}

.user-data {
  display: flex;
  align-items: center;
  font-size: var(--text-xl);
  font-weight: bold;
  gap: 12px;
}

.user-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  overflow: hidden;
  flex-shrink: 0;
  border: 2px solid var(--primary);
}
</style>
