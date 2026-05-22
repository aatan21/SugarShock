class Load extends Phaser.Scene {
    constructor() {
        super("loadScene");
    }

    preload() {
        this.load.setPath("./assets/");

        // Load characters
        this.load.atlas("platformer_characters", "tilemap-characters-packed.png", "tilemap-characters-packed.json");

        // Load tilemap information 
        this.load.image("tilemap_tiles", "tilemap_packed.png"); 
        this.load.tilemapTiledJSON("sugarShock-level-1", "sugarShock-level-1.tmj"); 

        // Load the tilemap as a spritesheet for objects
        this.load.spritesheet("tilemap_sheet", "tilemap_packed.png", {
            frameWidth: 18,
            frameHeight: 18
        });

        // Load particles
        this.load.multiatlas("kenny-particles", "kenny-particles.json");

        // Load Audio
        this.load.audio("jump_sound", "phaseJump2.ogg");
        this.load.audio("collect_sound", "powerUp2.ogg");
        this.load.audio("hurt_sound", "pepSound2.ogg");
        this.load.audio("win_sound", "threeTone2.ogg");
    }

    create() {
        this.anims.create({
            key: 'walk',
            frames: this.anims.generateFrameNames('platformer_characters', {
                prefix: "tile_", start: 0, end: 1, suffix: ".png", zeroPad: 4
            }),
            frameRate: 15,
            repeat: -1
        });

        this.anims.create({
            key: 'idle',
            defaultTextureKey: "platformer_characters",
            frames: [ { frame: "tile_0000.png" } ],
            repeat: -1
        });

        this.anims.create({
            key: 'jump',
            defaultTextureKey: "platformer_characters",
            frames: [ { frame: "tile_0001.png" } ],
        });

        this.scene.start("platformerScene");
    }
}