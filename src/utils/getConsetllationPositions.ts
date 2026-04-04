import { ConstellationSchema } from "./constellationSchemaAlgo";
export function getConstellationPositions(
    schema: ConstellationSchema,
    centerX = 600,
    centerY = 300
  ) {
    const positions: { [key: string]: { x: number; y: number } } = {};
    const factCount = schema.factTables.length;
    const dimCount = schema.dimensionTables.length;

    // Rectangle parameters
    const minWidth = 400;
    const minHeight = 400;
    const width = Math.max(minWidth, 650 * factCount); // width grows with facts
    const height = Math.max(minHeight, 150 * Math.max(1, dimCount)); // height grows with dimensions
    const halfWidth = width / 2;
    const halfHeight = height / 2;
    const factSpacing = width / (factCount + 1); // spacing for fact tables
    const factY = centerY; // all facts on the horizontal center

    // Place fact tables in a horizontal line inside the rectangle
    schema.factTables.forEach((name: string, i: number) => {
      const x = centerX - halfWidth + factSpacing * (i + 1);
      positions[name] = {
        x,
        y: factY,
      };
    });

    // Place dimension tables evenly on the border of the rectangle
    if (dimCount > 0) {
      // Calculate how many per side (try to balance)
      const perSide = Math.ceil(dimCount / 4);
      schema.dimensionTables.forEach((name: string, i: number) => {
        let x, y;
        const side = Math.floor(i / perSide);
        const posOnSide = i % perSide;
        // Spacing for each side
        const hSpacing = width / (perSide + 1);
        const vSpacing = height / (perSide + 1);
        switch (side) {
          case 0: // Top side (left to right)
            x = centerX - halfWidth + hSpacing * (posOnSide + 1);
            y = centerY - halfHeight;
            break;
          case 1: // Right side (top to bottom)
            x = centerX + halfWidth;
            y = centerY - halfHeight + vSpacing * (posOnSide + 1);
            break;
          case 2: // Bottom side (right to left)
            x = centerX + halfWidth - hSpacing * (posOnSide + 1);
            y = centerY + halfHeight;
            break;
          case 3: // Left side (bottom to top)
            x = centerX - halfWidth;
            y = centerY + halfHeight - vSpacing * (posOnSide + 1);
            break;
          default:
            x = centerX;
            y = centerY;
        }
        positions[name] = { x, y };
      });
    }

    return positions;
  }