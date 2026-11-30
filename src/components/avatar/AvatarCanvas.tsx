import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { AvatarConfig, AvatarExpression } from '../../types';
import { normalizeAvatar } from './avatarOptions';
import {
  AvatarRig,
  buildAvatarModel,
  disposeObject3D,
  updateAvatarRigPose,
} from './three/buildAvatarModel';
import {
  createConfiguredRenderer,
  detectSoftwareGl,
  setupStudioLightingAndEnvironment,
} from './three/sceneHelpers';
import { avatarSnapshotService } from './three/snapshotRenderer';

interface AvatarCanvasProps {
  avatar: Partial<AvatarConfig> | AvatarConfig;
  expression?: AvatarExpression;
  size?: number;
  className?: string;
  showCrown?: boolean;
  interactive?: boolean;
}

export const AvatarCanvas: React.FC<AvatarCanvasProps> = ({
  avatar: rawAvatar,
  expression = 'neutral',
  size = 180,
  className = '',
  showCrown = false,
  interactive,
}) => {
  const avatar = useMemo(() => normalizeAvatar(rawAvatar), [rawAvatar]);
  const avatarKey = useMemo(() => JSON.stringify(avatar), [avatar]);
  const useLive3D = interactive ?? size >= 90;
  const height = Math.round(size * 1.42);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  // Refs so live WebGL loop never tears down when props change
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rigRef = useRef<AvatarRig | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const expressionRef = useRef<AvatarExpression>(expression);
  const maxAnisotropyRef = useRef(4);

  useEffect(() => {
    expressionRef.current = expression;
  }, [expression]);

  // Snapshot fallback / thumbnail mode (100% 3D rendered via singleton renderer)
  const snapshotUrl = useMemo(() => {
    if (useLive3D && !webglFailed) return '';
    return avatarSnapshotService.getSnapshot(avatar, expression, showCrown);
  }, [useLive3D, webglFailed, avatar, expression, showCrown]);

  // Mount Three.js scene once for live 3D viewports
  useEffect(() => {
    if (!useLive3D) return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = createConfiguredRenderer(isSoftwareGl, { alpha: true });
    } catch {
      setWebglFailed(true);
      return;
    }

    const rectW = Math.max(container.clientWidth || size, 80);
    const rectH = Math.max(container.clientHeight || height, 110);
    renderer.setSize(rectW, rectH, true);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'pan-y';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    maxAnisotropyRef.current = maxAnisotropy;
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    const envTex = setupStudioLightingAndEnvironment(renderer, scene, isSoftwareGl);

    const camera = new THREE.PerspectiveCamera(34, rectW / rectH, 0.1, 20);
    camera.position.set(0.24, 1.24, 3.65);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.04, 0);
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.minPolarAngle = Math.PI * 0.3;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.rotateSpeed = 0.85;
    controls.update();

    const rig = buildAvatarModel(avatar, expression, showCrown, maxAnisotropy);
    scene.add(rig.root);
    rigRef.current = rig;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 80);
        const h = Math.max(entry.contentRect.height, 110);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, true);
      }
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let disposed = false;
    let frameId = 0;

    function afterDraw(cb: () => void) {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } catch {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function tick() {
      if (disposed) return;
      const elapsed = clock.getElapsedTime();
      if (rigRef.current) {
        updateAvatarRigPose(rigRef.current, expressionRef.current, elapsed);
      }
      controls.update();
      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      controls.dispose();
      if (rigRef.current) {
        scene.remove(rigRef.current.root);
        disposeObject3D(rigRef.current.root);
        rigRef.current = null;
      }
      envTex.dispose();
      renderer.dispose();
      sceneRef.current = null;
      rendererRef.current = null;
    };
    // Intentionally mount WebGL context once per live viewport toggle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useLive3D]);

  // Swap 3D character mesh seamlessly when avatar customization or expression changes
  useEffect(() => {
    if (!useLive3D || webglFailed) return;
    const scene = sceneRef.current;
    if (!scene) return;

    if (rigRef.current) {
      scene.remove(rigRef.current.root);
      disposeObject3D(rigRef.current.root);
    }

    const nextRig = buildAvatarModel(
      avatar,
      expression,
      showCrown,
      maxAnisotropyRef.current
    );
    scene.add(nextRig.root);
    rigRef.current = nextRig;
  }, [useLive3D, webglFailed, avatarKey, avatar, expression, showCrown]);

  if (!useLive3D || webglFailed) {
    return (
      <div
        className={`inline-flex items-center justify-center select-none shrink-0 ${className}`}
        style={{ width: size, height }}
      >
        {snapshotUrl ? (
          <img
            src={snapshotUrl}
            alt="Τρισδιάστατο avatar παίκτριας"
            className="w-full h-full object-contain pointer-events-none"
            draggable={false}
          />
        ) : (
          <div className="w-full h-full rounded-2xl bg-stone-100" />
        )}
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      role="img"
      aria-label="Τρισδιάστατο διαδραστικό avatar παίκτριας"
      className={`inline-block select-none shrink-0 cursor-grab active:cursor-grabbing ${className}`}
      style={{ width: size, height }}
    />
  );
};
