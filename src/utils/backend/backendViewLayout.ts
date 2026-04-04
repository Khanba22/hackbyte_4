import { Node, Edge } from "@xyflow/react";
import { BackendModel, BackendFunction } from "@/data/backendViewData";

export interface LayoutConfig {
  modelNodeWidth: number;
  modelNodeHeight: number;
  functionNodeWidth: number;
  functionNodeHeight: number;
  viewportPadding: number; // Padding around entire layout
  maxColumns: number; // Maximum columns in grid layout
  // Base spacing multipliers (will be adjusted dynamically)
  baseFunctionGapMultiplier: number; // Base multiplier for function gaps
  baseClusterSpacingMultiplier: number; // Base multiplier for cluster spacing
  baseModelFunctionGapMultiplier: number; // Base multiplier for model-function gap
}

const DEFAULT_CONFIG: LayoutConfig = {
  modelNodeWidth: 200,
  modelNodeHeight: 120,  // gap between function and parent
  functionNodeWidth: 180,
  functionNodeHeight: 60,
  viewportPadding: 450,
  maxColumns: 4,
  baseFunctionGapMultiplier: 0.5, // 50% of function node width as base
  baseClusterSpacingMultiplier: 0.2, // 20% of average cluster width as base
  baseModelFunctionGapMultiplier: 0.8, // 80% of model height as base (significantly increased for larger gap)
};

/**
 * Generate random height variation for nodes to avoid perfect alignment
 */
function getRandomHeightVariation(minVariation: number = 10, maxVariation: number = 20): number {
  // Generate random variation between -maxVariation and -minVariation OR +minVariation and +maxVariation
  const negative = Math.random() < 0.5;
  const variation = minVariation + Math.random() * (maxVariation - minVariation);
  return negative ? -variation : variation;
}

/**
 * Calculate text length factor for spacing
 */
function getTextLengthFactor(text: string, baseLength: number = 10): number {
  const length = text.length;
  // Normalize: longer text = more spacing needed
  return Math.max(0.8, Math.min(1.5, length / baseLength));
}

/**
 * Calculate dynamic spacing between function nodes
 */
function calculateFunctionGap(
  func1: { method: string; name: string },
  func2: { method: string; name: string },
  functionNodeWidth: number,
  baseMultiplier: number
): number {
  // Base gap from node width
  const baseGap = functionNodeWidth * baseMultiplier;
  
  // Factor in text length (longer names need more space)
  const func1Text = `${func1.method} ${func1.name}`;
  const func2Text = `${func2.method} ${func2.name}`;
  const avgTextLength = (func1Text.length + func2Text.length) / 2;
  const textFactor = getTextLengthFactor(func1Text + func2Text, 20);
  
  // Factor in method type (some methods might need more visual separation)
  const methodFactor = func1.method === func2.method ? 1.0 : 1.1;
  
  return baseGap * textFactor * methodFactor;
}

/**
 * Calculate dynamic spacing between model clusters
 */
function calculateClusterSpacing(
  cluster1: ClusterDimensions,
  cluster2: ClusterDimensions,
  baseMultiplier: number
): number {
  // Base spacing from average cluster width
  const avgWidth = (cluster1.width + cluster2.width) / 2;
  const baseSpacing = avgWidth * baseMultiplier;
  
  // Factor in cluster size (larger clusters need more space)
  const sizeFactor = Math.max(cluster1.width, cluster2.width) / Math.min(cluster1.width, cluster2.width);
  const adjustedSizeFactor = Math.min(1.3, 1 + (sizeFactor - 1) * 0.2);
  
  // Factor in number of functions (more functions = more visual weight)
  const avgFunctionCount = (cluster1.functionCount + cluster2.functionCount) / 2;
  const functionCountFactor = 1 + (avgFunctionCount - 3) * 0.05; // +5% per function above 3
  
  return baseSpacing * adjustedSizeFactor * Math.max(0.9, functionCountFactor);
}

/**
 * Calculate dynamic gap between model and its functions
 */
function calculateModelFunctionGap(
  model: BackendModel,
  modelNodeHeight: number,
  functionCount: number,
  baseMultiplier: number
): number {
  // Base gap from model height
  const baseGap = modelNodeHeight * baseMultiplier ;
  
  // Factor in number of functions (more functions = more gap for clarity)
  const functionCountFactor = 1 + (functionCount - 3) * 0.1; // +10% per function above 3 (increased from 3%)
  
  // Factor in model name length (longer names might need more space)
  const nameLengthFactor = getTextLengthFactor(model.name, 8);
  
  // Ensure minimum gap of 60px for visual clarity
  const minimumGap = 60;
  const calculatedGap = baseGap * Math.max(0.9, functionCountFactor) * nameLengthFactor;
  
  return Math.max(minimumGap, calculatedGap);
}


/**
 * Calculate dimensions of a model cluster (model + functions)
 */
interface ClusterDimensions {
  width: number;
  height: number;
  functionCount: number;
}

/**
 * Get functions for a specific model by filtering functions array using modelsRequired
 */
export function getFunctionsForModel(
  modelId: string,
  allFunctions: BackendFunction[]
): BackendFunction[] {
  return allFunctions.filter(
    func => func.modelsRequired?.includes(modelId)
  );
}

function calculateClusterDimensions(
  model: BackendModel,
  functions: BackendFunction[],
  config: LayoutConfig
): ClusterDimensions {
  const modelFunctions = getFunctionsForModel(model.id, functions);
  const functionCount = modelFunctions.length;
  
  // Calculate dynamic gaps between functions
  let totalFunctionsGaps = 0;
  if (functionCount > 1) {
    for (let i = 0; i < functionCount - 1; i++) {
      const gap = calculateFunctionGap(
        modelFunctions[i],
        modelFunctions[i + 1],
        config.functionNodeWidth,
        config.baseFunctionGapMultiplier
      );
      totalFunctionsGaps += gap;
    }
  }
  
  // Calculate width: max of model width or total functions width
  const totalFunctionsWidth = functionCount * config.functionNodeWidth;
  const clusterWidth = Math.max(
    config.modelNodeWidth,
    totalFunctionsWidth + totalFunctionsGaps
  );
  
  // Calculate dynamic gap between model and functions
  const modelFunctionGap = calculateModelFunctionGap(
    model,
    config.modelNodeHeight,
    functionCount,
    config.baseModelFunctionGapMultiplier
  );
  
  // Calculate height: model + gap + functions (single row)
  const clusterHeight = 
    config.modelNodeHeight + 
    modelFunctionGap + 
    config.functionNodeHeight;
  
  return {
    width: clusterWidth,
    height: clusterHeight,
    functionCount,
  };
}


/**
 * Calculate optimal grid layout for model clusters
 */
interface GridLayout {
  columns: number;
  rows: number;
  cellWidth: number;
  cellHeight: number;
}

function calculateGridLayout(
  clusters: ClusterDimensions[],
  config: LayoutConfig
): GridLayout {
  const totalClusters = clusters.length;
  
  if (totalClusters === 0) {
    return { columns: 1, rows: 1, cellWidth: config.modelNodeWidth, cellHeight: config.modelNodeHeight };
  }
  
  // Calculate optimal columns (aim for roughly square grid, but respect maxColumns)
  const optimalColumns = Math.min(
    config.maxColumns,
    Math.max(1, Math.ceil(Math.sqrt(totalClusters)))
  );
  const rows = Math.ceil(totalClusters / optimalColumns);
  
  // Calculate cell dimensions based on largest cluster
  const maxClusterWidth = Math.max(...clusters.map((c) => c.width), config.modelNodeWidth);
  const maxClusterHeight = Math.max(...clusters.map((c) => c.height), config.modelNodeHeight);
  
  // Calculate average cluster spacing dynamically
  let avgClusterSpacing = 0;
  if (clusters.length > 1) {
    let totalSpacing = 0;
    let spacingCount = 0;
    for (let i = 0; i < clusters.length - 1; i++) {
      const spacing = calculateClusterSpacing(
        clusters[i],
        clusters[i + 1],
        config.baseClusterSpacingMultiplier
      );
      totalSpacing += spacing;
      spacingCount++;
    }
    avgClusterSpacing = spacingCount > 0 ? totalSpacing / spacingCount : maxClusterWidth * config.baseClusterSpacingMultiplier;
  } else {
    avgClusterSpacing = maxClusterWidth * config.baseClusterSpacingMultiplier;
  }
  
  const cellWidth = maxClusterWidth + avgClusterSpacing;
  const cellHeight = maxClusterHeight + avgClusterSpacing;
  
  return {
    columns: optimalColumns,
    rows,
    cellWidth,
    cellHeight,
  };
}

/**
 * Check if a rectangle overlaps with any existing node
 */
function checkCollision(
  x: number,
  y: number,
  width: number,
  height: number,
  existingNodes: Array<{ x: number; y: number; width: number; height: number }>,
  padding: number = 30 // Increased default padding for better separation
): boolean {
  for (const node of existingNodes) {
    // Check if rectangles overlap (with padding)
    if (
      x - padding < node.x + node.width + padding &&
      x + width + padding > node.x - padding &&
      y - padding < node.y + node.height + padding &&
      y + height + padding > node.y - padding
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Generate optimized backend view layout
 */
export function generateBackendViewLayout(
  models: BackendModel[],
  functions: BackendFunction[],
  config: Partial<LayoutConfig> = {}
): { nodes: Node[]; edges: Edge[] } {
  const finalConfig = { ...DEFAULT_CONFIG, ...config };
  const nodes: Node[] = [];
  const edges: Edge[] = [];
  
  // Step 1: Calculate cluster dimensions for all models
  const clusterDims = models.map((model) => ({
    model,
    dimensions: calculateClusterDimensions(model, functions, finalConfig),
  }));
  
  // Calculate max cluster height
  const maxClusterHeight = Math.max(...clusterDims.map((c) => c.dimensions.height), finalConfig.modelNodeHeight);
  
  // Step 2: Calculate optimal grid layout
  const grid = calculateGridLayout(
    clusterDims.map((c) => c.dimensions),
    finalConfig
  );
  
  // Step 3: Calculate total layout dimensions
  // Calculate average cluster spacing for dimensions
  let avgClusterSpacingForDims = 0;
  if (clusterDims.length > 1) {
    let totalSpacing = 0;
    let spacingCount = 0;
    for (let i = 0; i < clusterDims.length - 1; i++) {
      const spacing = calculateClusterSpacing(
        clusterDims[i].dimensions,
        clusterDims[i + 1].dimensions,
        finalConfig.baseClusterSpacingMultiplier
      );
      totalSpacing += spacing;
      spacingCount++;
    }
    avgClusterSpacingForDims = spacingCount > 0 ? totalSpacing / spacingCount : grid.cellWidth * 0.8;
  } else {
    avgClusterSpacingForDims = grid.cellWidth * 0.8;
  }
  
  const totalWidth = grid.columns * grid.cellWidth - avgClusterSpacingForDims;
  const totalHeight = grid.rows * grid.cellHeight - avgClusterSpacingForDims;
  
  // Step 4: Center the grid in viewport (or start from padding)
  const startX = finalConfig.viewportPadding;
  const startY = finalConfig.viewportPadding;
  
  // Step 5: Position model clusters in grid
  const modelPositions = new Map<string, { x: number; y: number; width: number; height: number }>();
  const allNodeBounds: Array<{ x: number; y: number; width: number; height: number }> = [];
  
  clusterDims.forEach(({ model, dimensions }, index) => {
    const row = Math.floor(index / grid.columns);
    const col = index % grid.columns;
    
    // Calculate cluster position in grid
    const clusterX = startX + col * grid.cellWidth;
    const clusterY = startY + row * grid.cellHeight;
    
    // Position model node (centered horizontally in cluster)
    const modelX = clusterX + (dimensions.width - finalConfig.modelNodeWidth) / 2;
    const modelY = clusterY + getRandomHeightVariation(10, 20);
    
    // Store model position with dimensions
    const clusterBounds = {
      x: clusterX,
      y: clusterY,
      width: dimensions.width,
      height: dimensions.height,
    };
    
    modelPositions.set(model.id, {
      x: modelX,
      y: modelY,
      width: finalConfig.modelNodeWidth,
      height: dimensions.height,
    });
    
    // Add cluster bounds to collision detection list
    allNodeBounds.push(clusterBounds);
    
    const modelFunctions = getFunctionsForModel(model.id, functions);
    
    nodes.push({
      id: `model-${model.id}`,
      type: "backendModel",
      position: { x: modelX, y: modelY },
      draggable: true,
      data: {
        label: model.name,
        name: model.name,
        schema: model.schema,
        functions: modelFunctions,
      },
    });
    
    // Calculate dynamic gap between model and functions
    const modelFunctionGap = calculateModelFunctionGap(
      model,
      finalConfig.modelNodeHeight,
      dimensions.functionCount,
      finalConfig.baseModelFunctionGapMultiplier
    );
    
    // Position function nodes below model in horizontal line
    const functionY = modelY + finalConfig.modelNodeHeight + modelFunctionGap;
    
    // Calculate dynamic gaps between functions
    let totalFunctionsGaps = 0;
    const functionGaps: number[] = [];
    if (dimensions.functionCount > 1) {
      for (let i = 0; i < dimensions.functionCount - 1; i++) {
        const gap = calculateFunctionGap(
          modelFunctions[i],
          modelFunctions[i + 1],
          finalConfig.functionNodeWidth,
          finalConfig.baseFunctionGapMultiplier
        );
        functionGaps.push(gap);
        totalFunctionsGaps += gap;
      }
    }
    
    const totalFunctionsWidth = dimensions.functionCount * finalConfig.functionNodeWidth;
    const functionsStartX = clusterX + (dimensions.width - totalFunctionsWidth - totalFunctionsGaps) / 2;
    
    let functionX = functionsStartX;
    modelFunctions.forEach((func, funcIndex) => {
      // Add random height variation to avoid perfect alignment
      const heightVariation = getRandomHeightVariation(10, 20);
      const variedFunctionY = functionY + heightVariation;
      
      // Add function node bounds to collision detection
      allNodeBounds.push({
        x: functionX,
        y: variedFunctionY,
        width: finalConfig.functionNodeWidth,
        height: finalConfig.functionNodeHeight,
      });
      
      nodes.push({
        id: `function-${func.id}`,
        type: "backendFunction",
        position: { x: functionX, y: variedFunctionY },
        draggable: true,
        data: {
          label: `${func.method} ${func.name}`,
          method: func.method,
          name: func.name,
          description: func.description,
          steps: func.steps,
          parentModelId: `model-${model.id}`,
          expanded: func.expanded || false,
          services: func.services,
          parameters: func.parameters,
        },
      });
      
      // Create edge from model to function
      edges.push({
        id: `edge-${model.id}-${func.id}`,
        source: `model-${model.id}`,
        target: `function-${func.id}`,
        sourceHandle: `function-${func.id}`,
        targetHandle: "top",
        type: "smoothstep",
        animated: false,
        style: { stroke: "#6366f1", strokeWidth: 3 },
      });
      
      // Move to next function position with dynamic gap
      if (funcIndex < modelFunctions.length - 1) {
        functionX += finalConfig.functionNodeWidth + functionGaps[funcIndex];
      } else {
        functionX += finalConfig.functionNodeWidth;
      }
    });
  });
  
  return { nodes, edges };
}
