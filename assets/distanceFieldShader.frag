precision highp float;

varying vec2 vTexCoord;
uniform vec2 uResolution;

void main() 
{
    // R : x, G : y, B : 0.0 for scene element fragments.. by default 
    // framebuffer is cleared with white
    gl_FragColor = vec4(gl_FragCoord.x/uResolution.x, gl_FragCoord.y/uResolution.y, 0.0, 1.0);
}
