export function countdownMessage(seconds: number) {
  if (seconds === 0) return 'The waiting period has ended. You can start another quiz.';
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const parts = [minutes.toString().padStart(2, '0'), (seconds % 60).toString().padStart(2, '0')];
  if (hours) parts.unshift(String(hours));
  return 'Time until you can request another reflection: ' + parts.join(':');
}

export function remainingSeconds(retryAt: number) {
  return Math.max(0, Math.ceil((retryAt - Date.now()) / 1000));
}

export function watchCountdown(retryAt: number, update: (seconds: number) => void) {
  let timer: ReturnType<typeof setTimeout>;
  function tick() {
    const remaining = remainingSeconds(retryAt);
    update(remaining);
    if (remaining > 0) timer = setTimeout(tick, 1000);
  }
  tick();
  return () => clearTimeout(timer);
}
