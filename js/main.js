const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
let frame = 0;

// Input Handling
const keys = { w: false, a: false, s: false, d: false };
window.addEventListener('keydown', e => { if(keys.hasOwnProperty(e.key)) keys[e.key] = true; });
window.addEventListener('keyup', e => { if(keys.hasOwnProperty(e.key)) keys[e.key] = false; });

function init() {
    Game.player = new Player(canvas.width / 2, canvas.height / 2);
    
    // STARTING LOADOUT: 
    // Give player a Machine Gun and a Rocket Launcher to demonstrate the system immediately
    Game.player.addWeapon('machinegun');
    Game.player.addWeapon('rocket');

    Game.startWaveTimer();
    gameLoop();
}

function spawnEnemy() {
    if (frame % (Math.max(20, 60 - (Game.wave * 5))) === 0) {
        Game.enemies.push(new Enemy());
    }
}

function gameLoop() {
    if (Game.state === 'playing') {
        frame++;
        
        ctx.fillStyle = '#3a3a3a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Grid
        ctx.strokeStyle = '#444';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for(let i=0; i<canvas.width; i+=50) { ctx.moveTo(i,0); ctx.lineTo(i,canvas.height); }
        for(let i=0; i<canvas.height; i+=50) { ctx.moveTo(0,i); ctx.lineTo(canvas.width,i); }
        ctx.stroke();

        Game.player.update(keys, canvas.width, canvas.height);
        spawnEnemy();

        // --- UPDATE BULLETS ---
        for (let i = Game.bullets.length - 1; i >= 0; i--) {
            let b = Game.bullets[i];
            let remove = b.update();
            let hitEnemy = false;
            
            if (!remove) {
                for (let j = Game.enemies.length - 1; j >= 0; j--) {
                    let e = Game.enemies[j];
                    let dist = Math.hypot(b.x - e.x, b.y - e.y);
                    
                    if (dist < e.radius + b.radius) {
                        // HIT!
                        if (b.explosive) {
                            // Spawn Explosion
                            Game.explosions.push(new Explosion(b.x, b.y, b.blastRadius, b.damage));
                        } else {
                            // Direct Damage
                            e.hp -= b.damage;
                            e.x += b.vx * 2; // Knockback
                            e.y += b.vy * 2;
                        }
                        
                        remove = true;
                        hitEnemy = true;
                        break;
                    }
                }
            }

            if (remove || b.x < 0 || b.x > canvas.width || b.y < 0 || b.y > canvas.height) {
                Game.bullets.splice(i, 1);
            } else {
                b.draw(ctx);
            }
        }

        // --- UPDATE EXPLOSIONS ---
        for (let i = Game.explosions.length - 1; i >= 0; i--) {
            let ex = Game.explosions[i];
            let remove = ex.update();

            // AoE Damage Logic (Deal damage only on first frame of explosion or every frame? 
            // Let's do first frame only for simplicity, or check cooldown. 
            // For this prototype, we deal damage every frame it overlaps, effectively melting enemies)
            Game.enemies.forEach(e => {
                let dist = Math.hypot(e.x - ex.x, e.y - ex.y);
                if (dist < ex.currentRadius + e.radius) {
                    e.hp -= (ex.damage / 5); // Tick damage over the explosion duration
                }
            });

            if (remove) {
                Game.explosions.splice(i, 1);
            } else {
                ex.draw(ctx);
            }
        }

        // --- UPDATE ENEMIES ---
        for (let i = Game.enemies.length - 1; i >= 0; i--) {
            let e = Game.enemies[i];
            let suicideHit = e.update();
            
            if (e.hp <= 0 || suicideHit) {
                if(e.hp <= 0) Game.materials.push(new Material(e.x, e.y));
                Game.enemies.splice(i, 1);
            } else {
                e.draw(ctx);
            }
        }

        // --- UPDATE MATERIALS ---
        for (let i = Game.materials.length - 1; i >= 0; i--) {
            if (Game.materials[i].update()) {
                Game.materials.splice(i, 1);
            } else {
                Game.materials[i].draw(ctx);
            }
        }

        Game.player.draw(ctx);
    }
    
    requestAnimationFrame(gameLoop);
}

init();