declare module "*.css";

declare namespace NodeJS {
  interface ProcessEnv {
    ONE_PUBLIC_CONVEX_URL?: string;
    ONE_PUBLIC_CONVEX_SITE_URL?: string;
  }
}

declare module "*.png" {
  const source: string;
  export default source;
}
