precision mediump float;

varying vec2 vTexCoord;
varying vec2 vScreenPos;

void main() 
{
    // gl_FragColor = vec4(vTexCoord.x, vTexCoord.y, 0.0, 1.0);

    // R : x, G : y, B : one for scene element fragments.. by default 
    // framebuffer is cleared with B : 0
    gl_FragColor = vec4(vScreenPos.x, vScreenPos.y, 1.0, 1.0);
}
