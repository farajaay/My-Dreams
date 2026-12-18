import { describe, expect, it } from "vitest";
import { changeRatio, monthsCovered, sar, shareOf, sum } from "./money";

describe("money (integer halalas)", () => {
  it("converts SAR to halalas exactly, with no float drift", () => {
    expect(sar("0.1") + sar("0.2")).toBe(sar("0.3"));
    expect(sar("425000")).toBe(42_500_000n);
    expect(sar(19.99)).toBe(1999n);
  });

  it("rejects sub-halala precision", () => {
    expect(() => sar("1.005")).toThrow(RangeError);
  });

  it("sums buckets exactly", () => {
    expect(sum([sar("280000"), sar("60000"), sar("35000"), sar("50000")])).toBe(sar("425000"));
  });

  it("computes change ratio and refuses a zero base", () => {
    expect(changeRatio(sar("407870"), sar("425000"))!.toFixed(3)).toBe("0.042");
    expect(changeRatio(sar("0"), sar("1"))).toBeNull();
  });

  it("clamps share to 0..1", () => {
    expect(shareOf(sar("300"), sar("200"))!.toString()).toBe("1");
    expect(shareOf(sar("50"), sar("200"))!.toString()).toBe("0.25");
    expect(shareOf(sar("1"), sar("0"))).toBeNull();
  });

  it("counts whole reserve months", () => {
    expect(monthsCovered(sar("60000"), sar("10000"))).toBe(6);
    expect(monthsCovered(sar("59999.99"), sar("10000"))).toBe(5);
    expect(monthsCovered(sar("1"), sar("0"))).toBeNull();
  });
});
