declare module 'three' {
  const THREE: any
  export = THREE
  export default THREE
}

declare module 'three/examples/jsm/loaders/GLTFLoader.js' {
  export class GLTFLoader {
    constructor()
    load(url: string, onLoad?: (gltf: any) => void, onProgress?: (e: any) => void, onError?: (e: any) => void): void
  }
}