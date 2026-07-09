import { dialogueData, scaleFactor } from "./constants";
import { k } from "./kaplayCtx";
import { displayDialogue, setCamScale } from "./utils";

k.loadSprite("spritesheet", "./spritesheet.png", {
  sliceX: 39,
  sliceY: 31,
  anims: {
    "idle-down": 936,
    "walk-down": { from: 936, to: 939, loop: false, speed: 8 },
    "idle-side": 975,
    "walk-side": { from: 975, to: 978, loop: false, speed: 8 },
    "idle-up": 1014,
    "walk-up": { from: 1014, to: 1017, loop: false, speed: 8 },
    "guide-down": { frames: [866, 867, 866], loop: true, speed: 2 },
    "guide-side": { frames: [868, 869, 868], loop: true, speed: 2 },
    "guide-up": { frames: [905, 906, 905], loop: true, speed: 2 },
  },
});

k.loadSprite("map", `${import.meta.env.BASE_URL}map.png`);

k.setBackground(k.Color.fromHex("#311047"));

k.scene("main", async () => {
  const mapData = await (await fetch(`${import.meta.env.BASE_URL}map.json`)).json();

  const map = k.add([k.sprite("map"), k.pos(0), k.scale(scaleFactor)]);

  const player = k.make([
    k.sprite("spritesheet", { anim: "idle-down" }),
    k.area({
      shape: new k.Rect(k.vec2(0, 3), 10, 10),
    }),
    k.body(),
    k.anchor("center"),
    k.pos(),
    k.scale(scaleFactor),
    {
      speed: 250,
      direction: "down",
      isInDialogue: false,
    },
    "player",
  ]);

  const guide = k.make([
    k.sprite("spritesheet", { anim: "guide-down" }),
    k.area({
      shape: new k.Rect(k.vec2(), 16, 16),
    }),
    k.body({ isStatic: true }),
    k.anchor("center"),
    k.pos(),
    k.scale(scaleFactor),
    {
      speed: 500,
      direction: "down",
    },
    "guide",
  ]);

  const layers = mapData.layers;
  for (const layer of layers) {
    if (layer.name === "map_bounds") {
      for (const boundary of layer.objects) {
        map.add([
          k.area({
            shape: new k.Rect(k.vec2(0), boundary.width, boundary.height),
          }),
          k.body({ isStatic: true }),
          k.pos(boundary.x, boundary.y),
          boundary.name,
        ]);
      }
    } else if (layer.name === "props_bounds") {
      for (const boundary of layer.objects) {
        map.add([
          k.area({
            shape: new k.Rect(k.vec2(0), boundary.width, boundary.height),
          }),
          k.body({ isStatic: true }),
          k.pos(boundary.x, boundary.y),
          boundary.name,
        ]);

        if (boundary.name) {
          player.onCollide(boundary.name, () => {
            player.isInDialogue = true;
            mouseDownController.paused = true;
            if (player.direction === "down") {
              player.play("idle-down");
            } else if (player.direction === "up") {
              player.play("idle-up");
            } else {
              player.play("idle-side");
            }

            displayDialogue(dialogueData[boundary.name], () => {
              player.isInDialogue = false;
              document.getElementById("game")?.focus();
            });
          });
        }
      }
    } else if (layer.name === "spawns") {
      for (const entity of layer.objects) {
        if (entity.name === "player-spawn") {
          player.pos = k.vec2(
            (map.pos.x + entity.x) * scaleFactor,
            (map.pos.y + entity.y) * scaleFactor
          );
        } else if (entity.name === "guide-spawn") {
          guide.pos = k.vec2(
            (map.pos.x + entity.x) * scaleFactor,
            (map.pos.y + entity.y) * scaleFactor
          );
        }
      }

      player.onCollide("guide", () => {
        player.isInDialogue = true;
        mouseDownController.paused = true;
        if (player.direction === "down") {
          player.play("idle-down");
        } else if (player.direction === "up") {
          player.play("idle-up");
        } else {
          player.play("idle-side");
        }

        displayDialogue(dialogueData["guide"], () => {
          player.isInDialogue = false;
          document.getElementById("game")?.focus();
        });
      });
      guide.onCollide("player", (_, collision) => {
        if (collision?.isBottom()) {
          guide.play("guide-down");
        } else if (collision?.isTop()) {
          guide.play("guide-up");
        } else if (collision?.isLeft()) {
          guide.flipX = true;
          guide.play("guide-side");
        } else if (collision?.isRight()) {
          guide.flipX = false;
          guide.play("guide-side");
        }
      });

      k.add(guide);
      k.add(player);
    }
  }

  // setCamScale(k);

  // k.onResize(() => {
  //   setCamScale(k);
  // });

  k.onUpdate(() => {
    k.setCamPos(player.pos.x, player.pos.y - 50);
  });

  const mouseDownController = k.onMouseDown(["left"], () => {
    if (player.isInDialogue) return;

    const worldMousePos = k.toWorld(k.mousePos());
    player.moveTo(worldMousePos, player.speed);

    const mouseAngle = player.pos.angle(worldMousePos);

    const lowerBound = 45;
    const upperBound = 135;

    if (
      mouseAngle > lowerBound &&
      mouseAngle < upperBound &&
      player.getCurAnim()?.name !== "walk-up"
    ) {
      player.play("walk-up");
      player.direction = "up";
      return;
    }

    if (
      mouseAngle < -lowerBound &&
      mouseAngle > -upperBound &&
      player.getCurAnim()?.name !== "walk-down"
    ) {
      player.play("walk-down");
      player.direction = "down";
      return;
    }

    if (Math.abs(mouseAngle) > upperBound) {
      player.flipX = false;
      if (player.getCurAnim()?.name !== "walk-side") player.play("walk-side");
      player.direction = "right";
      return;
    }

    if (Math.abs(mouseAngle) < lowerBound) {
      player.flipX = true;
      if (player.getCurAnim()?.name !== "walk-side") player.play("walk-side");
      player.direction = "left";
      return;
    }
  });

  k.onMousePress(["left"], () => {
    if (player.isInDialogue) return;
    mouseDownController.paused = false;

    const worldMousePos = k.toWorld(k.mousePos());
    player.moveTo(worldMousePos, player.speed);

    const mouseAngle = player.pos.angle(worldMousePos);

    const lowerBound = 45;
    const upperBound = 135;

    if (
      mouseAngle > lowerBound &&
      mouseAngle < upperBound
    ) {
      player.play("walk-up", { speed: 16, });
      player.direction = "up";
      return;
    }

    if (
      mouseAngle < -lowerBound &&
      mouseAngle > -upperBound
    ) {
      player.play("walk-down", { speed: 16, });
      player.direction = "down";
      return;
    }

    if (Math.abs(mouseAngle) > upperBound) {
      player.flipX = false;
      player.play("walk-side", { speed: 16, });
      player.direction = "right";
      return;
    }

    if (Math.abs(mouseAngle) < lowerBound) {
      player.flipX = true;
      player.play("walk-side", { speed: 16, });
      player.direction = "left";
      return;
    }
  });

  k.onMouseRelease("left", () => {
    if (player.isInDialogue) return;

    if (player.direction === "down") {
      player.play("idle-down");
      return;
    }
    if (player.direction === "up") {
      player.play("idle-up");
      return;
    }
    player.play("idle-side");
  });

  k.onKeyDown("up", () => {
    if (player.isInDialogue) return;
    player.direction = "up";

    if (!k.isKeyDown(["left", "right", "down"])) {
      if (player.getCurAnim()?.name !== "walk-up") player.play("walk-up");
      player.move(0, -player.speed);
    } else {
      player.play("idle-up");
    }
  });

  k.onKeyRelease("up", () => {
    if (player.isInDialogue) return;
    if (!k.isKeyDown(["left", "right", "down"])) {
      player.play("idle-up");
    }
  });

  k.onKeyDown("down", () => {
    if (player.isInDialogue) return;

    player.direction = "down";

    if (!k.isKeyDown(["left", "right", "up"])) {
      if (player.getCurAnim()?.name !== "walk-down") player.play("walk-down");
      player.move(0, player.speed);
    } else {
      player.play("idle-down");
    }
  });

  k.onKeyRelease("down", () => {
    if (player.isInDialogue) return;
    if (!k.isKeyDown(["left", "right", "up"])) {
      player.play("idle-down");
    }
  });

  k.onKeyDown("left", () => {
    if (player.isInDialogue) return;

    player.flipX = true;
    player.direction = "left";

    if (!k.isKeyDown(["up", "down", "right"])) {
      if (player.getCurAnim()?.name !== "walk-side") player.play("walk-side");
      player.move(-player.speed, 0);
    } else {
      player.play("idle-side");
    }
  });

  k.onKeyRelease("left", () => {
    if (player.isInDialogue) return;
    if (!k.isKeyDown(["up", "down", "right"])) {
      player.play("idle-side");
    }
  });

  k.onKeyDown("right", () => {
    if (player.isInDialogue) return;

    player.flipX = false;
    player.direction = "right";

    if (!k.isKeyDown(["up", "down", "left"])) {
      if (player.getCurAnim()?.name !== "walk-side") player.play("walk-side");
      player.move(player.speed, 0);
    } else {
      player.play("idle-side");
    }
  });

  k.onKeyRelease("right", () => {
    if (player.isInDialogue) return;
    if (!k.isKeyDown(["up", "down", "left"])) {
      player.play("idle-side");
    }
  });

  player.isInDialogue = true;
  displayDialogue(dialogueData["guide"], () => {
    player.isInDialogue = false;
    document.getElementById("game")?.focus();
  });

});

k.go("main");
