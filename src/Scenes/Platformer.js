class Platformer extends Phaser.Scene {
    constructor() {
        super("platformerScene");
    }

    init() {
        // "Snappy" physics parameters 
        this.ACCELERATION = 800; 
        this.MAX_SPEED = 300;  
        this.DRAG = 2000;        
        this.JUMP_VELOCITY = -400; 
        this.physics.world.gravity.y = 1500;
        this.SCALE = 2.0;
        this.PARTICLE_VELOCITY = 50;
        
        // Game State Variables
        this.score = 0;
        this.health = 2; // Player health mechanic 
        this.maxJumps = 2; // Double jump enabled 
        this.jumpsLeft = this.maxJumps;
        this.gameOver = false;
    }

    create() {
        // --- TILEMAP SETUP ---
        this.map = this.add.tilemap("sugarShock-level-1", 18, 18, 100, 25);
        this.tileset = this.map.addTilesetImage("kenny_tilemap_packed", "tilemap_tiles");
        this.cameras.main.setBackgroundColor('#87CEEB');
        this.groundLayer = this.map.createLayer("Ground-n-Platforms", this.tileset, 0, 0);
        this.hazardLayer = this.map.createLayer("Hazards", this.tileset, 0, 0);

        this.groundLayer.setCollisionByProperty({ collides: true });
        this.hazardLayer.setCollisionByProperty({ collides: true });

        // --- COLLECTIBLES (Donuts, Burgers, Sushi)  ---
        this.food = this.map.createFromObjects("Objects", [
            { name: "donut", key: "tilemap_sheet", frame: 14 },
            { name: "burger", key: "tilemap_sheet", frame: 92 },
            { name: "sushi", key: "tilemap_sheet", frame: 87 } // Rarest item 
        ]);
        this.physics.world.enable(this.food, Phaser.Physics.Arcade.STATIC_BODY);
        this.foodGroup = this.add.group(this.food);

        // --- END CONDITION (Pink Cake)  ---
        this.cake = this.map.createFromObjects("Objects", {
            name: "checkpoint", key: "tilemap_sheet", frame: 4
        });
        this.physics.world.enable(this.cake, Phaser.Physics.Arcade.STATIC_BODY);
        this.cakeGroup = this.add.group(this.cake);

        // --- PLAYER SETUP ---
        my.sprite.player = this.physics.add.sprite(50, 200, "platformer_characters", "tile_0000.png");
        my.sprite.player.setCollideWorldBounds(true);
        my.sprite.player.setMaxVelocity(this.MAX_SPEED, 1000);

        // --- ENEMIES ---
        this.enemyGroup = this.add.group();

        let enemy1 = this.physics.add.sprite(575, 200, "platformer_characters", "tile_0012.png");
        this.enemyGroup.add(enemy1);
        let enemy2 = this.physics.add.sprite(1425, 200, "platformer_characters", "tile_0012.png");
        this.enemyGroup.add(enemy2);

        // Make the enemy collide with the ground so it doesn't fall through the world
        this.physics.add.collider(this.enemyGroup, this.groundLayer);
        // Make the entire group hurt the player
        this.physics.add.overlap(my.sprite.player, this.enemyGroup, this.takeDamage, null, this);

        // Set up the patrolling movement (Tween)
        this.tweens.add({
            targets: enemy1,
            x: enemy1.x + 275,         // Moves 100 pixels to the right
            duration: 2500,           // Takes 2 seconds to get there
            ease: 'Linear',
            yoyo: true,               // Automatically goes back to the start
            repeat: -1,               // Loops forever
            onYoyo: () => { enemy1.setFlipX(true); },  // Flip sprite when moving left
            onRepeat: () => { enemy1.setFlipX(false); } // Flip sprite when moving right
        });

        this.tweens.add({
            targets: enemy2,
            x: enemy2.x - 150, 
            duration: 2500,    
            ease: 'Linear',
            yoyo: true,
            repeat: -1,
            onYoyo: () => { enemy2.setFlipX(false); }, 
            onRepeat: () => { enemy2.setFlipX(true); } 
        });

        // --- COLLISIONS ---
        this.physics.add.collider(my.sprite.player, this.groundLayer);
        
        // Hazard collision (Spikes = Insta-kill) 
        this.physics.add.collider(my.sprite.player, this.hazardLayer, this.hitSpike, null, this);

        // Enemy collision (Hurts the player & Knocks back)
        this.physics.add.overlap(my.sprite.player, this.enemyGroup, this.hitEnemy, null, this);

        // Collectibles overlap
        this.physics.add.overlap(my.sprite.player, this.foodGroup, this.collectFood, null, this);
        
        // End level overlap
        this.physics.add.overlap(my.sprite.player, this.cakeGroup, this.winGame, null, this);

        // --- INPUTS ---
        cursors = this.input.keyboard.createCursorKeys();
        this.rKey = this.input.keyboard.addKey('R');

        // --- VFX (PARTICLES) ---
        // Horizontal Movement Juice
        my.vfx.walking = this.add.particles(0, 0, "kenny-particles", {
            frame: ['smoke_03.png'],
            scale: {start: 0.02, end: 0.05},
            maxAliveParticles: 5,
            lifespan: 200,
            alpha: {start: 1, end: 0}, 
        });
        my.vfx.walking.stop();

        // Vertical Jump Juice
        my.vfx.jumping = this.add.particles(0, 0, "kenny-particles", {
            frame: ['star_07.png'], // Different texture for jump
            scale: {start: 0.05, end: 0},
            maxAliveParticles: 10,
            lifespan: 300,
            speed: {min: -50, max: 50},
            gravityY: 100
        });
        my.vfx.jumping.stop();

        // Collectible Burst Juice
        my.vfx.collect = this.add.particles(0, 0, "kenny-particles", {
            frame: ['star_04.png', 'circle_05.png'], // Mix of stars and circles
            scale: { start: 0.05, end: 0 },
            speed: { min: 50, max: 200 },       // Explode outward fast
            lifespan: 400,                      // Fade out quickly
            gravityY: 300,                      // Arc downwards
            emitting: false                   
        });

        // --- CAMERA ---
        this.cameras.main.setBounds(0, 0, this.map.widthInPixels, this.map.heightInPixels);
        this.cameras.main.startFollow(my.sprite.player, true, 0.25, 0.25);
        this.cameras.main.setDeadzone(50, 50);
        this.cameras.main.setZoom(this.SCALE);
        // Keep avatar slightly to the left
        this.cameras.main.setFollowOffset(-100, 0); 
        this.physics.world.setBounds(0, 0, this.map.widthInPixels, this.map.heightInPixels);

        // --- UI ---
        this.uiText = this.add.text(370, 160, `Health: ${this.health} | Score: ${this.score}`, {
            fontSize: '16px', 
            fill: '#ffffff', 
            stroke: '#000000', 
            strokeThickness: 3
        }).setScrollFactor(0).setDepth(100);
    }

    update() {
        if (this.gameOver) {
            if (Phaser.Input.Keyboard.JustDown(this.rKey)) {
                this.scene.restart();
            }
            return; // Stop updating game logic if game is over
        }

        // --- MOVEMENT ---
        if(cursors.left.isDown) {
            my.sprite.player.setAccelerationX(-this.ACCELERATION);
            my.sprite.player.resetFlip();
            my.sprite.player.anims.play('walk', true);
            
            my.vfx.walking.startFollow(my.sprite.player, my.sprite.player.displayWidth/2-10, my.sprite.player.displayHeight/2-5, false);
            my.vfx.walking.setParticleSpeed(this.PARTICLE_VELOCITY, 0);
            if (my.sprite.player.body.blocked.down) my.vfx.walking.start();

        } else if(cursors.right.isDown) {
            my.sprite.player.setAccelerationX(this.ACCELERATION);
            my.sprite.player.setFlip(true, false);
            my.sprite.player.anims.play('walk', true);

            my.vfx.walking.startFollow(my.sprite.player, -my.sprite.player.displayWidth/2+10, my.sprite.player.displayHeight/2-5, false);
            my.vfx.walking.setParticleSpeed(-this.PARTICLE_VELOCITY, 0);
            if (my.sprite.player.body.blocked.down) my.vfx.walking.start();

        } else {
            my.sprite.player.setAccelerationX(0);
            my.sprite.player.setDragX(this.DRAG);
            my.sprite.player.anims.play('idle');
            my.vfx.walking.stop();
        }

        // --- JUMPING (Double Jump Logic)  ---
        if (my.sprite.player.body.blocked.down) {
            this.jumpsLeft = this.maxJumps; // Reset jumps when touching ground
        } else {
            my.sprite.player.anims.play('jump');
        }

        if (Phaser.Input.Keyboard.JustDown(cursors.up) && this.jumpsLeft > 0) {
            my.sprite.player.body.setVelocityY(this.JUMP_VELOCITY);
            this.jumpsLeft--;
            this.sound.play("jump_sound", { volume: 0.5 });
            
            // Emit jump particles
            my.vfx.jumping.emitParticleAt(my.sprite.player.x, my.sprite.player.y + my.sprite.player.displayHeight/2);
        }

        // Restart hotkey
        if(Phaser.Input.Keyboard.JustDown(this.rKey)) {
            this.scene.restart();
        }
    }

    collectFood(player, food) {
        my.vfx.collect.emitParticleAt(food.x, food.y, 15);
        food.destroy();
        this.sound.play("collect_sound", { volume: 0.5 });
        
        // Points based on rarity
        if (food.name === "sushi") this.score += 500;
        else if (food.name === "burger") this.score += 200;
        else this.score += 100; // donut

        this.updateUI();
    }

    hitSpike(player, hazard) {
        // Spikes: Instant Kill
        if (!this.gameOver) {
            this.health = 0; 
            this.updateUI();
            this.cameras.main.shake(200, 0.002);
            player.body.setVelocityY(-400);
            this.sound.play("hurt_sound", { volume: 0.5 });
            this.loseGame();
        }
    }

    hitEnemy(player, enemy) {
        // Enemies: Knockback, Invincibility Frames, and -1 Health
        if (!this.gameOver && !player.isInvulnerable) {
            
            this.health--;
            this.updateUI();
            this.sound.play("hurt_sound", { volume: 0.5 });
            this.cameras.main.shake(200, 0.001);

            if (this.health <= 0) {
                this.loseGame();
            } else {
                // Turn on i-frames and tint red
                player.isInvulnerable = true;
                player.setTint(0xff0000);
                
                // Knock the player up and away from the enemy
                player.body.setVelocityY(-300); 
                let knockbackDirection = (player.x < enemy.x) ? -300 : 300;
                player.body.setVelocityX(knockbackDirection);

                // Wait 1 second, then remove invincibility
                this.time.delayedCall(1000, () => {
                    player.clearTint();
                    player.isInvulnerable = false;
                });
            }
        }
    }

    winGame() {
        // Only trigger the win state if the game isn't already over
        if (!this.gameOver) {
            this.gameOver = true;
            
            this.sound.play("win_sound", { volume: 0.5 }); 
            
            my.sprite.player.setAccelerationX(0);
            my.sprite.player.setVelocityX(0);
            my.vfx.walking.stop();
            
            // Pause physics entirely so the player freezes in place
            this.physics.pause();
            
            this.add.text(this.cameras.main.worldView.x + 300, 250, 'SUGAR SHOCK COMPLETE!\nPress R to Restart', { fontSize: '32px', fill: '#00ff00', align: 'center' });
        }
    }

    loseGame() {
        this.gameOver = true;
        my.sprite.player.setTint(0xff0000);
        my.sprite.player.setAccelerationX(0);
        my.sprite.player.setVelocity(0,0);
        this.physics.pause();
        this.add.text(this.cameras.main.worldView.x + 300, 250, 'SUGAR CRASH\nPress R to Restart', { fontSize: '32px', fill: '#ff0000', align: 'center' });
    }

    updateUI() {
        this.uiText.setText(`Health: ${this.health} | Score: ${this.score}`);
    }
}