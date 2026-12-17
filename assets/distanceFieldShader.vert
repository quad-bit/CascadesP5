// shader.vert
attribute vec3 aPosition;
attribute vec2 aTexCoord;

// p5.js automatically provides these uniforms
uniform mat4 uModelViewMatrix;
uniform mat4 uProjectionMatrix;

// uniform vec2 uResolution;

varying vec2 vTexCoord;
// varying vec2 vScreenPos;

void main() 
{
    vTexCoord = aTexCoord;
    vec4 clipPos = uProjectionMatrix * uModelViewMatrix * vec4(aPosition, 1.0);
    gl_Position = clipPos;

  //  vec2 ndc = clipPos.xy / clipPos.w;

    // Map NDC [-1, 1] to screen pixels [0, resolution]
    // vScreenPos = (ndc * 0.5 + 0.5);// * uResolution;
}
