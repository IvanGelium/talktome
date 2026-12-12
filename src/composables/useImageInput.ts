import { useFileDialog } from '@vueuse/core'
import { onUnmounted, ref } from 'vue'
import { compressAvatar, compressChatImage } from '@/services/imageCompressor'

export function useImageInput(mode: 'chat' | 'avatar' = 'chat') {
  const imageBlob = ref<Blob | null>(null)
  const previewUrl = ref<string | null>(null)
  const isProcessing = ref(false)

  // Внутренний метод: сжимает файл и создает безопасную ссылку для <img>
  async function processFile(file: File | Blob) {
    if (!file.type.startsWith('image/'))
      return

    isProcessing.value = true
    try {
      const compressed
        = mode === 'avatar'
          ? await compressAvatar(file)
          : await compressChatImage(file)

      clear() // Очищаем старую ссылку, если была
      imageBlob.value = compressed
      previewUrl.value = URL.createObjectURL(compressed)
    }
    finally {
      isProcessing.value = false
    }
  }

  // 1. Системное окно выбора файла (из @vueuse/core)
  const { open: openFilePicker, onChange } = useFileDialog({
    accept: 'image/*',
    multiple: false,
  })

  onChange((files) => {
    if (files?.[0])
      processFile(files[0])
  })

  // 2. Обработчик вставки из буфера обмена (@paste)
  async function handlePaste(event: ClipboardEvent) {
    const items = event.clipboardData?.items
    if (!items)
      return

    for (const item of items) {
      if (item.type.startsWith('image/')) {
        event.preventDefault() // Чтобы в input не вставилось имя файла текстом
        const file = item.getAsFile()
        if (file)
          await processFile(file)
        break
      }
    }
  }

  // 3. Обработчик перетаскивания файла (@drop.prevent)
  async function handleDrop(event: DragEvent) {
    const file = event.dataTransfer?.files?.[0]
    if (file && file.type.startsWith('image/')) {
      await processFile(file)
    }
  }

  // Очистка превью и освобождение памяти
  function clear() {
    if (previewUrl.value) {
      URL.revokeObjectURL(previewUrl.value)
    }
    previewUrl.value = null
    imageBlob.value = null
  }

  // Автоочистка при размонтировании компонента (защита от утечек памяти)
  onUnmounted(clear)

  return {
    imageBlob,
    previewUrl,
    isProcessing,
    openFilePicker,
    handlePaste,
    handleDrop,
    clear,
  }
}
