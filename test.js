let seedShader, jfaShader, renderShader;
let seedLayer, fbA, fbB;

const vertSrc = `
attribute vec3 aPosition;
attribute vec2 aTexCoord;
varying vec2 vTexCoord;
void main() {
  vTexCoord = aTexCoord;
  vec4 positionVec4 = vec4(aPosition, 1.0);
  positionVec4.xy = positionVec4.xy * 2.0 - 1.0;
  gl_Position = positionVec4;
}`;

// 1. Convert drawn shapes into seed coordinates (RG = UV, B = 1.0 if valid)
const seedFrag = `
precision highp float;
varying vec2 vTexCoord;
uniform sampler2D uMask;
void main() {
  vec2 uv = vec2(vTexCoord.x, 1.0 - vTexCoord.y);
  float mask = texture2D(uMask, uv).r;
  if (mask > 0.5) {
    gl_FragColor = vec4(uv, 1.0, 1.0);
  } else {
    gl_FragColor = vec4(-1.0, -1.0, 0.0, 1.0);
  }
}`;

// 2. Single JFA step checking 3x3 neighborhood at uStepSize
const jfaFrag = `
precision highp float;
varying vec2 vTexCoord;
uniform sampler2D uState;
uniform vec2 uResolution;
uniform float uStepSize;

void main() {
  vec2 uv = vec2(vTexCoord.x, 1.0 - vTexCoord.y);
  vec2 aspect = vec2(uResolution.x / uResolution.y, 1.0);
  
  float bestDist = 999999.0;
  vec4 bestSeed = vec4(-1.0, -1.0, 0.0, 1.0);

  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 sampleUV = uv + (vec2(float(x), float(y)) * uStepSize) / uResolution;
      
      // Bounds check
      if (sampleUV.x < 0.0 || sampleUV.x > 1.0 || sampleUV.y < 0.0 || sampleUV.y > 1.0) continue;
      
      vec4 candidate = texture2D(uState, sampleUV);
      if (candidate.b > 0.5) {
        float d = distance(uv * aspect, candidate.xy * aspect);
        if (d < bestDist) {
          bestDist = d;
          bestSeed = candidate;
        }
      }
    }
  }
  gl_FragColor = bestSeed;
}`;

// 3. Visualize distance field + Voronoi color from closest seed UV
const renderFrag = `
precision highp float;
varying vec2 vTexCoord;
uniform sampler2D uJFA;
uniform vec2 uResolution;

void main() {
  vec2 uv = vec2(vTexCoord.x, 1.0 - vTexCoord.y);
  vec2 aspect = vec2(uResolution.x / uResolution.y, 1.0);
  vec4 seed = texture2D(uJFA, uv);
  
  if (seed.b < 0.5) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }
  
  float dist = distance(uv * aspect, seed.xy * aspect);
  // Concentric distance rings + seed coordinate tint
  float rings = smoothstep(0.45, 0.55, fract(dist * 25.0));
  vec3 voronoiCol = vec3(seed.x, seed.y, 1.0 - seed.x);
  gl_FragColor = vec4(mix(voronoiCol * 0.8, vec3(1.0), rings * 0.25), 1.0);
}`;

function setup() {
  createCanvas(512, 512, WEBGL);
  noStroke();

  // 2D offscreen buffer where you draw your seeds
  seedLayer = createGraphics(width, height);
  seedLayer.background(0);
  seedLayer.fill(255);
  seedLayer.noStroke();
  seedLayer.circle(width * 0.3, height * 0.4, 20);
  seedLayer.circle(width * 0.7, height * 0.6, 20);

  // Float framebuffers for exact UV precision without 8-bit quantization
  const fbOptions = { format: FLOAT, textureFiltering: NEAREST, depth: false };
  fbA = createFramebuffer(fbOptions);
  fbB = createFramebuffer(fbOptions);

  seedShader = createShader(vertSrc, seedFrag);
  jfaShader = createShader(vertSrc, jfaFrag);
  renderShader = createShader(vertSrc, renderFrag);
}

function draw() {
  if (mouseIsPressed) {
    seedLayer.circle(mouseX, mouseY, 12);
  }

  // Pass 1: Initialize seed coordinates into fbA
  fbA.begin();
  shader(seedShader);
  seedShader.setUniform('uMask', seedLayer);
  rect(0, 0, width, height);
  fbA.end();

  // Pass 2: Jump Flooding ping-pong passes
  let maxDim = max(width, height);
  let passes = ceil(log(maxDim) / log(2));
  
  for (let i = passes - 1; i >= 0; i--) {
    let stepSize = pow(2, i);
    
    fbB.begin();
    shader(jfaShader);
    jfaShader.setUniform('uState', fbA);
    jfaShader.setUniform('uResolution', [width, height]);
    jfaShader.setUniform('uStepSize', stepSize);
    rect(0, 0, width, height);
    fbB.end();

    // Swap buffers
    [fbA, fbB] = [fbB, fbA];
  }

  // Pass 3: Render final distance field to main canvas
  shader(renderShader);
  renderShader.setUniform('uJFA', fbA);
  renderShader.setUniform('uResolution', [width, height]);
  rect(0, 0, width, height);
}
