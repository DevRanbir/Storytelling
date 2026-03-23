import { pipeline, env } from '@xenova/transformers';
import * as THREE from 'three';

// Configure to load from CDN
env.allowLocalModels = false;
env.useBrowserCache = true;

export class DepthService {
    constructor() {
        this.pipe = null;
        this.modelId = 'Xenova/depth-anything-small-hf';
    }

    async loadModel() {
        if (!this.pipe) {
            console.log('Loading depth model...');
            this.pipe = await pipeline('depth-estimation', this.modelId);
            console.log('Model loaded');
        }
    }

    async processImage(imageUrl) {
        await this.loadModel();

        // Load image for display
        const originalImage = await this.loadImage(imageUrl);
        const texture = new THREE.Texture(originalImage);
        texture.needsUpdate = true;
        texture.colorSpace = THREE.SRGBColorSpace;

        // Run inference
        const result = await this.pipe(imageUrl);

        console.log('Inference result:', result);

        // Convert the output to a texture
        const depthRaw = result.depth;

        // Create a canvas to draw the depth map
        const canvas = document.createElement('canvas');
        canvas.width = depthRaw.width;
        canvas.height = depthRaw.height;
        const ctx = canvas.getContext('2d');

        // Handle different channel formats (Grayscale, RGB, RGBA)
        let pixelData;
        if (depthRaw.channels === 1) {
            const size = depthRaw.width * depthRaw.height;
            pixelData = new Uint8ClampedArray(size * 4);
            for (let i = 0; i < size; i++) {
                const v = depthRaw.data[i];
                const offset = i * 4;
                pixelData[offset] = v;
                pixelData[offset + 1] = v;
                pixelData[offset + 2] = v;
                pixelData[offset + 3] = 255;
            }
        } else if (depthRaw.channels === 3) {
            const size = depthRaw.width * depthRaw.height;
            pixelData = new Uint8ClampedArray(size * 4);
            for (let i = 0; i < size; i++) {
                const src = i * 3;
                const dst = i * 4;
                pixelData[dst] = depthRaw.data[src];
                pixelData[dst + 1] = depthRaw.data[src + 1];
                pixelData[dst + 2] = depthRaw.data[src + 2];
                pixelData[dst + 3] = 255;
            }
        } else {
            pixelData = new Uint8ClampedArray(depthRaw.data);
        }

        const imageData = new ImageData(
            pixelData,
            depthRaw.width,
            depthRaw.height
        );

        ctx.putImageData(imageData, 0, 0);

        const depthTexture = new THREE.CanvasTexture(canvas);

        return { texture, depthTexture };
    }

    loadImage(url) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = url;
        });
    }
}
