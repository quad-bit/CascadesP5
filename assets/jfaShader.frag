precision highp float;

varying vec2 vTexCoord;
uniform sampler2D uTex;
uniform vec2 uResolution;
uniform float uStepSize;
const float EPSILON = 0.01;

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

    // all non seeds will have b channel as 0.0
    if(color.b == 0.0)
    {
        // vec2 closestNeighbourUV = vec2(color.rg);
        // not pointing to itself, scene (wall, light) element
        // if(abs(closestNeighbourUV.x - uv.x) >= EPSILON ||
        //    abs(closestNeighbourUV.y - uv.y) >= EPSILON)
        {
            // leastDistance = distance(uv, closestNeighbourUV);
            for(int dx= -1; dx <= 1; dx++)
            {
                for(int dy= -1; dy <= 1; dy++)
                {
                    vec2 neighUV = uv + vec2(dx, dy) * uStepSize;
                    // neighUV.y = 1.0 - neighUV.y;
                    if(neighUV.x < 0.0 || neighUV.x > 1.0 ||
                       neighUV.y < 0.0 || neighUV.y > 1.0)
                        continue;

                    vec4 neighbourColorVal = texture2D(uTex, neighUV);
                    if(neighbourColorVal.b == 1.0 || neighbourColorVal.b == 0.5)
                    {
                        vec2 neighbourClosestSeedUV = vec2(neighbourColorVal.rg);
                        float closestSeedDistance = distance(uv, neighbourClosestSeedUV);
                        if(closestSeedDistance < leastDistance)
                        {
                            leastDistance = closestSeedDistance;
                            color = neighbourColorVal;
                            if(neighbourColorVal.b == 0.5)
                                color.b = 0.5;
                        }
                    }
                }
            }    
        }
    
    }
    gl_FragColor = color;

// =============================

    // if(CheckIfSeed(color) == 0)
    {
        // color = vec4(0.0, 0.0, 0.0, 1.0);
        // vec2 pixelCoords = vec2(gl_FragCoord.x/uResolution.x, 1.0 - gl_FragCoord.y/uResolution.y);
        // for(int dx= -1; dx <= 1; dx++)
        // {
        //     for(int dy= -1; dy <= 1; dy++)
        //     {
        //         vec2 neigh = pixelCoords + vec2(dx, dy) * uStepSize;
        //         if(neigh.x < 0.0 || neigh.x > 1.0 ||
        //            neigh.y < 0.0 || neigh.y > 1.0)
        //             continue;
        //         vec4 neighbourColor = texture2D(uTex, vec2(neigh.x, neigh.y));
        //         // if B channel == 0.0 then empty cell else seed (light or walls)
        //         if(neighbourColor.b != 0.0)
        //         {
        //             vec2 closestSeedCoord = vec2(neighbourColor.r, neighbourColor.g);
        //             float uvDistance = distance(pixelCoords, closestSeedCoord);
        //             if(uvDistance < leastDistance)
        //             {
        //                 // color = vec4(pixelCoords.x, pixelCoords.y, 1.0, 1.0);
        //             }
        //         }
        //     }
        // }
    }
    // gl_FragColor = color;
}
