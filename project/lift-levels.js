
 // Chamber definitions only; physics remains in engine/suspension.js.
export const LIFT_LEVELS = [
    {
        id: "first-delivery",
        name: "1 — First delivery",
        hint: "Guide the artifact right and let its swing settle inside the zone.",
        startX: 0,
        theta: 0.2,
        dampingRate: 0.35,

        artifact: {
            id: "practice-load-1",
            name: "Training artifact",

            // Physical properties currently used by the simulation.
            mass: 2,

            // Dimensions are expressed in metres.
            // The current training artifact is modeled as a disk.
            geometry: {
                type: "disk",
                radius: 0.22,
            },
        },

        ropeBreakingStrength: 22,

        pedestal: {
            id: "first-delivery-pedestal",
            x: 2.0,
            topY: -1.35,
            width: 0.70,
            height: 0.35,
        },

        zone: {
            xMin: 1.2,
            xMax: 2.8,
            yMin: -1.6,
            yMax: -0.4,
        },
    },

    {
        id: "return-passage",
        name: "2 — Return passage",
        hint: "Deliver to the left. The narrower zone rewards gentle corrections.",
        startX: 2,
        theta: -0.15,
        dampingRate: 0.35,

        artifact: {
            id: "practice-load-2",
            name: "Passage artifact",

            // Physical properties currently used by the simulation.
            mass: 2,

            // Dimensions are expressed in metres.
            // The current training artifact is modeled as a disk.
            geometry: {
                type: "disk",
                radius: 0.22,
            },
        },

        ropeBreakingStrength: 22,

        pedestal: {
            id: "return-passage-pedestal",
            x: -2.3,
            topY: -1.35,
            width: 0.60,
            height: 0.35,
        },

        zone: {
            xMin: -2.8,
            xMax: -1.8,
            yMin: -1.6,
            yMax: -0.4,
        },
    },

    {
        id: "steady-hands",
        name: "3 — Steady hands",
        hint: "Guide the claw to the cargo eye with A/D and U/J. Press E to arm the claw, then line up with the pickup ring and let it settle. Lift and move right, set the cargo gently on the green mat, then press E to release.",
        startX: -2.5,
        theta: 0.1,
        dampingRate: 0.18,

        artifact: {
            id: "practice-load-3",
            name: "Precision artifact",

            // Physical properties currently used by the simulation.
            mass: 2,

            // Dimensions are expressed in metres.
            // The current training artifact is modeled as a disk.
            geometry: {
                type: "disk",
                radius: 0.22,
            },
        },

        ropeBreakingStrength: 36,

        pedestal: {
            id: "steady-hands-pedestal",
            x: 2.4,
            topY: -1.35,
            width: 0.40,
            height: 0.35,
        },

        // Deliberately gentler gearing for a precision chamber.
        winchGears: [
            {
                name: "Fine",
                speed: 0.15,
                acceleration: 0.20
            },
            {
                name: "Normal",
                speed: 0.35,
                acceleration: 0.65
            },
            {
                name: "Fast",
                speed: 0.70,
                acceleration: 1.80
            }
        ],

        zone: {
            xMin: 2.0,
            xMax: 2.8,
            yMin: -1.6,
            yMax: -0.4,
        },
    },

    {
        id: "upper-gallery",
        horizontalJogSpeed: .5,
        name: "4 — Upper gallery",
        hint: "Raise the artifact through the upper opening, lower it for the next opening, then raise it to the delivery zone. The artifact must fit entirely through each opening.",
        startX: -2,
        theta: 0.1,
        dampingRate: 0.35,
        verticalEnabled: true,

        artifact: {
            id: "practice-load-4",
            name: "Gallery artifact",

            // Physical properties currently used by the simulation.
            mass: 2,

            // Dimensions are expressed in metres.
            // The current training artifact is modeled as a disk.
            geometry: {
                type: "disk",
                radius: 0.22,
            },
        },

        ropeBreakingStrength: 22,

        pedestal: {
            id: "upper-gallery-pedestal",
            x: 2.0,
            topY: 0.85,
            width: 0.70,
            height: 0.35,
        },

        zone: {
            xMin: 1.2,
            xMax: 2.8,
            yMin: 0.6,
            yMax: 1.8,
        },
    },
    {
        id: "claw-labyrinth",
        horizontalJogSpeed: .5,
        name: "5 — Claw Labyrinth",
        hint: "Move the trolley with A/D and the rail with W/S. U/J adjusts payout. Arm the claw with E. Carry the artifact over the first pier, under the lintel and over the last pier.",
        startX: -2, theta: 0, dampingRate: .35, verticalEnabled: true,
        clawTutorial: "maze",
        artifact: { id: "maze-artifact", name: "Labyrinth artifact", mass: 1.25,
            geometry: { type: "disk", radius: .22 } },
        ropeBreakingStrength: 40,
        pedestal: { id: "maze-mat", x: 2, topY: -1.57, width: 1.3, height: .2 },
        zone: { xMin: 1.35, xMax: 2.65, yMin: -1.59, yMax: -1.1 }
    },
    {
        id: "sarcophagus-lift",
        name: "6 — Sarcophagus Lift",
        hint: "Align the hooks over the cradle. Attach the head rope with E. Attach the foot rope too, or lift carefully on the head rope alone.",
        startX: -2, theta: 0, dampingRate: .35, verticalEnabled: true,
        clawTutorial: "sarcophagus",
        artifact: { id: "training-sarcophagus", name: "Training sarcophagus", mass: 4,
            geometry: { type: "disk", radius: .79 } },
        ropeBreakingStrength: 82,
        pedestal: { id: "sarcophagus-mat", x: 2, topY: -1.56, width: 1.7, height: .25 },
        zone: { xMin: 1.15, xMax: 2.85, yMin: -1.85, yMax: -.8 },
        winchGears: [
            { name: "Fine", speed: .16, acceleration: .2 },
            { name: "Normal", speed: .35, acceleration: .65 },
            { name: "Fast", speed: .7, acceleration: 1.8 }
        ]
    },
    {
        id: "limestone-passages",
        horizontalJogSpeed: .5, name: "7 — Limestone Passages",
        hint: "Carry the artifact through the marked entrance and exit, then set it down on the mat.",
        startX: -3, theta: 0, dampingRate: .35, verticalEnabled: true,
        clawTutorial: "reference-maze",
        artifact: { id: "limestone-passages-artifact", name: "Maze artifact", mass: 1.25,
            geometry: { type: "disk", radius: .14 } },
        ropeBreakingStrength: 52,
        pedestal: { id: "limestone-passages-pad", x: 4, topY: -1.5, width: 1, height: .2 },
        zone: { xMin: 3.5, xMax: 4.5, yMin: -1.6, yMax: -1.2 },
    },
    {
        id: "pedestal-gallery",
        horizontalJogSpeed: .5, name: "8 — Pedestal Gallery",
        hint: "Carry the artifact through the limestone maze and release it on the raised blue pedestal.",
        startX: -3, theta: 0, dampingRate: .35, verticalEnabled: true,
        clawTutorial: "reference-maze",
        artifact: { id: "pedestal-gallery-artifact", name: "Maze artifact", mass: 1.25,
            geometry: { type: "disk", radius: .14 } },
        ropeBreakingStrength: 52,
        pedestal: { id: "pedestal-gallery-pad", x: 4, topY: -1.5, width: 1, height: .2 },
        zone: { xMin: 3.5, xMax: 4.5, yMin: -1.6, yMax: -1.2 },
    },
];