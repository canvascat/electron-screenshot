declare module "*.vue" {
  import type { DefineComponent } from "vue";
  const component: DefineComponent<Record<string, never>, Record<string, never>, any>;
  export default component;
}

declare global {
  type Nullable<T> = T | null;
  type RefElement = Nullable<HTMLElement>;
}

export {};
