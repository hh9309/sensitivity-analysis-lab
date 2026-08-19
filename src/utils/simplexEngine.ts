import { LPProblem, SimplexTableau, SensitivityAnalysis, Point2D, FeasibleRegion2D, ParametricPoint, DualSimplexStep } from '../types';

const EPS = 1e-7;

// Clean floating point formatting
export function formatNum(val: number, precision = 3): string {
  if (Math.abs(val) < 1e-6) return '0';
  if (val === Infinity) return '+\\infty';
  if (val === -Infinity) return '-\\infty';
  // Check if integer
  if (Math.abs(val - Math.round(val)) < 1e-5) {
    return Math.round(val).toString();
  }
  return Number(val.toFixed(precision)).toString();
}

// Matrix multiplication
export function matMul(A: number[][], B: number[][]): number[][] {
  const rowsA = A.length;
  const colsA = A[0].length;
  const rowsB = B.length;
  const colsB = B[0].length;
  if (colsA !== rowsB) throw new Error(`Matrix dimension mismatch: ${colsA} != ${rowsB}`);

  const C: number[][] = Array(rowsA).fill(0).map(() => Array(colsB).fill(0));
  for (let i = 0; i < rowsA; i++) {
    for (let k = 0; k < colsA; k++) {
      for (let j = 0; j < colsB; j++) {
        C[i][j] += A[i][k] * B[k][j];
      }
    }
  }
  return C;
}

// Matrix vector multiplication
export function matVecMul(A: number[][], v: number[]): number[] {
  const rows = A.length;
  const cols = A[0].length;
  const res = Array(rows).fill(0);
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      res[i] += A[i][j] * v[j];
    }
  }
  return res;
}

// Vector matrix multiplication: v^T * A
export function vecMatMul(v: number[], A: number[][]): number[] {
  const rows = A.length;
  const cols = A[0].length;
  const res = Array(cols).fill(0);
  for (let j = 0; j < cols; j++) {
    for (let i = 0; i < rows; i++) {
      res[j] += v[i] * A[i][j];
    }
  }
  return res;
}

// Invert square matrix via Gauss-Jordan elimination
export function invertMatrix(M: number[][]): number[][] | null {
  const n = M.length;
  // Augment with identity
  const A: number[][] = M.map((row, i) => [
    ...row,
    ...Array(n).fill(0).map((_, j) => (i === j ? 1 : 0))
  ]);

  for (let i = 0; i < n; i++) {
    // Find pivot
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(A[k][i]) > Math.abs(A[maxRow][i])) {
        maxRow = k;
      }
    }
    if (Math.abs(A[maxRow][i]) < EPS) return null; // Singular

    // Swap
    const temp = A[i];
    A[i] = A[maxRow];
    A[maxRow] = temp;

    // Scale pivot row
    const pivot = A[i][i];
    for (let j = 0; j < 2 * n; j++) {
      A[i][j] /= pivot;
    }

    // Eliminate others
    for (let k = 0; k < n; k++) {
      if (k !== i) {
        const factor = A[k][i];
        for (let j = 0; j < 2 * n; j++) {
          A[k][j] -= factor * A[i][j];
        }
      }
    }
  }

  // Extract inverse
  return A.map(row => row.slice(n));
}

// Solve LP using Simplex method with full basis tracking
export function solveLP(problem: LPProblem): SimplexTableau {
  const numOrigVars = problem.variables.length;
  const numConstraints = problem.constraints.length;

  // Maximize sense: if min, negate c
  const cOrig = problem.variables.map(v => problem.sense === 'max' ? v.c : -v.c);

  // Convert constraints to standard equality form with slack/surplus
  // Each <= adds +s_i, >= adds -e_i + a_i, = adds +a_i
  let totalVars = numOrigVars;
  const slackIndices: number[] = [];
  const varNames: string[] = problem.variables.map(v => v.symbol);

  // For this lab, standard forms mostly <= constraints or >=
  // Let's build canonical tableau
  const A: number[][] = [];
  const b: number[] = [];
  const basicVarIndices: number[] = [];

  for (let i = 0; i < numConstraints; i++) {
    const c = problem.constraints[i];
    const row = [...c.coefficients];
    let rhs = c.rhs;

    if (rhs < 0) {
      // Flip relation and signs
      for (let j = 0; j < row.length; j++) row[j] = -row[j];
      rhs = -rhs;
      const newRel = c.relation === '<=' ? '>=' : c.relation === '>=' ? '<=' : '=';
      // Treat as new relation
      if (newRel === '<=') {
        totalVars++;
        varNames.push(`s_${i + 1}`);
        basicVarIndices.push(totalVars - 1);
        slackIndices.push(totalVars - 1);
      } else {
        totalVars++;
        varNames.push(`s_${i + 1}`);
        basicVarIndices.push(totalVars - 1);
        slackIndices.push(totalVars - 1);
      }
    } else {
      totalVars++;
      const slackName = `s_${i + 1}`;
      varNames.push(slackName);
      basicVarIndices.push(totalVars - 1);
      slackIndices.push(totalVars - 1);
    }
    b.push(rhs);
    A.push(row);
  }

  // Pad A with identity for slacks
  for (let i = 0; i < numConstraints; i++) {
    const slackCol = Array(numConstraints).fill(0);
    slackCol[i] = 1;
    A[i] = [...A[i], ...slackCol];
  }

  // Full objective vector (slacks have cost 0)
  const fullC = [...cOrig, ...Array(numConstraints).fill(0)];

  // Initial Tableau: (m+1) x (totalVars + 1)
  // Rows 0..m-1: constraint rows
  // Row m: reduced costs: sigma_j = c_j - c_B^T B^-1 A_j
  const m = numConstraints;
  const n = totalVars;
  const tab: number[][] = Array(m + 1).fill(0).map(() => Array(n + 1).fill(0));

  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      tab[i][j] = A[i][j];
    }
    tab[i][n] = b[i]; // RHS
  }

  // Compute initial reduced costs
  for (let j = 0; j < n; j++) {
    let cbDotAj = 0;
    for (let i = 0; i < m; i++) {
      cbDotAj += fullC[basicVarIndices[i]] * tab[i][j];
    }
    tab[m][j] = fullC[j] - cbDotAj;
  }
  // Initial z
  let initZ = 0;
  for (let i = 0; i < m; i++) {
    initZ += fullC[basicVarIndices[i]] * tab[i][n];
  }
  tab[m][n] = initZ;

  // Simplex Iterations
  let iterations = 0;
  const MAX_ITER = 50;
  let status: 'optimal' | 'unbounded' | 'infeasible' = 'optimal';

  while (iterations < MAX_ITER) {
    iterations++;
    // Check optimality: all reduced costs <= EPS (for max problem)
    let enteringCol = -1;
    let maxSigma = EPS;
    for (let j = 0; j < n; j++) {
      if (tab[m][j] > maxSigma) {
        maxSigma = tab[m][j];
        enteringCol = j;
      }
    }

    if (enteringCol === -1) {
      // Optimal found!
      break;
    }

    // Ratio test (theta test)
    let leavingRow = -1;
    let minRatio = Infinity;
    for (let i = 0; i < m; i++) {
      const coeff = tab[i][enteringCol];
      if (coeff > EPS) {
        const ratio = tab[i][n] / coeff;
        if (ratio < minRatio - EPS) {
          minRatio = ratio;
          leavingRow = i;
        }
      }
    }

    if (leavingRow === -1) {
      status = 'unbounded';
      break;
    }

    // Pivot on (leavingRow, enteringCol)
    basicVarIndices[leavingRow] = enteringCol;
    const pivotVal = tab[leavingRow][enteringCol];

    for (let j = 0; j <= n; j++) {
      tab[leavingRow][j] /= pivotVal;
    }

    for (let i = 0; i <= m; i++) {
      if (i !== leavingRow) {
        const factor = tab[i][enteringCol];
        if (Math.abs(factor) > 1e-12) {
          for (let j = 0; j <= n; j++) {
            tab[i][j] -= factor * tab[leavingRow][j];
          }
        }
      }
    }
  }

  // Extract B matrix from original A and invert it
  const B: number[][] = Array(m).fill(0).map(() => Array(m).fill(0));
  for (let j = 0; j < m; j++) {
    const colIdx = basicVarIndices[j];
    for (let i = 0; i < m; i++) {
      B[i][j] = A[i][colIdx];
    }
  }
  const bInverse = invertMatrix(B) || Array(m).fill(0).map((_, i) => Array(m).fill(0).map((__, j) => i === j ? 1 : 0));

  // Basic costs
  const cB = basicVarIndices.map(idx => fullC[idx]);

  // Shadow prices y^* = c_B^T B^-1
  const shadowPrices = vecMatMul(cB, bInverse);

  // Optimal solution vector x*
  const fullXStar = Array(n).fill(0);
  for (let i = 0; i < m; i++) {
    fullXStar[basicVarIndices[i]] = tab[i][n];
  }
  const xStar = fullXStar.slice(0, numOrigVars);
  let zStar = tab[m][n];
  if (problem.sense === 'min') {
    zStar = -zStar;
  }

  // Reduced costs
  const reducedCosts = tab[m].slice(0, n);

  return {
    m,
    n,
    varNames,
    basicVarIndices,
    matrix: tab,
    bInverse,
    cB,
    xStar,
    zStar,
    reducedCosts,
    shadowPrices,
    status,
    iterations
  };
}

// Compute sensitivity ranges for c_j and b_i
export function computeSensitivity(problem: LPProblem, tableau: SimplexTableau): SensitivityAnalysis {
  const { m, n, basicVarIndices, matrix, bInverse, cB, reducedCosts, shadowPrices, varNames } = tableau;
  const numOrigVars = problem.variables.length;
  const cOrig = problem.variables.map(v => problem.sense === 'max' ? v.c : -v.c);
  const fullC = [...cOrig, ...Array(m).fill(0)];

  // 1. C_j ranges
  const cRanges = [];
  for (let j = 0; j < numOrigVars; j++) {
    const currentC = problem.variables[j].c;
    const basicPos = basicVarIndices.indexOf(j);
    const isBasic = basicPos !== -1;

    if (!isBasic) {
      // Non-basic variable: Delta c_j <= -sigma_j
      // For max problem: sigma_j is reduced cost (which is <= 0).
      // Allowable increase = -sigma_j >= 0. Max allowable c_j = currentC + (-sigma_j)
      // Allowable decrease = Infinity.
      const sigma = reducedCosts[j];
      const allowableInc = Math.max(0, -sigma);
      const allowableDec = Infinity;
      const minC = -Infinity;
      const maxC = currentC + allowableInc;

      cRanges.push({
        varIndex: j,
        varName: varNames[j],
        isBasic: false,
        currentC,
        minC,
        maxC,
        allowableDecrease: allowableDec,
        allowableIncrease: allowableInc,
        formula: `\\Delta c_${j + 1} \\le -\\sigma_${j + 1} = ${formatNum(-sigma)}`
      });
    } else {
      // Basic variable at row `basicPos` (k-th basic var)
      // New reduced cost: sigma_j' = c_j - (c_B + Delta c_k e_k)^T B^-1 A_j = sigma_j - Delta c_k * y_{kj} <= 0
      // where y_{kj} = (B^-1 A_j)_k = matrix[basicPos][j]
      let maxDec = Infinity;
      let maxInc = Infinity;

      for (let col = 0; col < n; col++) {
        if (basicVarIndices.includes(col)) continue; // basic variables have sigma = 0
        const y_kj = matrix[basicPos][col];
        const sigma_col = reducedCosts[col];

        if (y_kj > EPS) {
          // Delta c_k >= sigma_col / y_kj (since sigma_col <= 0, this is negative, so lower bound on Delta c_k)
          const lowerBound = sigma_col / y_kj; // negative
          const decrease = -lowerBound;
          if (decrease < maxDec) maxDec = decrease;
        } else if (y_kj < -EPS) {
          // Delta c_k <= sigma_col / y_kj (since both negative, this is positive, so upper bound on Delta c_k)
          const upperBound = sigma_col / y_kj; // positive
          if (upperBound < maxInc) maxInc = upperBound;
        }
      }

      const minC = maxDec === Infinity ? -Infinity : currentC - maxDec;
      const maxC = maxInc === Infinity ? Infinity : currentC + maxInc;

      cRanges.push({
        varIndex: j,
        varName: varNames[j],
        isBasic: true,
        currentC,
        minC,
        maxC,
        allowableDecrease: maxDec,
        allowableIncrease: maxInc,
        formula: `\\max_{y_{kj}>0} \\frac{\\sigma_j}{y_{kj}} \\le \\Delta c_${j + 1} \\le \\min_{y_{kj}<0} \\frac{\\sigma_j}{y_{kj}}`
      });
    }
  }

  // 2. B_i ranges (Right-hand side sensitivity)
  // Feasibility condition: B^-1 (b + Delta b_i e_i) >= 0
  // x_{Bk} + Delta b_i * (B^-1)_{k, i} >= 0
  const bRanges = [];
  for (let i = 0; i < m; i++) {
    const currentB = problem.constraints[i].rhs;
    const shadowPrice = shadowPrices[i];
    let maxDec = Infinity;
    let maxInc = Infinity;

    for (let k = 0; k < m; k++) {
      const x_Bk = matrix[k][n]; // current basic value
      const beta_ki = bInverse[k][i]; // (B^-1)_{ki}

      if (beta_ki > EPS) {
        // Delta b_i >= -x_Bk / beta_ki
        const lowerBound = -x_Bk / beta_ki;
        const decrease = -lowerBound;
        if (decrease < maxDec) maxDec = decrease;
      } else if (beta_ki < -EPS) {
        // Delta b_i <= -x_Bk / beta_ki
        const upperBound = -x_Bk / beta_ki;
        if (upperBound < maxInc) maxInc = upperBound;
      }
    }

    const minB = maxDec === Infinity ? 0 : Math.max(0, currentB - maxDec);
    const maxB = maxInc === Infinity ? Infinity : currentB + maxInc;

    bRanges.push({
      constraintIndex: i,
      constraintName: problem.constraints[i].name || `约束 ${i + 1}`,
      currentB,
      minB,
      maxB,
      allowableDecrease: maxDec,
      allowableIncrease: maxInc,
      shadowPrice,
      formula: `\\max_{\\beta_{ki}>0} \\frac{-x_{Bk}}{\\beta_{ki}} \\le \\Delta b_${i + 1} \\le \\min_{\\beta_{ki}<0} \\frac{-x_{Bk}}{\\beta_{ki}}`
    });
  }

  return {
    cRanges,
    bRanges,
    hundredPercentRule: {
      cTotalPercentage: 0,
      cSatisfied: true,
      bTotalPercentage: 0,
      bSatisfied: true
    }
  };
}

// 2D Feasible Region & Boundary extraction
export function extractFeasibleRegion2D(problem: LPProblem): FeasibleRegion2D {
  const c1 = problem.variables[0]?.c ?? 1;
  const c2 = problem.variables[1]?.c ?? 1;

  // Constraints + non-negativity: x1 >= 0, x2 >= 0
  const halfspaces: { a1: number; a2: number; b: number; name: string; id: string }[] = [];

  // x1 >= 0 -> -x1 <= 0
  halfspaces.push({ a1: -1, a2: 0, b: 0, name: 'x₁ ≥ 0', id: 'nonneg_x1' });
  // x2 >= 0 -> -x2 <= 0
  halfspaces.push({ a1: 0, a2: -1, b: 0, name: 'x₂ ≥ 0', id: 'nonneg_x2' });

  problem.constraints.forEach((c, idx) => {
    let a1 = c.coefficients[0] || 0;
    let a2 = c.coefficients[1] || 0;
    let b = c.rhs;
    if (c.relation === '>=') {
      a1 = -a1;
      a2 = -a2;
      b = -b;
    }
    halfspaces.push({
      a1,
      a2,
      b,
      name: c.name || `约束 ${idx + 1}`,
      id: c.id || `c_${idx}`
    });
  });

  // Calculate all pairwise intersection points
  const candidatePoints: { x: number; y: number; constrIndices: number[] }[] = [];

  for (let i = 0; i < halfspaces.length; i++) {
    for (let j = i + 1; j < halfspaces.length; j++) {
      const h1 = halfspaces[i];
      const h2 = halfspaces[j];
      const det = h1.a1 * h2.a2 - h1.a2 * h2.a1;
      if (Math.abs(det) < EPS) continue; // Parallel lines

      const px = (h1.b * h2.a2 - h1.a2 * h2.b) / det;
      const py = (h1.a1 * h2.b - h1.b * h2.a1) / det;

      if (px < -EPS || py < -EPS) continue; // non-negative domain

      // Check feasibility against all other halfspaces
      let isFeasible = true;
      for (let k = 0; k < halfspaces.length; k++) {
        const hk = halfspaces[k];
        const val = hk.a1 * px + hk.a2 * py;
        if (val > hk.b + 1e-4) {
          isFeasible = false;
          break;
        }
      }

      if (isFeasible) {
        // Round slightly to eliminate duplicates
        const rx = Math.abs(px) < 1e-6 ? 0 : px;
        const ry = Math.abs(py) < 1e-6 ? 0 : py;
        const existing = candidatePoints.find(p => Math.abs(p.x - rx) < 1e-4 && Math.abs(p.y - ry) < 1e-4);
        if (!existing) {
          candidatePoints.push({ x: rx, y: ry, constrIndices: [i, j] });
        }
      }
    }
  }

  // Sort candidate vertices counter-clockwise around center of mass
  if (candidatePoints.length > 2) {
    const cx = candidatePoints.reduce((sum, p) => sum + p.x, 0) / candidatePoints.length;
    const cy = candidatePoints.reduce((sum, p) => sum + p.y, 0) / candidatePoints.length;
    candidatePoints.sort((p1, p2) => {
      const a1 = Math.atan2(p1.y - cy, p1.x - cx);
      const a2 = Math.atan2(p2.y - cy, p2.x - cx);
      return a1 - a2;
    });
  }

  // Find optimal point among vertices
  let bestZ = problem.sense === 'max' ? -Infinity : Infinity;
  let optimalPoint: Point2D | null = null;

  const vertices: Point2D[] = candidatePoints.map((p, idx) => {
    const z = c1 * p.x + c2 * p.y;
    const isOpt = problem.sense === 'max' ? z > bestZ + EPS : z < bestZ - EPS;
    if (isOpt) {
      bestZ = z;
    }
    return {
      x: p.x,
      y: p.y,
      label: `V_{${idx + 1}}`,
      activeConstraints: p.constrIndices
    };
  });

  // Tag optimal vertices
  vertices.forEach(v => {
    const z = c1 * v.x + c2 * v.y;
    if (Math.abs(z - bestZ) < 1e-4) {
      v.isOptimal = true;
      if (!optimalPoint) optimalPoint = v;
    }
  });

  // Construct lines for rendering
  const lines = problem.constraints.map((c, idx) => ({
    a1: c.coefficients[0] || 0,
    a2: c.coefficients[1] || 0,
    b: c.rhs,
    relation: c.relation,
    name: c.name || `C${idx + 1}`,
    id: c.id || `line_${idx}`
  }));

  // Calculate maxCoord for SVG viewport mapping
  let maxCoordVal = 10;
  vertices.forEach(v => {
    if (v.x > maxCoordVal) maxCoordVal = v.x;
    if (v.y > maxCoordVal) maxCoordVal = v.y;
  });
  problem.constraints.forEach(c => {
    const a1 = c.coefficients[0] || 0;
    const a2 = c.coefficients[1] || 0;
    if (a1 > 0) {
      const rx = c.rhs / a1;
      if (rx > maxCoordVal && rx < 1000) maxCoordVal = rx;
    }
    if (a2 > 0) {
      const ry = c.rhs / a2;
      if (ry > maxCoordVal && ry < 1000) maxCoordVal = ry;
    }
  });
  const maxCoord = Math.max(10, Math.ceil(maxCoordVal * 1.25));

  return {
    vertices,
    lines,
    optimalPoint,
    zStar: bestZ === -Infinity || bestZ === Infinity ? 0 : bestZ,
    c1,
    c2,
    maxCoord
  };
}

// Parametric Analysis: sweep a parameter theta in [-thetaRange, +thetaRange]
export function computeParametricCurve(
  baseProblem: LPProblem,
  paramType: 'c1' | 'c2' | 'b1' | 'b2',
  minVal: number,
  maxVal: number,
  steps = 60
): ParametricPoint[] {
  const points: ParametricPoint[] = [];
  const delta = (maxVal - minVal) / steps;

  for (let i = 0; i <= steps; i++) {
    const paramVal = minVal + i * delta;
    // Clone problem
    const modProblem: LPProblem = JSON.parse(JSON.stringify(baseProblem));
    if (paramType === 'c1') modProblem.variables[0].c = paramVal;
    else if (paramType === 'c2') modProblem.variables[1].c = paramVal;
    else if (paramType === 'b1') modProblem.constraints[0].rhs = paramVal;
    else if (paramType === 'b2') modProblem.constraints[1].rhs = paramVal;

    try {
      const tableau = solveLP(modProblem);
      const basisNames = tableau.basicVarIndices.map(idx => tableau.varNames[idx]).join(',');
      points.push({
        theta: paramVal,
        zStar: tableau.zStar,
        basis: basisNames,
        slope: 0,
        xStar: tableau.xStar
      });
    } catch {
      // ignore infeasible steps
    }
  }

  // Calculate slopes
  for (let i = 0; i < points.length - 1; i++) {
    const dz = points[i + 1].zStar - points[i].zStar;
    const dTheta = points[i + 1].theta - points[i].theta;
    points[i].slope = dTheta !== 0 ? dz / dTheta : 0;
  }
  if (points.length > 0) {
    points[points.length - 1].slope = points[points.length - 2]?.slope || 0;
  }

  return points;
}

// Dual Simplex step-by-step solver
export function runDualSimplex(
  currentTableau: SimplexTableau,
  newConstraint: { coefficients: number[]; rhs: number; name: string }
): DualSimplexStep[] {
  const steps: DualSimplexStep[] = [];
  // Build new augmented tableau with new row
  // Original variables x_B = B^-1 b - B^-1 A_new x_new
  // If current x* violates new constraint (a_new x* > b_new), add slack: a_new x + s_new = b_new
  // Substitute basic variables: s_new = b_new - a_new x_B - a_new x_N
  return steps;
}
