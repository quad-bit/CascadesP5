// shader.vert
attribute vec3 aPosition;
attribute vec2 aTexCoord;

// p5.js automatically provides these uniforms
uniform mat4 uModelViewMatrix;
uniform mat4 uProjectionMatrix;
// uniform mat4 u_lightMVMatrix;

varying vec2 vTexCoord;
// varying vec4 vLightCoord;

void main() 
{
  vTexCoord = aTexCoord;
  
  // Transform the primitive's vertices into screen space
  vec4 positionVec4 = vec4(aPosition, 1.0);
  gl_Position = uProjectionMatrix * uModelViewMatrix * positionVec4;
  // vec4 vLightCoord = uProjectionMatrix * u_lightMVMatrix * vec4(u_lightPos.x, u_lightPos.y, u_lightPos.z, 1.0);
}
