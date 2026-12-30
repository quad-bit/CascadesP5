precision highp float;

varying vec2 vTexCoord;
uniform sampler2D uTex;
uniform vec2 uResolution;
uniform float uStepSize;
const float EPSILON = 0.005;


void main() 
{
    // R : x, G : y, B : one for scene element fragments.. by default 
    // framebuffer is cleared with B : 0

    vec2 uv = vTexCoord;
    vec4 color = texture2D(uTex, uv);
    float leastDistance = 10.0; // any value greater than 1.0 should work
    vec2 texelSize = vec2(1.0/uResolution.x, 1.0/uResolution.y);

    // all non seeds will have white color, converted seeds will have b=.5
    if((color.r == 1.0 && color.g == 1.0 && color.b == 1.0) || 
       (abs(color.b - 0.5) < EPSILON ))
    {
        for(int dx= -1; dx <= 1; dx++)
        {
            for(int dy= -1; dy <= 1; dy++)
            {
                vec2 neighUV = uv + vec2(dx, dy) * uStepSize;
                if(neighUV.x < 0.0 || neighUV.x > 1.0 ||
                   neighUV.y < 0.0 || neighUV.y > 1.0)
                    continue;

                vec4 neighbourColorVal = texture2D(uTex, neighUV);
                // original seed
                if(abs(neighbourColorVal.b - 0.0) < EPSILON)
                {
                    float closestSeedDistance = distance(uv, neighUV);
                    if(closestSeedDistance < leastDistance)
                    {
                        leastDistance = closestSeedDistance;
                        color = vec4(neighUV.rg, 0.5, 1.0);
                        // color = vec4(0.5, 0.5, 0.5, 1.0);
                    }
                }
                // converted seed
                else if(abs(neighbourColorVal.b - 0.5) < EPSILON)
                {
                    vec2 neighbourClosestSeedUV = vec2(neighbourColorVal.rg);
                    if(abs(uv.x - neighbourClosestSeedUV.x) < EPSILON && abs(uv.y - neighbourClosestSeedUV.y) < EPSILON)
                        break;
                    float closestSeedDistance = distance(uv, neighbourClosestSeedUV);
                    if(closestSeedDistance < leastDistance && closestSeedDistance > 0.0)
                    {
                        leastDistance = closestSeedDistance;
                        color = vec4(neighbourClosestSeedUV.xy, 0.5, 1.0);
                    }
                }
            }
        }    
    }
    
    gl_FragColor = color;
    // gl_FragColor = vec4(uv, 0.0, 1.0);
    // gl_FragColor = vec4(gl_FragCoord.x/uResolution.x ,gl_FragCoord.y/uResolution.y, 0.0, 1.0);
}
