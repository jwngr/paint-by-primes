// The smaller ESM entry point ships the same integer bindings, without declarations.
declare module "gmp-wasm/dist/mini.esm.js" {
  export function init(): Promise<Pick<import("gmp-wasm").GMPLib, "binding">>;
}
