precision highp float;

varying vec2 vTexCoord;
uniform sampler2D uTex;
uniform vec2 uResolution;
uniform float uStepSize;
const float EPSILON = 0.005;

int CheckIfSeed(vec4 color)
{
    if(abs(color.x - gl_FragCoord.x/uResolution.x) <= EPSILON &&
       abs(color.y - (gl_FragCoord.y/uResolution.y)) <= EPSILON)
        {
            return 1;
        }

    return 0;
}


void main() 
{
    // R : x, G : y, B : one for scene element fragments.. by default 
    // framebuffer is cleared with B : 0

    vec2 uv = vTexCoord;
    vec4 color = texture2D(uTex, uv);
    float leastDistance = 10.0; // any value greater than 1.0 should work

    // all non seeds will have color as black, 0.0
    if((color.r == 0.0 && color.g == 0.0 && color.b == 0.0) || 
       (abs(color.b - 0.5) < EPSILON ))
    {
        //color = vec4(0.0, 0.0, 1.0, 1.0);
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
                if((neighbourColorVal.r == 1.0 || neighbourColorVal.g == 1.0 ) && neighbourColorVal.b == 0.0)
                {
                    float closestSeedDistance = distance(uv, neighUV);
                    if(closestSeedDistance < leastDistance)
                    {
                        leastDistance = closestSeedDistance;
                        color = vec4(neighUV.rg, 0.5, 1.0);
                    }
                }
                // converted seed
                else if(abs(neighbourColorVal.b - 0.5) < EPSILON)
                {
                    vec2 neighbourClosestSeedUV = vec2(neighbourColorVal.rg);
                    // color = vec4(1.0, 1.0, 1.0, 1.0);

                    float closestSeedDistance = distance(uv, neighbourClosestSeedUV);
                    if(closestSeedDistance < leastDistance)
                    {
                        leastDistance = closestSeedDistance;
                        color = vec4(neighbourClosestSeedUV.rg, 0.5, 1.0);
                    }
                }
            }
        }    
    }
    gl_FragColor = color;
}
