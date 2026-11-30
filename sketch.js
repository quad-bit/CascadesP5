
const canvasWidth = 800;
const canvasHeight = 400;

let cnv;
let canvasRect;
let pixel_density;
let groundPosition;
let wallPosition;
let lightPosition;
let lightWindowCoord;
let wallWindowCoord;

let font;
let avgFrameRates = [];
let frameRateSum = 0;
const numSamples = 30;

let dragging = false;
let offsetX = 0;
let offsetY = 0;
let r = 15;

const wallWidth = 50;
const wallHeight = 100;

class Vec2
{
    constructor(x, y)
    {
      this.x = x;
      this.y = y;
    }
}

let myShader;
async function setup()
{
    groundPosition = new Vec2(0,0);
    wallPosition = new Vec2(0, 0);
    lightPosition = new Vec2(-200, -100);

    pixel_density = pixelDensity(); 
    cnv = createCanvas(canvasWidth, canvasHeight, WEBGL);
    canvasRect = cnv.elt.getBoundingClientRect();
    // console.log(canvasRect.left, canvasRect.top, canvasRect.width, canvasRect.height);

    lightWindowCoord = getWindowCoord(lightPosition);
    wallWindowCoord = getWindowCoord(wallPosition);

    // console.log("coord x : ", lightWindowCoord.x);
    // console.log("coord y : ", lightWindowCoord.y);

    myShader = await loadShader('assets/shader.vert', 'assets/shader.frag');
    font  = await loadFont('assets/font/Roboto-Medium.ttf');
    textFont(font);
    textSize(20);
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

    if (dist(mouseCoordX, mouseCoordY, lightPosition.x, lightPosition.y) < r)
    {
        // console.log("mouse ", mouseCoordX, mouseCoordY);

        dragging = true;
        offsetX = lightPosition.x - mouseCoordX;
        offsetY = lightPosition.y - mouseCoordY;
    }
}

function mouseDragged()
{
    let mouseCoordX = mouseX - canvasRect.width/2;
    let mouseCoordY = mouseY - canvasRect.height/2;

    if (dragging) 
    {
        lightPosition.x = mouseCoordX + offsetX;
        lightPosition.y = mouseCoordY + offsetY;
    }
}

function mouseReleased()
{
    dragging = false;
}

function setupScene()
{
    //orbitControl();

      // Activate the shader
    shader(myShader);

    // Pass uniform variables (e.g., time or resolution) if needed
    myShader.setUniform('u_lightPos', [lightWindowCoord.x, lightWindowCoord.y]);
    myShader.setUniform('u_time', millis() / 1000.0);
    myShader.setUniform('u_resolution', [width, height]);
    myShader.setUniform('u_color', [.8, .8, .8]);
    myShader.setUniform('u_wallRect', [wallWindowCoord.x, wallWindowCoord.y, wallWidth * pixel_density, wallHeight * pixel_density]);

    push();

    fill(180);
    rectMode(CENTER);
    rect(groundPosition.x, groundPosition.y, width, height);
    pop();

    resetShader();

    //translate(-width / 2, -height / 2);

    lightWindowCoord = getWindowCoord(lightPosition);
    wallWindowCoord = getWindowCoord(wallPosition);

    // console.log("coord x : ", wallWindowCoord.x);
    // console.log("coord y : ", wallWindowCoord.y);

    noStroke();
    const lightRadius = 50;
    fill("lightyellow");
    circle(lightPosition.x, lightPosition.y, lightRadius);

    fill(10, 10, 10);
    rect(wallPosition.x, wallPosition.y, wallWidth, wallHeight);
}

function displayFrameRate()
{
    // Display the rounded current frame rate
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
    background(210);
    setupScene();
    displayFrameRate();
}
