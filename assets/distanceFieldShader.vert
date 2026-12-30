// shader.vert
attribute vec3 aPosition;
attribute vec2 aTexCoord;

// p5.js automatically provides these uniforms
uniform mat4 uModelViewMatrix;
uniform mat4 uProjectionMatrix;

varying vec2 vTexCoord;

void main() 
{
    vTexCoord = aTexCoord;
    vec4 clipPos = uProjectionMatrix * uModelViewMatrix * vec4(aPosition, 1.0);
    gl_Position = clipPos;
}
