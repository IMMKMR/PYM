const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreDisplay = document.getElementById('scoreDisplay');
const gameOverScreen = document.getElementById('gameOverScreen');
const finalScoreEl = document.getElementById('finalScore');
const nameInputContainer = document.getElementById('nameInputContainer');
const playerNameInput = document.getElementById('playerName');
const saveBtn = document.getElementById('saveBtn');
const cardContainer = document.getElementById('cardContainer');
const screenshotImage = document.getElementById('screenshotImage');
const downloadBtn = document.getElementById('downloadBtn');
const restartBtn = document.getElementById('restartBtn');

let width, height;
let gameLoopId;
let score = 0;
let gameOver = false;
let startTime = 0;

// Game entities
let shield;
let balloon;
let obstacles = [];
let particles = [];

// Input
let targetPointer = { x: 0, y: 0 };
let currentPointer = { x: 0, y: 0 };

function resize() {
    width = canvas.parentElement.clientWidth;
    height = canvas.parentElement.clientHeight;
    canvas.width = width;
    canvas.height = height;
    
    // Reset positions based on new size if not playing
    if (shield && targetPointer.x === 0) {
        targetPointer = { x: width / 2, y: height / 2 };
        currentPointer = { x: width / 2, y: height / 2 };
        shield.pos.x = width / 2;
        shield.pos.y = height / 2;
    }
}

window.addEventListener('resize', resize);

class Balloon {
    constructor() {
        this.r = 45; // Increased size to make it more challenging
        // Positioned in the lower center
        this.pos = { x: width / 2, y: height * 0.8 };
        this.baseY = height * 0.8;
        this.time = 0;
    }

    update(dt) {
        this.time += dt;
        // Gentle bobble effect
        this.pos.y = this.baseY + Math.sin(this.time * 0.003) * 5;
    }

    draw(ctx) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(this.pos.x, this.pos.y, this.r, 0, Math.PI * 2);
        const gradient = ctx.createRadialGradient(this.pos.x, this.pos.y - 10, 5, this.pos.x, this.pos.y, this.r);
        gradient.addColorStop(0, '#5bccf5');
        gradient.addColorStop(1, '#29AEE1');
        ctx.fillStyle = gradient;
        ctx.fill();
        ctx.shadowColor = '#29AEE1';
        ctx.shadowBlur = 15;
        ctx.fill();
        ctx.closePath();
        
        ctx.fillStyle = 'white';
        ctx.font = 'bold 16px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Your', this.pos.x, this.pos.y - 8);
        ctx.fillText('Mind', this.pos.x, this.pos.y + 10);
        ctx.restore();
    }
}

class Shield {
    constructor() {
        this.r = 30;
        this.pos = { x: currentPointer.x, y: currentPointer.y };
        this.vel = { x: 0, y: 0 };
    }

    update() {
        // Smooth follow
        const dx = currentPointer.x - this.pos.x;
        const dy = currentPointer.y - this.pos.y;
        this.vel.x = dx * 0.3;
        this.vel.y = dy * 0.3;
        this.pos.x += this.vel.x;
        this.pos.y += this.vel.y;
    }

    draw(ctx) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(this.pos.x, this.pos.y, this.r, 0, Math.PI * 2);
        ctx.fillStyle = '#00509A';
        ctx.fill();
        ctx.shadowColor = '#00509A';
        ctx.shadowBlur = 20;
        ctx.fill();
        
        // Inner circle
        ctx.beginPath();
        ctx.arc(this.pos.x, this.pos.y, this.r - 8, 0, Math.PI * 2);
        ctx.fillStyle = '#003d7a';
        ctx.fill();
        ctx.restore();
    }
}

const mentalIssues = ['Stress', 'Anxiety', 'Depression', 'Burnout', 'Doubt'];

class Obstacle {
    constructor(baseSpeedMultiplier) {
        this.w = 60 + Math.random() * 30;
        this.h = this.w; // squares
        this.pos = { 
            x: Math.random() * (width - this.w), 
            y: -100 - Math.random() * 200 
        };
        this.vel = { 
            x: (Math.random() - 0.5) * 2, 
            y: (2 + Math.random() * 3) + baseSpeedMultiplier 
        };
        this.color = '#C8102E'; // Red from image
        this.rot = Math.random() * Math.PI * 2;
        this.rotSpeed = (Math.random() - 0.5) * 0.05;
        this.mass = this.w * this.h;
        this.shapeType = Math.floor(Math.random() * 3); // 0=square, 1=triangle, 2=diamond
        this.label = mentalIssues[Math.floor(Math.random() * mentalIssues.length)];
    }

    update() {
        this.vel.y += 0.05; // Gravity
        
        // Friction when pushed horizontally
        this.vel.x *= 0.98;
        
        // Only apply vertical friction if pushed upwards (negative y velocity)
        if (this.vel.y < 0) {
            this.vel.y *= 0.99;
        }

        this.pos.x += this.vel.x;
        this.pos.y += this.vel.y;
        this.rot += this.rotSpeed;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.pos.x + this.w/2, this.pos.y + this.h/2);
        ctx.rotate(this.rot);
        ctx.fillStyle = this.color;
        
        ctx.beginPath();
        if (this.shapeType === 0) {
            ctx.rect(-this.w/2, -this.h/2, this.w, this.h);
        } else if (this.shapeType === 1) {
            // Triangle
            ctx.moveTo(0, -this.h/2);
            ctx.lineTo(this.w/2, this.h/2);
            ctx.lineTo(-this.w/2, this.h/2);
        } else {
            // Diamond
            ctx.moveTo(0, -this.h/2);
            ctx.lineTo(this.w/2, 0);
            ctx.lineTo(0, this.h/2);
            ctx.lineTo(-this.w/2, 0);
        }
        ctx.closePath();
        ctx.fill();
        
        // Edge highlight
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        ctx.rotate(-this.rot);
        ctx.fillStyle = 'white';
        ctx.font = 'bold 12px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.label, 0, 0);
        
        ctx.restore();
    }
}

class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.vel = {
            x: (Math.random() - 0.5) * 8,
            y: (Math.random() - 0.5) * 8
        };
        this.life = 1.0;
        this.color = color;
        this.size = Math.random() * 6 + 2;
    }
    update() {
        this.x += this.vel.x;
        this.y += this.vel.y;
        this.life -= 0.03;
    }
    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.life);
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// Utility: Clamp
function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
}

// Spawner variables
let spawnTimer = 0;
let spawnInterval = 1500;

function spawnObstacle() {
    let speedMult = score / 200; // Increase difficulty faster
    let count = 1 + Math.floor(score / 200); // 1 extra block every 200 points
    for (let i = 0; i < count; i++) {
        obstacles.push(new Obstacle(speedMult));
    }
}

function handleCollisions() {
    for (let i = obstacles.length - 1; i >= 0; i--) {
        let obs = obstacles[i];
        
        // Shield vs Obstacle (Circle vs AABB)
        let cx = clamp(shield.pos.x, obs.pos.x, obs.pos.x + obs.w);
        let cy = clamp(shield.pos.y, obs.pos.y, obs.pos.y + obs.h);
        
        let dx = shield.pos.x - cx;
        let dy = shield.pos.y - cy;
        let distTarget = Math.hypot(dx, dy);

        // Allow some inner padding for a better feel
        if (distTarget < shield.r + 2) {
            // Collision normal
            let nx = dx / (distTarget || 1);
            let ny = dy / (distTarget || 1);

            // Push obstacle away with shield velocity and base repulsion
            let repulsion = 5 + Math.hypot(shield.vel.x, shield.vel.y) * 0.8;
            obs.vel.x = -nx * repulsion;
            obs.vel.y = -ny * repulsion;
            
            // Adjust position so it doesn't get stuck inside shield
            obs.pos.x += -nx * (shield.r - distTarget);
            obs.pos.y += -ny * (shield.r - distTarget);

            // Generate particles
            if (Math.random() > 0.5) {
                particles.push(new Particle(cx, cy, 'white'));
            }
        }

        // Obstacle vs Balloon (Circle vs AABB)
        let bcx = clamp(balloon.pos.x, obs.pos.x, obs.pos.x + obs.w);
        let bcy = clamp(balloon.pos.y, obs.pos.y, obs.pos.y + obs.h);
        let bdx = balloon.pos.x - bcx;
        let bdy = balloon.pos.y - bcy;
        let bDist = Math.hypot(bdx, bdy);

        if (bDist < balloon.r) {
            triggerGameOver();
        }

        // Generate debris if out of bounds (bottom)
        if (obs.pos.y > height + 100) {
            obstacles.splice(i, 1);
        }
    }
}

let lastTime = 0;
function gameLoop(timestamp) {
    if (gameOver) return;
    
    let dt = timestamp - lastTime;
    lastTime = timestamp;

    score = Math.floor((timestamp - startTime) / 100);
    scoreDisplay.innerText = score;

    // Update Difficulty Spawning
    spawnTimer += dt;
    spawnInterval = Math.max(150, 1500 - score * 3.5);
    if (spawnTimer > spawnInterval) {
        spawnObstacle();
        spawnTimer = 0;
    }

    // Update entities
    shield.update();
    balloon.update(dt);
    obstacles.forEach(o => o.update());
    
    // Update Particles
    for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].update();
        if (particles[i].life <= 0) {
            particles.splice(i, 1);
        }
    }

    handleCollisions();

    // Draw
    ctx.clearRect(0, 0, width, height);
    
    // Draw background motion subtle lines to simulate upward movement
    ctx.strokeStyle = 'rgba(0, 80, 154, 0.1)';
    ctx.lineWidth = 1;
    for(let i=0; i<5; i++) {
        let offsetY = (timestamp * 0.1 + i * 200) % height;
        ctx.beginPath();
        ctx.moveTo(0, offsetY);
        ctx.lineTo(width, offsetY);
        ctx.stroke();
    }

    balloon.draw(ctx);
    obstacles.forEach(o => o.draw(ctx));
    particles.forEach(p => p.draw(ctx));
    shield.draw(ctx); // Shield on top

    gameLoopId = requestAnimationFrame(gameLoop);
}

function pointerMove(e) {
    if (e.target.tagName === 'INPUT') return;
    
    // Only prevent default if we're not interacting with UI elements
    if (gameOver && e.target !== canvas) return;

    e.preventDefault();
    if(e.touches) {
        currentPointer.x = e.touches[0].clientX;
        currentPointer.y = e.touches[0].clientY;
    } else {
        currentPointer.x = e.clientX;
        currentPointer.y = e.clientY;
    }
    
    // Adjust for canvas offset
    const rect = canvas.getBoundingClientRect();
    currentPointer.x -= rect.left;
    currentPointer.y -= rect.top;
}

// Event Listeners
window.addEventListener('mousemove', pointerMove, { passive: false });
window.addEventListener('touchmove', pointerMove, { passive: false });
window.addEventListener('touchstart', pointerMove, { passive: false });

function triggerGameOver() {
    gameOver = true;
    cancelAnimationFrame(gameLoopId);
    
    // Create explosion at balloon
    for(let i=0; i<30; i++) {
        particles.push(new Particle(balloon.pos.x, balloon.pos.y, '#29AEE1'));
    }
    
    // Last render to show explosion
    ctx.clearRect(0, 0, width, height);
    obstacles.forEach(o => o.draw(ctx));
    particles.forEach(p => { p.update(); p.draw(ctx); });
    
    finalScoreEl.innerText = score;
    scoreDisplay.style.opacity = '0';
    
    setTimeout(() => {
        gameOverScreen.classList.remove('hidden');
        nameInputContainer.classList.remove('hidden');
        cardContainer.classList.add('hidden');
    }, 500);
}

function initGame() {
    resize();
    balloon = new Balloon();
    shield = new Shield();
    obstacles = [];
    particles = [];
    gameOver = false;
    score = 0;
    
    targetPointer = { x: width / 2, y: height / 2 };
    currentPointer = { x: width / 2, y: height / 2 };
    
    scoreDisplay.style.opacity = '1';
    gameOverScreen.classList.add('hidden');
    
    startTime = performance.now();
    lastTime = startTime;
    spawnTimer = 0;
    
    gameLoopId = requestAnimationFrame(gameLoop);
}

// Screenshot generation
saveBtn.addEventListener('click', () => {
    let name = playerNameInput.value.trim() || 'Anonymous';
    
    // Create offscreen canvas for screenshot
    let snapCanvas = document.createElement('canvas');
    snapCanvas.width = 400;
    snapCanvas.height = 500;
    let sCtx = snapCanvas.getContext('2d');
    
    // Draw background
    let grad = sCtx.createLinearGradient(0, 0, 0, 500);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, '#e2e8f0');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 400, 500);
    
    // Draw some aesthetics
    sCtx.fillStyle = '#C8102E';
    sCtx.font = 'bold 30px "Outfit", sans-serif';
    sCtx.textAlign = 'center';
    sCtx.fillText('Protect your mind', 200, 80);
    
    sCtx.fillStyle = '#000000ff';
    sCtx.font = 'bold 80px "Outfit", sans-serif';
    sCtx.fillText(score.toString(), 200, 220);
    
    sCtx.fillStyle = '#9ca3af';
    sCtx.font = '24px "Outfit", sans-serif';
    sCtx.fillText('Survivor: ' + name, 200, 320);
    
    // Convert to Image
    const dataURL = snapCanvas.toDataURL('image/png');
    screenshotImage.src = dataURL;
    downloadBtn.href = dataURL;
    
    // Toggle UI
    nameInputContainer.classList.add('hidden');
    cardContainer.classList.remove('hidden');
});

restartBtn.addEventListener('click', initGame);

// Wait for fonts to load then init
document.fonts.ready.then(() => {
    initGame();
});
