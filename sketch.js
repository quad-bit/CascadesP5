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

let gridWidth = 32;
let gridHeight = 32;
let gridOriginX, gridOriginY;
let cellWidth = 10;
let cellHeight = 10;

let seedIndicies = [];
let gridCells = [];
let seedInfos;
let partitions = [];

let floodFillBtn;

const FLOOD_FILL = 0;
const JUMP_FILL = 1;
const FILL_TYPE = JUMP_FILL;//FLOOD_FILL;
let activateFloodFill = false;
let activateJumpFlood = false;

let totalJumpFloodRounds;
let jumpFloodRoundCounter = 0;

// color selection grid
const colorGridWidth = 3;
const colorGridHeight = 3;

let colorGridOrigin;

const colorGrid = [
    ['#FF5733', '#33FF57', '#3357FF'], // Row 0
    ['#F3FF33', '#FF33F3', '#33FFF3'], // Row 1
    ['#000000', '#808080', '#d79803']  // Row 2
];
// color selection grid !!

let fillColor = colorGrid[0][1];

let frameCounter = 0;
let lastAddedSeedIndex = 0;
let fillCompleted = false;
let jumpFloodStepLength;

const Color = Object.freeze({
  RED: Symbol("red"),
  GREEN: Symbol("green"),
  BLUE: Symbol("blue")
});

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

class Cell
{
    constructor(x, y, index, isSeed, color)
    {
        this.x = x;
        this.y = y;
        this.index = index;
        this.isSeed = isSeed;
        this.color = color;
        this.seedColor = color;
    }
}

class SeedInfo
{
    constructor(distance, closestSeedIndex, cellIndex)
    {
        this.closestSeedIndex = closestSeedIndex;
        this.seedDistance = distance;
        this.cellIndex = cellIndex;
    }
}

let myShader;
async function setup()
{
    pixel_density = pixelDensity(); 
    cnv = createCanvas(canvasWidth, canvasHeight, WEBGL);
    canvasRect = cnv.elt.getBoundingClientRect();

    font  = await loadFont('assets/font/Roboto-Medium.ttf');
    textFont(font);
    textSize(20);

    gridOriginX = 0.0 - (gridWidth/2.0) * cellWidth;
    gridOriginY = 0.0 - (gridHeight/2.0) * cellHeight;

    colorGridOrigin = new Vec2(gridOriginX - 100, gridOriginY - 30);

    if(FILL_TYPE == FLOOD_FILL)
    {
        for(let i=0; i<gridWidth*gridHeight; i++)
        {
            let x = gridOriginX + (i%gridWidth)*cellWidth;
            let y = gridOriginY + Math.trunc(i/gridWidth)*cellHeight;

            let colorCode = imageBits[i];
            let color;
            switch(colorCode)
            {
                case 0:
                    color = "black";
                    break;
                case 1:
                    color = "orange";
                    break;
                case 2:
                    color = "red";
                    break;
                case 3:
                    color = "violet";
                    break;
                case 4:
                    color = "white";
                    break;
            }
            let cell = new Cell(x, y, i, false, color);
            gridCells.push(cell);
        }
    }
    else
    {
        for(let i=0; i<gridWidth*gridHeight; i++)
        {
            let x = gridOriginX + (i%gridWidth)*cellWidth;
            let y = gridOriginY + Math.trunc(i/gridWidth)*cellHeight;

            let cell = new Cell(x, y, i, false, "white");
            gridCells.push(cell);

            // let seedInfo = new SeedInfo(-1, -1, i);
            // seedInfos.push(seedInfo);
        }

        seedInfos = new Int32Array(gridWidth*gridHeight).fill(-1);
        totalJumpFloodRounds = Math.log2(Math.max(gridWidth, gridHeight));
        // jumpFloodStepLength = totalJumpFloodRounds;
        // console.log("rounds : ", totalJumpFloodRounds);

        // for(const info of seedInfos)
        // {
        //     console.log(info.seedDistance);
        // }
    }

    for(i = 0; i < MAX_PARITIONS_X; i++)
    {
        for(j = 0; j < MAX_PARITIONS_Y; j++)
        {
            let posX = gridOriginX + i* Math.trunc((gridWidth*cellWidth)/MAX_PARITIONS_X);
            let posY = gridOriginY + i* Math.trunc((gridHeight*cellHeight)/MAX_PARITIONS_Y);
            partitions[i + j*MAX_PARITIONS_X] = new GridPartition(posX, posY, Math.trunc((gridWidth*cellWidth)/MAX_PARITIONS_X), Math.trunc((gridHeight*cellHeight)/MAX_PARITIONS_Y));
        }
    }
    // Trigger a function when clicked
    // floodFillBtn.mousePressed(BeginFloodFill);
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

    if (mouseCoordX > gridOriginX && mouseCoordX < gridOriginX + gridWidth * cellWidth &&
        mouseCoordY > gridOriginY && mouseCoordY < gridOriginY + gridHeight * cellHeight
       )
    {
        let cellIndexX = floor(abs(gridOriginX - mouseCoordX) / cellWidth);
        let cellIndexY = gridWidth * floor(abs(gridOriginY - mouseCoordY) / cellHeight);
        // console.log(cellIndexX + cellIndexY);
        gridCells[cellIndexX + cellIndexY].isSeed = true;
        gridCells[cellIndexX + cellIndexY].seedColor = fillColor;

        seedIndicies.push(cellIndexX + cellIndexY);
        fillCompleted = false;
        if(FILL_TYPE == FLOOD_FILL)
            activateFloodFill = true;
        else if(FILL_TYPE == JUMP_FILL)
        {
            // const partitionWidth = (gridWidth * cellWidth)/MAX_PARITIONS_X;
            // const partitionHeight = (gridHeight * cellHeight)/MAX_PARITIONS_Y;
            // let xIndex = Math.floor(abs( - gridOriginX + mouseCoordX)/ partitionWidth);
            // let yIndex = Math.floor(abs( - gridOriginY + mouseCoordY)/ partitionHeight);

            // let partitionIndex = xIndex + yIndex * MAX_PARITIONS_X;
            // partitions[partitionIndex].seedIndicies.push(cellIndexX + cellIndexY);
            jumpFloodStepLength = Math.max(gridWidth, gridHeight)/2;

            seedInfos[cellIndexX + cellIndexY] = cellIndexX + cellIndexY;
            console.log("seed at : ", cellIndexX + cellIndexY);
        }
    }

    if (mouseCoordX > colorGridOrigin.x && mouseCoordX < colorGridOrigin.x + colorGridWidth * cellWidth &&
        mouseCoordY > colorGridOrigin.y && mouseCoordY < colorGridOrigin.y + colorGridHeight * cellHeight
       )
       {
            let cellIndexX = floor(abs(colorGridOrigin.x - mouseCoordX) / cellWidth);
            let cellIndexY = floor(abs(colorGridOrigin.y - mouseCoordY) / cellHeight);
            fillColor = colorGrid[cellIndexX][cellIndexY];
            // console.log(fillColor, cellIndexY);
       }
}

function mouseDragged()
{
    let mouseCoordX = mouseX - canvasRect.width/2;
    let mouseCoordY = mouseY - canvasRect.height/2;

    if (dragging) 
    {
        // lightPosition.x = mouseCoordX + offsetX;
        // lightPosition.y = mouseCoordY + offsetY;
    }
}

function mouseReleased()
{
    dragging = false;
}

function keyPressed()
{
    // space bar
    if (keyCode === 32)
    {
        activateJumpFlood = true;
    }
}

function setupScene()
{
    //orbitControl();
    //noStroke();
    fill("red");

    let index = 0;
    for(let i = 0; i < gridWidth; i++)
    {
        for(let j = 0; j < gridHeight; j++)
        {
            index = j * gridWidth + i;
            if(FILL_TYPE == FLOOD_FILL)
            {
                if(gridCells[index].isSeed)
                    fill(gridCells[index].seedColor);
                else
                    fill(gridCells[index].color);
                rect(gridCells[index].x , gridCells[index].y, cellWidth, cellHeight)
            }
            else if(FILL_TYPE == JUMP_FILL)
            {
                strokeWeight(1);
                let closestSeedIndex = seedInfos[index];
                // if(index == 16)
                    // console.log("closestSeedIndex for 16 : ", closestSeedIndex);
                if(closestSeedIndex !== -1)
                    fill(gridCells[closestSeedIndex].seedColor);
                else
                    fill(gridCells[index].color);
                rect(gridCells[index].x , gridCells[index].y, cellWidth, cellHeight)

                if(gridCells[index].isSeed)
                {
                    strokeWeight(3);
                    circle(gridCells[index].x + cellWidth/2, gridCells[index].y + cellHeight/2, Math.max(cellWidth, cellHeight) + 2);
                }
            }
        }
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

function FloodFill()
{
    let frameDelayedFill = true;
    let delayStep = 3;

    if(lastAddedSeedIndex != 0 && lastAddedSeedIndex == seedIndicies.length)
    {
        fillCompleted = true;
        return;
    }
    if(frameDelayedFill && !fillCompleted)
    {
        if(frameCounter < delayStep)
        {
            frameCounter++;
        }
        else
        {
            frameCounter = 0;
            let lastIndexBck = seedIndicies.length;
            for(let i = lastAddedSeedIndex; i < lastIndexBck; i++)
            {
                const ind = seedIndicies[i];
                let currentRow = Math.trunc(ind/gridWidth);
                //right
                if(Math.trunc((ind + 1)/gridWidth) == currentRow && gridCells[ind + 1].isSeed == false)
                {
                    if(gridCells[ind + 1].color == gridCells[ind].color)
                    {
                        seedIndicies.push(ind + 1);
                        gridCells[ind + 1].seedColor = fillColor;
                        gridCells[ind + 1].isSeed = true;
                    }
                }

                //left
                if(ind - 1 >= 0 && Math.trunc((ind - 1)/gridWidth) == currentRow && gridCells[ind - 1].isSeed == false)
                {
                    if(gridCells[ind - 1].color == gridCells[ind].color)
                    {
                    seedIndicies.push(ind - 1);
                    gridCells[ind - 1].seedColor = fillColor;
                    gridCells[ind - 1].isSeed = true;
                    }
                }
                //bottom
                {
                    let bottomIndex = ind + gridWidth;
                    if(bottomIndex < gridWidth*gridHeight && gridCells[bottomIndex].isSeed == false)
                    {
                        if(gridCells[bottomIndex].color == gridCells[ind].color)
                        {    
                            seedIndicies.push(bottomIndex);
                            gridCells[bottomIndex].isSeed = true;
                            gridCells[bottomIndex].seedColor = fillColor;

                        }
                    }
                }

                //up
                {
                    let upIndex = ind - gridWidth;
                    if(upIndex > 0 && gridCells[upIndex].isSeed == false)
                    {
                        if(gridCells[upIndex].color == gridCells[ind].color)
                        {
                            seedIndicies.push(upIndex);
                            gridCells[upIndex].isSeed = true;
                            gridCells[upIndex].seedColor = fillColor;
                        }
                    }
                }
            }
            lastAddedSeedIndex = lastIndexBck;
        }
    }
}

function JumpFlood()
{
    let frameDelayedFill = true;
    let delayStep = 50;

    if(frameDelayedFill)
    {
        if(frameCounter < delayStep)
        {
            frameCounter++;
        }
        else
        {
            frameCounter = 0;
            // console.log("jumpFloodStepLength : ", jumpFloodStepLength);
            if(jumpFloodStepLength < 1)
            {
                fillCompleted = true;
                return;
            }
            for(let i = 0; i < gridWidth*gridHeight; i++)
            {
                // For every cell in grid get the closest seed details
                let currentRow = Math.trunc(i/gridWidth);
                let currentCol = i%gridHeight;
                let leastDistance = Infinity;
                let closestSeedIndex = -1;

                if(seedInfos[i] !== -1)
                {
                    closestSeedIndex = seedInfos[i];
                    if(closestSeedIndex != i)
                    {
                        let seedRow = Math.trunc(closestSeedIndex/gridWidth);
                        let seedCol = closestSeedIndex%gridHeight;
                        // leastDistance = Math.hypot(currentRow - seedRow, currentCol - seedCol);
                        leastDistance = (currentRow - seedRow) ** 2 + (currentCol - seedCol) ** 2;
                    }
                    else
                        continue;
                }

                // if(i == 16)
                    // console.log("16's : ", closestSeedIndex);
                // acquire the closest seed details from the neightbours
                // at step length
                for(let dx= -1; dx <= 1; dx++)
                {
                    for(let dy= -1; dy <= 1; dy++)
                    {
                        const neighX = currentRow + dx * jumpFloodStepLength;
                        const neighY = currentCol + dy * jumpFloodStepLength;
                        // if(i == 62)
                            // console.log("neighX : ", neighX, " neighY : ", neighY);
                        if(neighX < 0 || neighX >= gridWidth ||
                           neighY < 0 || neighY >= gridHeight)
                            continue;

                        const neighbourIndex = neighX * gridWidth + neighY;
                        const neighboursClosestSeedIndex = seedInfos[neighbourIndex];
                        // if(i==62)
                            // console.log("neighboursClosestSeedIndex : ", neighboursClosestSeedIndex, " neighbour index : ", neighbourIndex);
                        if(neighboursClosestSeedIndex !== -1)
                        {
                            let seedRow = Math.trunc(neighboursClosestSeedIndex/gridWidth);
                            let seedCol = neighboursClosestSeedIndex%gridHeight;
                            let distSqr = (currentRow - seedRow) ** 2 + (currentCol - seedCol) ** 2;
                            // let distSqr = Math.hypot(currentRow - seedRow, currentCol - seedCol);
                            if( distSqr < leastDistance)
                            {
                                leastDistance = distSqr;
                                closestSeedIndex = neighboursClosestSeedIndex;
                            }
                        }
                    }
                }
                // if( i == 62)
                    // console.log(i,"'s : ", closestSeedIndex);
                seedInfos[i] = closestSeedIndex;
            }

            // console.log(seedInfos[0]);
            // if(jumpFloodStepLength == 16)
            // {
            //     for(const ind of seedInfos)
            //     {
            //         console.log("closest seed : ", ind);
            //     }
            // }

            jumpFloodStepLength = Math.trunc(jumpFloodStepLength/2) ;
        }
    }
}

function showSeedColorGrid()
{
    for(let i =0; i<colorGridWidth; i++)
    {
        for(let j=0; j<colorGridHeight; j++)
        {
            fill(colorGrid[i][j]);
            rect(colorGridOrigin.x + i*cellWidth , colorGridOrigin.y + j*cellHeight, cellWidth, cellHeight);
        }
    }
}

let jumpFloodCounter = 0;
function draw()
{
    background(210);

    if(activateFloodFill)
        FloodFill();

    if(activateJumpFlood && !fillCompleted)
    {
        JumpFlood();
    }

    showSeedColorGrid();
    setupScene();
    displayFrameRate();
}
