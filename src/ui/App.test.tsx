import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { loadSignatureData, STORAGE_KEY } from "../core/storage";
import { LocaleProvider } from "../i18n/LocaleProvider";
import { MESSAGES } from "../i18n/messages";
import { App } from "./App";

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(navigator, "language", "get").mockReturnValue("en-US");
  localStorage.clear();
  render(<App />, { wrapper: LocaleProvider });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function changePhone(value: string) {
  fireEvent.change(screen.getByLabelText(MESSAGES.en.fieldPhone), { target: { value } });
}

it("keeps a bilingual save warning until the latest edit is stored", () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => {
    throw new DOMException("Storage full", "QuotaExceededError");
  });
  changePhone("123");
  act(() => {
    vi.advanceTimersByTime(5000);
  });
  expect(screen.getByRole("alert")).toHaveTextContent(/not saved.*photo.*storage/i);
  expect(screen.getByRole("alert")).toHaveTextContent(/logo/i);
  expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  changePhone("456");
  fireEvent.click(screen.getByTestId("lang-fr"));
  expect(screen.getByRole("alert")).toHaveTextContent(/non enregistrées.*photo.*stockage/i);
  expect(screen.getByRole("alert")).toHaveTextContent(/logo/i);
  act(() => {
    vi.advanceTimersByTime(400);
  });
  expect(loadSignatureData().phone).toBe("456");
  expect(screen.queryByRole("alert")).toBeNull();
});

it.each(["pagehide", "visibilitychange", "timeout"])(
  "leaves another tab's changes intact on %s without local edits",
  (event) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ phone: "456" }));
    if (event === "visibilitychange") {
      vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
      fireEvent(document, new Event(event));
    } else if (event === "pagehide") {
      fireEvent(window, new Event(event));
    } else {
      act(() => {
        vi.advanceTimersByTime(400);
      });
    }
    expect(loadSignatureData().phone).toBe("456");
  },
);

it.each(["pagehide", "visibilitychange"])("saves pending edits immediately on %s", (event) => {
  changePhone("123");
  changePhone("456");
  expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  if (event === "visibilitychange") {
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    fireEvent(document, new Event(event));
  } else {
    fireEvent(window, new Event(event));
  }
  expect(loadSignatureData().phone).toBe("456");
});

it("sets the document language and title on startup and locale changes", () => {
  expect(document.documentElement.lang).toBe("en");
  expect(document.title).toContain(MESSAGES.en.appTitle);
  fireEvent.click(screen.getByTestId("lang-fr"));
  expect(document.documentElement.lang).toBe("fr");
  expect(document.title).toContain(MESSAGES.fr.appTitle);
  fireEvent.click(screen.getByTestId("lang-en"));
  expect(document.documentElement.lang).toBe("en");
  expect(document.title).toContain(MESSAGES.en.appTitle);
});
