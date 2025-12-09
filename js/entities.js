// --- CONFIGURATION ---
const WEAPON_TYPES = {
    pistol: { name: 'Pistol', damage: 10, range: 250, cooldown: 600, speed: 10, spread: 0.1, count: 1, color: '#bdc3c7', size: 8 },
    rifle: { name: 'Rifle', damage: 8, range: 350, cooldown: 250, speed: 12, spread: 0.15, count: 1, color: '#7f8c8d', size: 12 },
    shotgun: { name: 'Shotgun', damage: 6, range: 180, cooldown: 1100, speed: 9, spread: 0.5, count: 5, color: '#e67e22', size: 10 },
    sniper: { name: 'Sniper', damage: 40, range: 500, cooldown: 1800, speed: 20, spread: 0.0, count: 1, color: '#8e44ad', size: 18 },
    machinegun: { name: 'Minigun', damage: 3, range: 250, cooldown: 80, speed: 11, spread: 0.3, count: 1, color: '#f1c40f', size: 10 },
    rocket: { name: 'RPG', damage: 25, range: 400, cooldown: 1500, speed: 6, spread: 0.1, count: 1, color: '#c0392b', size: 15, explosive: true, blastRadius: 80 }
};

// --- CLASSES ---

class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.radius = 20;
        this.color = '#f1c40f'; // Potato Color
        
        // Stats
        this.maxHp = 20;
        this.hp = 20;
        this.speed = 4;
        this.pickupRange = 80;
        this.damageMultiplier = 1.0; // Global multiplier
        
        // Inventory
        this.weapons = [];
        
        // Start with a pistol
        this.addWeapon('pistol');
    }

    addWeapon(type) {
        // Calculate offset based on how many weapons we have to space them evenly
        this.weapons.push(new Weapon(type, this));
        this.recalculateWeaponPositions();
    }

    recalculateWeaponPositions() {
        const total = this.weapons.length;
        this.weapons.forEach((w, i) => {
            w.orbitOffset = (i / total) * Math.PI * 2;
        });
    }

    update(keys, canvasWidth, canvasHeight) {
        // Movement
        if (keys.w && this.y > this.radius) this.y -= this.speed;
        if (keys.s && this.y < canvasHeight - this.radius) this.y += this.speed;
        if (keys.a && this.x > this.radius) this.x -= this.speed;
        if (keys.d && this.x < canvasWidth - this.radius) this.x += this.speed;

        // Update Weapons
        this.weapons.forEach(w => w.update());
    }

    draw(ctx) {
        // Body
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#d4ac0d';
        ctx.stroke();

        // Eyes
        ctx.fillStyle = 'black';
        ctx.beginPath(); ctx.arc(this.x - 7, this.y - 5, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(this.x + 7, this.y - 5, 3, 0, Math.PI * 2); ctx.fill();

        // Draw Weapons
        this.weapons.forEach(w => w.draw(ctx));
    }
}

class Weapon {
    constructor(type, owner) {
        this.owner = owner;
        this.type = type;
        this.stats = WEAPON_TYPES[type];
        this.lastShotTime = 0;
        this.orbitOffset = 0; // Position in the circle around player
        
        // Visuals
        this.currAngle = 0;
        this.orbitDist = 35;
    }

    update() {
        const now = Date.now();
        
        // 1. Find Target
        const target = this.findNearestEnemy();

        // 2. Rotate Weapon
        if (target) {
            this.currAngle = Math.atan2(target.y - this.owner.y, target.x - this.owner.x);
        } else {
            // Idle spin
            this.currAngle = (now / 1000) + this.orbitOffset;
        }

        // 3. Shoot
        if (target && now - this.lastShotTime > this.stats.cooldown) {
            this.shoot(target);
            this.lastShotTime = now;
        }
    }

    findNearestEnemy() {
        let nearest = null;
        let minDist = Infinity;
        Game.enemies.forEach(enemy => {
            const dist = Math.hypot(enemy.x - this.owner.x, enemy.y - this.owner.y);
            if (dist < this.stats.range && dist < minDist) {
                minDist = dist;
                nearest = enemy;
            }
        });
        return nearest;
    }

    shoot(target) {
        const baseAngle = Math.atan2(target.y - this.owner.y, target.x - this.owner.x);
        
        // Fire multiple projectiles if shotgun
        for(let i = 0; i < this.stats.count; i++) {
            // Calculate spread
            const spread = (Math.random() - 0.5) * this.stats.spread;
            const finalAngle = baseAngle + spread;
            
            // Calculate spawn position (tip of the gun)
            const spawnX = this.owner.x + Math.cos(this.currAngle) * this.orbitDist;
            const spawnY = this.owner.y + Math.sin(this.currAngle) * this.orbitDist;

            Game.bullets.push(new Bullet(
                spawnX, spawnY, finalAngle, this.stats, this.owner.damageMultiplier
            ));
        }
    }

    draw(ctx) {
        const x = this.owner.x + Math.cos(this.currAngle) * this.orbitDist;
        const y = this.owner.y + Math.sin(this.currAngle) * this.orbitDist;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(this.currAngle);
        
        // Draw Gun Shape
        ctx.fillStyle = this.stats.color;
        ctx.fillRect(0, -this.stats.size/4, this.stats.size * 2, this.stats.size/2);
        
        ctx.restore();
    }
}

class Bullet {
    constructor(x, y, angle, stats, dmgMult) {
        this.x = x;
        this.y = y;
        this.vx = Math.cos(angle) * stats.speed;
        this.vy = Math.sin(angle) * stats.speed;
        this.radius = stats.explosive ? 6 : 4;
        this.color = stats.color;
        
        // Combat Stats
        this.damage = stats.damage * dmgMult;
        this.life = 60; // Frames
        this.explosive = stats.explosive || false;
        this.blastRadius = stats.blastRadius || 0;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.life--;
        return this.life <= 0;
    }

    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
    }
}

class Explosion {
    constructor(x, y, radius, damage) {
        this.x = x;
        this.y = y;
        this.maxRadius = radius;
        this.currentRadius = 5;
        this.damage = damage;
        this.life = 15; // Frames
        this.maxLife = 15;
    }

    update() {
        this.life--;
        // Expand
        this.currentRadius += (this.maxRadius - this.currentRadius) * 0.2;
        return this.life <= 0;
    }

    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.currentRadius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(231, 76, 60, ${this.life / this.maxLife})`;
        ctx.fill();
    }
}

class Enemy {
    constructor() {
        const edge = Math.floor(Math.random() * 4); 
        if(edge === 0) { this.x = Math.random() * Game.width; this.y = -30; } 
        if(edge === 1) { this.x = Game.width + 30; this.y = Math.random() * Game.height; }
        if(edge === 2) { this.x = Math.random() * Game.width; this.y = Game.height + 30; } 
        if(edge === 3) { this.x = -30; this.y = Math.random() * Game.height; }

        this.radius = 12;
        this.speed = 1.5 + (Game.wave * 0.1);
        this.hp = 10 + (Game.wave * 5);
        this.damage = 5;
        this.maxHp = this.hp;
    }

    update() {
        const p = Game.player;
        const angle = Math.atan2(p.y - this.y, p.x - this.x);
        this.x += Math.cos(angle) * this.speed;
        this.y += Math.sin(angle) * this.speed;

        const dist = Math.hypot(p.x - this.x, p.y - this.y);
        if (dist < p.radius + this.radius) {
            p.hp -= this.damage;
            Game.updateUI();
            if (p.hp <= 0) Game.gameOver();
            return true; 
        }
        return false;
    }

    draw(ctx) {
        ctx.beginPath();
        ctx.rect(this.x - this.radius, this.y - this.radius, this.radius*2, this.radius*2);
        ctx.fillStyle = '#e74c3c';
        ctx.fill();
        // HP Bar
        ctx.fillStyle = 'black';
        ctx.fillRect(this.x - 10, this.y - 20, 20, 4);
        ctx.fillStyle = '#2ecc71';
        ctx.fillRect(this.x - 10, this.y - 20, 20 * (this.hp/this.maxHp), 4);
    }
}

class Material {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.value = 1;
        this.radius = 6;
        this.magnetized = false;
    }
    update() {
        const p = Game.player;
        const dist = Math.hypot(p.x - this.x, p.y - this.y);
        if (dist < p.pickupRange) this.magnetized = true;
        if (this.magnetized) {
            const angle = Math.atan2(p.y - this.y, p.x - this.x);
            this.x += Math.cos(angle) * 9;
            this.y += Math.sin(angle) * 9;
            if (dist < p.radius) {
                Game.score += this.value;
                Game.updateUI();
                return true; 
            }
        }
        return false;
    }
    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#2ecc71';
        ctx.fill();
    }
}