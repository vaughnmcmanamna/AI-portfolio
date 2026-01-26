// Generate random terrain grid
function createRandomLandGrid(n) {
    const matrix = [];
    const seed = 30;
    let random = seed;
    
    for (let i = 0; i < n; i++) {
        const row = [];
        for (let j = 0; j < n; j++) {
            random = (random * 9301 + 49297) % 233280;
            row.push(Math.floor((random / 233280.0) * 3) + 1);
        }
        matrix.push(row);
    }
    return matrix;
}

const terrainGrid = createRandomLandGrid(10);
const simpleGrid = Array(10).fill(null).map(() => Array(10).fill(1));

let currentGrid = terrainGrid;
const gridSize = 10;
const start = [2, 2];
const goal = [7, 6];

// Canvas setup
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

function resizeCanvas() {
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// Search state
let searchState = {
    explored: [],
    frontier: [],
    current: null,
    path: [],
    pathCost: 0
};

function drawGrid() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const cellWidth = canvas.width / gridSize;
    const cellHeight = canvas.height / gridSize;
    
    // Draw terrain
    for (let y = 0; y < gridSize; y++) {
        for (let x = 0; x < gridSize; x++) {
            const terrain = currentGrid[y][x];
            let color = '#84cc16'; // Grass
            if (terrain === 2) color = '#f59e0b'; // Hills
            if (terrain === 3) color = '#78716c'; // Mountains
            
            // Check if explored or in frontier
            if (searchState.explored.some(p => p[0] === x && p[1] === y)) {
                color = '#60a5fa';
            }
            if (searchState.current && searchState.current[0] === x && searchState.current[1] === y) {
                color = '#fbbf24';
            }
            if (searchState.path.some(p => p[0] === x && p[1] === y)) {
                color = '#5a67d8';
            }
            
            // Override for start/goal
            if (x === start[0] && y === start[1]) color = '#10b981';
            if (x === goal[0] && y === goal[1]) color = '#ef4444';
            
            ctx.fillStyle = color;
            ctx.fillRect(x * cellWidth, y * cellHeight, cellWidth, cellHeight);
            
            // Grid lines
            ctx.strokeStyle = '#e5e7eb';
            ctx.lineWidth = 1;
            ctx.strokeRect(x * cellWidth, y * cellHeight, cellWidth, cellHeight);
            
            // Terrain cost label (only for terrain grid)
            if (document.getElementById('gridType').value === 'terrain') {
                ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
                ctx.font = 'bold 12px Arial';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(terrain, (x + 0.5) * cellWidth, (y + 0.5) * cellHeight);
            }
        }
    }
    
    // Draw path
    if (searchState.path.length > 1) {
        ctx.strokeStyle = '#5a67d8';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo((searchState.path[0][0] + 0.5) * cellWidth, 
                  (searchState.path[0][1] + 0.5) * cellHeight);
        for (let i = 1; i < searchState.path.length; i++) {
            ctx.lineTo((searchState.path[i][0] + 0.5) * cellWidth, 
                      (searchState.path[i][1] + 0.5) * cellHeight);
        }
        ctx.stroke();
    }
}

// BFS implementation
function* bfsGenerator(start, goal) {
    const queue = [{pos: start, path: [start], cost: 0}];
    const visited = new Set([start.toString()]);
    
    while (queue.length > 0) {
        yield {
            frontier: queue.map(n => n.pos),
            explored: Array.from(visited).map(s => s.split(',').map(Number)),
            current: queue[0].pos
        };
        
        const node = queue.shift();
        
        if (node.pos[0] === goal[0] && node.pos[1] === goal[1]) {
            return {
                path: node.path,
                cost: node.cost,
                success: true
            };
        }
        
        const neighbors = getNeighbors(node.pos);
        for (const neighbor of neighbors) {
            const key = neighbor.toString();
            if (!visited.has(key)) {
                visited.add(key);
                const [nx, ny] = neighbor;
                const edgeCost = currentGrid[ny][nx];
                queue.push({
                    pos: neighbor,
                    path: [...node.path, neighbor],
                    cost: node.cost + edgeCost
                });
            }
        }
    }
    
    return { success: false };
}

// UCS implementation
function* ucsGenerator(start, goal) {
    const pq = [{pos: start, path: [start], cost: 0}];
    const visited = new Map([[start.toString(), 0]]);
    
    while (pq.length > 0) {
        pq.sort((a, b) => a.cost - b.cost);
        
        yield {
            frontier: pq.map(n => n.pos),
            explored: Array.from(visited.keys()).map(s => s.split(',').map(Number)),
            current: pq[0].pos
        };
        
        const node = pq.shift();
        
        if (node.pos[0] === goal[0] && node.pos[1] === goal[1]) {
            return {
                path: node.path,
                cost: node.cost,
                success: true
            };
        }
        
        const neighbors = getNeighbors(node.pos);
        for (const neighbor of neighbors) {
            const [nx, ny] = neighbor;
            const edgeCost = currentGrid[ny][nx];
            const newCost = node.cost + edgeCost;
            const key = neighbor.toString();
            
            if (!visited.has(key) || newCost < visited.get(key)) {
                visited.set(key, newCost);
                pq.push({
                    pos: neighbor,
                    path: [...node.path, neighbor],
                    cost: newCost
                });
            }
        }
    }
    
    return { success: false };
}

// A* implementation
function* astarGenerator(start, goal, heuristic) {
    const pq = [{pos: start, path: [start], g: 0, f: heuristic(start, goal)}];
    const visited = new Map([[start.toString(), 0]]);
    
    while (pq.length > 0) {
        pq.sort((a, b) => a.f - b.f);
        
        yield {
            frontier: pq.map(n => n.pos),
            explored: Array.from(visited.keys()).map(s => s.split(',').map(Number)),
            current: pq[0].pos
        };
        
        const node = pq.shift();
        
        if (node.pos[0] === goal[0] && node.pos[1] === goal[1]) {
            return {
                path: node.path,
                cost: node.g,
                success: true
            };
        }
        
        const neighbors = getNeighbors(node.pos);
        for (const neighbor of neighbors) {
            const [nx, ny] = neighbor;
            const edgeCost = currentGrid[ny][nx];
            const newG = node.g + edgeCost;
            const key = neighbor.toString();
            
            if (!visited.has(key) || newG < visited.get(key)) {
                visited.set(key, newG);
                const h = heuristic(neighbor, goal);
                pq.push({
                    pos: neighbor,
                    path: [...node.path, neighbor],
                    g: newG,
                    f: newG + h
                });
            }
        }
    }
    
    return { success: false };
}

function getNeighbors(pos) {
    const [x, y] = pos;
    const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // Up, Right, Down, Left
    const neighbors = [];
    const borderHopping = document.getElementById('borderHopping').checked;
    
    for (const [dx, dy] of directions) {
        let nx, ny;
        
        if (borderHopping) {
            // Wrap-around using modulo
            nx = (x + dx + gridSize) % gridSize;
            ny = (y + dy + gridSize) % gridSize;
        } else {
            // No wrap-around, stay within bounds
            nx = x + dx;
            ny = y + dy;
            
            // Skip if out of bounds
            if (nx < 0 || nx >= gridSize || ny < 0 || ny >= gridSize) {
                continue;
            }
        }
        
        neighbors.push([nx, ny]);
    }
    
    return neighbors;
}

function manhattanDistance(pos1, pos2) {
    return Math.abs(pos2[0] - pos1[0]) + Math.abs(pos2[1] - pos1[1]);
}

function straightLineDistance(pos1, pos2) {
    const dx = pos2[0] - pos1[0];
    const dy = pos2[1] - pos1[1];
    return Math.sqrt(dx * dx + dy * dy);
}

let searchGenerator = null;
let animationInterval = null;

function getAnimationDelay() {
    const speed = parseInt(document.getElementById('speedControl').value);
    return 2200 - (speed * 200);
}

function runSearch() {
    resetVisualization();
    
    const algo = document.getElementById('algorithmSelect').value;
    const heuristic = document.getElementById('heuristicSelect').value;
    const heuristicFunc = heuristic === 'manhattan' ? manhattanDistance : straightLineDistance;
    
    if (algo === 'bfs') {
        searchGenerator = bfsGenerator(start, goal);
    } else if (algo === 'ucs') {
        searchGenerator = ucsGenerator(start, goal);
    } else {
        searchGenerator = astarGenerator(start, goal, heuristicFunc);
    }
    
    const speed = getAnimationDelay();
    
    animationInterval = setInterval(() => {
        const result = searchGenerator.next();
        
        if (result.done) {
            clearInterval(animationInterval);
            if (result.value.success) {
                searchState.path = result.value.path;
                searchState.pathCost = result.value.cost;
                document.getElementById('pathDisplay').textContent = 
                    result.value.path.map(p => `(${p[0]},${p[1]})`).join(' → ');
                document.getElementById('totalCost').textContent = result.value.cost;
                document.getElementById('pathLength').textContent = result.value.path.length;
                document.getElementById('statusDisplay').textContent = 
                    `✓ Solution found!`;
            } else {
                document.getElementById('statusDisplay').textContent = '✗ No solution found';
            }
        } else {
            searchState.explored = result.value.explored;
            searchState.frontier = result.value.frontier;
            searchState.current = result.value.current;
            document.getElementById('statusDisplay').textContent = 
                `Exploring: (${result.value.current[0]},${result.value.current[1]})`;
            document.getElementById('nodesExplored').textContent = searchState.explored.length;
            document.getElementById('frontierSize').textContent = searchState.frontier.length;
        }
        
        drawGrid();
    }, speed);
}

function stepSearch() {
    if (!searchGenerator) {
        const algo = document.getElementById('algorithmSelect').value;
        const heuristic = document.getElementById('heuristicSelect').value;
        const heuristicFunc = heuristic === 'manhattan' ? manhattanDistance : straightLineDistance;
        
        if (algo === 'bfs') {
            searchGenerator = bfsGenerator(start, goal);
        } else if (algo === 'ucs') {
            searchGenerator = ucsGenerator(start, goal);
        } else {
            searchGenerator = astarGenerator(start, goal, heuristicFunc);
        }
    }
    
    const result = searchGenerator.next();
    
    if (result.done) {
        if (result.value.success) {
            searchState.path = result.value.path;
            searchState.pathCost = result.value.cost;
            document.getElementById('pathDisplay').textContent = 
                result.value.path.map(p => `(${p[0]},${p[1]})`).join(' → ');
            document.getElementById('totalCost').textContent = result.value.cost;
            document.getElementById('pathLength').textContent = result.value.path.length;
            document.getElementById('statusDisplay').textContent = '✓ Solution found!';
        }
    } else {
        searchState.explored = result.value.explored;
        searchState.frontier = result.value.frontier;
        searchState.current = result.value.current;
        document.getElementById('statusDisplay').textContent = 
            `Exploring: (${result.value.current[0]},${result.value.current[1]})`;
        document.getElementById('nodesExplored').textContent = searchState.explored.length;
        document.getElementById('frontierSize').textContent = searchState.frontier.length;
    }
    
    drawGrid();
}

function resetVisualization() {
    if (animationInterval) {
        clearInterval(animationInterval);
    }
    searchGenerator = null;
    searchState = {
        explored: [],
        frontier: [],
        current: null,
        path: [],
        pathCost: 0
    };
    document.getElementById('pathDisplay').textContent = 'Run search to see the solution path...';
    document.getElementById('statusDisplay').textContent = 'Ready to start search';
    document.getElementById('totalCost').textContent = '-';
    document.getElementById('pathLength').textContent = '-';
    document.getElementById('nodesExplored').textContent = '0';
    document.getElementById('frontierSize').textContent = '0';
    drawGrid();
}

// Speed control
document.getElementById('speedControl').addEventListener('input', function(e) {
    document.getElementById('speedValue').textContent = e.target.value;
});

// Grid type change
document.getElementById('gridType').addEventListener('change', function(e) {
    currentGrid = e.target.value === 'terrain' ? terrainGrid : simpleGrid;
    resetVisualization();
});

// Border hopping change
document.getElementById('borderHopping').addEventListener('change', function(e) {
    resetVisualization();
});

// Algorithm info update
document.getElementById('algorithmSelect').addEventListener('change', function(e) {
    const algo = e.target.value;
    const info = {
        'astar': 'A* Search uses f(n) = g(n) + h(n) where g(n) is the path cost and h(n) is the heuristic estimate to the goal.',
        'bfs': 'Breadth-First Search explores nodes level by level, guaranteeing the shortest path in terms of number of steps.',
        'ucs': 'Uniform Cost Search always expands the node with lowest path cost, guaranteeing the optimal solution.'
    };
    document.getElementById('algoInfo').textContent = info[algo];
});

// Initialize
drawGrid();
