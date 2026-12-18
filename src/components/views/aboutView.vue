<script setup lang="ts" vapor>
import logoSymbol from '@/assets/brand/talktome-symbol.svg'
import AppIcon from '@/components/ui/AppIcon.vue'
import UiButton from '@/components/ui/UiButton.vue'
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
          <h2>О проекте TalkToMe</h2>
        </div>
        <UiButton variant="ghost" size="sm" @click="openCall">
          <AppIcon name="x" :size="16" />
          Закрыть
        </UiButton>
      </header>

      <p class="about-lead">
        <strong>TalkToMe</strong> — приватный P2P-мессенджер для голосовых звонков, чатов и обмена файлами напрямую между участниками.
      </p>

      <section class="about-section">
        <h3>Как это работает и как пользоваться</h3>
        <ul class="about-list">
          <li><strong>Без регистрации:</strong> при первом входе в браузере создаётся локальный криптографический паспорт (Ed25519). Вы можете сохранить его в файл в настройках, чтобы перенести профиль на другой ПК.</li>
          <li><strong>Группы и комнаты:</strong> создайте группу в левой панели, скопируйте ссылку-приглашение и отправьте друзьям. Внутри группы доступны текстовые чаты и голосовые комнаты с демонстрацией экрана (60 FPS), совместным просмотром видео и игровым столом.</li>
          <li><strong>Прямой обмен файлами:</strong> прикрепляйте файлы любого размера в чат - они передаются напрямую с вашего диска получателю.</li>
        </ul>
      </section>

      <!-- Блок скачивания десктоп-клиентов (показываем в веб-версии) -->
      <section v-if="!isTauri" class="about-section">
        <h3>Десктоп-приложение (с работой в трее)</h3>
        <div class="about-links">
          <a href="https://github.com/ivanGelium/talktome/releases/latest" download class="about-btn">
            <AppIcon name="download" :size="16" />
            Скачать для Windows (.exe) и macOS (.dmg)
          </a>
        </div>
      </section>

      <section class="about-section">
        <h3>Обратная связь и поддержка проекта</h3>
        <p class="about-text">
          Нашли ошибку, есть идеи по развитию или хотите поддержать разработку серверов и новых функций:
        </p>
        <div class="about-links">
          <a href="mailto:ivangeliumsan@yandex.ru" class="about-btn">
            <AppIcon name="mail" :size="16" />
            Написать автору
          </a>
          <a href="https://boosty.to/ivangelium/donate" target="_blank" rel="noopener noreferrer" class="about-btn about-btn--accent">
            <AppIcon name="heart" :size="16" />
            Поддержать проект
          </a>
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
