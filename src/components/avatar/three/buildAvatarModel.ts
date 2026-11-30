import * as THREE from 'three';
import { AvatarConfig, AvatarExpression } from '../../../types';
import {
  HAIR_COLORS,
  OUTFIT_COLORS,
  SHOE_COLORS,
  SKIN_TONES,
  normalizeAvatar,
} from '../avatarOptions';
import { createOutfitTextures, createStudioFloorTexture } from './textures';

export interface AvatarRig {
  root: THREE.Group;
  character: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  crown?: THREE.Group;
}

function createStarShape(outerR: number, innerR: number, points = 5): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function makeTube(
  points: [number, number, number][],
  radius: number,
  mat: THREE.Material,
  tubularSegs = 20,
  radialSegs = 10
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(p[0], p[1], p[2]))
  );
  const geo = new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

export function buildAvatarModel(
  rawAvatar: Partial<AvatarConfig> | AvatarConfig,
  expression: AvatarExpression = 'neutral',
  showCrown = false,
  anisotropy = 4
): AvatarRig {
  const avatar = normalizeAvatar(rawAvatar);
  const skinInfo = SKIN_TONES.find((s) => s.id === avatar.skinTone) ?? SKIN_TONES[1];
  const hairInfo = HAIR_COLORS.find((h) => h.id === avatar.hairColor) ?? HAIR_COLORS[2];
  const outfitInfo = OUTFIT_COLORS.find((o) => o.id === avatar.outfitColor) ?? OUTFIT_COLORS[0];
  const shoeInfo = SHOE_COLORS.find((s) => s.id === avatar.shoesColor) ?? SHOE_COLORS[0];

  const isDancing = expression === 'dance';
  const hasCrown = showCrown || expression.startsWith('crown-funny');
  const isCheering = expression === 'happy' || isDancing || hasCrown;

  const root = new THREE.Group();
  const character = new THREE.Group();
  root.add(character);

  // Studio grounding disc + soft radial contact shadow
  const shadowGeo = new THREE.PlaneGeometry(1.45, 1.45);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: createStudioFloorTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.002;
  root.add(shadowPlane);

  const plinthGeo = new THREE.CylinderGeometry(0.46, 0.50, 0.028, 48);
  const plinthMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#FFFFFF'),
    roughness: 0.35,
    metalness: 0.05,
  });
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.y = 0.014;
  plinth.receiveShadow = true;
  root.add(plinth);

  const plinthRingGeo = new THREE.TorusGeometry(0.47, 0.012, 12, 48);
  const plinthRingMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(outfitInfo.hex),
    roughness: 0.25,
    metalness: 0.45,
  });
  const plinthRing = new THREE.Mesh(plinthRingGeo, plinthRingMat);
  plinthRing.rotation.x = Math.PI / 2;
  plinthRing.position.y = 0.026;
  root.add(plinthRing);

  // Stand character flush on top of studio plinth
  character.position.y = 0.028;

  // === SHARED MATERIALS ===
  const skinMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(skinInfo.hex),
    roughness: 0.62,
    metalness: 0.02,
  });

  const skinShadowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(skinInfo.shadow),
    roughness: 0.68,
    metalness: 0.02,
  });

  const hairMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(hairInfo.hex),
    roughness: 0.38,
    metalness: 0.05,
    clearcoat: 0.35,
    clearcoatRoughness: 0.35,
  });

  const hairHighlightMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(hairInfo.highlight),
    roughness: 0.34,
    metalness: 0.05,
    clearcoat: 0.4,
  });

  const { top: topTex, bottom: botTex } = createOutfitTextures(
    avatar.outfit,
    outfitInfo.hex,
    outfitInfo.dark,
    outfitInfo.light,
    outfitInfo.accent,
    anisotropy
  );

  const topMat = new THREE.MeshStandardMaterial({
    map: topTex.map,
    bumpMap: topTex.bumpMap,
    bumpScale: 0.012,
    roughness: avatar.outfit === 'athleisure' ? 0.42 : 0.78,
    metalness: 0.04,
  });

  const bottomMat = new THREE.MeshStandardMaterial({
    map: botTex.map,
    bumpMap: botTex.bumpMap,
    bumpScale: 0.014,
    roughness: avatar.outfit === 'athleisure' ? 0.38 : 0.82,
    metalness: 0.04,
  });

  const outfitSolidMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(outfitInfo.hex),
    roughness: 0.72,
    metalness: 0.05,
  });

  const outfitDarkMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(outfitInfo.dark),
    roughness: 0.78,
    metalness: 0.05,
  });

  const outfitAccentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(outfitInfo.accent),
    roughness: 0.45,
    metalness: 0.12,
  });

  const whiteCrispMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#FFFFFF'),
    roughness: 0.55,
    metalness: 0.02,
  });

  const metalGoldMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#FBBF24'),
    roughness: 0.2,
    metalness: 0.92,
  });

  const metalSilverMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#E2E8F0'),
    roughness: 0.22,
    metalness: 0.9,
  });

  const shoeUpperMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(shoeInfo.hex),
    roughness: avatar.shoes === 'combat-boots' || avatar.shoes === 'loafers' ? 0.28 : 0.48,
    metalness: 0.06,
    clearcoat: avatar.shoes === 'combat-boots' || avatar.shoes === 'loafers' ? 0.45 : 0.15,
  });

  const shoeDarkMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(shoeInfo.dark),
    roughness: 0.55,
    metalness: 0.06,
  });

  const darkEyeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#14141C'),
    roughness: 0.12,
    metalness: 0.05,
    clearcoat: 0.9,
  });

  const blushMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#FF5A6E'),
    transparent: true,
    opacity: 0.34,
  });

  // === HIPS & PELVIS RIG ===
  const hips = new THREE.Group();
  hips.position.y = 0.88;
  character.add(hips);

  const isSkirtOutfit =
    avatar.outfit === 'sweater-skirt' || avatar.outfit === 'overall-dress';

  // === LEGS & SHOES ===
  const buildLeg = (side: -1 | 1): THREE.Group => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.115, 0.88, 0);

    // Bare leg core (for skirts/sandals/ankles)
    const bareUpper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.056, 0.40, 20),
      skinMat
    );
    bareUpper.position.y = -0.20;
    bareUpper.castShadow = true;
    legGroup.add(bareUpper);

    const bareLower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.046, 0.38, 20),
      skinMat
    );
    bareLower.position.y = -0.57;
    bareLower.castShadow = true;
    legGroup.add(bareLower);

    // Socks for sneakers/loafers/slides
    if (
      avatar.shoes === 'loafers' ||
      avatar.shoes === 'slides' ||
      avatar.shoes === 'sneakers'
    ) {
      const sock = new THREE.Mesh(
        new THREE.CylinderGeometry(0.050, 0.048, 0.16, 20),
        whiteCrispMat
      );
      sock.position.y = -0.68;
      legGroup.add(sock);
      const sockRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.050, 0.008, 10, 24),
        outfitAccentMat
      );
      sockRim.rotation.x = Math.PI / 2;
      sockRim.position.y = -0.605;
      legGroup.add(sockRim);
    }

    // Pants by outfit
    if (!isSkirtOutfit) {
      const topR =
        avatar.outfit === 'crop-cargo'
          ? 0.095
          : avatar.outfit === 'athleisure'
          ? 0.072
          : 0.084;
      const botR =
        avatar.outfit === 'crop-cargo'
          ? 0.102
          : avatar.outfit === 'blazer-casual'
          ? 0.092
          : avatar.outfit === 'athleisure'
          ? 0.054
          : 0.074;

      const pantLeg = new THREE.Mesh(
        new THREE.CylinderGeometry(topR, botR, 0.72, 24),
        bottomMat
      );
      pantLeg.position.y = -0.37;
      pantLeg.castShadow = true;
      pantLeg.receiveShadow = true;
      legGroup.add(pantLeg);

      // Joggers elastic cuff
      if (avatar.outfit === 'hoodie-joggers') {
        const cuff = new THREE.Mesh(
          new THREE.TorusGeometry(0.068, 0.015, 10, 24),
          outfitSolidMat
        );
        cuff.rotation.x = Math.PI / 2;
        cuff.position.y = -0.72;
        legGroup.add(cuff);
      }

      // Cargo 3D side utility pockets
      if (avatar.outfit === 'crop-cargo') {
        const pocketMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color('#1E293B'),
          roughness: 0.8,
        });
        const pocket = new THREE.Mesh(
          new THREE.BoxGeometry(0.045, 0.14, 0.11),
          pocketMat
        );
        pocket.position.set(side * 0.098, -0.34, 0.01);
        pocket.castShadow = true;
        legGroup.add(pocket);

        const flap = new THREE.Mesh(
          new THREE.BoxGeometry(0.05, 0.032, 0.114),
          outfitAccentMat
        );
        flap.position.set(side * 0.099, -0.26, 0.01);
        legGroup.add(flap);
      }
    }

    // === DETAILED 3D SHOES (anchored so bottom rests at legGroup y = -0.88 => world y = 0) ===
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.88, 0.025);
    legGroup.add(shoeGroup);

    const soleHeight =
      avatar.shoes === 'platforms'
        ? 0.075
        : avatar.shoes === 'combat-boots'
        ? 0.052
        : avatar.shoes === 'sneakers'
        ? 0.045
        : 0.032;

    if (avatar.shoes === 'sandals') {
      const sole = new THREE.Mesh(
        new THREE.BoxGeometry(0.118, 0.024, 0.215),
        shoeDarkMat
      );
      sole.position.set(0, 0.012, 0.02);
      sole.castShadow = true;
      shoeGroup.add(sole);

      const foot = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.045, 0.09, 8, 14),
        skinMat
      );
      foot.rotation.x = Math.PI / 2;
      foot.position.set(0, 0.052, 0.025);
      shoeGroup.add(foot);

      const frontStrap = new THREE.Mesh(
        new THREE.BoxGeometry(0.115, 0.022, 0.045),
        shoeUpperMat
      );
      frontStrap.position.set(0, 0.068, 0.06);
      shoeGroup.add(frontStrap);

      const ankleStrap = new THREE.Mesh(
        new THREE.TorusGeometry(0.054, 0.011, 10, 24),
        shoeUpperMat
      );
      ankleStrap.rotation.x = Math.PI / 2;
      ankleStrap.position.set(0, 0.11, -0.025);
      shoeGroup.add(ankleStrap);
    } else if (avatar.shoes === 'slides') {
      const sole = new THREE.Mesh(
        new THREE.BoxGeometry(0.122, 0.034, 0.22),
        shoeUpperMat
      );
      sole.position.set(0, 0.017, 0.02);
      sole.castShadow = true;
      shoeGroup.add(sole);

      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.064, 0.064, 0.095, 20, 1, false, 0, Math.PI),
        shoeDarkMat
      );
      band.rotation.z = Math.PI / 2;
      band.rotation.y = Math.PI / 2;
      band.position.set(0, 0.042, 0.045);
      shoeGroup.add(band);
    } else {
      // Sculpted sole + outsole tread
      const soleMat =
        avatar.shoes === 'combat-boots' || avatar.shoes === 'loafers'
          ? new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.7 })
          : whiteCrispMat;

      const soleShape = new THREE.Shape();
      soleShape.moveTo(-0.058, -0.08);
      soleShape.quadraticCurveTo(-0.065, 0.04, -0.054, 0.12);
      soleShape.quadraticCurveTo(0, 0.155, 0.054, 0.12);
      soleShape.quadraticCurveTo(0.065, 0.04, 0.058, -0.08);
      soleShape.quadraticCurveTo(0, -0.105, -0.058, -0.08);

      const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
        depth: soleHeight,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.006,
        bevelSegments: 2,
      });
      soleGeo.rotateX(-Math.PI / 2);
      const sole = new THREE.Mesh(soleGeo, soleMat);
      sole.position.set(0, 0.008, 0);
      sole.castShadow = true;
      sole.receiveShadow = true;
      shoeGroup.add(sole);

      // Shoe upper body
      const upperBaseY = soleHeight + 0.01;
      const upperBody = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.052, 0.095, 10, 16),
        shoeUpperMat
      );
      upperBody.rotation.x = Math.PI / 2;
      upperBody.scale.set(1.06, 1, 0.85);
      upperBody.position.set(0, upperBaseY + 0.036, 0.025);
      upperBody.castShadow = true;
      shoeGroup.add(upperBody);

      // Toe cap contrast
      const toeCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.053, 16, 14),
        avatar.shoes === 'high-tops' ? whiteCrispMat : shoeDarkMat
      );
      toeCap.scale.set(1.02, 0.72, 1.05);
      toeCap.position.set(0, upperBaseY + 0.028, 0.082);
      shoeGroup.add(toeCap);

      // High-top or Combat Boot collar shaft
      if (avatar.shoes === 'high-tops' || avatar.shoes === 'combat-boots') {
        const shaftH = avatar.shoes === 'combat-boots' ? 0.17 : 0.12;
        const shaft = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.056, shaftH, 20),
          shoeUpperMat
        );
        shaft.position.set(0, upperBaseY + shaftH / 2 + 0.02, -0.025);
        shaft.castShadow = true;
        shoeGroup.add(shaft);

        if (avatar.shoes === 'high-tops') {
          const patch = new THREE.Mesh(
            new THREE.CylinderGeometry(0.018, 0.018, 0.006, 16),
            whiteCrispMat
          );
          patch.rotation.z = Math.PI / 2;
          patch.position.set(side * 0.054, upperBaseY + 0.09, -0.025);
          shoeGroup.add(patch);
        }
      }

      // Laces for sneakers / high-tops / combat-boots / platforms
      if (avatar.shoes !== 'loafers') {
        for (let l = 0; l < 3; l++) {
          const lace = new THREE.Mesh(
            new THREE.BoxGeometry(0.062, 0.010, 0.012),
            whiteCrispMat
          );
          lace.position.set(0, upperBaseY + 0.062 + l * 0.012, 0.045 - l * 0.024);
          shoeGroup.add(lace);
        }
      } else {
        // Gold horsebit buckle on loafers
        const buckle = new THREE.Mesh(
          new THREE.BoxGeometry(0.068, 0.014, 0.022),
          metalGoldMat
        );
        buckle.position.set(0, upperBaseY + 0.066, 0.035);
        shoeGroup.add(buckle);
      }
    }

    return legGroup;
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  character.add(leftLeg, rightLeg);

  // Pelvis / waist base (or skirt!)
  if (avatar.outfit === 'sweater-skirt' || avatar.outfit === 'overall-dress') {
    const skirtProfile = [
      new THREE.Vector2(0.145, 0.14),
      new THREE.Vector2(0.185, 0.05),
      new THREE.Vector2(0.245, -0.18),
      new THREE.Vector2(0.235, -0.185),
      new THREE.Vector2(0.140, 0.13),
    ];
    const skirtGeo = new THREE.LatheGeometry(skirtProfile, 36);
    const skirtMat =
      avatar.outfit === 'overall-dress'
        ? new THREE.MeshStandardMaterial({
            map: botTex.map,
            roughness: 0.78,
            side: THREE.DoubleSide,
          })
        : bottomMat;
    skirtMat.side = THREE.DoubleSide;
    const skirt = new THREE.Mesh(skirtGeo, skirtMat);
    skirt.position.y = -0.02;
    skirt.castShadow = true;
    skirt.receiveShadow = true;
    hips.add(skirt);

    // Crisp 3D pleats for sweater-skirt
    if (avatar.outfit === 'sweater-skirt') {
      const pleatCount = 12;
      for (let i = 0; i < pleatCount; i++) {
        const angle = (i / pleatCount) * Math.PI * 2;
        const fin = new THREE.Mesh(
          new THREE.BoxGeometry(0.012, 0.25, 0.035),
          outfitDarkMat
        );
        fin.position.set(Math.sin(angle) * 0.20, -0.06, Math.cos(angle) * 0.20);
        fin.rotation.y = angle;
        fin.rotation.x = -0.22;
        hips.add(fin);
      }
    }
  } else {
    const pelvis = new THREE.Mesh(
      new THREE.CylinderGeometry(0.155, 0.168, 0.18, 24),
      bottomMat
    );
    pelvis.position.y = 0.02;
    pelvis.scale.set(1.12, 1, 0.78);
    pelvis.castShadow = true;
    hips.add(pelvis);

    // Waistband / belt detail
    const belt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.162, 0.162, 0.045, 24),
      avatar.outfit === 'crop-cargo' ? outfitAccentMat : outfitDarkMat
    );
    belt.position.y = 0.09;
    belt.scale.set(1.13, 1, 0.80);
    hips.add(belt);
  }

  // === TORSO RIG ===
  const torso = new THREE.Group();
  torso.position.y = 0.96;
  character.add(torso);

  if (avatar.outfit === 'crop-cargo') {
    // Exposed sculpted midriff + ribbed crop top above
    const midriff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.132, 0.145, 0.15, 24),
      skinMat
    );
    midriff.position.y = 0.075;
    midriff.scale.set(1.1, 1, 0.76);
    midriff.castShadow = true;
    torso.add(midriff);

    const cropTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.172, 0.138, 0.34, 28),
      topMat
    );
    cropTop.position.y = 0.31;
    cropTop.scale.set(1.14, 1, 0.78);
    cropTop.castShadow = true;
    torso.add(cropTop);
  } else {
    // Full sculpted torso
    const torsoMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.175, 0.152, 0.48, 28),
      avatar.outfit === 'denim-tee' || avatar.outfit === 'blazer-casual'
        ? whiteCrispMat
        : topMat
    );
    torsoMesh.position.y = 0.24;
    torsoMesh.scale.set(1.15, 1, 0.78);
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    torso.add(torsoMesh);
  }

  // === OUTFIT 3D LAYERED GARMENT DETAILS ===
  if (avatar.outfit === 'hoodie-joggers') {
    // Draped 3D hood collar behind neck + drawstrings with silver tips
    const hoodRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.13, 0.042, 14, 28),
      outfitDarkMat
    );
    hoodRing.rotation.x = Math.PI / 2 + 0.18;
    hoodRing.position.set(0, 0.47, -0.025);
    hoodRing.castShadow = true;
    torso.add(hoodRing);

    [-0.045, 0.045].forEach((xOff) => {
      torso.add(
        makeTube(
          [
            [xOff, 0.46, 0.125],
            [xOff * 0.9, 0.36, 0.145],
            [xOff * 0.85, 0.29, 0.14],
          ],
          0.008,
          whiteCrispMat
        )
      );
      const tip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.011, 0.011, 0.025, 12),
        metalSilverMat
      );
      tip.position.set(xOff * 0.85, 0.28, 0.14);
      torso.add(tip);
    });

    // 3D front kangaroo pocket
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.12, 0.03),
      outfitDarkMat
    );
    pocket.position.set(0, 0.13, 0.125);
    torso.add(pocket);
  }

  if (avatar.outfit === 'denim-tee' || avatar.outfit === 'blazer-casual') {
    // Open layered jacket panels (left & right front + back)
    const jacketMat = topMat;
    [-1, 1].forEach((side) => {
      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(0.145, 0.47, 0.27),
        jacketMat
      );
      panel.position.set(side * 0.128, 0.245, -0.005);
      panel.castShadow = true;
      torso.add(panel);

      // Folded lapel
      const lapel = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, 0.20, 0.03),
        avatar.outfit === 'blazer-casual' ? outfitDarkMat : outfitAccentMat
      );
      lapel.position.set(side * 0.068, 0.38, 0.135);
      lapel.rotation.z = side * -0.18;
      torso.add(lapel);
    });

    const backPanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.47, 0.06),
      jacketMat
    );
    backPanel.position.set(0, 0.245, -0.115);
    torso.add(backPanel);

    // Metallic buttons
    for (let b = 0; b < 3; b++) {
      const btn = new THREE.Mesh(
        new THREE.CylinderGeometry(0.013, 0.013, 0.012, 16),
        avatar.outfit === 'blazer-casual' ? metalGoldMat : metalSilverMat
      );
      btn.rotation.x = Math.PI / 2;
      btn.position.set(-0.072, 0.31 - b * 0.09, 0.134);
      torso.add(btn);
    }
  }

  if (avatar.outfit === 'varsity') {
    // Crisp white ribbed collar, center placket & snap buttons
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.115, 0.022, 12, 24),
      whiteCrispMat
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.475, 0);
    torso.add(collar);

    const placket = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, 0.46, 0.02),
      whiteCrispMat
    );
    placket.position.set(0, 0.245, 0.132);
    torso.add(placket);

    for (let b = 0; b < 4; b++) {
      const snap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, 0.012, 14),
        outfitAccentMat
      );
      snap.rotation.x = Math.PI / 2;
      snap.position.set(0, 0.39 - b * 0.09, 0.144);
      torso.add(snap);
    }
  }

  if (avatar.outfit === 'sweater-skirt') {
    // Crisp white Peter-Pan collar
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.118, 0.024, 12, 24),
      whiteCrispMat
    );
    collar.rotation.x = Math.PI / 2 + 0.15;
    collar.position.set(0, 0.47, 0.01);
    torso.add(collar);
  }

  if (avatar.outfit === 'overall-dress') {
    // Denim bib + front utility pocket + straps + brass buckles
    const bib = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.28, 0.26),
      bottomMat
    );
    bib.position.set(0, 0.16, 0.01);
    bib.castShadow = true;
    torso.add(bib);

    const frontPocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.10, 0.025),
      outfitDarkMat
    );
    frontPocket.position.set(0, 0.17, 0.145);
    torso.add(frontPocket);

    [-0.095, 0.095].forEach((xOff) => {
      const strap = new THREE.Mesh(
        new THREE.BoxGeometry(0.042, 0.22, 0.25),
        bottomMat
      );
      strap.position.set(xOff, 0.38, 0.005);
      torso.add(strap);

      const buckle = new THREE.Mesh(
        new THREE.BoxGeometry(0.048, 0.032, 0.025),
        metalGoldMat
      );
      buckle.position.set(xOff, 0.30, 0.136);
      torso.add(buckle);
    });
  }

  if (avatar.outfit === 'athleisure') {
    // High mock-neck zip collar + silver zipper pull
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.10, 0.115, 0.075, 24),
      outfitDarkMat
    );
    collar.position.set(0, 0.49, 0);
    torso.add(collar);

    const zipperPull = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.04, 0.02),
      metalSilverMat
    );
    zipperPull.position.set(0, 0.44, 0.136);
    torso.add(zipperPull);
  }

  // === NECK ===
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.076, 0.15, 20),
    skinShadowMat
  );
  neck.position.set(0, 0.52, 0);
  neck.castShadow = true;
  torso.add(neck);

  // === ARMS RIG ===
  const getSleeveMaterial = () => {
    if (avatar.outfit === 'crop-cargo' || avatar.outfit === 'overall-dress') {
      return skinMat;
    }
    if (avatar.outfit === 'varsity') return whiteCrispMat;
    if (avatar.outfit === 'denim-tee' || avatar.outfit === 'blazer-casual') {
      return topMat;
    }
    return outfitSolidMat;
  };

  const buildArm = (side: -1 | 1): THREE.Group => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.225, 1.40, 0);

    const sleeveMat = getSleeveMaterial();
    const isShortSleeve =
      avatar.outfit === 'crop-cargo' || avatar.outfit === 'overall-dress';

    // Shoulder cap
    const shoulder = new THREE.Mesh(
      new THREE.SphereGeometry(0.062, 16, 16),
      isShortSleeve && avatar.outfit === 'overall-dress' ? whiteCrispMat : sleeveMat
    );
    shoulder.castShadow = true;
    armGroup.add(shoulder);

    // Upper arm
    const upper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.046, 0.22, 16),
      isShortSleeve && avatar.outfit === 'overall-dress' ? whiteCrispMat : sleeveMat
    );
    upper.position.y = -0.11;
    upper.castShadow = true;
    armGroup.add(upper);

    // Forearm
    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.038, 0.21, 16),
      isShortSleeve ? skinMat : sleeveMat
    );
    forearm.position.y = -0.31;
    forearm.castShadow = true;
    armGroup.add(forearm);

    // Ribbed cuff for long sleeves
    if (!isShortSleeve) {
      const cuff = new THREE.Mesh(
        new THREE.TorusGeometry(0.041, 0.01, 10, 18),
        avatar.outfit === 'varsity' ? outfitAccentMat : outfitDarkMat
      );
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.41;
      armGroup.add(cuff);
    }

    // Hand
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 16), skinMat);
    hand.position.y = -0.455;
    hand.castShadow = true;
    armGroup.add(hand);

    // Base resting or cheering pose
    if (isCheering) {
      armGroup.rotation.z = side * 2.35;
      armGroup.rotation.x = -0.22;
    } else {
      armGroup.rotation.z = side * 0.16;
      armGroup.rotation.x = 0.05;
    }

    return armGroup;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  character.add(leftArm, rightArm);

  // === HEAD RIG ===
  const head = new THREE.Group();
  head.position.set(0, 1.72, 0);
  character.add(head);

  // Main head volume (slightly ovoid stylized proportion)
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.225, 32, 28), skinMat);
  headMesh.scale.set(1.0, 1.04, 0.96);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  head.add(headMesh);

  // Ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.046, 16, 14), skinShadowMat);
    ear.scale.set(0.62, 1, 0.85);
    ear.position.set(side * 0.222, -0.015, 0);
    head.add(ear);
  });

  // Soft warm cheek blush
  [-1, 1].forEach((side) => {
    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.036, 18), blushMat);
    blush.scale.set(1.3, 0.72, 1);
    blush.position.set(side * 0.125, -0.048, 0.185);
    blush.rotation.y = side * 0.42;
    head.add(blush);
  });

  // Sculpted stylized nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 12), skinShadowMat);
  nose.scale.set(0.95, 1.15, 1.1);
  nose.position.set(0, -0.022, 0.224);
  head.add(nose);

  // Eyebrows
  [-1, 1].forEach((side) => {
    const brow = makeTube(
      [
        [side * 0.048, 0.068, 0.205],
        [side * 0.088, 0.082, 0.198],
        [side * 0.125, 0.068, 0.18],
      ],
      0.009,
      hairMat,
      10,
      8
    );
    head.add(brow);
  });

  // === EYES BY EXPRESSION OR EYE STYLE ===
  const addNormalEye = (side: -1 | 1, scaleBoost = 1) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.084, 0.016, 0.192);
    eyeGroup.rotation.y = side * 0.26;

    const r = (avatar.eyeStyle === 'curious' ? 0.038 : 0.032) * scaleBoost;
    const iris = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 16), darkEyeMat);
    iris.scale.set(1, avatar.eyeStyle === 'almond' ? 0.85 : 1.05, 0.55);
    eyeGroup.add(iris);

    // Bright catchlight
    const glint = new THREE.Mesh(
      new THREE.SphereGeometry(r * 0.34, 10, 10),
      whiteCrispMat
    );
    glint.position.set(0.01, 0.011, r * 0.48);
    eyeGroup.add(glint);

    if (avatar.eyeStyle === 'lashes') {
      const lash = new THREE.Mesh(
        new THREE.BoxGeometry(0.036, 0.009, 0.012),
        darkEyeMat
      );
      lash.position.set(side * 0.024, r * 0.65, 0.006);
      lash.rotation.z = side * 0.45;
      eyeGroup.add(lash);
    }

    if (avatar.eyeStyle === 'relaxed') {
      const lid = new THREE.Mesh(
        new THREE.BoxGeometry(r * 2.1, 0.014, 0.024),
        skinShadowMat
      );
      lid.position.set(0, r * 0.55, 0.01);
      eyeGroup.add(lid);
    }

    head.add(eyeGroup);
  };

  const addHappyArcEye = (side: -1 | 1) => {
    const arc = makeTube(
      [
        [side * 0.048, 0.012, 0.206],
        [side * 0.084, 0.036, 0.204],
        [side * 0.120, 0.012, 0.186],
      ],
      0.011,
      darkEyeMat,
      14,
      8
    );
    head.add(arc);
  };

  if (expression === 'happy' || expression === 'dance') {
    addHappyArcEye(-1);
    addHappyArcEye(1);
  } else if (expression === 'crown-funny-1') {
    addHappyArcEye(-1);
    addNormalEye(1, 1.1);
  } else if (expression === 'crown-funny-2') {
    const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.038, 0.017, 5), {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.003,
      bevelSegments: 2,
    });
    [-1, 1].forEach((side) => {
      const star = new THREE.Mesh(starGeo, metalGoldMat);
      star.position.set(side * 0.084, 0.016, 0.195);
      star.rotation.y = side * 0.26;
      head.add(star);
    });
  } else if (expression === 'crown-funny-3') {
    [-1, 1].forEach((side) => {
      const sclera = new THREE.Mesh(
        new THREE.SphereGeometry(0.042, 16, 16),
        whiteCrispMat
      );
      sclera.scale.set(1, 1, 0.5);
      sclera.position.set(side * 0.084, 0.018, 0.194);
      sclera.rotation.y = side * 0.26;
      head.add(sclera);

      const pupil = new THREE.Mesh(
        new THREE.SphereGeometry(0.02, 12, 12),
        darkEyeMat
      );
      pupil.position.set(side * 0.088, 0.018, 0.214);
      head.add(pupil);
    });
  } else {
    addNormalEye(-1);
    addNormalEye(1);
  }

  // === MOUTH ===
  if (
    expression === 'happy' ||
    expression === 'dance' ||
    expression === 'crown-funny-2'
  ) {
    const smileShape = new THREE.Shape();
    smileShape.moveTo(-0.062, 0.01);
    smileShape.quadraticCurveTo(0, -0.055, 0.062, 0.01);
    smileShape.closePath();
    const smileGeo = new THREE.ExtrudeGeometry(smileShape, {
      depth: 0.012,
      bevelEnabled: false,
    });
    const smile = new THREE.Mesh(smileGeo, whiteCrispMat);
    smile.position.set(0, -0.095, 0.195);
    head.add(smile);
  } else if (expression === 'crown-funny-1') {
    head.add(
      makeTube(
        [
          [-0.055, -0.088, 0.205],
          [0, -0.106, 0.214],
          [0.055, -0.088, 0.205],
        ],
        0.008,
        darkEyeMat
      )
    );
    const tongue = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 14, 12),
      new THREE.MeshStandardMaterial({ color: '#FF495C', roughness: 0.35 })
    );
    tongue.scale.set(0.9, 1.2, 0.7);
    tongue.position.set(0.024, -0.118, 0.212);
    head.add(tongue);
  } else if (expression === 'crown-funny-3') {
    const mouthO = new THREE.Mesh(
      new THREE.TorusGeometry(0.026, 0.01, 12, 24),
      new THREE.MeshStandardMaterial({ color: '#FF495C', roughness: 0.4 })
    );
    mouthO.position.set(0, -0.105, 0.206);
    head.add(mouthO);
  } else {
    head.add(
      makeTube(
        [
          [-0.048, -0.092, 0.206],
          [0, -0.11, 0.214],
          [0.048, -0.092, 0.206],
        ],
        0.008,
        darkEyeMat
      )
    );
  }

  // === ALL 12 MODERN 3D HAIRSTYLES ===
  const hairGroup = new THREE.Group();
  head.add(hairGroup);

  // Base hair skull cap (tilted backward so front hairline stays well above eyebrows)
  if (avatar.hairStyle !== 'curly-afro') {
    const topCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.242, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.44),
      hairMat
    );
    topCap.position.set(0, 0.036, -0.018);
    topCap.rotation.x = -0.34;
    topCap.castShadow = true;
    hairGroup.add(topCap);

    // Lower back-of-head coverage behind ears (phi PI*1.05..PI*1.95 = -Z back half only)
    const backCap = new THREE.Mesh(
      new THREE.SphereGeometry(
        0.238,
        28,
        18,
        Math.PI * 1.06,
        Math.PI * 0.88,
        Math.PI * 0.26,
        Math.PI * 0.54
      ),
      hairMat
    );
    backCap.position.set(0, 0.01, -0.012);
    backCap.castShadow = true;
    hairGroup.add(backCap);
  }

  // Face-framing curtain bangs routed outside temples & cheekbones (never crossing eyes/brows)
  const addCurtainFringe = (flared = false) => {
    [-1, 1].forEach((side) => {
      hairGroup.add(
        makeTube(
          [
            [side * 0.018, 0.235, 0.145],
            [side * 0.165, 0.168, 0.155],
            [side * (flared ? 0.255 : 0.242), -0.035, 0.065],
          ],
          0.032,
          hairMat,
          18,
          10
        )
      );
    });
  };

  if (avatar.hairStyle === 'curtain-bangs') {
    addCurtainFringe(false);
    // Flowing back hair sheet (CylinderGeometry theta PI*0.58..PI*1.42 covers back half -Z)
    const backHair = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.235,
        0.275,
        0.54,
        24,
        1,
        false,
        Math.PI * 0.58,
        Math.PI * 0.84
      ),
      hairMat
    );
    backHair.position.set(0, -0.22, -0.045);
    backHair.castShadow = true;
    hairGroup.add(backHair);
  } else if (avatar.hairStyle === 'wolf-cut') {
    addCurtainFringe(true);
    // Feathered shaggy crown spikes & flicked ends outside shoulders
    [-1, 1].forEach((side) => {
      hairGroup.add(
        makeTube(
          [
            [side * 0.21, 0.09, -0.04],
            [side * 0.26, -0.10, -0.04],
            [side * 0.32, -0.24, 0.04],
          ],
          0.04,
          hairMat
        )
      );
      hairGroup.add(
        makeTube(
          [
            [side * 0.11, 0.08, -0.20],
            [side * 0.17, -0.15, -0.20],
            [side * 0.21, -0.32, -0.12],
          ],
          0.044,
          hairHighlightMat
        )
      );
    });
  } else if (avatar.hairStyle === 'sleek-straight') {
    addCurtainFringe(false);
    [-0.19, -0.10, 0, 0.10, 0.19].forEach((xOff) => {
      hairGroup.add(
        makeTube(
          [
            [xOff * 0.9, 0.08, -0.18],
            [xOff * 1.05, -0.18, -0.20],
            [xOff * 1.08, -0.52, -0.16],
          ],
          0.052,
          hairMat
        )
      );
    });
  } else if (avatar.hairStyle === 'wavy-long') {
    addCurtainFringe(false);
    [-0.20, -0.10, 0, 0.10, 0.20].forEach((xOff, i) => {
      const wave = i % 2 === 0 ? 0.04 : -0.04;
      hairGroup.add(
        makeTube(
          [
            [xOff * 0.92, 0.08, -0.17],
            [xOff + wave, -0.12, -0.20],
            [xOff - wave, -0.30, -0.17],
            [xOff + wave, -0.48, -0.14],
          ],
          0.05,
          i % 2 === 0 ? hairMat : hairHighlightMat
        )
      );
    });
  } else if (avatar.hairStyle === 'bob-blunt') {
    addCurtainFringe(false);
    const bob = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.248,
        0.268,
        0.28,
        28,
        1,
        false,
        Math.PI * 0.54,
        Math.PI * 0.92
      ),
      hairMat
    );
    bob.position.set(0, -0.09, -0.03);
    bob.castShadow = true;
    hairGroup.add(bob);
  } else if (avatar.hairStyle === 'high-ponytail') {
    const scrunchie = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.022, 12, 24),
      outfitAccentMat
    );
    scrunchie.position.set(0, 0.20, -0.18);
    scrunchie.rotation.x = 0.7;
    hairGroup.add(scrunchie);

    hairGroup.add(
      makeTube(
        [
          [0, 0.20, -0.19],
          [0, 0.24, -0.32],
          [0.03, 0.04, -0.37],
          [0.05, -0.24, -0.33],
        ],
        0.072,
        hairMat,
        24,
        12
      )
    );
  } else if (avatar.hairStyle === 'half-up') {
    addCurtainFringe(false);
    const topBun = new THREE.Mesh(new THREE.SphereGeometry(0.092, 20, 18), hairMat);
    topBun.position.set(0, 0.29, -0.05);
    topBun.castShadow = true;
    hairGroup.add(topBun);

    const tie = new THREE.Mesh(
      new THREE.TorusGeometry(0.078, 0.018, 10, 22),
      outfitAccentMat
    );
    tie.rotation.x = Math.PI / 2;
    tie.position.set(0, 0.24, -0.05);
    hairGroup.add(tie);

    [-0.18, 0, 0.18].forEach((xOff) => {
      hairGroup.add(
        makeTube(
          [
            [xOff, 0.06, -0.18],
            [xOff * 1.1, -0.20, -0.19],
            [xOff * 1.1, -0.45, -0.15],
          ],
          0.054,
          hairMat
        )
      );
    });
  } else if (avatar.hairStyle === 'space-buns') {
    addCurtainFringe(false);
    [-1, 1].forEach((side) => {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.115, 22, 20), hairMat);
      bun.position.set(side * 0.205, 0.245, -0.03);
      bun.castShadow = true;
      hairGroup.add(bun);

      const tie = new THREE.Mesh(
        new THREE.TorusGeometry(0.095, 0.018, 10, 24),
        outfitAccentMat
      );
      tie.position.set(side * 0.175, 0.195, -0.03);
      tie.rotation.y = Math.PI / 2;
      tie.rotation.x = side * 0.6;
      hairGroup.add(tie);
    });
  } else if (avatar.hairStyle === 'messy-bun') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.12, 22, 20), hairMat);
    bun.scale.set(1.1, 0.9, 1.05);
    bun.position.set(0, 0.295, -0.05);
    bun.castShadow = true;
    hairGroup.add(bun);

    [-1, 1].forEach((side) => {
      hairGroup.add(
        makeTube(
          [
            [side * 0.22, 0.08, 0.09],
            [side * 0.255, -0.04, 0.07],
            [side * 0.24, -0.16, 0.05],
          ],
          0.018,
          hairHighlightMat
        )
      );
    });
  } else if (avatar.hairStyle === 'curly-afro') {
    const curlCoords: [number, number, number, number][] = [
      [0, 0.265, -0.04, 0.15],
      [-0.17, 0.22, -0.04, 0.135],
      [0.17, 0.22, -0.04, 0.135],
      [-0.265, 0.06, -0.05, 0.13],
      [0.265, 0.06, -0.05, 0.13],
      [-0.25, -0.10, -0.07, 0.12],
      [0.25, -0.10, -0.07, 0.12],
      [0, 0.15, -0.19, 0.16],
      [-0.15, 0.02, -0.20, 0.15],
      [0.15, 0.02, -0.20, 0.15],
      [0, -0.10, -0.19, 0.14],
    ];
    curlCoords.forEach(([x, y, z, r], idx) => {
      const curl = new THREE.Mesh(
        new THREE.SphereGeometry(r, 18, 16),
        idx % 3 === 0 ? hairHighlightMat : hairMat
      );
      curl.position.set(x, y, z);
      curl.castShadow = true;
      hairGroup.add(curl);
    });
  } else if (avatar.hairStyle === 'dutch-braids') {
    [-1, 1].forEach((side) => {
      for (let b = 0; b < 6; b++) {
        const radius = 0.052 - b * 0.0045;
        const bead = new THREE.Mesh(
          new THREE.SphereGeometry(radius, 14, 12),
          b % 2 === 0 ? hairMat : hairHighlightMat
        );
        bead.position.set(
          side * (0.248 + b * 0.005),
          0.075 - b * 0.075,
          0.01 - b * 0.012
        );
        bead.castShadow = true;
        hairGroup.add(bead);
      }
      const tie = new THREE.Mesh(
        new THREE.TorusGeometry(0.032, 0.011, 8, 18),
        outfitAccentMat
      );
      tie.rotation.x = Math.PI / 2;
      tie.position.set(side * 0.273, -0.355, -0.055);
      hairGroup.add(tie);
    });
  } else if (avatar.hairStyle === 'pixie') {
    hairGroup.add(
      makeTube(
        [
          [-0.14, 0.195, 0.145],
          [0.02, 0.185, 0.185],
          [0.18, 0.125, 0.145],
        ],
        0.034,
        hairHighlightMat
      )
    );
  }

  // === ALL 9 3D ACCESSORIES ===
  if (avatar.accessory === 'glasses') {
    const frameMat = new THREE.MeshStandardMaterial({
      color: '#1E293B',
      roughness: 0.25,
      metalness: 0.85,
    });
    [-1, 1].forEach((side) => {
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.056, 0.007, 10, 28),
        frameMat
      );
      rim.position.set(side * 0.084, 0.016, 0.228);
      rim.rotation.y = side * 0.22;
      head.add(rim);
    });
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.062, 0.008, 0.008),
      frameMat
    );
    bridge.position.set(0, 0.022, 0.238);
    head.add(bridge);
  } else if (avatar.accessory === 'sunglasses') {
    const shadeMat = new THREE.MeshPhysicalMaterial({
      color: '#0F172A',
      roughness: 0.1,
      metalness: 0.35,
      clearcoat: 1.0,
    });
    [-1, 1].forEach((side) => {
      const lens = new THREE.Mesh(
        new THREE.BoxGeometry(0.105, 0.068, 0.018),
        shadeMat
      );
      lens.position.set(side * 0.084, 0.016, 0.228);
      lens.rotation.y = side * 0.2;
      head.add(lens);
    });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.014, 0.018), shadeMat);
    bar.position.set(0, 0.036, 0.235);
    head.add(bar);
  } else if (avatar.accessory === 'headphones') {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.275, 0.022, 12, 32, Math.PI),
      new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.4, metalness: 0.3 })
    );
    band.position.set(0, 0.02, -0.01);
    head.add(band);
    [-1, 1].forEach((side) => {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.072, 0.072, 0.055, 22),
        outfitSolidMat
      );
      cup.rotation.z = Math.PI / 2;
      cup.position.set(side * 0.275, -0.01, -0.01);
      cup.castShadow = true;
      head.add(cup);
    });
  } else if (avatar.accessory === 'beanie') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.258, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.48),
      outfitSolidMat
    );
    dome.position.set(0, 0.085, -0.015);
    dome.rotation.x = -0.22;
    dome.castShadow = true;
    head.add(dome);
    const cuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.244, 0.036, 12, 32),
      outfitDarkMat
    );
    cuff.rotation.x = Math.PI / 2 - 0.22;
    cuff.position.set(0, 0.13, -0.01);
    head.add(cuff);
  } else if (avatar.accessory === 'cap') {
    const crownCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.256, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.46),
      outfitDarkMat
    );
    crownCap.position.set(0, 0.082, -0.015);
    crownCap.rotation.x = -0.18;
    crownCap.castShadow = true;
    head.add(crownCap);
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.245, 0.255, 0.018, 24, 1, false, -Math.PI * 0.35, Math.PI * 0.7),
      outfitSolidMat
    );
    brim.position.set(0, 0.128, 0.13);
    brim.rotation.x = 0.04;
    head.add(brim);
  } else if (avatar.accessory === 'star-clip') {
    const clipGeo = new THREE.ExtrudeGeometry(createStarShape(0.038, 0.016, 5), {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.002,
    });
    [
      [0.14, 0.16, 0.19, -0.3],
      [-0.14, 0.16, 0.19, 0.3],
    ].forEach(([x, y, z, ry]) => {
      const clip = new THREE.Mesh(clipGeo, metalGoldMat);
      clip.position.set(x, y, z);
      clip.rotation.y = ry;
      head.add(clip);
    });
  } else if (avatar.accessory === 'crossbody-bag') {
    const bagMat = new THREE.MeshStandardMaterial({
      color: '#111827',
      roughness: 0.45,
      metalness: 0.1,
    });
    torso.add(
      makeTube(
        [
          [0.14, 0.47, 0.08],
          [0.02, 0.25, 0.155],
          [-0.16, 0.04, 0.11],
        ],
        0.016,
        bagMat
      )
    );
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.06), bagMat);
    pouch.position.set(-0.17, 0.0, 0.11);
    pouch.rotation.y = -0.35;
    pouch.castShadow = true;
    torso.add(pouch);
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.02, 0.015), metalGoldMat);
    clasp.position.set(-0.18, 0.015, 0.14);
    clasp.rotation.y = -0.35;
    torso.add(clasp);
  } else if (avatar.accessory === 'scarf') {
    const scarfMat = new THREE.MeshStandardMaterial({
      color: outfitInfo.light,
      roughness: 0.85,
    });
    const wrap = new THREE.Mesh(
      new THREE.TorusGeometry(0.125, 0.045, 14, 28),
      scarfMat
    );
    wrap.rotation.x = Math.PI / 2;
    wrap.position.set(0, 0.48, 0.01);
    wrap.castShadow = true;
    torso.add(wrap);

    const tail = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.24, 0.032),
      outfitAccentMat
    );
    tail.position.set(0.06, 0.34, 0.15);
    tail.rotation.z = -0.1;
    torso.add(tail);
  }

  // === BIG CELEBRATION CROWN ===
  let crown: THREE.Group | undefined;
  if (hasCrown) {
    crown = new THREE.Group();
    crown.position.set(0, 0.32, 0);

    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.155, 0.135, 0.06, 24),
      metalGoldMat
    );
    band.castShadow = true;
    crown.add(band);

    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(0.038, 0.10, 12),
        metalGoldMat
      );
      spike.position.set(Math.sin(angle) * 0.135, 0.07, Math.cos(angle) * 0.135);
      crown.add(spike);

      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.022, 0),
        i % 2 === 0
          ? new THREE.MeshPhysicalMaterial({
              color: '#FF3366',
              roughness: 0.1,
              metalness: 0.1,
              clearcoat: 1,
            })
          : new THREE.MeshPhysicalMaterial({
              color: '#00D4AA',
              roughness: 0.1,
              metalness: 0.1,
              clearcoat: 1,
            })
      );
      gem.position.set(Math.sin(angle) * 0.152, 0.0, Math.cos(angle) * 0.152);
      crown.add(gem);
    }

    head.add(crown);
  }

  return {
    root,
    character,
    hips,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    crown,
  };
}

/**
 * Smoothly updates the 3D rig pose per frame with zero GC allocations.
 */
export function updateAvatarRigPose(
  rig: AvatarRig,
  expression: AvatarExpression,
  elapsed: number
) {
  if (expression === 'dance') {
    const bounce = Math.abs(Math.sin(elapsed * 5.2)) * 0.065;
    const sway = Math.sin(elapsed * 2.6);
    rig.character.position.y = 0.028 + bounce;
    rig.character.rotation.y = sway * 0.22;
    rig.torso.rotation.z = sway * 0.08;
    rig.head.rotation.z = -sway * 0.1;
    rig.head.rotation.y = Math.sin(elapsed * 2.6) * 0.15;
    rig.leftArm.rotation.z = -2.25 + Math.sin(elapsed * 5.2) * 0.38;
    rig.rightArm.rotation.z = 2.25 + Math.sin(elapsed * 5.2) * 0.38;
    rig.leftLeg.rotation.x = Math.sin(elapsed * 5.2) * 0.16;
    rig.rightLeg.rotation.x = -Math.sin(elapsed * 5.2) * 0.16;
  } else if (expression === 'happy' || expression.startsWith('crown-funny')) {
    const bob = Math.sin(elapsed * 3.6) * 0.025;
    rig.character.position.y = 0.028 + Math.max(0, bob);
    rig.head.rotation.y = Math.sin(elapsed * 1.8) * 0.08;
    rig.leftArm.rotation.z = -2.35 + Math.sin(elapsed * 4.5) * 0.14;
    rig.rightArm.rotation.z = 2.35 - Math.sin(elapsed * 4.5) * 0.14;
    if (rig.crown) {
      rig.crown.rotation.y = elapsed * 0.7;
    }
  } else {
    // Gentle alive idle breathing
    rig.character.position.y = 0.028 + Math.sin(elapsed * 1.8) * 0.008;
    rig.torso.rotation.x = Math.sin(elapsed * 1.8) * 0.015;
    rig.head.rotation.y = Math.sin(elapsed * 0.9) * 0.05;
  }
}

export function disposeObject3D(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      geometries.add(mesh.geometry);
    }
    if (mesh.material) {
      const matList = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of matList) {
        materials.add(mat);
        const std = mat as THREE.MeshStandardMaterial;
        if (std.map) textures.add(std.map);
        if (std.bumpMap) textures.add(std.bumpMap);
        if (std.normalMap) textures.add(std.normalMap);
        if (std.roughnessMap) textures.add(std.roughnessMap);
      }
    }
  });

  geometries.forEach((g) => g.dispose());
  textures.forEach((t) => t.dispose());
  materials.forEach((m) => m.dispose());
}
