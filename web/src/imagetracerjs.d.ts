// imagetracerjs 1.2.6 (Unlicense): no published types. Used only by authoring tools and their checks,
// never by the app (2026-11-30). The trace data is read through `TraceData` (pages/lab/stage/vector-asset.ts).
declare module 'imagetracerjs' {
  const tracer: {
    imagedataToTracedata(imgd: { width: number; height: number; data: Uint8ClampedArray | number[] }, options?: object): unknown;
    imagedataToSVG(imgd: { width: number; height: number; data: Uint8ClampedArray | number[] }, options?: object): string;
  };
  export default tracer;
}
