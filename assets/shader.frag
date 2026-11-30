precision mediump float;

varying vec2 vTexCoord;
// varying vec4 vLightCoord;

uniform float u_time;
uniform vec2 u_resolution;
uniform vec3 u_color;
uniform vec2 u_lightPos;
uniform vec4 u_wallRect;


float GetPointLightIntensity(float distance)
{
    float attenuation = 1.0/distance * distance;
    return attenuation;
}

float GetShadowValue()
{
    vec2 fragpos = vec2(gl_FragCoord.xy);
    vec2 lineMin = min(u_lightPos, fragpos);
    vec2 lineMax = max(u_lightPos, fragpos);

    vec2 wallCoord0 = vec2(u_wallRect.x, u_wallRect.y);
    vec2 wallCoord1 = vec2(u_wallRect.x + u_wallRect.z, u_wallRect.y);
    vec2 wallCoord2 = vec2(u_wallRect.x, u_wallRect.y - u_wallRect.w);
    vec2 wallCoord3 = vec2(u_wallRect.x + u_wallRect.z, u_wallRect.y - u_wallRect.w);
    vec2 wallMin = min(min(wallCoord0, wallCoord1), min(wallCoord2, wallCoord3));
    vec2 wallMax = max(max(wallCoord0, wallCoord1), max(wallCoord2, wallCoord3));

    // slabs method
    vec2 dxdy = u_lightPos - fragpos;

    if(dxdy.x == 0.0)
    {
        if(fragpos.x < wallMin.x || fragpos.x > wallMax.x)
            return 1.0;
    }

    if(dxdy.y == 0.0)
    {
        if(fragpos.y < wallMin.y || fragpos.y > wallMax.y)
            return 1.0;
    }

    vec2 t1 = (wallMin - fragpos)/dxdy;
    vec2 t2 = (wallMax - fragpos)/dxdy;

    float tenter = 0.0, texit = 1.0;
    // for x slab
    tenter = max(tenter, min(t1.x, t2.x));
    texit = min(texit, max(t1.x, t2.x));

    // for y slab
    tenter = max(tenter, min(t1.y, t2.y));
    texit = min(texit, max(t1.y, t2.y));

    if( tenter <= texit)
        return 0.5;

    return 1.0;
}

void main() 
{
    const float lightRadius = 20.0;
    vec4 color = vec4(u_color.xyz, 1.0);
    float lightDistance = max(0.000001, sqrt(length(u_lightPos - vec2(gl_FragCoord.xy))));
    color = mix(color, vec4(0.3, 0, 0, 1.0), 1.0-lightRadius / (lightDistance));

    gl_FragColor = vec4(color.xyz * GetShadowValue(), 1.0);
}
