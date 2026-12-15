import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDebouncedCallback } from "@/lib/use-debounced-callback";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("useDebouncedCallback", () => {
  it("calls once with the latest arguments after the quiet period", () => {
    const callback = vi.fn();
    const { result } = renderHook(() => useDebouncedCallback(callback, 300));

    act(() => {
      result.current("a");
      vi.advanceTimersByTime(200);
      result.current("ab");
      vi.advanceTimersByTime(200);
      result.current("abc");
    });
    expect(callback).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(300));
    expect(callback).toHaveBeenCalledOnce();
    expect(callback).toHaveBeenCalledWith("abc");
  });

  it("returns a stable function across renders", () => {
    const { result, rerender } = renderHook(() => useDebouncedCallback(vi.fn(), 300));
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });

  it("always invokes the most recent callback, not a stale closure", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { result, rerender } = renderHook(
      ({ callback }) => useDebouncedCallback(callback, 300),
      {
        initialProps: { callback: first },
      },
    );

    act(() => result.current("x"));
    rerender({ callback: second });
    act(() => vi.advanceTimersByTime(300));

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith("x");
  });

  it("cancels a pending call on unmount (no late side effects, no leaked timer)", () => {
    const callback = vi.fn();
    const { result, unmount } = renderHook(() => useDebouncedCallback(callback, 300));

    act(() => result.current("x"));
    expect(vi.getTimerCount()).toBe(1);
    unmount();

    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(1000);
    expect(callback).not.toHaveBeenCalled();
  });
});
