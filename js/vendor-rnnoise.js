// node_modules/@sapphi-red/web-noise-suppressor/dist/index.js
var id$3 = "@sapphi-red/web-noise-suppressor/noise-gate";
var NoiseGateWorkletNode = class extends AudioWorkletNode {
  constructor(context, { openThreshold, closeThreshold = openThreshold, holdMs, maxChannels }) {
    super(context, id$3, { processorOptions: {
      openThreshold,
      closeThreshold,
      holdMs,
      maxChannels
    } });
  }
};
var fetchArrayBuffer = async (url, init) => {
  return await (await fetch(url, init)).arrayBuffer();
};
var id$2 = "@sapphi-red/web-noise-suppressor/gtcrn";
var GtcrnWorkletNode = class extends AudioWorkletNode {
  constructor(context, { maxChannels, wasmBinary }) {
    super(context, id$2, { processorOptions: {
      maxChannels,
      wasmBinary
    } });
  }
  destroy() {
    this.port.postMessage("destroy");
  }
};
var simd = async () => WebAssembly.validate(new Uint8Array([
  0,
  97,
  115,
  109,
  1,
  0,
  0,
  0,
  1,
  5,
  1,
  96,
  0,
  1,
  123,
  3,
  2,
  1,
  0,
  10,
  10,
  1,
  8,
  0,
  65,
  0,
  253,
  15,
  253,
  98,
  11
]));
var loadRnnoise = async ({ url, simdUrl }, init) => {
  const loadUrl = await simd() ? simdUrl : url;
  return await fetchArrayBuffer(loadUrl, init);
};
var id$1 = "@sapphi-red/web-noise-suppressor/rnnoise";
var RnnoiseWorkletNode = class extends AudioWorkletNode {
  constructor(context, { maxChannels, wasmBinary }) {
    super(context, id$1, { processorOptions: {
      maxChannels,
      wasmBinary
    } });
  }
  destroy() {
    this.port.postMessage("destroy");
  }
};
var id = "@sapphi-red/web-noise-suppressor/speex";
var SpeexWorkletNode = class extends AudioWorkletNode {
  constructor(context, { maxChannels, wasmBinary }) {
    super(context, id, { processorOptions: {
      maxChannels,
      wasmBinary
    } });
  }
  destroy() {
    this.port.postMessage("destroy");
  }
};
export {
  loadRnnoise,
  RnnoiseWorkletNode
};
