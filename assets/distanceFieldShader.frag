precision highp float;

varying vec2 vTexCoord;
uniform vec2 uResolution;

void main() 
{
    // gl_FragColor = vec4(vTexCoord.x, vTexCoord.y, 0.0, 1.0);

    // R : x, G : y, B : one for scene element fragments.. by default 
    // framebuffer is cleared with B : 0
    // gl_FragColor = vec4(vScreenPos.x, vScreenPos.y, 1.0, 1.0);
    gl_FragColor = vec4(gl_FragCoord.x/uResolution.x, 1.0 - gl_FragCoord.y/uResolution.y, 1.0, 1.0);
}
