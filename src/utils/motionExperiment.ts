import { useEffect } from 'react';

/**
 * مفتاح تجريبي لتفعيل أو إلغاء تأثيرات الموشن جرافيك بين الصفحات وضغط الأزرار.
 * لإلغاء التجربة بالكامل فوراً: غيّر القيمة إلى false.
 */
export const ENABLE_EXPERIMENTAL_MOTION = true;

function parseRgb(color: string): { r: number; g: number; b: number; a: number } | null {
  const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (!match) return null;
  return {
    r: Number(match[1]),
    g: Number(match[2]),
    b: Number(match[3]),
    a: match[4] !== undefined ? Number(match[4]) : 1,
  };
}

function getRippleColor(btn: HTMLElement): string {
  const rgb = parseRgb(window.getComputedStyle(btn).backgroundColor);
  const isDarkTheme = document.documentElement.classList.contains('dark');
  if (!rgb || rgb.a < 0.18) {
    return isDarkTheme ? 'rgba(52, 211, 153, 0.22)' : 'rgba(16, 185, 129, 0.2)';
  }
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  return luminance > 0.62
    ? 'rgba(16, 185, 129, 0.2)'
    : 'rgba(255, 255, 255, 0.28)';
}

/**
 * يضيف موجة ضغط ناعمة (ripple) عند لمس أو نقر أي زر مفعّل
 * داخل طبقة عائمة معزولة حتى لا يؤثر على تخطيط الأزرار أو نوافذ الحوار.
 */
export function useButtonRippleEffect(reducedMotion: boolean): void {
  useEffect(() => {
    const root = document.documentElement;
    if (!ENABLE_EXPERIMENTAL_MOTION || reducedMotion) {
      root.removeAttribute('data-motion-exp');
      return;
    }

    root.setAttribute('data-motion-exp', 'on');
    const layer = document.createElement('div');
    layer.setAttribute('aria-hidden', 'true');
    layer.className = 'mraj-ripple-layer';
    document.body.appendChild(layer);

    const timers = new Set<number>();

    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      const target = event.target as HTMLElement | null;
      if (!target) return;
      const btn = target.closest('button') as HTMLButtonElement | null;
      if (!btn || btn.disabled || btn.getAttribute('aria-disabled') === 'true') return;

      const rect = btn.getBoundingClientRect();
      if (rect.width < 8 || rect.height < 8) return;

      const computed = window.getComputedStyle(btn);
      const clip = document.createElement('div');
      clip.className = 'mraj-ripple-clip';
      clip.style.top = `${rect.top}px`;
      clip.style.left = `${rect.left}px`;
      clip.style.width = `${rect.width}px`;
      clip.style.height = `${rect.height}px`;
      clip.style.borderRadius = computed.borderRadius;

      const diameter = Math.max(rect.width, rect.height) * 2.15;
      const x = event.clientX - rect.left - diameter / 2;
      const y = event.clientY - rect.top - diameter / 2;

      const wave = document.createElement('span');
      wave.className = 'mraj-ripple-wave';
      wave.style.width = `${diameter}px`;
      wave.style.height = `${diameter}px`;
      wave.style.left = `${x}px`;
      wave.style.top = `${y}px`;
      wave.style.backgroundColor = getRippleColor(btn);

      clip.appendChild(wave);
      layer.appendChild(clip);

      const cleanup = () => {
        clip.remove();
      };
      const timerId = window.setTimeout(() => {
        timers.delete(timerId);
        cleanup();
      }, 520);
      timers.add(timerId);
    };

    document.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
      root.removeAttribute('data-motion-exp');
      layer.remove();
    };
  }, [reducedMotion]);
}
