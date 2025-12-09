/**
 * Game State Management
 */
const Game = {
    state: 'playing',
    width: 800,
    height: 600,
    score: 0,
    wave: 1,
    waveTime: 20,
    timerInterval: null,
    
    // Global Lists
    enemies: [],
    bullets: [],
    materials: [],
    explosions: [], // NEW: Track explosions
    player: null,

    // Methods
    updateUI: function() {
        document.getElementById('material-count').innerText = this.score;
        document.getElementById('wave-count').innerText = this.wave;
        const hpPercent = (this.player.hp / this.player.maxHp) * 100;
        document.getElementById('hp-bar').style.width = hpPercent + "%";
    },

    startWaveTimer: function() {
        this.waveTime = 20;
        this.updateUI();
        if (this.timerInterval) clearInterval(this.timerInterval);

        this.timerInterval = setInterval(() => {
            if (this.state !== 'playing') return;
            this.waveTime--;
            document.getElementById('timer-display').innerText = this.waveTime;
            
            if (this.waveTime <= 0) {
                this.endWave();
            }
        }, 1000);
    },

    endWave: function() {
        this.state = 'shop';
        clearInterval(this.timerInterval);
        
        this.enemies.forEach(e => {
            this.materials.push(new Material(e.x, e.y));
        });
        this.enemies = [];
        this.bullets = [];
        this.explosions = []; // Clear explosions

        this.generateShop();
        document.getElementById('shop-menu').style.display = 'block';
    },

    nextWave: function() {
        this.wave++;
        document.getElementById('shop-menu').style.display = 'none';
        this.state = 'playing';
        this.startWaveTimer();
    },

    gameOver: function() {
        this.state = 'gameover';
        clearInterval(this.timerInterval);
        document.getElementById('final-wave').innerText = this.wave;
        document.getElementById('game-over').style.display = 'block';
    },

    generateShop: function() {
        const container = document.getElementById('upgrade-container');
        container.innerHTML = '';
    
        // Added Weapon Purchases to the pool
        const options = [
            { name: "Slightly Buffer", desc: "+10 Max HP", cost: 10, type: 'stat', apply: () => { Game.player.maxHp += 10; Game.player.hp += 10; } },
            { name: "Gym Rat", desc: "+Global Dmg", cost: 15, type: 'stat', apply: () => { Game.player.damageMultiplier += 0.2; } },
            { name: "Buy Shotgun", desc: "Add Weapon", cost: 30, type: 'wep', apply: () => { Game.player.addWeapon('shotgun'); } },
            { name: "Buy Sniper", desc: "Add Weapon", cost: 30, type: 'wep', apply: () => { Game.player.addWeapon('sniper'); } },
            { name: "Buy Rocket", desc: "Add Weapon", cost: 50, type: 'wep', apply: () => { Game.player.addWeapon('rocket'); } }
        ];
    
        for(let i=0; i<3; i++) {
            const opt = options[Math.floor(Math.random() * options.length)];
            const div = document.createElement('div');
            div.className = 'upgrade-card';
            div.innerHTML = `<h3>${opt.name}</h3><p>${opt.desc}</p><p style="color:#f1c40f">Cost: ${opt.cost}</p>`;
            
            div.onclick = () => {
                if (Game.score >= opt.cost) {
                    Game.score -= opt.cost;
                    opt.apply();
                    Game.updateUI();
                    div.style.background = '#2ecc71';
                    div.style.pointerEvents = 'none';
                    div.innerHTML = `<h3>BOUGHT</h3>`;
                } else {
                    div.style.borderColor = 'red';
                    setTimeout(() => div.style.borderColor = '#666', 200);
                }
            };
            container.appendChild(div);
        }
    }
};