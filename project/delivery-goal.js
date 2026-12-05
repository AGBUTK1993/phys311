// Game rules belong outside the physics engine.
export class DeliveryGoal {
    constructor() {
        this.zone = {
            xMin: 1.2,
            xMax: 2.8,
            yMin: -1.6,
            yMax: -0.4,
        };

        this.speedLimit = 0.2;
        this.requiredTime = 1;
        this.heldTime = 0;
        this.inside = false;
        this.speed = 0;
        this.won = false;
    }

    getCenterZone(radius) {
        return {
            xMin: this.zone.xMin + radius,
            xMax: this.zone.xMax - radius,
            yMin: this.zone.yMin + radius,
            yMax: this.zone.yMax - radius,
        };
    }

    get guidance() {
        if (this.won) return "Delivered!";
        if (!this.inside) return "Guide the artifact center into the inner box.";
        if (this.speed >= this.speedLimit) return "Let the artifact settle.";
        return `Hold steady: ${this.heldTime.toFixed(2)} / ${this.requiredTime.toFixed(2)} s`;
    }

    update(body, dt) {
        if (this.won) return;

        const z = this.zone;
        const r = body.radius;

        this.inside =
            body.pos.x - r >= z.xMin &&
            body.pos.x + r <= z.xMax &&
            body.pos.y - r >= z.yMin &&
            body.pos.y + r <= z.yMax;

        this.speed = Math.hypot(body.vel.x, body.vel.y);

        if (this.inside && this.speed < this.speedLimit) {
            this.heldTime = Math.min(
                this.requiredTime,
                this.heldTime + dt
            );
        } else {
            this.heldTime = 0;
        }

        this.won =
            this.heldTime >= this.requiredTime - 1e-12;
    }
}