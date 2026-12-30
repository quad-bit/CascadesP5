// import { imageBits } from './bitmap.js';
// const imageBits = require('./data.js');
const canvasWidth = 800;
const canvasHeight = 800;

let cnv;
let canvasRect;
let pixel_density;

let font;
let avgFrameRates = [];
let frameRateSum = 0;
const numSamples = 30;

let dragging = false;
let offsetX = 0;
let offsetY = 0;
let r = 15;
let partitions = [];

let frameCounter = 0;

let distanceFieldFbo=[];
let maxDistancefieldFboCount = 2;
let currentJumpFloodRounds;
let maxJumpFloodRounds;

let distanceFieldShader;
let jfaShader;

class Light
{
    constructor(x, y, color, radius, isOn)
    {
        this.x = x;
        this.y = y;
        this.color = color;
        this.radius = radius;
        this.isOn = isOn; 
    }
}
let lights = [];
const MAX_LIGHTS = 5;

class Wall
{
    constructor(x, y, width, height, color)
    {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.color = color;
    }
}
let walls = [];
let borders = [];

class GridPartition
{
    constructor(x, y, width, height)
    {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.seedIndicies = [];
    }
}
const MAX_PARITIONS_X = 3;
const MAX_PARITIONS_Y = 3;

class Vec2
{
    constructor(x, y)
    {
      this.x = x;
      this.y = y;
    }
}

async function setup()
{
    // pixel_density = 1;
    // pixelDensity(pixel_density); 
    pixel_density =  pixelDensity();
    console.log("pixelDensity : ", pixel_density);
    cnv = createCanvas(canvasWidth, canvasHeight, WEBGL);
    canvasRect = cnv.elt.getBoundingClientRect();

    distanceFieldShader = await loadShader("assets/distanceFieldShader.vert", "assets/distanceFieldShader.frag");
    // distanceFieldShader = await loadShader("assets/distanceFieldShader.vert", "assets/distanceFieldColorShader.frag");
    jfaShader = await loadShader("assets/jfaShader.vert", "assets/jfaShader.frag");
    // jfaShader = await loadShader("assets/jfaShader.vert", "assets/jfaColorShader.frag");
    font  = await loadFont('assets/font/Roboto-Medium.ttf');
    textFont(font);
    textSize(20);

    currentJumpFloodRounds = 0;
    maxJumpFloodRounds = Math.log2(Math.max(canvasWidth, canvasHeight));
    // Lights
    lights.push(new Light(300, -100, "#ff0000", 20.0, true));
    // lights.push(new Light(300, -300, "#ff0000", 20.0, true));
    // lights.push(new Light(-300, 100, "red", 20.0, true));
    // lights.push(new Light(300, -100, "red", 20.0, true));
    // lights.push(new Light(300, 100, "#00ff00", 10.0, true));
    // lights.push(new Light(0, 0, "blue", 20.0, true));

    // walls
    // border
    const borderThickness = 10;
    let borderPositions = [
        new Vec2(-400, -300),
        new Vec2(400-borderThickness, -300),
        new Vec2(-400, -200),
        new Vec2(-400, 200-borderThickness)
    ];

    for(let i = 0; i < 4; i++)
    {
        const position = borderPositions[i];
        let wall = new Wall(position.x, position.y, i < 2 ? borderThickness : 2 * canvasWidth, i < 2 ? 2 * canvasHeight : borderThickness, i < 2 ? "black" : "black");
        borders.push(wall);
    }

    // walls
    const wallThickness = 30;
    walls.push(new Wall(-200, 0, wallThickness, canvasHeight/2, "black" ));
    walls.push(new Wall(200 - wallThickness, 0, wallThickness, canvasHeight/2, "black" ));
    walls.push(new Wall(-360, 0, canvasHeight/3, wallThickness, "black" ));
    walls.push(new Wall(235, 0, canvasHeight/3, wallThickness, "black" ));
    walls.push(new Wall(-200, -150, canvasHeight, wallThickness, "black" ));

    for(let i=0; i<maxDistancefieldFboCount; i++)
        distanceFieldFbo.push(createFramebuffer({format:FLOAT, textureFiltering: NEAREST, depth: false})); 
}

function BeginFloodFill()
{
    activateFloodFill = true;
}

function getWindowCoord(Pos)
{
    let pos = worldToScreen(Pos.x, Pos.y, 0.0);
    return new Vec2(pos.x * pixel_density, (canvasRect.height - pos.y) * pixel_density);
}

function mousePressed() 
{
    let mouseCoordX = mouseX - canvasRect.width/2;
    let mouseCoordY = mouseY - canvasRect.height/2;

    for(let light of lights)
    {
        if (mouseCoordX > light.x - light.radius && mouseCoordX < light.x + light.radius &&
            mouseCoordY > light.y - light.radius && mouseCoordY < light.y + light.radius
       )
       {
            light.isOn = light.isOn ? false : true;  
       }
    }
}

function mouseDragged()
{
    let mouseCoordX = mouseX - canvasRect.width/2;
    let mouseCoordY = mouseY - canvasRect.height/2;

    if (dragging) 
    {
    }
}

function mouseReleased()
{
    dragging = false;
}

function keyPressed()
{
    if (keyCode === 32)
    {
    }

    if (key == 'ArrowLeft') 
    {
        if(currentJumpFloodRounds > 0)
            currentJumpFloodRounds--;
    }
    else if (key == 'ArrowRight')
    {
        if(currentJumpFloodRounds < maxJumpFloodRounds)
            currentJumpFloodRounds++;
    }
}

function hexToVec4(hex, alpha = 1)
{
    const c = color(hex);
    return [
        red(c) / 255,
        green(c) / 255,
        blue(c) / 255,
        alpha
    ];
}

function setupScene()
{
    for(const light of lights)
    {
        if(light.isOn)
        {
            noStroke();
            // distanceFieldShader.setUniform('uColor', hexToVec4(light.color, 0.5));
            fill(light.color);
        }
        else
        {
            stroke("black");
            noFill();
        }
        circle(light.x, light.y, light.radius); 
    }
    return;
    noStroke();
    for(let i = 0; i < 4;i++)
    {
        fill(borders[i].color);
        rect(borders[i].x, borders[i].y, borders[i].width, borders[i].height);
    }

    for(const wall of walls)
    {
        fill(wall.color);
        rect(wall.x, wall.y, wall.width, wall.height);
    }
}

function displayFrameRate()
{
    // Display the rounded current frame rate
    fill("black");
    const rate = frameRate() / numSamples;
    avgFrameRates.push(rate);
    frameRateSum += rate;

    if (avgFrameRates.length > numSamples)
    {
        frameRateSum -= avgFrameRates.shift();
    }
    text('FPS:' + round(frameRateSum), -width / 2 + 15, -height / 2 + 25);
    // text('FPS:' + round(frameRate()), -width / 2 + 15, -height / 2 + 25);
}

function ApplyJumpFlood(stepSize, frameBufferIndex, previousFrameBufferIndex)
{
    distanceFieldFbo[frameBufferIndex].begin();
    clear();
    shader(jfaShader);
    jfaShader.setUniform('uTex', distanceFieldFbo[previousFrameBufferIndex].color);
    jfaShader.setUniform('uResolution', [canvasWidth * pixel_density, canvasHeight * pixel_density]);
    jfaShader.setUniform('uStepSize', [stepSize]);
    noStroke();
    // Draw a geometry covering the screen to trigger the fragment shader
    plane(canvasWidth, canvasHeight);
    distanceFieldFbo[frameBufferIndex].end();
}

let distanceFieldFrameBufIndexCounter = 0;
let tempCounter = 0;

function draw()
{
    distanceFieldFrameBufIndexCounter = distanceFieldFrameBufIndexCounter%maxDistancefieldFboCount;
    // if(tempCounter <= 1)
        // console.log(distanceFieldFrameBufIndexCounter);
    distanceFieldFbo[distanceFieldFrameBufIndexCounter].begin();
    clear();
    background("#ffffff");
    // background("#000000");

    shader(distanceFieldShader);
    // console.log("rese x : ", canvasWidth * pixel_density);
    distanceFieldShader.setUniform('uResolution', [canvasWidth * pixel_density, canvasHeight * pixel_density]);
    setupScene();
    distanceFieldFbo[distanceFieldFrameBufIndexCounter].end();

    let stepSize = 1.0/(2.0);
    // let stepSize = max(canvasWidth, canvasHeight);

    let prevFboIndex = 0, fboIndex = 0;
    for (let i=0; i<currentJumpFloodRounds; i++)
    {
        prevFboIndex = distanceFieldFrameBufIndexCounter++%maxDistancefieldFboCount;
        fboIndex = (distanceFieldFrameBufIndexCounter)%maxDistancefieldFboCount;
        // if(tempCounter <= 1)
            // console.log("prev : ", prevFboIndex, " fboIndex : ", fboIndex);
        ApplyJumpFlood(stepSize, fboIndex, prevFboIndex);
        stepSize = stepSize/(2.0);
    }

    resetShader();
    noStroke();
    image(distanceFieldFbo[fboIndex], -width / 2, -height / 2, width, height);
    // Draw a geometry covering the screen to trigger the fragment shader
    // plane(width, height);
    // background(210);

    displayFrameRate();
    text('Jumpflood round :' + currentJumpFloodRounds + ", Step size : " + stepSize * 2.0, -width / 2 + 15, -height / 2 + 50);

    tempCounter++;
}
