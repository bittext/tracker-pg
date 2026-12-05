import { buildChart } from './margin-chart';

describe('buildChart', () => {
  const fmt = (n: number) => `${n}`;

  it('returns null when there is nothing to draw', () => {
    expect(buildChart([], [], { width: 400, height: 200, formatY: fmt })).toBeNull();
  });

  it('draws a line left to right and keeps every point inside the plot', () => {
    const day = 86_400_000;
    const model = buildChart(
      [{ key: 'a', label: 'A', color: '#000', points: [{ x: 0, y: 10 }, { x: day, y: 30 }, { x: 2 * day, y: 20 }] }],
      [{ x: day, y: 25, color: '#0c0', title: 'reading' }],
      { width: 400, height: 200, yMin: 0, formatY: fmt },
    )!;
    expect(model.lines[0].d.startsWith('M')).toBeTrue();
    expect((model.lines[0].d.match(/L/g) ?? []).length).toBe(2);
    expect(model.lines[0].last!.x).toBeCloseTo(model.plot.right, 1);
    for (const dot of model.dots) {
      expect(dot.cx).toBeGreaterThanOrEqual(model.plot.left);
      expect(dot.cy).toBeLessThanOrEqual(model.plot.bottom);
    }
    expect(model.yTicks.length).toBeGreaterThan(2);
  });

  it('paints bands on the right side of a threshold', () => {
    const model = buildChart(
      [{ key: 'a', label: 'A', color: '#000', points: [{ x: 0, y: 0 }, { x: 10, y: 50 }] }],
      [],
      { width: 400, height: 200, yMin: 0, yMax: 50, formatY: fmt, bands: [{ from: 0, to: 5, color: 'red' }, { from: 20, to: 50, color: 'green' }] },
    )!;
    const red = model.bands[0];
    const green = model.bands[1];
    expect(red.y).toBeGreaterThan(green.y);
    expect(red.height).toBeLessThan(green.height);
  });
});
