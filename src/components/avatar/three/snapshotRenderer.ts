import * as THREE from 'three';
import { AvatarConfig, AvatarExpression } from '../../../types';
import { normalizeAvatar } from '../avatarOptions';
import { buildAvatarModel, disposeObject3D } from './buildAvatarModel';
import {
  createConfiguredRenderer,
  detectSoftwareGl,
  setupStudioLightingAndEnvironment,
} from './sceneHelpers';

const SNAPSHOT_WIDTH = 280;
const SNAPSHOT_HEIGHT = 400;
const MAX_CACHE_ENTRIES = 60;

class AvatarSnapshotService {
  private cache = new Map<string, string>();
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private envTex: THREE.Texture | null = null;
  private maxAnisotropy = 4;

  private ensureInitialized() {
    if (this.renderer && this.scene && this.camera) return;
    const isSoftwareGl = detectSoftwareGl();
    const renderer = createConfiguredRenderer(isSoftwareGl, {
      preserveDrawingBuffer: true,
      alpha: true,
    });
    renderer.setSize(SNAPSHOT_WIDTH, SNAPSHOT_HEIGHT, false);
    this.maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    this.envTex = setupStudioLightingAndEnvironment(renderer, scene, isSoftwareGl);

    const camera = new THREE.PerspectiveCamera(
      34,
      SNAPSHOT_WIDTH / SNAPSHOT_HEIGHT,
      0.1,
      20
    );
    camera.position.set(0.18, 1.18, 3.55);
    camera.lookAt(0, 1.03, 0);

    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
  }

  public getSnapshot(
    rawAvatar: Partial<AvatarConfig> | AvatarConfig,
    expression: AvatarExpression = 'neutral',
    showCrown = false
  ): string {
    const avatar = normalizeAvatar(rawAvatar);
    const key = `${JSON.stringify(avatar)}|${expression}|${showCrown ? '1' : '0'}`;
    const existing = this.cache.get(key);
    if (existing) return existing;

    try {
      this.ensureInitialized();
      if (!this.renderer || !this.scene || !this.camera) return '';

      const rig = buildAvatarModel(
        avatar,
        expression,
        showCrown,
        this.maxAnisotropy
      );
      rig.character.rotation.y = 0.14;
      this.scene.add(rig.root);

      this.renderer.render(this.scene, this.camera);
      const dataUrl = this.renderer.domElement.toDataURL('image/png');

      this.scene.remove(rig.root);
      disposeObject3D(rig.root);

      if (this.cache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = this.cache.keys().next().value;
        if (oldestKey) this.cache.delete(oldestKey);
      }
      this.cache.set(key, dataUrl);
      return dataUrl;
    } catch {
      return '';
    }
  }
}

export const avatarSnapshotService = new AvatarSnapshotService();
