import Phaser from 'phaser';

export default class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  init(data) {
    this.roomCode = data.roomCode;
    this.initialPlayers = data.players;
    this.me = data.me;
    this.socket = data.socket;
    this.otherPlayers = {};
  }

  preload() {
    this.load.image('jungle_floor', '/jungle_floor.jpg');
    this.load.image('jungle_canopy', '/jungle_canopy.jpg');
    this.load.image('ruins', '/ruins.jpg');

    const graphics = this.make.graphics({ x: 0, y: 0, add: false });
    
    graphics.fillStyle(0xffffff, 1);
    graphics.fillRoundedRect(4, 4, 24, 32, 12);
    
    graphics.fillRoundedRect(0, 10, 8, 20, 4);

    graphics.fillStyle(0x9bd4e4, 1);
    graphics.fillRoundedRect(14, 10, 16, 10, 5);
    
    graphics.fillStyle(0xffffff, 0.6);
    graphics.fillRoundedRect(22, 12, 6, 4, 2);

    graphics.generateTexture('playerBase', 32, 40);
    graphics.clear();

    graphics.fillStyle(0xffffff, 1);
    graphics.fillRoundedRect(4, 20, 24, 16, { tl: 0, tr: 0, bl: 12, br: 12 });
    graphics.fillStyle(0xffffff, 1);
    graphics.fillRect(14, 10, 4, 10);
    graphics.fillCircle(14, 10, 4);
    graphics.fillCircle(18, 10, 4);
    
    graphics.generateTexture('deadBody', 32, 40);
  }

  create() {
    this.createArena();

    this.localPlayer = this.physics.add.sprite(this.me.x, this.me.y, 'playerBase');
    this.localPlayer.setTint(this.getPlayerColor(this.me.id));
    this.localPlayer.setCollideWorldBounds(true);
    this.localPlayer.setDepth(5);
    
    this.localName = this.add.text(this.me.x, this.me.y - 25, this.me.name, { fontSize: '14px', fill: '#fff' }).setOrigin(0.5);
    this.localName.setDepth(5);

    this.cameras.main.startFollow(this.localPlayer);
    this.cameras.main.setZoom(1.5);
    this.cameras.main.setBounds(0, 0, 4000, 4000);

    this.input.on('wheel', (pointer, gameObjects, deltaX, deltaY, deltaZ) => {
      let newZoom = this.cameras.main.zoom - (deltaY * 0.001);
      newZoom = Phaser.Math.Clamp(newZoom, 0.8, 3);
      this.cameras.main.setZoom(newZoom);
    });

    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D
    });

    this.joystickPointer = null;
    this.joystickBase = this.add.circle(0, 0, 50, 0xffffff, 0.2).setDepth(100).setScrollFactor(0).setVisible(false);
    this.joystickThumb = this.add.circle(0, 0, 25, 0xffffff, 0.5).setDepth(100).setScrollFactor(0).setVisible(false);

    this.input.on('pointerdown', (pointer) => {
      if (!this.joystickPointer && pointer.x < this.cameras.main.width / 2) {
        this.joystickPointer = pointer;
        this.joystickBase.setPosition(pointer.x, pointer.y).setVisible(true);
        this.joystickThumb.setPosition(pointer.x, pointer.y).setVisible(true);
      }
    });

    this.input.on('pointermove', (pointer) => {
      if (this.joystickPointer && this.joystickPointer.id === pointer.id) {
        let dist = Phaser.Math.Distance.Between(this.joystickBase.x, this.joystickBase.y, pointer.x, pointer.y);
        let angle = Phaser.Math.Angle.Between(this.joystickBase.x, this.joystickBase.y, pointer.x, pointer.y);
        dist = Math.min(dist, 50);
        this.joystickThumb.setPosition(
          this.joystickBase.x + Math.cos(angle) * dist,
          this.joystickBase.y + Math.sin(angle) * dist
        );
      }
    });

    this.input.on('pointerup', (pointer) => {
      if (this.joystickPointer && this.joystickPointer.id === pointer.id) {
        this.joystickPointer = null;
        this.joystickBase.setVisible(false);
        this.joystickThumb.setVisible(false);
      }
    });


    this.initialPlayers.forEach(p => {
      if (p.id !== this.me.id) {
        this.addOtherPlayer(p);
      }
    });

    this.wallCollider = this.physics.add.collider(this.localPlayer, this.walls);

    this.socket.on('playerMoved', (data) => {
      if (this.otherPlayers[data.id]) {
        const other = this.otherPlayers[data.id];
        other.sprite.setPosition(data.x, data.y);
        other.sprite.setFlipX(data.flipX);
        other.nameText.setPosition(data.x, data.y - 25);
      }
    });

    this.socket.on('playerKilled', (data) => {
      const body = this.add.sprite(data.x, data.y, 'deadBody');
      body.setTint(this.getPlayerColor(data.targetId));
      body.setDepth(4);

      if (data.targetId === this.me.id) {
        this.me.isDead = true;
        this.localPlayer.setAlpha(0.5);
        this.physics.world.removeCollider(this.wallCollider);
      } else if (this.otherPlayers[data.targetId]) {
        const other = this.otherPlayers[data.targetId];
        other.isDead = true;
        other.sprite.setAlpha(this.me.isDead || this.me.role === 'IMPOSTOR' ? 0.5 : 0);
        if (!this.me.isDead) {
          other.sprite.setVisible(false);
          other.nameText.setVisible(false);
        } else {
          other.sprite.setAlpha(0.5);
        }
      }
    });

    this.currentNearbyTask = null;
    this.currentNearbyVent = null;
    this.currentKillTarget = null;
  }

  update() {
    if (!this.localPlayer) return;

    const speed = 250;
    let moving = false;
    let dx = 0;
    let dy = 0;

    if (this.cursors.left.isDown || this.wasd.left.isDown) {
      dx = -speed;
    } else if (this.cursors.right.isDown || this.wasd.right.isDown) {
      dx = speed;
    }

    if (this.cursors.up.isDown || this.wasd.up.isDown) {
      dy = -speed;
    } else if (this.cursors.down.isDown || this.wasd.down.isDown) {
      dy = speed;
    }

    if (this.joystickPointer) {
      dx = (this.joystickThumb.x - this.joystickBase.x) * (speed / 50);
      dy = (this.joystickThumb.y - this.joystickBase.y) * (speed / 50);
    }

    if (dx !== 0 || dy !== 0) {
      moving = true;
      if (dx < 0) this.localPlayer.setFlipX(true);
      else if (dx > 0) this.localPlayer.setFlipX(false);
    }

    if (dx !== 0 && dy !== 0 && !this.joystickPointer) {
      const length = Math.sqrt(dx * dx + dy * dy);
      dx = (dx / length) * speed;
      dy = (dy / length) * speed;
    }

    this.localPlayer.setVelocity(dx, dy);
    this.localName.setPosition(this.localPlayer.x, this.localPlayer.y - 25);

    if (moving && (Math.abs(this.localPlayer.x - this.lastX) > 1 || Math.abs(this.localPlayer.y - this.lastY) > 1)) {
      this.socket.emit('playerMoved', {
        roomCode: this.roomCode,
        x: this.localPlayer.x,
        y: this.localPlayer.y,
        flipX: this.localPlayer.flipX
      });
      this.lastX = this.localPlayer.x;
      this.lastY = this.localPlayer.y;
    }

    if (this.me.role === 'ARCHAEOLOGIST' && !this.me.isDead) {
      let foundTask = null;
      this.physics.overlap(this.localPlayer, this.taskZones, (player, zone) => {
        foundTask = zone.taskId;
      });

      if (foundTask !== this.currentNearbyTask) {
        this.currentNearbyTask = foundTask;
        window.dispatchEvent(new CustomEvent('taskProximity', { detail: foundTask }));
      }
    }

    if (this.me.role === 'MONSTER' && !this.me.isDead) {
      let closestTarget = null;
      let minDistance = 150;

      Object.entries(this.otherPlayers).forEach(([id, other]) => {
        if (!other.isDead) {
          const dist = Phaser.Math.Distance.BetweenPoints(this.localPlayer, other.sprite);
          if (dist < minDistance) {
            minDistance = dist;
            closestTarget = id;
          }
        }
      });

      if (closestTarget !== this.currentKillTarget) {
        this.currentKillTarget = closestTarget;
        window.dispatchEvent(new CustomEvent('killProximity', { detail: closestTarget }));
      }

      let foundVentObj = null;
      this.physics.overlap(this.localPlayer, this.ventZones, (player, zone) => {
        foundVentObj = zone;
      });

      if (foundVentObj && foundVentObj.ventId !== this.currentNearbyVent?.id) {
        // Collect all destinations in this network
        const destinations = this.ventZones.getChildren()
          .filter(v => v.networkName === foundVentObj.networkName && v.ventId !== foundVentObj.ventId)
          .map(v => ({ id: v.ventId, name: v.roomName }));

        this.currentNearbyVent = { id: foundVentObj.ventId, room: foundVentObj.roomName, destinations };
        window.dispatchEvent(new CustomEvent('ventProximity', { detail: this.currentNearbyVent }));
      } else if (!foundVentObj && this.currentNearbyVent) {
        this.currentNearbyVent = null;
        window.dispatchEvent(new CustomEvent('ventProximity', { detail: null }));
      }
    }
  }

  createArena() {
    const width = 4000;
    const height = 4000;
    this.physics.world.setBounds(0, 0, width, height);

    this.add.tileSprite(width / 2, height / 2, width, height, 'jungle_floor').setDepth(0);

    this.walls = this.physics.add.staticGroup();
    
    // Define Floor Plan Boxes {minX, maxX, minY, maxY}
    const floorPlan = [
      // Base Camp
      {minX: 1600, maxX: 2400, minY: 600, maxY: 1200},
      // Supply Cache
      {minX: 1600, maxX: 2400, minY: 2800, maxY: 3400},
      
      // Right Wing
      {minX: 2400, maxX: 2800, minY: 800, maxY: 1000}, // corridor from Base Camp right
      {minX: 2800, maxX: 3200, minY: 800, maxY: 1400}, // Temple
      {minX: 3200, maxX: 3600, minY: 1200, maxY: 1400}, // corridor from Temple right
      {minX: 3400, maxX: 3800, minY: 1400, maxY: 2200}, // Tomb
      {minX: 3000, maxX: 3400, minY: 2000, maxY: 2200}, // corridor left from Tomb
      {minX: 2800, maxX: 3200, minY: 2200, maxY: 2800}, // Signal Tower
      {minX: 2400, maxX: 2800, minY: 2600, maxY: 2800}, // corridor from Signal to Supply Cache
      
      // Central Spine
      {minX: 1900, maxX: 2100, minY: 1200, maxY: 2800}, // Main vertical corridor
      
      // Left Wing
      {minX: 1200, maxX: 1600, minY: 800, maxY: 1000}, // corridor from Base Camp left
      {minX: 800,  maxX: 1200, minY: 800, maxY: 1400}, // Crash Site
      {minX: 800,  maxX: 1000, minY: 1400, maxY: 1800}, // corridor down from Crash Site
      {minX: 400,  maxX: 1000, minY: 1800, maxY: 2600}, // Ancient Engine
      {minX: 800,  maxX: 1000, minY: 2600, maxY: 3000}, // corridor down from Engine
      {minX: 800,  maxX: 1400, minY: 3000, maxY: 3400}, // Shaman's Hut
      {minX: 1400, maxX: 1600, minY: 3200, maxY: 3400}, // corridor right from Hut to Supply Cache
      
      // Middle Left
      {minX: 1000, maxX: 1400, minY: 2000, maxY: 2200}, // corridor right from Engine
      {minX: 1400, maxX: 1800, minY: 1800, maxY: 2400}, // Crystal Cave
      {minX: 1800, maxX: 1900, minY: 2000, maxY: 2200}, // short corridor from Cave to Central Spine
    ];

    const cellSize = 100;
    for (let x = 0; x < width; x += cellSize) {
      for (let y = 0; y < height; y += cellSize) {
        const cx = x + cellSize / 2;
        const cy = y + cellSize / 2;
        
        let isFloor = false;
        for (const box of floorPlan) {
          if (cx >= box.minX && cx <= box.maxX && cy >= box.minY && cy <= box.maxY) {
            isFloor = true;
            break;
          }
        }

        if (!isFloor) {
          this.add.tileSprite(cx, cy, cellSize, cellSize, 'jungle_canopy').setDepth(10).setTint(0x446644);
          const wall = this.walls.create(cx, cy, null).setAlpha(0);
          wall.body.setSize(cellSize, cellSize);
        }
      }
    }
    // The walls were already setup above
    
    const boundsThickness = 500;
    this.add.tileSprite(width / 2, boundsThickness / 2, width, boundsThickness, 'jungle_canopy').setDepth(10).setTint(0x446644);
    this.add.tileSprite(width / 2, height - boundsThickness / 2, width, boundsThickness, 'jungle_canopy').setDepth(10).setTint(0x446644);
    this.add.tileSprite(boundsThickness / 2, height / 2, boundsThickness, height, 'jungle_canopy').setDepth(10).setTint(0x446644);
    this.add.tileSprite(width - boundsThickness / 2, height / 2, boundsThickness, height, 'jungle_canopy').setDepth(10).setTint(0x446644);

    const topWall = this.walls.create(width / 2, boundsThickness / 2, null).setAlpha(0);
    topWall.body.setSize(width, boundsThickness);
    const bottomWall = this.walls.create(width / 2, height - boundsThickness / 2, null).setAlpha(0);
    bottomWall.body.setSize(width, boundsThickness);
    const leftWall = this.walls.create(boundsThickness / 2, height / 2, null).setAlpha(0);
    leftWall.body.setSize(boundsThickness, height);
    const rightWall = this.walls.create(width - boundsThickness / 2, height / 2, null).setAlpha(0);
    rightWall.body.setSize(boundsThickness, height);

    const ruinsScale = 0.5;
    
    const zones = [
      { name: 'Base Camp', x: 2000, y: 900, type: 'clear' },
      { name: 'Supply Cache', x: 2000, y: 3100, type: 'clear' },
      { name: 'Temple', x: 3000, y: 1100, type: 'ruin' },
      { name: 'Tomb', x: 3600, y: 1800, type: 'ruin' },
      { name: 'Signal Tower', x: 3000, y: 2500, type: 'ruin' },
      { name: 'Crash Site', x: 1000, y: 1100, type: 'clear' },
      { name: 'Ancient Engine', x: 700, y: 2200, type: 'ruin' },
      { name: 'Shaman\'s Hut', x: 1100, y: 3200, type: 'clear' },
      { name: 'Crystal Cave', x: 1600, y: 2100, type: 'clear' }
    ];

    zones.forEach(z => {
      if (z.type === 'ruin') {
        this.add.image(z.x, z.y, 'ruins').setScale(0.5).setDepth(1);
      }
      this.add.text(z.x, z.y - 100, z.name, { fontSize: '32px', fill: '#fff', fontStyle: 'bold', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5).setDepth(2);
    });

    this.taskZones = this.physics.add.group();
    
    const createTask = (x, y, color, label, taskId) => {
      this.add.rectangle(x, y, 60, 60, color).setDepth(2);
      this.add.text(x, y, label, { fill: '#000', fontSize: '14px', fontStyle: 'bold' }).setOrigin(0.5).setDepth(3);
      const zone = this.taskZones.create(x, y, null).setAlpha(0);
      zone.body.setSize(100, 100);
      zone.taskId = taskId;
    };

    // Tasks
    createTask(700, 2200, 0xffff00, 'Fuel', 'fuel');
    createTask(2000, 900, 0xffa500, 'Map', 'map');
    createTask(3000, 1100, 0x00ffff, 'Runes', 'runes');
    createTask(3600, 1800, 0xffd700, 'Idol', 'idol');
    createTask(1100, 3200, 0xff00ff, 'Scan', 'scan');
    createTask(1600, 2100, 0x00ffff, 'Crystal', 'crystal');
    createTask(1000, 1100, 0x00ff00, 'Vines', 'vines');

    // Hidden Tunnels (Vents)
    this.ventZones = this.physics.add.group();

    const createVent = (x, y, id, room, networkName) => {
      this.add.circle(x, y, 40, 0x000000, 0.8).setDepth(1);
      const zone = this.ventZones.create(x, y, null).setAlpha(0);
      zone.body.setSize(80, 80);
      zone.ventId = id;
      zone.roomName = room;
      zone.networkName = networkName;
      zone.x = x;
      zone.y = y;
    };

    // West Network
    createVent(1000, 1200, 'vent_w1', 'Crash Site', 'West');
    createVent(700, 2300, 'vent_w2', 'Ancient Engine', 'West');
    createVent(1100, 3100, 'vent_w3', 'Shaman\'s Hut', 'West');

    // East Network
    createVent(3000, 1200, 'vent_e1', 'Temple', 'East');
    createVent(3600, 1900, 'vent_e2', 'Tomb', 'East');
    createVent(3000, 2600, 'vent_e3', 'Signal Tower', 'East');

    // Central Network
    createVent(2000, 1000, 'vent_c1', 'Base Camp', 'Central');
    createVent(1600, 2200, 'vent_c2', 'Crystal Cave', 'Central');
    createVent(2000, 3000, 'vent_c3', 'Supply Cache', 'Central');
  }

  addOtherPlayer(p) {
    const sprite = this.physics.add.sprite(p.x, p.y, 'playerBase');
    sprite.setTint(this.getPlayerColor(p.id));
    sprite.setDepth(5);
    
    const nameText = this.add.text(p.x, p.y - 25, p.name, { fontSize: '14px', fill: '#fff' }).setOrigin(0.5);
    nameText.setDepth(5);
    
    this.otherPlayers[p.id] = { sprite, nameText };
  }

  getPlayerColor(id) {
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      hash = id.charCodeAt(i) + ((hash << 5) - hash);
    }
    const hue = Math.abs(hash) % 360;
    const color = Phaser.Display.Color.HSLToColor(hue / 360, 0.8, 0.6);
    return color.color;
  }

  useVent(ventId) {
    const targetVent = this.ventZones.getChildren().find(v => v.ventId === ventId);
    if (targetVent) {
      this.localPlayer.setPosition(targetVent.x, targetVent.y);
      this.socket.emit('playerMoved', {
        roomCode: this.roomCode,
        x: targetVent.x,
        y: targetVent.y,
        flipX: this.localPlayer.flipX
      });
    }
  }
}
