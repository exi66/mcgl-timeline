// What the "slides" plugin of vite.config.ts makes of a .md file. Its shape is checked by the schema.
declare module '*.md' {
  const slide: Record<string, unknown>;
  export default slide;
}
