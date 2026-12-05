// Prototype gameplay targets in simulated seconds.
export const parTimes = {
    "first-delivery": 18,
    "return-passage": 24,
    "steady-hands": 42,
    "upper-gallery": 38,
    "claw-labyrinth": 65,
    "sarcophagus-lift": 55,
    "limestone-passages": 110,
    "pedestal-gallery": 155
};

const clamp = value => Math.max(0, Math.min(1, value));

export function scoreDelivery(chamberId, { simulatedTime, peakTension, maxSwingDegrees }, breakStrength) {
    const par = parTimes[chamberId];
    if (!par || breakStrength <= 0) return null;
    const tension = 50 * clamp(1 - (peakTension / breakStrength - .9) / .1);
    const swing = 30 * clamp(1 - (maxSwingDegrees - 10) / 45);
    const time = 20 * clamp(par / Math.max(par, simulatedTime));
    const percent = Math.round(tension + swing + time);
    const title = percent >= 95 ? "IMHOTEP: Master of the Maze"
        : percent >= 80 ? "Keeper of Ma’at"
        : percent >= 60 ? "Ptah: Master Craftsman"
        : "Merer: Builder of the Crew";
    return { percent, title, tension, swing, time };
}

export function formatChamberTime(seconds) {
    const tenths = Math.floor(Math.max(0, seconds) * 10);
    return Math.floor(tenths / 600) + ":" + String(Math.floor(tenths / 10) % 60).padStart(2, "0")
        + "." + tenths % 10;
}
