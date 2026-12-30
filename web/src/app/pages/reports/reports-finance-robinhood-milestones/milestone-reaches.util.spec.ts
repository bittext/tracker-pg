import { milestoneReaches } from './milestone-reaches.util';

const series = (...values: number[]) =>
  values.map((value, i) => ({ date: `2026-10-${String(i + 1).padStart(2, '0')}`, value }));

describe('milestoneReaches', () => {
  it('is empty when the milestone was never reached', () => {
    expect(milestoneReaches(series(90, 99), 100)).toEqual([]);
  });

  it('ignores small dips under the line', () => {
    const reaches = milestoneReaches(series(100, 95, 105, 91, 110), 100);
    expect(reaches.length).toBe(1);
    expect(reaches[0].fellOn).toBeNull();
    expect(reaches[0].heldDays).toBe(4);
  });

  it('counts a new reach after a drop of 10% or more', () => {
    const reaches = milestoneReaches(series(100, 98, 90, 97, 101, 80), 100);
    expect(reaches).toEqual([
      { date: '2026-10-01', value: 100, fellOn: '2026-10-02', heldDays: 1 },
      { date: '2026-10-05', value: 101, fellOn: '2026-10-06', heldDays: 1 },
    ]);
  });
});
