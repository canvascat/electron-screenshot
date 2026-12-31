import { reactive, ref } from "vue";
import type { ActionType, Bound, CaptureLayer, ToolAction } from "./type";
import {
  DEFAULT_COLOR,
  DEFAULT_FONT_SIZE,
  DEFAULT_MOSAIC_WIDTH,
  DEFAULT_WIDTH,
} from "./util/const";

export const imageSource = new Image();

export const inited = ref(false);

export const bound: Bound = reactive({
  x: { min: 0, max: 0 },
  y: { min: 0, max: 0 },
});

export const captureLayer: CaptureLayer = reactive({ x: -999, y: -999, h: 0, w: 0 });

export const action = ref<Nullable<ActionType>>(null);

export const drawBound = ref<Nullable<Bound>>(null);

export const TOOL_ACTIONS: Array<ToolAction> = [
  {
    icon: "i-lucide-type",
    label: "文字工具",
    id: "TEXT",
    cursor: "text",
    attr: reactive({ color: DEFAULT_COLOR, fontSize: DEFAULT_FONT_SIZE }),
  },
  {
    icon: "i-lucide-square",
    label: "矩形工具",
    id: "RECT",
    attr: reactive({ color: DEFAULT_COLOR, width: DEFAULT_WIDTH }),
  },
  {
    icon: "i-lucide-circle",
    label: "椭圆工具",
    id: "ELLIPSE",
    attr: reactive({ color: DEFAULT_COLOR, width: DEFAULT_WIDTH }),
  },
  {
    icon: "i-lucide-slash",
    label: "直线工具",
    id: "LINE",
    attr: reactive({ color: DEFAULT_COLOR, width: DEFAULT_WIDTH }),
  },
  {
    icon: "i-lucide-arrow-up-right",
    label: "箭头工具",
    id: "ARROW",
    attr: reactive({ color: DEFAULT_COLOR, width: DEFAULT_WIDTH }),
  },
  {
    icon: "i-lucide-pencil",
    label: "笔刷工具",
    id: "BRUSH",
    attr: reactive({ color: DEFAULT_COLOR, width: DEFAULT_WIDTH }),
  },
  {
    icon: "i-lucide-grid-3x3",
    label: "马赛克工具",
    id: "MOSAIC",
    attr: reactive({ width: DEFAULT_MOSAIC_WIDTH }),
  },
];

export const getToolById = (id: string) => TOOL_ACTIONS.find((t) => t.id === id);

export function resetCaptureState() {
  inited.value = false;
  action.value = null;
  drawBound.value = null;
  Object.assign(captureLayer, { x: -999, y: -999, w: 0, h: 0 });
}
