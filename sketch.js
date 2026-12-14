// import { imageBits } from './bitmap.js';
// const imageBits = require('./data.js');
const canvasWidth = 800;
const canvasHeight = 400;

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

let distanceFieldFbo;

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

let distanceFieldShader;
async function setup()
{
    pixel_density = pixelDensity(); 
    cnv = createCanvas(canvasWidth, canvasHeight, WEBGL);
    canvasRect = cnv.elt.getBoundingClientRect();

    distanceFieldShader = await loadShader("assets/distanceFieldShader.vert", "assets/distanceFieldShader.frag");
    font  = await loadFont('assets/font/Roboto-Medium.ttf');
    textFont(font);
    textSize(20);

    // Lights
    lights.push(new Light(-300, -100, "red", 20.0, true));
    lights.push(new Light(-300, 100, "red", 20.0, true));
    lights.push(new Light(300, -100, "red", 20.0, true));
    lights.push(new Light(300, 100, "red", 20.0, true));
    lights.push(new Light(0, 0, "blue", 20.0, true));

    // walls
    // border
    const borderThickness = 10;
    let borderPositions = [
        new Vec2(-400, -300),
        new Vec2(400 - borderThickness, -300),
        new Vec2(-400, -200),
        new Vec2(-400, 200 - borderThickness)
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

    distanceFieldFbo = createFramebuffer(); 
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
        activateJumpFlood = true;
    }
}

function setupScene()
{
    for(let i = 0; i < MAX_LIGHTS;i++)
    {
        if(lights[i].isOn)
        {
            noStroke();
            fill(lights[i].color);
        }
        else
        {
            stroke("black");
            noFill();
        }
        circle(lights[i].x, lights[i].y, lights[i].radius); 
    }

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
    fill("white");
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

function draw()
{
    distanceFieldFbo.begin();
    clear();
    background("#ffff00");
    shader(distanceFieldShader);
    // distanceFieldShader.setUniform('uResolution', [width, height]);
    setupScene();
    distanceFieldFbo.end();

    resetShader();
    background(210);
    image(distanceFieldFbo, -width / 2, -height / 2);

    displayFrameRate();
}
