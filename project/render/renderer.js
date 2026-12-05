import { Spring } from "../engine/forces.js";

export class Renderer {
    constructor(canvas, camera) {
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d");
        this.camera = camera;
        this.backdropCache = null;
        this.maatLintel = new Image();
        this.maatLintel.src = new URL("../assets/nefertari-maat-lintel.svg", import.meta.url).href;

        // Drawing history belongs to the renderer, not the physics engine.
        this.showTrails = false;
        this.trails = new Map();
        this.trailWorld = null;
        this.lastTrailTime = null;

        this.maxTrailPoints = 1500;
        this.trailInterval = 1 / 30;

        this.colors = [
            "#ff8200",
            "#1565c0",
            "#2e7d32",
            "#8e24aa",
            "#c62828",
        ];
    }

    recordTrails(world) {
        // A restart creates a new world, so discard the old trails.
        if (this.trailWorld !== world) {
            this.trails.clear();
            this.trailWorld = world;
            this.lastTrailTime = null;
        }

        if (!this.showTrails) return;

        // Do not repeatedly record the same position while paused.
        if (
            this.lastTrailTime !== null &&
            world.time - this.lastTrailTime < this.trailInterval
        ) {
            return;
        }

        for (const body of world.bodies) {
            if (!this.trails.has(body.id)) {
                this.trails.set(body.id, []);
            }

            const points = this.trails.get(body.id);

            // Copy coordinates rather than storing the changing position object.
            points.push({
                x: body.pos.x,
                y: body.pos.y,
            });

            if (points.length > this.maxTrailPoints) {
                points.shift();
            }
        }

        this.lastTrailTime = world.time;
    }

    drawCachedChamberBackdrop() {
        const { width, height, logicalWidth, logicalHeight, chamberTopY, groundBandY } = this.canvas;
        const bandHeight = chamberTopY || 92;
        const lintelReady = this.maatLintel.complete === true && this.maatLintel.naturalWidth > 0;
        const key = [width, height, logicalWidth, logicalHeight, bandHeight, groundBandY, lintelReady].join(":");
        if (!this.backdropCache) {
            const layer = document.createElement("canvas");
            const context = layer.getContext("2d");
            if (!context) {
                this.drawChamberBackdrop(null, this.ctx, bandHeight);
                return;
            }
            this.backdropCache = { layer, context, key: "" };
        }
        const cache = this.backdropCache;
        if (cache.key !== key) {
            if (cache.layer.width !== width) cache.layer.width = width;
            if (cache.layer.height !== height) cache.layer.height = height;
            cache.context.setTransform(width / logicalWidth, 0, 0, height / logicalHeight, 0, 0);
            this.drawChamberBackdrop(null, cache.context, bandHeight);
            cache.key = key;
        }
        const ctx = this.ctx;
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(cache.layer, 0, 0);
        ctx.restore();
        this.chamberBannerHeight = bandHeight;
    }

    drawChamberBackdrop(stoneBounds = null, ctx = this.ctx, cachedBandHeight) {
        const w = this.canvas.logicalWidth;
        const h = this.canvas.logicalHeight;

        ctx.save();

        // Teal surrounds the arena; sandstone stays inside its walls.
        ctx.fillStyle = "#294d50";
        ctx.fillRect(0, 0, w, h);

        ctx.save();

        if (stoneBounds) {
            const corner = this.camera.toScreen({
                x: stoneBounds.xMin,
                y: stoneBounds.yMax,
            });

            ctx.beginPath();
            ctx.rect(
                corner.x,
                corner.y,
                (stoneBounds.xMax - stoneBounds.xMin) * this.camera.scale,
                (stoneBounds.yMax - stoneBounds.yMin) * this.camera.scale
            );
            ctx.clip();
        }

        // Painted rear wall: scenery, not collision geometry.
        const stone = ctx.createLinearGradient(0, 0, 0, h);
        stone.addColorStop(0, "#c9ad78");
        stone.addColorStop(1, "#ead9b3");
        ctx.fillStyle = stone;
        ctx.fillRect(0, 0, w, h);

        // Staggered sandstone masonry.
        ctx.strokeStyle = "rgba(92, 67, 37, 0.16)";
        ctx.lineWidth = 2;

        const brickHeight = Math.max(32, Math.min(82, h / 11.5));
        const brickWidth = 2 * brickHeight;
        ctx.beginPath();
        for (let row = 0; row * brickHeight < h; row++) {
            const y = row * brickHeight;
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            for (let x = (row % 2) * brickWidth / 2; x < w; x += brickWidth) {
                ctx.moveTo(x, y);
                ctx.lineTo(x, y + brickHeight);
            }
        }
        ctx.stroke();

        ctx.restore(); // End the sandstone clipping region.

        // The story camera already measures the banner in logical coordinates.
        let bandHeight = cachedBandHeight;
        if (bandHeight === undefined) {
            const banner = this.canvas.closest(".game-area")?.querySelector(".game-banner-size");
            const bannerPixels = banner?.getBoundingClientRect().height || 0;
            bandHeight = bannerPixels ? bannerPixels * (h / this.canvas.getBoundingClientRect().height) : 92;
        }
        this.chamberBannerHeight = bandHeight;

        // Decorative painted bands.
        ctx.fillStyle = "#294d50";
        ctx.fillRect(0, 0, w, bandHeight);
        ctx.fillRect(0, h - 24, w, 24);

        ctx.fillStyle = "#c49a50";
        ctx.fillRect(0, bandHeight - 2, w, 4);
        const floorTop = Math.max(bandHeight + 24, Math.min(h - 23, this.canvas.groundBandY ?? h - 24));
        const ground = ctx.createLinearGradient(0, floorTop, 0, h);
        ground.addColorStop(0, "#625a52");
        ground.addColorStop(1, "#3c3735");
        ctx.fillStyle = ground;
        ctx.fillRect(0, floorTop, w, h - floorTop);
        ctx.strokeStyle = "#292624";
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let row = 0, y = floorTop + 27; y < h; row++, y += 30) {
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            for (let x = row % 2 ? 42 : 0; x < w; x += 84) {
                ctx.moveTo(x, y);
                ctx.lineTo(x, Math.min(h, y + 30));
            }
        }
        ctx.stroke();

        ctx.fillStyle = "#173f69";
        ctx.fillRect(0, floorTop, w, 17);
        ctx.fillStyle = "#e8b74e";
        for (let x = 0; x < w; x += 37) ctx.fillRect(x, floorTop + 2, 17, 13);
        ctx.fillRect(0, floorTop - 2, w, 2);
        ctx.fillRect(0, floorTop + 15, w, 2);

        this.drawPaintedCornice(ctx, w, bandHeight);
        ctx.restore();
    }

    drawPaintedCornice(ctx, width, bottom) {
        const height = Math.min(44, bottom * .55);
        const top = bottom - height;
        ctx.fillStyle = "#8a5238";
        ctx.fillRect(0, top, width, height);
        ctx.fillStyle = "#bf865a";
        ctx.fillRect(0, top + 1, width, 4);
        ctx.fillStyle = "#463e2b";
        ctx.fillRect(0, bottom - 5, width, 5);
        ctx.strokeStyle = "#d5ba87";
        ctx.lineWidth = 1.4;
        for (let x = 10; x < width + 20; x += height * .58) {
            const base = bottom - 6;
            ctx.fillStyle = "#4b6458";
            ctx.beginPath();
            ctx.moveTo(x - 8, base);
            ctx.bezierCurveTo(x - 7, base - height * .50, x - 7, top + 13, x, top + 6);
            ctx.bezierCurveTo(x + 8, top + 15, x + 6, base - height * .35, x + 8, base);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = "#627567";
            ctx.beginPath();
            ctx.ellipse(x, base - height * .23, 6.8, height * .125, 0, 0, 2 * Math.PI);
            ctx.fill();
            ctx.stroke();
        }
        if (this.maatLintel.complete && this.maatLintel.naturalWidth > 0) {
            const plaqueWidth = Math.min(width * .36, bottom * 3.6, 370);
            const plaqueHeight = plaqueWidth * 262 / 850;
            const y = Math.max(0, (bottom - plaqueHeight) / 2);
            ctx.drawImage(this.maatLintel, (width - plaqueWidth) / 2, y, plaqueWidth,
                Math.min(plaqueHeight, bottom));
        }
    }

    drawArtifact(body) {
        const ctx = this.ctx;
        const screen = this.camera.toScreen(body.pos);
        const r = body.radius * this.camera.scale;

        ctx.save();
        ctx.translate(screen.x, screen.y);
        ctx.scale(r, r);

        // The circular cradle matches the radius used by delivery detection.
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, Math.PI * 2);
        ctx.fillStyle = "#25474c";
        ctx.fill();
        ctx.strokeStyle = "#b89555";
        ctx.lineWidth = 0.09;
        ctx.stroke();

        // Keep all mask artwork inside the physical footprint.
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, 0.94, 0, Math.PI * 2);
        ctx.clip();

        // Stylized gold-and-blue headdress.
        ctx.beginPath();
        ctx.moveTo(-0.36, -0.75);
        ctx.quadraticCurveTo(0, -1.02, 0.36, -0.75);
        ctx.lineTo(0.82, 0.68);
        ctx.lineTo(0.28, 0.81);
        ctx.lineTo(0, 0.47);
        ctx.lineTo(-0.28, 0.81);
        ctx.lineTo(-0.82, 0.68);
        ctx.closePath();
        ctx.fillStyle = "#d8ad51";
        ctx.fill();

        ctx.strokeStyle = "#244a78";
        ctx.lineWidth = 0.10;

        for (const side of [-1, 1]) {
            for (let i = 0; i < 5; i++) {
                const y = -0.35 + i * 0.22;
                ctx.beginPath();
                ctx.moveTo(side * 0.37, y);
                ctx.lineTo(side * (0.49 + i * 0.065), y + 0.10);
                ctx.stroke();
            }
        }

        // Face.
        ctx.beginPath();
        ctx.ellipse(0, -0.08, 0.36, 0.53, 0, 0, Math.PI * 2);
        ctx.fillStyle = "#f0cb73";
        ctx.fill();

        // Brows and eyes.
        ctx.strokeStyle = "#28333c";
        ctx.lineWidth = 0.055;

        for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(side * 0.07, -0.28);
            ctx.lineTo(side * 0.27, -0.30);
            ctx.moveTo(side * 0.08, -0.16);
            ctx.lineTo(side * 0.27, -0.14);
            ctx.stroke();
        }

        // Nose and mouth.
        ctx.strokeStyle = "#9a652c";
        ctx.lineWidth = 0.04;
        ctx.beginPath();
        ctx.moveTo(0, -0.12);
        ctx.lineTo(-0.04, 0.10);
        ctx.lineTo(0.04, 0.10);
        ctx.moveTo(-0.12, 0.23);
        ctx.quadraticCurveTo(0, 0.28, 0.12, 0.23);
        ctx.stroke();

        // Ceremonial beard.
        ctx.fillStyle = "#244a78";
        ctx.beginPath();
        ctx.moveTo(-0.09, 0.39);
        ctx.lineTo(0.09, 0.39);
        ctx.lineTo(0.06, 0.76);
        ctx.lineTo(-0.06, 0.76);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
        ctx.restore();
    }

    drawSuspensionRig(world) {
        const ctx = this.ctx;
        const camera = this.camera;

        // Rail endpoints match the support slider's travel range.
        const left = { x: 0 };
        const right = { x: this.canvas.logicalWidth };

        const support = camera.toScreen(world.anchor.pos);
        const target = camera.toScreen({
            x: world.supportTarget,
            y: world.anchor.pos.y,
        });

        const unit = camera.scale;
        const railY = support.y - 0.28 * unit;

        ctx.save();

        // Vertical guide posts for the moving crossbeam.
        if (world.verticalEnabled) {
            ctx.strokeStyle = "#526467";
            ctx.lineWidth = 0.12 * unit;

            const inset = Math.min(48, right.x * 0.026);
            const top = Math.min(railY, this.chamberBannerHeight ?? 0);
            const bottom = Math.max(top, railY + 0.28 * unit);
            ctx.beginPath();
            for (const x of [inset, right.x - inset]) {
                ctx.moveTo(x, top);
                ctx.lineTo(x, bottom);
            }
            ctx.stroke();
        }

        // Modern recovery equipment against the chamber backdrop.
        ctx.fillStyle = "#36464b";
        ctx.fillRect(
            left.x - 0.18 * unit,
            railY - 0.10 * unit,
            right.x - left.x + 0.36 * unit,
            0.20 * unit
        );

        ctx.strokeStyle = "#b8c2be";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(left.x, railY);
        ctx.lineTo(right.x, railY);
        ctx.stroke();

        // End stops.
        ctx.fillStyle = "#9b783c";
        for (const x of [left.x, right.x]) {
            ctx.fillRect(
                x - 0.08 * unit,
                railY - 0.20 * unit,
                0.16 * unit,
                0.40 * unit
            );
        }

        // Requested position marker.
        if (!world.conservativeMode) {
            ctx.fillStyle = "#28656a";
            ctx.beginPath();
            ctx.moveTo(target.x, railY - 0.28 * unit);
            ctx.lineTo(target.x - 0.12 * unit, railY - 0.48 * unit);
            ctx.lineTo(target.x + 0.12 * unit, railY - 0.48 * unit);
            ctx.closePath();
            ctx.fill();
        }

        if (world.claw?.sarcophagus) {
            const spacing = world.claw.lineSpacing * unit;
            const leftDrum = support.x - spacing;
            const rightDrum = support.x + spacing;
            const halfHeight = .17 * unit;
            ctx.fillStyle = "#633b26";
            ctx.fillRect(leftDrum, railY - halfHeight, 2 * spacing, 2 * halfHeight);
            ctx.strokeStyle = "#c79559";
            ctx.lineWidth = .06 * unit;
            ctx.beginPath();
            ctx.moveTo(leftDrum, railY - halfHeight);
            ctx.lineTo(rightDrum, railY - halfHeight);
            ctx.moveTo(leftDrum, railY + halfHeight);
            ctx.lineTo(rightDrum, railY + halfHeight);
            for (const x of [leftDrum, support.x]) {
                ctx.moveTo(x, railY - halfHeight);
                ctx.lineTo(x + spacing, railY + halfHeight);
                ctx.moveTo(x, railY + halfHeight);
                ctx.lineTo(x + spacing, railY - halfHeight);
            }
            ctx.stroke();
            for (const x of [leftDrum, rightDrum]) {
                ctx.fillStyle = "#bd9148";
                ctx.fillRect(x - .23 * unit, railY - .17 * unit, .46 * unit, .34 * unit);
                this.drawWinchDrum(x, railY, unit, world.length);
                ctx.strokeStyle = "#493b27";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(x, railY + halfHeight);
                ctx.lineTo(x, support.y);
                ctx.stroke();
            }
            ctx.restore();
            return;
        }

        // Carriage follows the actual support, not the target.
        ctx.fillStyle = "#bd9148";
        ctx.strokeStyle = "#493b27";
        ctx.lineWidth = 2;

        ctx.fillRect(
            support.x - 0.23 * unit,
            railY - 0.16 * unit,
            0.46 * unit,
            0.32 * unit
        );

        ctx.strokeRect(
            support.x - 0.23 * unit,
            railY - 0.16 * unit,
            0.46 * unit,
            0.32 * unit
        );

        // Render rotation from actual payout, including slowing and reversal.
        if (world.liftLevel && Number.isFinite(world.length)) {
            this.drawWinchDrum(support.x, railY, unit, world.length);
        }

        // Hanger joins the carriage to the physical rope endpoint.
        ctx.beginPath();
        ctx.moveTo(support.x, railY + 0.16 * unit);
        ctx.lineTo(support.x, support.y);
        ctx.stroke();

        ctx.restore();
    }

    drawWinchDrum(x, y, scale, length) {
        const ctx = this.ctx;
        const radius = .16 * scale;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-length / .16);
        ctx.fillStyle = "#49382d";
        ctx.strokeStyle = "#f1cd87";
        ctx.lineWidth = Math.max(1, .025 * scale);
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-radius * .77, 0);
        ctx.lineTo(radius * .77, 0);
        ctx.moveTo(0, -radius * .77);
        ctx.lineTo(0, radius * .77);
        ctx.stroke();
        ctx.restore();
    }

    // Assignment 13: a physically calibrated reference, not a gameplay mechanic.
    // camera.scale is canvas logical pixels per meter, including zoom changes.
    clipChamber() {
        const { logicalWidth, chamberTopY = 0, groundBandY = this.canvas.logicalHeight } = this.canvas;
        this.ctx.beginPath();
        this.ctx.rect(0, chamberTopY, logicalWidth, Math.max(0, groundBandY - chamberTopY));
        this.ctx.clip();
    }

    drawDistanceScale() {
        const ctx = this.ctx;
        const pixelsPerMeter = this.camera.scale;
        if (!Number.isFinite(pixelsPerMeter) || pixelsPerMeter <= 0) return;

        const canvasWidth = this.canvas.logicalWidth;
        const canvasHeight = this.canvas.logicalHeight;
        if (!(canvasWidth > 0 && canvasHeight > 0)) return;

        const length = pixelsPerMeter; // Exactly one simulated meter.
        const right = canvasWidth - 24;
        const left = right - length;
        const top = 166; // Below the chamber banner, above interactive scene controls.
        if (left < 12 || top + 30 > canvasHeight) return;

        ctx.save();
        ctx.fillStyle = "rgba(17, 39, 42, 0.85)";
        ctx.fillRect(left - 12, top - 28, length + 24, 53);
        ctx.strokeStyle = "#fff1c8";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(left, top);
        ctx.lineTo(right, top);
        ctx.moveTo(left, top - 7);
        ctx.lineTo(left, top + 7);
        ctx.moveTo(right, top - 7);
        ctx.lineTo(right, top + 7);
        ctx.stroke();
        ctx.fillStyle = "#fff1c8";
        ctx.font = '700 14px "Cinzel Decorative", Georgia, serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("1 m", (left + right) / 2, top - 16);
        ctx.restore();
    }

    draw(world) {
        const ctx = this.ctx;
        const camera = this.camera;

        this.recordTrails(world);

        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        ctx.setTransform(
            this.canvas.width / this.canvas.logicalWidth, 0,
            0, this.canvas.height / this.canvas.logicalHeight,
            0, 0
        );
        if (world.liftLevel) {
            this.drawCachedChamberBackdrop();
        } else if (world.rope || world.sceneKind === "box") {
            this.drawChamberBackdrop(
                world.sceneKind === "box" ? world.bounds : null
            );
        }

        if (world.liftLevel) {
            ctx.save();
            this.clipChamber();
        }
        // Draw the walls for scenes that have boundaries.
        if (world.bounds !== null) {
            const bounds = world.bounds;
            const topLeft = camera.toScreen({
                x: bounds.xMin,
                y: bounds.yMax,
            });

            ctx.strokeStyle = "#333";
            ctx.lineWidth = 2;

            ctx.strokeRect(
                topLeft.x,
                topLeft.y,
                (bounds.xMax - bounds.xMin) * camera.scale,
                (bounds.yMax - bounds.yMin) * camera.scale
            );
        }

        // Draw trails behind the bodies.
        if (this.showTrails) {
            ctx.save();
            ctx.globalAlpha = 0.55;
            ctx.lineWidth = 1.5;

            world.bodies.forEach((body, index) => {
                const points = this.trails.get(body.id);
                if (!points || points.length < 2) return;

                ctx.strokeStyle = this.colors[index % this.colors.length];
                ctx.beginPath();

                points.forEach((point, pointIndex) => {
                    const screen = camera.toScreen(point);

                    if (pointIndex === 0) {
                        ctx.moveTo(screen.x, screen.y);
                    } else {
                        ctx.lineTo(screen.x, screen.y);
                    }
                });

                ctx.stroke();
            });

            ctx.restore();
        }

        // Draw spring connections behind the bodies.
        ctx.strokeStyle = "#777";
        ctx.lineWidth = 2;

        for (const force of world.forces) {
            if (!(force instanceof Spring)) continue;

            const start = camera.toScreen(force.a.pos);
            const end = camera.toScreen(force.b.pos);

            ctx.beginPath();
            ctx.moveTo(start.x, start.y);
            ctx.lineTo(end.x, end.y);
            ctx.stroke();
        }

        // Delivery zone: a target region, not a physical wall.
        if (world.delivery && !world.conservativeMode) {
            const goal = world.delivery;
            const z = goal.zone;
            const corner = camera.toScreen({
                x: z.xMin,
                y: z.yMax,
            });

            const width = (z.xMax - z.xMin) * camera.scale;
            const height = (z.yMax - z.yMin) * camera.scale;

            ctx.save();
            ctx.fillStyle = goal.won
                ? "rgba(46, 125, 50, 0.35)"
                : "rgba(46, 125, 50, 0.12)";
            ctx.strokeStyle = "#2e7d32";
            ctx.lineWidth = 2;

            ctx.fillRect(corner.x, corner.y, width, height);
            ctx.setLineDash([6, 4]);
            ctx.strokeRect(corner.x, corner.y, width, height);
            const centerZone = goal.getCenterZone(world.load.radius);
            if (centerZone.xMin < centerZone.xMax && centerZone.yMin < centerZone.yMax) {
                const innerCorner = camera.toScreen({
                    x: centerZone.xMin,
                    y: centerZone.yMax,
                });
                ctx.setLineDash([]);
                ctx.strokeStyle = "#e9cb83";
                ctx.strokeRect(
                    innerCorner.x,
                    innerCorner.y,
                    (centerZone.xMax - centerZone.xMin) * camera.scale,
                    (centerZone.yMax - centerZone.yMin) * camera.scale
                );
            }
            ctx.setLineDash([]);

            ctx.fillStyle = "#173f66";
            ctx.font = '700 14px "Cinzel Decorative", Georgia, serif';
            if (!world.craneControlled || goal.inside || goal.won) {
                ctx.fillText(goal.guidance, corner.x, corner.y - 10);
            }
            ctx.fillStyle = "#205b25";

            const progress = goal.heldTime / goal.requiredTime;
            ctx.fillRect(
                corner.x,
                corner.y + height + 6,
                width * progress,
                5
            );
            if (goal.won) {
                ctx.fillStyle = "#205b25";
                ctx.font = '700 16px "Cinzel Decorative", Georgia, serif';
                ctx.textAlign = "center";
                ctx.fillText(
                    "DONE!",
                    corner.x + width / 2,
                    corner.y + height + 32
                );
            }
            ctx.restore();
        }

        // Draw the suspension rope behind its endpoints.
        if (world.rope) {
            this.drawSuspensionRig(world);

            if (world.ropeState !== "broken") {
                const start = camera.toScreen(world.rope.a.pos);
                const ropeEnd = world.liftLevel && !world.claw
                    ? { x: world.load.pos.x, y: world.load.pos.y + world.load.radius + .17 }
                    : world.rope.b.pos;
                const end = camera.toScreen(ropeEnd);

                ctx.save();
                ctx.strokeStyle = "#76552b";
                ctx.lineWidth = 3;
                if (world.claw?.sarcophagus) {
                    for (const side of [-1, 1]) {
                        const dx = side * world.claw.lineSpacing * camera.scale;
                        ctx.beginPath();
                        ctx.moveTo(start.x + dx, start.y);
                        ctx.lineTo(end.x + dx, end.y);
                        ctx.stroke();
                    }
                } else {
                    ctx.beginPath();
                    ctx.moveTo(start.x, start.y);

                    if (world.ropeState === "slack") {
                        const distance = Math.hypot(
                            world.load.pos.x - world.anchor.pos.x,
                            world.load.pos.y - world.anchor.pos.y
                        );

                        // Visual slack curve; not a simulated massive rope.
                        const sag = Math.min(
                            100,
                            Math.max(12, (world.length - distance) * camera.scale)
                        );

                        ctx.quadraticCurveTo(
                            (start.x + end.x) / 2 + sag * 0.35,
                            (start.y + end.y) / 2 + sag,
                            end.x,
                            end.y
                        );
                    } else {
                        ctx.lineTo(end.x, end.y);
                    }

                    ctx.stroke();
                }
                ctx.restore();
            }
        }

        if (world.liftLevel && !world.claw && world.rope) {
            const elapsed = world.ropeState === "broken" ? world.time - world.breakTime : 0;
            if (elapsed < .25) {
                const eye = camera.toScreen({ x: world.load.pos.x, y: world.load.pos.y + world.load.radius });
                const unit = camera.scale;
                const spread = .045 + .14 * Math.min(1, elapsed / .15);
                ctx.save();
                ctx.translate(eye.x, eye.y);
                ctx.scale(unit, unit);
                ctx.strokeStyle = "#8ccad1";
                ctx.lineWidth = .043;
                ctx.beginPath();
                ctx.moveTo(-spread, .02);
                ctx.lineTo(-.14, -.10);
                ctx.lineTo(0, -.17);
                ctx.lineTo(.14, -.10);
                ctx.lineTo(spread, .02);
                ctx.stroke();
                ctx.restore();
            }
        }

        // Draw the current body positions.
        world.bodies.forEach((body, index) => {
            const screen = camera.toScreen(body.pos);
            const radiusPixels = body.radius * camera.scale;
            if (world.rope && body === world.load) {
                if (world.claw?.sarcophagus) return;
                this.drawArtifact(body);

                ctx.fillStyle = "#30271c";
                ctx.font = '700 14px "Cinzel Decorative", Georgia, serif';
                ctx.fillText(
                    "Death mask",
                    screen.x + radiusPixels + 8,
                    screen.y + 5
                );

                return; // Skip the ordinary circle for this body only.
            }

            ctx.beginPath();
            ctx.arc(screen.x, screen.y, radiusPixels, 0, 2 * Math.PI);

            ctx.fillStyle = body.isStatic
                ? "#666"
                : this.colors[index % this.colors.length];

            ctx.fill();

            ctx.strokeStyle = "#333";
            ctx.lineWidth = 1;
            ctx.stroke();

            if (body.name) {
                ctx.fillStyle = "#333";
                ctx.font = '700 14px "Cinzel Decorative", Georgia, serif';
                ctx.fillText(
                    body.name,
                    screen.x + radiusPixels + 8,
                    screen.y + 5
                );
            }
        });

        if (world.liftLevel) ctx.restore();

        // Render the measured reference on top of the scene.
        this.drawDistanceScale();
    }
}