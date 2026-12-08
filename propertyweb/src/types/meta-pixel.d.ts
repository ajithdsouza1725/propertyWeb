export {};

declare global {
  interface Window {
    /** Meta (Facebook) Pixel, present only after consent; see components/consent/meta-pixel.tsx. */
    fbq?: (...args: unknown[]) => void;
  }
}
