/* Project the real video frame onto an upright rectangle without regenerating pixels. */
(function (root) {
  'use strict';
  function homography(source, target) {
    const rows = [];
    source.forEach((p, i) => {
      const q = target[i];
      rows.push([p.x, p.y, 1, 0, 0, 0, -q.x * p.x, -q.x * p.y, q.x]);
      rows.push([0, 0, 0, p.x, p.y, 1, -q.y * p.x, -q.y * p.y, q.y]);
    });
    for (let column = 0; column < 8; column++) {
      let pivot = column;
      for (let row = column + 1; row < 8; row++) if (Math.abs(rows[row][column]) > Math.abs(rows[pivot][column])) pivot = row;
      [rows[column], rows[pivot]] = [rows[pivot], rows[column]];
      const divisor = rows[column][column];
      if (Math.abs(divisor) < 1e-10) throw new Error('Geçersiz perspektif köşeleri');
      for (let j = column; j < 9; j++) rows[column][j] /= divisor;
      for (let row = 0; row < 8; row++) {
        if (row === column) continue;
        const factor = rows[row][column];
        for (let j = column; j < 9; j++) rows[row][j] -= factor * rows[column][j];
      }
    }
    return rows.map(row => row[8]);
  }
  function cssMatrix(h, scale) {
    const [a, b, c, d, e, f, g, k] = h;
    return `matrix3d(${[a, d, 0, g / scale, b, e, 0, k / scale, 0, 0, 1, 0, c * scale, f * scale, 0, 1].join(',')})`;
  }
  root.FramePerspective = { homography, cssMatrix };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.FramePerspective;
})(typeof window === 'undefined' ? globalThis : window);
