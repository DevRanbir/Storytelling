import { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { DepthService } from '../../lib/depth-service';

const depthService = new DepthService();

const FALLBACK_IMAGE = "https://picsum.photos/seed/fallback/1920/1080";
const ENABLE_3D_RENDERING = false;

export default function LivingImage({ src, intensity = 1.0, className }) {
    const containerRef = useRef(null);
    const [motionReady, setMotionReady] = useState(false);
    const [displaySrc, setDisplaySrc] = useState(src || FALLBACK_IMAGE);
    const [error, setError] = useState(null);
    const sceneRef = useRef(null);

    useEffect(() => {
        setDisplaySrc(src || FALLBACK_IMAGE);
    }, [src]);

    useEffect(() => {
        if (!ENABLE_3D_RENDERING) {
            setMotionReady(false);
            setError(null);
            return;
        }

        if (!src || !containerRef.current) return;

        let mounted = true;
        let renderer, camera, scene, mesh, animationId;

        const processWithFallback = async (imageUrl) => {
            try {
                return await depthService.processImage(imageUrl);
            } catch (err) {
                console.warn(`Failed to process image ${imageUrl}:`, err);
                if (imageUrl !== FALLBACK_IMAGE) {
                    console.log("Attempting fallback image...");
                    return await depthService.processImage(FALLBACK_IMAGE);
                }
                throw err;
            }
        };

        const init = async () => {
            try {
                setMotionReady(false);
                setError(null);

                // Process Image with Retry Logic
                const { texture, depthTexture } = await processWithFallback(src);

                if (!mounted) return;

                // Setup Three.js
                const width = containerRef.current.clientWidth;
                const height = containerRef.current.clientHeight;

                renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
                renderer.setSize(width, height);
                renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
                renderer.domElement.style.position = 'absolute';
                renderer.domElement.style.inset = '0';
                renderer.domElement.style.width = '100%';
                renderer.domElement.style.height = '100%';
                renderer.domElement.style.opacity = '0';
                renderer.domElement.style.transition = 'opacity 350ms ease';
                renderer.domElement.style.zIndex = '2';
                containerRef.current.appendChild(renderer.domElement);

                camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 10);
                camera.position.z = 1;

                scene = new THREE.Scene();

                // Shader Material
                const uniforms = {
                    uTexture: { value: texture },
                    uDepthMap: { value: depthTexture },
                    uTime: { value: 0 },
                    uMouse: { value: new THREE.Vector2(0, 0) },
                    uResolution: { value: new THREE.Vector2(width, height) },
                    uImageResolution: { value: new THREE.Vector2(texture.image.width, texture.image.height) },
                    uIntensity: { value: intensity },
                    uBreathing: { value: 1.0 }
                };

                const material = new THREE.ShaderMaterial({
                    uniforms,
                    vertexShader: `
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    gl_Position = vec4(position, 1.0);
                }
            `,
                    fragmentShader: `
                uniform sampler2D uTexture;
                uniform sampler2D uDepthMap;
                uniform float uTime;
                uniform vec2 uMouse;
                uniform vec2 uResolution;
                uniform vec2 uImageResolution;
                uniform float uIntensity;
                uniform float uBreathing;

                varying vec2 vUv;

                void main() {
                    vec4 depthSample = texture2D(uDepthMap, vUv);
                    float depth = depthSample.r;

                    // Motion Logic
                    vec2 parallax = uMouse * depth * 0.03 * uIntensity;
                    
                    float breath = sin(uTime * 0.5) * 0.5 + sin(uTime * 1.3) * 0.25;
                    vec2 breathingOffset = vec2(
                        cos(uTime * 0.2), 
                        sin(uTime * 0.3)
                    ) * depth * 0.005 * uBreathing * uIntensity;

                    vec2 distortedUv = vUv + parallax - breathingOffset;
                    
                    // Edge handling (simple zoom)
                    vec2 center = vec2(0.5);
                    distortedUv = (distortedUv - center) * (1.0 - 0.05 * uIntensity) + center;

                    gl_FragColor = texture2D(uTexture, distortedUv);
                }
            `
                });

                // Aspect Ratio Logic (Cover)
                const imgAspect = texture.image.width / texture.image.height;
                const screenAspect = width / height;
                let scaleX = 1, scaleY = 1;

                if (screenAspect > imgAspect) {
                    // Screen is wider than image
                    // To cover, we match width (1.0) and scale height UP to maintain aspect
                    // scaleX = 1
                    // scaleY = screenAspect / imgAspect
                    scaleX = 1;
                    scaleY = screenAspect / imgAspect;
                } else {
                    // Screen is taller than image
                    // To cover, we match height (1.0) and scale width UP to maintain aspect
                    // scaleY = 1
                    // scaleX = imgAspect / screenAspect
                    scaleX = imgAspect / screenAspect;
                    scaleY = 1;
                }

                const geometry = new THREE.PlaneGeometry(2, 2);
                mesh = new THREE.Mesh(geometry, material);
                mesh.scale.set(scaleX, scaleY, 1);
                scene.add(mesh);

                // Animation Loop
                const startTime = Date.now();
                const animate = () => {
                    if (!mounted) return;
                    animationId = requestAnimationFrame(animate);
                    const time = Date.now() - startTime;
                    uniforms.uTime.value = time * 0.001;
                    renderer.render(scene, camera);
                };
                animate();

                // Mouse Event
                const handleMouseMove = (e) => {
                    const rect = containerRef.current.getBoundingClientRect();
                    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
                    const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
                    uniforms.uMouse.value.set(x, y);
                };

                window.addEventListener('mousemove', handleMouseMove);

                sceneRef.current = {
                    renderer, scene, camera, mesh, cleanup: () => {
                        window.removeEventListener('mousemove', handleMouseMove);
                        if (renderer) {
                            renderer.dispose();
                            if (containerRef.current && containerRef.current.contains(renderer.domElement)) {
                                containerRef.current.removeChild(renderer.domElement);
                            }
                        }
                        if (geometry) geometry.dispose();
                        if (material) material.dispose();
                        if (texture) texture.dispose();
                        if (depthTexture) depthTexture.dispose();
                    }
                };

                renderer.domElement.style.opacity = '1';
                setMotionReady(true);
            } catch (err) {
                console.error(err);
                setError(err.message || "Failed to load illusion");
            }
        };

        init();

        return () => {
            mounted = false;
            if (animationId) cancelAnimationFrame(animationId);
            if (sceneRef.current) sceneRef.current.cleanup();
        };
    }, [src, intensity]);

    return (
        <div className={`relative w-full h-full overflow-hidden bg-black ${className}`} ref={containerRef}>
            <img
                src={displaySrc}
                alt="Story scene"
                onError={() => setDisplaySrc(FALLBACK_IMAGE)}
                className={`absolute inset-0 z-[1] w-full h-full object-cover transition-opacity duration-300 ${motionReady ? 'opacity-0' : 'opacity-100'}`}
            />
            {error && (
                <div className="absolute bottom-4 left-4 z-20 max-w-sm">
                    <div className="bg-red-500/10 backdrop-blur-md border border-red-500/20 text-red-200 px-4 py-2 rounded-lg text-xs font-mono">
                        Error: {error}
                    </div>
                </div>
            )}
        </div>
    );
}
