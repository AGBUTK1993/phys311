// Segments use column and row grid lines, measured from the top left.
const layouts = {
    "limestone-passages": {
        columns: 8, rows: 6, entrance: 4, exit: 5,
        segments: [
            [0,1,2,1],[2,1,2,2],[0,2,1,2],[2,2,4,2],[3,1,3,2],
            [4,0,4,1],[4,1,5,1],[6,0,6,1],[7,1,8,1],[7,1,7,4],
            [6,2,7,2],[5,2,5,4],[2,3,7,3],[1,3,1,5],[0,5,2,5],
            [2,4,2,5],[3,3,3,5],[4,3,4,5],[5,5,5,6],[6,4,6,6],[6,5,7,5],
        ],
    },
    "pedestal-gallery": {
        columns: 12, rows: 8, entrance: 3, exit: 4, pedestalHeight: .9,
        segments: [
            [2,0,2,1],[1,1,2,1],[1,1,1,2],[3,0,3,2],[2,2,3,2],[3,1,4,1],
            [5,0,5,2],[4,2,5,2],[7,0,7,1],[6,1,7,1],[8,1,10,1],
            [10,0,10,2],[11,1,12,1],[0,3,1,3],[0,4,1,4],[1,4,1,5],
            [2,3,2,6],[2,5,3,5],[3,3,3,5],[3,3,4,3],[4,3,4,4],
            [4,4,5,4],[5,3,5,5],[5,3,6,3],[6,2,6,4],[6,4,7,4],
            [7,2,7,7],[8,2,8,3],[9,2,9,3],[8,3,10,3],[10,3,10,6],
            [9,4,10,4],[11,2,11,5],[11,4,12,4],[10,5,11,5],[10,6,11,6],
            [0,7,1,7],[1,6,1,7],[1,6,4,6],[4,5,4,7],[3,7,6,7],
            [5,6,5,7],[5,6,6,6],[6,5,6,6],[7,6,8,6],[8,4,8,7],
            [9,5,9,8],[2,7,2,8],[10,7,10,8],[11,7,11,8],
        ],
    },
};

export function createReferenceMaze(id, radius, floor) {
    const layout = layouts[id];
    if (!layout) return null;
    const {columns, rows, entrance, exit, pedestalHeight = 0} = layout;
    const cell = 1.08;
    const left = 3 - columns * cell / 2;
    const right = left + columns * cell;
    const bottom = floor - radius;
    const y = row => bottom + (rows - row) * cell;
    const segments = [
        ...layout.segments,
        [0,rows,columns,rows],
        [0,0,0,entrance], [0,entrance+1,0,rows],
        [columns,0,columns,exit], [columns,exit+1,columns,rows],
    ];
    const thickness = .09;
    const obstacles = segments.map(([a,b,c,d]) => ({
        x: left + Math.min(a,c) * cell - thickness/2,
        y: Math.min(y(b),y(d)) - thickness/2,
        w: Math.abs(a-c)*cell + thickness,
        h: Math.abs(b-d)*cell + thickness,
    }));
    const maximumAnchorY = y(0) - .26;
    // The full-width lintel meets the cornice and closes the route above the maze.
    obstacles.push({
        x: left - thickness / 2,
        y: y(0) - thickness / 2,
        w: right - left + thickness,
        h: maximumAnchorY + .45 - y(0) + thickness,
    });
    return {
        obstacles, cell, left, right, bottom,
        startX: left - .62, startY: y(entrance + .5),
        exitY: y(exit + .5), pedestalHeight,
        pad: { left: right - 3 + 1.55, right: right - 3 + 2.61 },
        maximumAnchorY,
    };
}
