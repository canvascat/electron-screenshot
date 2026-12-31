export type Point = [number, number];

export type CaptureLayer = {
  x: number;
  y: number;
  w: number;
  h: number;
};

export type CaptureActionType = "CREATE" | "MOVE" | "RESIZE";
export type ToolActionType = "TEXT" | "RECT" | "ELLIPSE" | "LINE" | "ARROW" | "BRUSH" | "MOSAIC";
export type CmdActionType =
  | "RETURN"
  | "REDO"
  | "SAVE"
  | "CANCEL"
  | "CONFIRM"
  | "USE_UPLOAD_FILE"
  | "USE_SCREEN_CAPTURE";
export type ActionType = CaptureActionType | ToolActionType | CmdActionType;

export type ResizePointPosition = "top" | "right" | "bottom" | "left";
export type ResizePoint = {
  position: Array<ResizePointPosition>;
  cursor: "ew-resize" | "ns-resize" | "nesw-resize" | "nwse-resize";
};

export type BoundItem = {
  min: number;
  max: number;
};
export type Bound = {
  x: BoundItem;
  y: BoundItem;
};

export type Action = {
  id: ActionType;
  icon: string;
  label: string;
};

export type ToolAttr = {
  color?: string;
  width?: number;
  fontSize?: number;
  mosaicSize?: number;
};

export type ToolAction = {
  id: ToolActionType;
  cursor?: string;
  attr?: ToolAttr;
} & Action;

export type CmdAction = {
  id: CmdActionType;
} & Action;

export type ActionHistoryItem = {
  id: ToolActionType;
  path?: Array<Point>;
  position?: Point;
  text?: string;
  attr?: ToolAttr;
  /** 运行期缓存的马赛克纹理（与生成时视口尺寸绑定） */
  mosaicCanvas?: HTMLCanvasElement;
  mosaicViewport?: { w: number; h: number };
};

export type ImageTransform = {
  offsetX: number;
  offsetY: number;
  drawWidth: number;
  drawHeight: number;
  scale: number;
};

export type ToastType = "info" | "success" | "error";

export type ToastItem = {
  id: number;
  message: string;
  type: ToastType;
};

export type PixelInfo = {
  r: number;
  g: number;
  b: number;
  rgbText: string;
  hexText: string;
};
