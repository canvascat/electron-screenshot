declare global {
  type Nullable<T> = T | null;
  type RefElement = Nullable<HTMLElement>;
}

export {};
