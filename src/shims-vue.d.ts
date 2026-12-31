declare module "virtual:uno.css";

declare global {
  type Nullable<T> = T | null;
  type RefElement = Nullable<HTMLElement>;
}

export {};
