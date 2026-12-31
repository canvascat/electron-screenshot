import type { Point } from 'src/type'

export const sleep = (t = 0): Promise<void> => new Promise((resolve) => setTimeout(resolve, t))

export const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max)

export type ThrottledFn<T extends (...args: any[]) => unknown> = ((
  ...args: Parameters<T>
) => void) & {
  cancel: () => void
}

/** rAF 节流：保留节流期间最新参数，在下一帧执行，并支持 cancel() */
export function rafThrottle<T extends (...args: any[]) => unknown>(fn: T): ThrottledFn<T> {
  let rafId: Nullable<number> = null
  let latestArgs: Nullable<Parameters<T>> = null

  const throttled = ((...args: Parameters<T>) => {
    latestArgs = args
    if (rafId !== null) return
    rafId = window.requestAnimationFrame(() => {
      rafId = null
      const pending = latestArgs
      latestArgs = null
      if (pending) fn(...pending)
    })
  }) as ThrottledFn<T>

  throttled.cancel = () => {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId)
      rafId = null
    }
    latestArgs = null
  }

  return throttled
}

export function debounce<T extends (...args: any[]) => unknown>(fn: T, wait = 100) {
  let timer: Nullable<ReturnType<typeof setTimeout>> = null
  const debounced = (...args: Parameters<T>) => {
    if (timer !== null) clearTimeout(timer)
    timer = setTimeout(() => {
      timer = null
      fn(...args)
    }, wait)
  }
  debounced.cancel = () => {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
  }
  return debounced
}

export const isHTMLElement = (val: unknown): val is HTMLElement => val instanceof HTMLElement

export function pointDistance([x0, y0]: Point, [x1, y1]: Point) {
  return Math.hypot(x1 - x0, y1 - y0)
}

export const isPointEqual = (a?: Point, b?: Point) =>
  Boolean(a && b && a[0] === b[0] && a[1] === b[1])

export async function createNotification(
  options: NotificationOptions = {},
  title = document.title,
): Promise<Notification> {
  if (!('Notification' in window)) {
    throw new Error('This browser does not support notification')
  }
  if (Notification.permission === 'default') {
    await Notification.requestPermission()
  }
  if (Notification.permission !== 'granted') {
    throw new Error('notification permission denied')
  }
  const icon =
    options.icon || document.querySelector('link[rel*=icon]')?.getAttribute('href') || undefined
  return new Notification(title, { ...options, icon })
}

export async function getScreenCapture(timeoutMs = 5000): Promise<Blob> {
  const stream = await navigator.mediaDevices.getDisplayMedia({ video: true })
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.autoplay = true
  video.srcObject = stream

  try {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error('屏幕捕获超时'))
      }, timeoutMs)

      const done = () => {
        clearTimeout(timer)
        resolve()
      }

      const fail = (err: Event | string) => {
        clearTimeout(timer)
        reject(err instanceof Error ? err : new Error('无法读取屏幕视频流'))
      }

      video.addEventListener('loadeddata', done, { once: true })
      video.addEventListener('playing', done, { once: true })
      video.addEventListener('error', fail, { once: true })
      video.play().catch(reject)
    })

    const width = video.videoWidth
    const height = video.videoHeight
    if (!width || !height) {
      throw new Error('未能获取有效的屏幕分辨率')
    }

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('无法创建画布上下文')
    ctx.drawImage(video, 0, 0, width, height)

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob)
        else reject(new Error('屏幕截图转换失败'))
      }, 'image/png')
    })
  } finally {
    stream.getTracks().forEach((track) => track.stop())
    video.srcObject = null
  }
}
