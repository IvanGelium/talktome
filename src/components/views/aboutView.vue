<script setup lang="ts" vapor>
import logoSymbol from '@/assets/brand/talktome-symbol.svg'
import AppIcon from '@/components/ui/AppIcon.vue'
import UiButton from '@/components/ui/UiButton.vue'
import { t } from '@/i18n'
import { useNavigationStore } from '@/store/useNavigationStore'

const { openCall } = useNavigationStore()
const isTauri = '__TAURI_INTERNALS__' in window
</script>

<template>
  <div class="about-view">
    <div class="about-card">
      <header class="about-header">
        <div class="about-header__title">
          <img :src="logoSymbol" alt="" class="about-header__mark" draggable="false">
          <h2>{{ t('views.about_the_talktome_project') }}</h2>
        </div>
        <UiButton variant="ghost" size="sm" @click="openCall">
          <AppIcon name="x" :size="16" />
          {{ t('common.close') }}
        </UiButton>
      </header>

      <p class="about-lead">
        <strong>TalkToMe</strong> {{ t('views.is_a_private_p2p_messenger_for_voice_calls_chats_and_file') }}
      </p>

      <section class="about-section">
        <h3>{{ t('views.how_it_works_and_how_to_use_it') }}</h3>
        <ul class="about-list">
          <li><strong>{{ t('views.without_registration') }}</strong> {{ t('views.when_you_first_log_in_to_the_browser_a_local_cryptographic') }}</li>
          <li><strong>{{ t('views.groups_and_rooms') }}</strong> {{ t('views.create_a_group_in_the_left_panel_copy_the_invitation_link_and') }}</li>
          <li><strong>{{ t('views.direct_file_sharing') }}</strong> {{ t('views.attach_files_of_any_size_to_the_chat_they_are_transferred') }}</li>
        </ul>
      </section>

      <!-- Блок скачивания десктоп-клиентов (показываем в веб-версии) -->
      <section v-if="!isTauri" class="about-section">
        <h3>{{ t('views.desktop_application_with_work_in_the_tray') }}</h3>
        <div class="about-links">
          <a href="https://github.com/ivanGelium/talktome/releases/latest" download class="about-btn">
            <AppIcon name="download" :size="16" />
            {{ t('views.download_for_windows_exe_and_macos_dmg') }} </a>
        </div>
      </section>

      <section class="about-section">
        <h3>{{ t('views.feedback_and_project_support') }}</h3>
        <p class="about-text">
          {{ t('views.found_a_bug_have_ideas_for_development_or_want_to_support_the') }}
        </p>
        <div class="about-links">
          <a href="mailto:ivangeliumsan@yandex.ru" class="about-btn">
            <AppIcon name="mail" :size="16" />
            {{ t('views.write_to_the_author') }} </a>
          <a href="https://boosty.to/ivangelium/donate" target="_blank" rel="noopener noreferrer" class="about-btn about-btn--accent">
            <AppIcon name="heart" :size="16" />
            {{ t('views.support_the_project') }} </a>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.about-view {
  padding: var(--space-lg);
  max-width: 680px;
  width: 100%;
  margin: 0 auto;
}

.about-card {
  background-color: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: var(--space-lg);
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  box-shadow: var(--shadow-sm);
}

.about-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.about-header__title {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  color: var(--primary);
}

.about-header__mark {
  width: 28px;
  height: 28px;
  object-fit: contain;
  flex-shrink: 0;
}

.about-lead {
  font-size: var(--text-md);
  color: var(--text-primary);
}

.about-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding-top: var(--space-md);
  border-top: 1px solid var(--border-color);
}

.about-section h3 {
  font-size: var(--text-md);
  font-weight: 600;
}

.about-list {
  padding-left: 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.about-text {
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.about-links {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-sm);
}

.about-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-color);
  background-color: var(--bg-page);
  color: var(--text-primary);
  font-size: var(--text-sm);
  font-weight: 500;
  transition: all var(--transition-fast);
}

.about-btn:hover {
  border-color: var(--primary);
  color: var(--primary);
}

.about-btn--accent {
  background-color: var(--primary-subtle);
  border-color: var(--primary);
  color: var(--primary);
}
</style>
