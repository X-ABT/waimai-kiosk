let audioInstance: HTMLAudioElement | null = null;

/** 播放新订单提示音 */
export function playNotificationSound(): void {
  try {
    if (!audioInstance) {
      // BASE_URL：本地 dev 为 '/'，生产构建为 '/kitchen/'（vite base），保证子路径部署下资源可达
      audioInstance = new Audio(import.meta.env.BASE_URL + 'notification.wav');
      audioInstance.volume = 0.5;
    }
    // 如果音频文件不可用，静默降级
    audioInstance.play().catch(() => {
      console.debug('[通知] 音频资源不可用，跳过提示音');
    });
  } catch {
    // 静默降级，不影响业务
  }
}
