import { getScreenCapture } from "./util";

export { addResizeListener, removeResizeListener } from "./resize-event";

/** 加载图片 */
export const loadImage = (src: string, img = new Image()) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });

/** 选择本地图片文件 */
export const loadLocalFile = (accept = "image/*") =>
  new Promise<File>((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.style.display = "none";
    document.body.appendChild(input);

    const cleanup = () => {
      input.remove();
    };

    input.onchange = () => {
      const file = input.files?.[0];
      cleanup();
      if (file?.type.startsWith("image/")) {
        resolve(file);
      } else {
        reject(new Error("未选择有效的图片文件"));
      }
    };

    input.addEventListener("cancel", () => {
      cleanup();
      reject(new Error("已取消选择文件"));
    });

    input.click();
  });

export const loadLocalImage = (img = new Image()) =>
  loadLocalFile().then((file) => {
    const url = URL.createObjectURL(file);
    return loadImage(url, img).catch((err) => {
      URL.revokeObjectURL(url);
      throw err;
    });
  });

export const loadScreenCaptureImage = (img = new Image()) =>
  getScreenCapture().then((blob) => {
    const url = URL.createObjectURL(blob);
    return loadImage(url, img).catch((err) => {
      URL.revokeObjectURL(url);
      throw err;
    });
  });
