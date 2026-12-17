precision highp float;

varying vec2 vTexCoord;
uniform vec2 uResolution;
uniform vec4 uColor;

void main() 
{
    // R : x, G : y, B : one for scene element fragments.. by default 
    // framebuffer is cleared with B : 0
    gl_FragColor = uColor;
}
