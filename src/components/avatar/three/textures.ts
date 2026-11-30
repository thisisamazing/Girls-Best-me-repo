import * as THREE from 'three';

export interface FabricTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

function createCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureColorTex(canvas: HTMLCanvasElement, anisotropy = 4): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function configureDataTex(canvas: HTMLCanvasElement, anisotropy = 4): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates high-resolution 512x512 procedural fabric & garment textures
 * tailored to each modern outfit style so clothes read sharp, woven, and colorful in 3D.
 */
export function createOutfitTextures(
  outfitId: string,
  baseHex: string,
  darkHex: string,
  lightHex: string,
  accentHex: string,
  anisotropy = 4
): {
  top: FabricTextureSet;
  bottom: FabricTextureSet;
} {
  // === TOP TEXTURE (512x512) ===
  const [topCanvas, tCtx] = createCanvas(512);
  const [topBumpCanvas, tbCtx] = createCanvas(512);

  // Base fill
  tCtx.fillStyle = baseHex;
  tCtx.fillRect(0, 0, 512, 512);

  tbCtx.fillStyle = '#808080';
  tbCtx.fillRect(0, 0, 512, 512);

  // Fine woven micro-texture across all fabrics
  for (let y = 0; y < 512; y += 4) {
    tCtx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
    tCtx.fillRect(0, y, 512, 2);
    tbCtx.fillStyle = y % 8 === 0 ? '#929292' : '#6E6E6E';
    tbCtx.fillRect(0, y, 512, 2);
  }
  for (let x = 0; x < 512; x += 4) {
    tCtx.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)';
    tCtx.fillRect(x, 0, 2, 512);
    tbCtx.fillStyle = x % 8 === 0 ? '#8C8C8C' : '#747474';
    tbCtx.fillRect(x, 0, 2, 512);
  }

  if (outfitId === 'hoodie-joggers') {
    // Soft vertical fleece gradient + ribbed hem + street-graphic front emblem
    const grad = tCtx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, 'rgba(255,255,255,0.12)');
    grad.addColorStop(0.6, 'rgba(255,255,255,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.16)');
    tCtx.fillStyle = grad;
    tCtx.fillRect(0, 0, 512, 512);

    // Ribbed bottom band
    for (let x = 0; x < 512; x += 8) {
      tCtx.fillStyle = x % 16 === 0 ? darkHex : 'rgba(255,255,255,0.08)';
      tCtx.fillRect(x, 456, 4, 56);
      tbCtx.fillStyle = x % 16 === 0 ? '#A8A8A8' : '#585858';
      tbCtx.fillRect(x, 456, 4, 56);
    }

    // Modern chest graphic patch (UV front centered around u=0.5 -> x=256)
    tCtx.save();
    tCtx.translate(256, 190);
    tCtx.fillStyle = lightHex;
    tCtx.beginPath();
    tCtx.roundRect(-64, -26, 128, 52, 14);
    tCtx.fill();
    tCtx.lineWidth = 4;
    tCtx.strokeStyle = accentHex;
    tCtx.stroke();
    tCtx.fillStyle = darkHex;
    tCtx.font = '900 22px system-ui, sans-serif';
    tCtx.textAlign = 'center';
    tCtx.textBaseline = 'middle';
    tCtx.fillText('BEST ME', 0, 1);
    tCtx.restore();

    // Kangaroo pocket stitched outline
    tCtx.strokeStyle = 'rgba(255,255,255,0.45)';
    tCtx.lineWidth = 3;
    tCtx.setLineDash([8, 5]);
    tCtx.strokeRect(178, 305, 156, 118);
    tCtx.setLineDash([]);
  } else if (outfitId === 'crop-cargo') {
    // High-res vertical ribbed knit crop top
    for (let x = 0; x < 512; x += 10) {
      tCtx.fillStyle = x % 20 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.1)';
      tCtx.fillRect(x, 0, 5, 512);
      tbCtx.fillStyle = x % 20 === 0 ? '#B5B5B5' : '#4E4E4E';
      tbCtx.fillRect(x, 0, 5, 512);
    }
    // Contrast sport trim along bottom hem
    tCtx.fillStyle = accentHex;
    tCtx.fillRect(0, 470, 512, 22);
    tCtx.fillStyle = lightHex;
    tCtx.fillRect(0, 492, 512, 20);
  } else if (outfitId === 'denim-tee') {
    // Diagonal denim twill + contrast topstitching
    tCtx.strokeStyle = 'rgba(255,255,255,0.09)';
    tCtx.lineWidth = 2;
    for (let i = -512; i < 1024; i += 8) {
      tCtx.beginPath();
      tCtx.moveTo(i, 0);
      tCtx.lineTo(i + 512, 512);
      tCtx.stroke();

      tbCtx.strokeStyle = i % 16 === 0 ? '#9C9C9C' : '#656565';
      tbCtx.beginPath();
      tbCtx.moveTo(i, 0);
      tbCtx.lineTo(i + 512, 512);
      tbCtx.stroke();
    }
    // Golden denim stitch seams
    tCtx.strokeStyle = '#F59E0B';
    tCtx.lineWidth = 3;
    tCtx.setLineDash([9, 5]);
    tCtx.strokeRect(140, 24, 232, 464);
    tCtx.strokeRect(160, 140, 68, 80);
    tCtx.strokeRect(284, 140, 68, 80);
    tCtx.setLineDash([]);
  } else if (outfitId === 'varsity') {
    // Bold sporty varsity stripes + crisp embroidered 'B' badge
    tCtx.fillStyle = lightHex;
    tCtx.fillRect(0, 452, 512, 16);
    tCtx.fillStyle = accentHex;
    tCtx.fillRect(0, 474, 512, 14);
    tCtx.fillStyle = lightHex;
    tCtx.fillRect(0, 494, 512, 18);

    // Embroidered chest crest (left chest in UV ~ x=292)
    tCtx.save();
    tCtx.translate(298, 178);
    tCtx.fillStyle = lightHex;
    tCtx.beginPath();
    tCtx.arc(0, 0, 36, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.lineWidth = 5;
    tCtx.strokeStyle = accentHex;
    tCtx.stroke();
    tCtx.fillStyle = darkHex;
    tCtx.font = '900 40px system-ui, sans-serif';
    tCtx.textAlign = 'center';
    tCtx.textBaseline = 'middle';
    tCtx.fillText('B', 0, 3);
    tCtx.restore();
  } else if (outfitId === 'sweater-skirt') {
    // Cozy cable-knit diamond pattern
    tCtx.strokeStyle = 'rgba(255,255,255,0.18)';
    tCtx.lineWidth = 4;
    tbCtx.strokeStyle = '#BBBBBB';
    tbCtx.lineWidth = 5;
    for (let y = 0; y < 512; y += 48) {
      for (let x = 0; x < 512; x += 48) {
        tCtx.beginPath();
        tCtx.moveTo(x + 24, y);
        tCtx.lineTo(x + 48, y + 24);
        tCtx.lineTo(x + 24, y + 48);
        tCtx.lineTo(x, y + 24);
        tCtx.closePath();
        tCtx.stroke();

        tbCtx.beginPath();
        tbCtx.moveTo(x + 24, y);
        tbCtx.lineTo(x + 48, y + 24);
        tbCtx.lineTo(x + 24, y + 48);
        tbCtx.lineTo(x, y + 24);
        tbCtx.closePath();
        tbCtx.stroke();
      }
    }
    tCtx.fillStyle = darkHex;
    tCtx.fillRect(0, 464, 512, 48);
  } else if (outfitId === 'overall-dress') {
    // Crisp modern striped tee under pinafore
    tCtx.fillStyle = '#FFFFFF';
    tCtx.fillRect(0, 0, 512, 512);
    tCtx.fillStyle = baseHex;
    for (let y = 0; y < 512; y += 36) {
      tCtx.fillRect(0, y, 512, 16);
    }
  } else if (outfitId === 'athleisure') {
    // Sleek geometric color-block panels + bright racing stripes
    tCtx.fillStyle = darkHex;
    tCtx.fillRect(0, 330, 512, 182);
    tCtx.fillStyle = accentHex;
    tCtx.fillRect(0, 314, 512, 18);
    tCtx.fillStyle = lightHex;
    tCtx.fillRect(246, 0, 20, 512);
  } else if (outfitId === 'blazer-casual') {
    // Crisp fine herringbone tailored weave
    tCtx.strokeStyle = 'rgba(255,255,255,0.08)';
    tCtx.lineWidth = 2;
    for (let y = 0; y < 512; y += 16) {
      for (let x = 0; x < 512; x += 32) {
        tCtx.beginPath();
        tCtx.moveTo(x, y);
        tCtx.lineTo(x + 16, y + 12);
        tCtx.lineTo(x + 32, y);
        tCtx.stroke();
      }
    }
  }

  // === BOTTOM TEXTURE (512x512) ===
  const [botCanvas, bCtx] = createCanvas(512);
  const [botBumpCanvas, bbCtx] = createCanvas(512);

  if (outfitId === 'hoodie-joggers') {
    bCtx.fillStyle = darkHex;
    bCtx.fillRect(0, 0, 512, 512);
    // Bright sporty vertical side stripes
    bCtx.fillStyle = accentHex;
    bCtx.fillRect(118, 0, 18, 512);
    bCtx.fillRect(376, 0, 18, 512);
    bCtx.fillStyle = lightHex;
    bCtx.fillRect(138, 0, 8, 512);
    bCtx.fillRect(366, 0, 8, 512);
  } else if (outfitId === 'crop-cargo') {
    // Rich olive-slate ripstop cargo grid + stitching
    bCtx.fillStyle = '#334155';
    bCtx.fillRect(0, 0, 512, 512);
    bCtx.strokeStyle = 'rgba(255,255,255,0.07)';
    bCtx.lineWidth = 1.5;
    for (let i = 0; i < 512; i += 16) {
      bCtx.beginPath();
      bCtx.moveTo(i, 0);
      bCtx.lineTo(i, 512);
      bCtx.moveTo(0, i);
      bCtx.lineTo(512, i);
      bCtx.stroke();
    }
    bbCtx.fillStyle = '#808080';
    bbCtx.fillRect(0, 0, 512, 512);
    bbCtx.strokeStyle = '#9E9E9E';
    for (let i = 0; i < 512; i += 16) {
      bbCtx.strokeRect(i, 0, 16, 512);
    }
  } else if (outfitId === 'denim-tee' || outfitId === 'varsity' || outfitId === 'overall-dress') {
    // Vivid modern indigo denim weave + faded highlights
    const dGrad = bCtx.createLinearGradient(0, 0, 512, 0);
    dGrad.addColorStop(0, '#254275');
    dGrad.addColorStop(0.5, '#3B66AD');
    dGrad.addColorStop(1, '#254275');
    bCtx.fillStyle = dGrad;
    bCtx.fillRect(0, 0, 512, 512);
    bCtx.strokeStyle = 'rgba(255,255,255,0.09)';
    bCtx.lineWidth = 2;
    for (let i = -512; i < 1024; i += 8) {
      bCtx.beginPath();
      bCtx.moveTo(i, 0);
      bCtx.lineTo(i + 512, 512);
      bCtx.stroke();
    }
    // Classic golden contrast jean stitching
    bCtx.strokeStyle = '#F59E0B';
    bCtx.lineWidth = 3;
    bCtx.setLineDash([8, 5]);
    bCtx.beginPath();
    bCtx.moveTo(64, 0);
    bCtx.lineTo(64, 512);
    bCtx.moveTo(448, 0);
    bCtx.lineTo(448, 512);
    bCtx.stroke();
    bCtx.setLineDash([]);
  } else if (outfitId === 'sweater-skirt') {
    // High-res vibrant tartan plaid pleated skirt texture
    bCtx.fillStyle = '#1E293B';
    bCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 512; i += 64) {
      bCtx.fillStyle = baseHex + 'AA';
      bCtx.fillRect(i, 0, 26, 512);
      bCtx.fillRect(0, i, 512, 26);
      bCtx.fillStyle = accentHex;
      bCtx.fillRect(i + 38, 0, 6, 512);
      bCtx.fillRect(0, i + 38, 512, 6);
      bCtx.fillStyle = lightHex;
      bCtx.fillRect(i + 50, 0, 4, 512);
      bCtx.fillRect(0, i + 50, 512, 4);
    }
  } else if (outfitId === 'athleisure') {
    // Sleek dark athletic leggings with vivid vertical neon stripes
    bCtx.fillStyle = '#141923';
    bCtx.fillRect(0, 0, 512, 512);
    bCtx.fillStyle = baseHex;
    bCtx.fillRect(116, 0, 22, 512);
    bCtx.fillRect(374, 0, 22, 512);
    bCtx.fillStyle = accentHex;
    bCtx.fillRect(142, 0, 8, 512);
    bCtx.fillRect(362, 0, 8, 512);
  } else {
    // Tailored trousers matching outfit dark shade with subtle stripe weave
    bCtx.fillStyle = darkHex;
    bCtx.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 16) {
      bCtx.fillStyle = 'rgba(255,255,255,0.04)';
      bCtx.fillRect(x, 0, 2, 512);
    }
  }

  return {
    top: {
      map: configureColorTex(topCanvas, anisotropy),
      bumpMap: configureDataTex(topBumpCanvas, anisotropy),
    },
    bottom: {
      map: configureColorTex(botCanvas, anisotropy),
      bumpMap: configureDataTex(botBumpCanvas, anisotropy),
    },
  };
}

/**
 * Generates a soft studio radial floor texture so the character stands on a crisp studio plinth.
 */
export function createStudioFloorTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512);
  ctx.clearRect(0, 0, 512, 512);
  const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 250);
  grad.addColorStop(0, 'rgba(30, 41, 59, 0.34)');
  grad.addColorStop(0.45, 'rgba(30, 41, 59, 0.14)');
  grad.addColorStop(1, 'rgba(30, 41, 59, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
