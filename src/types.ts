export type OptimizationSense = 'max' | 'min';

export interface Variable {
  id: string;
  name: string;
  symbol: string;
  c: number; // Objective coefficient
  min?: number;
  max?: number;
  description?: string;
}

export interface Constraint {
  id: string;
  name: string;
  coefficients: number[]; // Corresponds to each variable in order
  relation: '<=' | '>=' | '=';
  rhs: number; // b_i
  unit?: string;
  description?: string;
}

export interface LPProblem {
  id: string;
  title: string;
  category: string;
  description: string;
  sense: OptimizationSense;
  variables: Variable[];
  constraints: Constraint[];
  contextStory?: string;
  decisionAdvice?: string;
}

export interface SimplexTableau {
  m: number; // constraints
  n: number; // variables (including slacks/surplus)
  varNames: string[];
  basicVarIndices: number[]; // index of basic variable for row i
  matrix: number[][]; // (m+1) x (n+1), last row is reduced costs, last col is RHS
  bInverse: number[][]; // m x m
  cB: number[]; // cost coefficients of basic variables
  xStar: number[]; // optimal solution for original variables
  zStar: number; // optimal objective value
  reducedCosts: number[]; // sigma for all variables
  shadowPrices: number[]; // y_i^* for constraints
  status: 'optimal' | 'unbounded' | 'infeasible' | 'cycling';
  iterations: number;
}

export interface SensitivityAnalysis {
  cRanges: {
    varIndex: number;
    varName: string;
    isBasic: boolean;
    currentC: number;
    minC: number; // Allowable min
    maxC: number; // Allowable max
    allowableDecrease: number;
    allowableIncrease: number;
    formula: string;
  }[];
  bRanges: {
    constraintIndex: number;
    constraintName: string;
    currentB: number;
    minB: number; // Allowable min for feasibility
    maxB: number; // Allowable max for feasibility
    allowableDecrease: number;
    allowableIncrease: number;
    shadowPrice: number; // y_i^*
    formula: string;
  }[];
  // 100% Rule evaluation
  hundredPercentRule: {
    cTotalPercentage: number;
    cSatisfied: boolean;
    bTotalPercentage: number;
    bSatisfied: boolean;
  };
}

export interface Point2D {
  x: number;
  y: number;
  isOptimal?: boolean;
  label?: string;
  activeConstraints?: number[];
}

export interface FeasibleRegion2D {
  vertices: Point2D[];
  lines: {
    a1: number;
    a2: number;
    b: number;
    relation: string;
    name: string;
    id: string;
  }[];
  optimalPoint: Point2D | null;
  zStar: number;
  c1: number;
  c2: number;
  maxCoord: number;
  normalCone?: {
    rays: { dx: number; dy: number }[];
    angleMin: number;
    angleMax: number;
  };
}

export interface ParametricPoint {
  theta: number;
  zStar: number;
  basis: string;
  slope: number; // d z / d theta
  xStar: number[];
}

export interface DualSimplexStep {
  stepIndex: number;
  description: string;
  leavingVar: string;
  enteringVar: string;
  tableau: number[][];
  basicVars: string[];
  z: number;
}
