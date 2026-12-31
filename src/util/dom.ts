import { getScreenCapture } from './util'

export { addResizeListener, removeResizeListener } from './resize-event'

export function on<K extends keyof DocumentEventMap>(
  element: HTMLElement | Document | Window,
  type: K,
  listener: (this: Document, ev: DocumentEventMap[K]) => unknown,
  options?: boolean | AddEventListenerOptions,
): void
export function on(
  element: HTMLElement | Document | Window,
  type: string,
  listener: EventListenerOrEventListenerObject,
  options?: boolean | AddEventListenerOptions,
): void
export function on(
  element: HTMLElement | Document | Window,
  type: string,
  listener: EventListenerOrEventListenerObject,
  options?: boolean | AddEventListenerOptions,
): void {
  if (!element || !type || !listener) return
  element.addEventListener(type, listener, options ?? false)
}

export function off<K extends keyof DocumentEventMap>(
  element: HTMLElement | Document | Window,
  type: K,
  listener: (this: Document, ev: DocumentEventMap[K]) => unknown,
  options?: boolean | AddEventListenerOptions,
): void
export function off(
  element: HTMLElement | Document | Window,
  type: string,
  listener: EventListenerOrEventListenerObject,
  options?: boolean | AddEventListenerOptions,
): void
export function off(
  element: HTMLElement | Document | Window,
  type: string,
  listener: EventListenerOrEventListenerObject,
  options?: boolean | AddEventListenerOptions,
): void {
  if (!element || !type || !listener) return
  element.removeEventListener(type, listener, options ?? false)
}

export function once<K extends keyof DocumentEventMap>(
  el: HTMLElement | Document | Window,
  type: K,
  fn: (this: Document, ev: DocumentEventMap[K]) => unknown,
): void
export function once(el: HTMLElement | Document | Window, type: string, fn: EventListener): void
export function once(el: HTMLElement | Document | Window, type: string, fn: EventListener): void {
  const listener: EventListener = function (this: Document, evt: Event) {
    off(el, type, listener)
    fn.call(this, evt)
  }
  on(el, type, listener)
}

export const stop = (e: Event) => e.stopPropagation()

/** 加载图片 */
export const loadImage = (src: string, img = new Image()) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    img.onload = () => resolve(img)
    img.onerror = (e) => reject(e)
    img.src = src
  })

/** 选择本地图片文件 */
export const loadLocalFile = (accept = 'image/*') =>
  new Promise<File>((resolve, reject) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = accept
    input.style.display = 'none'
    document.body.appendChild(input)

    const cleanup = () => {
      input.remove()
    }

    input.onchange = () => {
      const file = input.files?.[0]
      cleanup()
      if (file?.type.startsWith('image/')) {
        resolve(file)
      } else {
        reject(new Error('未选择有效的图片文件'))
      }
    }

    input.addEventListener('cancel', () => {
      cleanup()
      reject(new Error('已取消选择文件'))
    })

    input.click()
  })

export const loadLocalImage = (img = new Image()) =>
  loadLocalFile().then((file) => {
    const url = URL.createObjectURL(file)
    return loadImage(url, img).catch((err) => {
      URL.revokeObjectURL(url)
      throw err
    })
  })

export const loadScreenCaptureImage = (img = new Image()) =>
  getScreenCapture().then((blob) => {
    const url = URL.createObjectURL(blob)
    return loadImage(url, img).catch((err) => {
      URL.revokeObjectURL(url)
      throw err
    })
  })
