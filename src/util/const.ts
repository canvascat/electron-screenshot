import type { CaptureActionType, CmdActionType, ToolActionType } from '../type'

export const CAPTURE_ACTION_IDS: ReadonlyArray<CaptureActionType> = Object.freeze([
  'CREATE',
  'MOVE',
  'RESIZE',
])

export const TOOL_ACTION_IDS: ReadonlyArray<ToolActionType> = Object.freeze([
  'TEXT',
  'RECT',
  'ELLIPSE',
  'LINE',
  'ARROW',
  'BRUSH',
  'MOSAIC',
])

export const CMD_ACTION_IDS: ReadonlyArray<CmdActionType> = Object.freeze([
  'RETURN',
  'REDO',
  'SAVE',
  'CANCEL',
  'CONFIRM',
  'USE_UPLOAD_FILE',
  'USE_SCREEN_CAPTURE',
])

export const EVENT_CODE = {
  tab: 'Tab',
  enter: 'Enter',
  space: 'Space',
  left: 'ArrowLeft',
  up: 'ArrowUp',
  right: 'ArrowRight',
  down: 'ArrowDown',
  esc: 'Escape',
  delete: 'Delete',
  backspace: 'Backspace',
} as const

export const DEFAULT_COLOR = '#ff0000'
export const DEFAULT_WIDTH = 2
export const DEFAULT_FONT_SIZE = 18
export const DEFAULT_MOSAIC_WIDTH = 24
export const DEFAULT_MOSAIC_BLOCK_SIZE = 10
export const MIN_BRUSH_POINT_DISTANCE = 3

export const PRESET_WIDTHS = [2, 4, 6] as const
export const PRESET_MOSAIC_WIDTHS = [16, 24, 36] as const
export const PRESET_FONT_SIZES = [14, 18, 24, 32] as const
