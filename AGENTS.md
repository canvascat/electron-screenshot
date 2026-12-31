# AGENTS.md

本文件定义在本仓库协作时应遵循的工程约定、常用命令与 Git 提交规范。

## 项目概况

- **技术栈**：Vue 3（`<script setup lang="ts">`）+ TypeScript + Vite+（`vite-plus`）+ UnoCSS + `pnpm`
- **核心架构**：
  - `src/util/`：纯工具函数与绘图原语（颜色、几何计算、Canvas 2D 渲染、DOM/指针交互），禁止反向依赖 `src/store.ts`。
  - `src/composables/`：业务状态与逻辑复用（`useCanvasLayers` 三层 Canvas 与 HiDPI 管理、`useHistory` 撤销/重做、`useShortcuts` 快捷键、`useToast` 提示）。
  - `src/components/`：UI 组件，统一使用 `<script setup lang="ts">`、UnoCSS 原子类与 `presetIcons`（`@iconify-json/lucide`）。
  - `src/__test__/`：单元测试，统一从 `vite-plus/test` 导入测试 API。
  - `src/store.ts`：共享的轻量响应式状态（选区、工具属性、底图对象、当前动作）。

## 常用命令（Vite+ + pnpm）

```bash
pnpm install       # 安装依赖（pnpm-lock.yaml + pnpm-workspace.yaml）
pnpm run dev       # 启动开发服务器 (vp dev)
pnpm run fmt       # 自动格式化代码 (vp fmt)
pnpm run check     # 运行格式、Lint 与类型检查 (vp check && tsc --runExternalCode --noEmit)
pnpm run test      # 运行单元测试 (vp test)
pnpm run build     # 类型检查并构建生产包 (tsc --runExternalCode --noEmit && vp build)
```

完成代码修改后，提交前必须确认 `pnpm run check` 与 `pnpm run test` 通过（必要时先执行 `pnpm run fmt`）。

## 代码与配置约定

- 统一使用 `pnpm` 管理依赖；`overrides`、`peerDependencyRules`、`allowBuilds` 等 pnpm 11 配置写在 `pnpm-workspace.yaml`，不要写在 `package.json` 的 `pnpm` 字段中。
- 格式化、Lint 与测试配置统一收敛在 `vite.config.ts`，不要重新引入独立 ESLint / Prettier / Jest / Babel 配置文件。
- `src/util/` 保持无全局状态、可直接单测的纯函数设计。
- Vue 单文件组件统一使用 `<script setup lang="ts">`，样式优先使用 UnoCSS 原子类与 `presetIcons` 图标（禁止重新引入 Sass；仅对复杂渐变/过渡动画保留原生 `<style scoped>`）。
- 默认底图放在 `src/assets/`，优先使用压缩后的 `.webp` 格式。

## Git 提交规范

### 1. 提交信息格式

所有 commit message 必须严格使用以下格式：

```text
:<gitmoji>: <type>(<scope>): <简体中文描述>
```

- `<gitmoji>`：Gitmoji shortcode（英文冒号包裹，例如 `:sparkles:`），与 `<type>` 语义对应。
- `<type>`：提交类型，使用小写英文。
- `<scope>`：影响范围（如 `core`、`ui`、`toolchain`、`ci`、`deploy`、`agents` 等），简短清晰。
- `<简体中文描述>`：使用简练、准确的简体中文描述变更结果，句末不加句号。

### 2. 常用 Gitmoji 与 Type 对应表

| Gitmoji                 | Type       | 说明                           |
| ----------------------- | ---------- | ------------------------------ |
| `:sparkles:`            | `feat`     | 新增功能                       |
| `:bug:`                 | `fix`      | 修复缺陷                       |
| `:zap:`                 | `perf`     | 性能优化                       |
| `:recycle:`             | `refactor` | 代码重构（不改变外部行为）     |
| `:art:`                 | `style`    | 样式调整或代码格式优化         |
| `:white_check_mark:`    | `test`     | 新增或修改单元测试             |
| `:memo:`                | `docs`     | 文档变更                       |
| `:wrench:`              | `chore`    | 工程配置、依赖升级或工具链维护 |
| `:fire:`                | `chore`    | 移除冗余代码或文件             |
| `:construction_worker:` | `ci`       | CI/CD 工作流变更               |

### 3. 示例

- 推荐：
  - `:sparkles: feat(ui): 补全文字标注工具与重做功能`
  - `:bug: fix(canvas): 修复垂直箭头绘制出现 NaN 的问题`
  - `:recycle: refactor(core): 拆分三层 Canvas 与纯几何工具模块`
  - `:construction_worker: ci(deploy): 升级为 GitHub Pages 官方 Actions 部署`
  - `:memo: docs(agents): 添加 AGENTS.md 开发指南与 Git 提交规范`
- 避免：
  - `update` / `fix bug`（缺少 gitmoji、type、scope 与清晰描述）
  - `feat: add text tool`（缺少 gitmoji、scope，未使用简体中文）

### 4. 提交时机与推送原则

- **完成功能后及时 commit**：每完成一个独立功能、修复、重构或配置变更，并在通过 `pnpm run check` 与 `pnpm run test` 验证后，及时按职责创建语义化提交，避免在工作区长期堆积大量未提交改动。
- 若一次工作包含多个相对独立的主题（如工具链、核心重构、UI 功能、测试、CI、文档），应按逻辑分组分别提交，保持提交历史清晰可回溯。
- **不要擅自推送**：仅在用户明确要求时执行 `git push` 或修改远端仓库配置。
