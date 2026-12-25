import {
  formatDate,
  formatTime,
  formatDateTime,
  getDayName,
  getShortDayName,
  isToday,
  isPast,
  truncate,
  getInitials,
  getSessionStatusColor,
  getMessageStatusColor,
  getWeekRange,
  formatWeekRange,
} from "./dateUtils";

describe("formatDate", () => {
  it("returns the input when the date is invalid", () => {
    expect(formatDate("not-a-date")).toBe("not-a-date");
  });

  it("formats a date with fr-FR options", () => {
    const value = "2026-12-25T12:00:00";
    expect(formatDate(value)).toBe(
      new Date(value).toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
    );
  });

  it("allows overriding the options", () => {
    const value = "2026-12-25T12:00:00";
    expect(formatDate(value, { weekday: "long" })).toBe(
      new Date(value).toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        weekday: "long",
      }),
    );
  });
});

describe("formatTime", () => {
  it("keeps hours and minutes", () => {
    expect(formatTime("14:30:45")).toBe("14:30");
    expect(formatTime("08:05")).toBe("08:05");
  });
});

describe("formatDateTime", () => {
  it("formats date and time", () => {
    const value = "2026-12-25T12:00:00";
    expect(formatDateTime(value)).toBe(
      new Date(value).toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    );
  });

  it("returns the input when the date is invalid", () => {
    expect(formatDateTime("invalid")).toBe("invalid");
  });
});

describe("getDayName and getShortDayName", () => {
  it("returns the full day name", () => {
    expect(getDayName("2026-12-21T12:00:00")).toBe(
      new Date("2026-12-21T12:00:00").toLocaleDateString("fr-FR", {
        weekday: "long",
      }),
    );
  });

  it("returns the short day name", () => {
    expect(getShortDayName("2026-12-21T12:00:00")).toBe(
      new Date("2026-12-21T12:00:00").toLocaleDateString("fr-FR", {
        weekday: "short",
      }),
    );
  });

  it("returns an empty string for an invalid date", () => {
    expect(getDayName("invalid")).toBe("");
    expect(getShortDayName("invalid")).toBe("");
  });
});

describe("isToday and isPast", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 11, 25, 15, 0, 0));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("detects today", () => {
    expect(isToday("2026-12-25T09:00:00")).toBe(true);
    expect(isToday("2026-12-24T09:00:00")).toBe(false);
  });

  it("detects past dates", () => {
    expect(isPast("2026-12-24T09:00:00")).toBe(true);
    expect(isPast("2026-12-25T16:00:00")).toBe(false);
  });
});

describe("truncate", () => {
  it("returns the text when it is short enough", () => {
    expect(truncate("abc", 5)).toBe("abc");
  });

  it("truncates and adds an ellipsis", () => {
    expect(truncate("abcdef", 3)).toBe("abc...");
  });
});

describe("getInitials", () => {
  it("builds initials from the first letters", () => {
    expect(getInitials("Dupont", "Jean")).toBe("DJ");
  });
});

describe("getSessionStatusColor", () => {
  it("maps confirmed sessions", () => {
    expect(getSessionStatusColor("Confirmé")).toBe(
      "bg-emerald-100 text-emerald-700",
    );
  });

  it("maps cancelled sessions", () => {
    expect(getSessionStatusColor("Annulé")).toBe("bg-red-100 text-red-700");
  });

  it("maps finished and accomplished sessions", () => {
    expect(getSessionStatusColor("Terminé")).toBe(
      "bg-slate-100 text-slate-700",
    );
    expect(getSessionStatusColor("accompli")).toBe(
      "bg-slate-100 text-slate-700",
    );
  });

  it("maps modified rooms and catch-up sessions", () => {
    expect(getSessionStatusColor("salle modifiée")).toBe(
      "bg-amber-100 text-amber-700",
    );
    expect(getSessionStatusColor("rattrapage")).toBe(
      "bg-blue-100 text-blue-700",
    );
  });

  it("maps evaluation sessions", () => {
    expect(getSessionStatusColor("évaluation")).toBe(
      "bg-purple-100 text-purple-700",
    );
  });

  it("falls back for unknown or missing statuses", () => {
    expect(getSessionStatusColor("Inconnu")).toBe(
      "bg-primary-100 text-primary-700",
    );
    expect(getSessionStatusColor(undefined)).toBe(
      "bg-primary-100 text-primary-700",
    );
  });
});

describe("getMessageStatusColor", () => {
  it("maps message statuses", () => {
    expect(getMessageStatusColor("unread")).toBe(
      "bg-blue-100 text-blue-700",
    );
    expect(getMessageStatusColor("read")).toBe(
      "bg-emerald-100 text-emerald-700",
    );
    expect(getMessageStatusColor("processed")).toBe(
      "bg-slate-100 text-slate-700",
    );
  });

  it("falls back for unknown statuses", () => {
    expect(getMessageStatusColor("unknown")).toBe(
      "bg-slate-100 text-slate-700",
    );
  });
});

describe("getWeekRange and formatWeekRange", () => {
  it("parses a start and end date", () => {
    const { start, end } = getWeekRange("2026-12-14_2026-12-20");
    expect(start.getFullYear()).toBe(2026);
    expect(start.getMonth()).toBe(11);
    expect(start.getDate()).toBe(14);
    expect(end.getDate()).toBe(20);
  });

  it("computes the end date when it is missing", () => {
    const { end } = getWeekRange("2026-12-14_");
    expect(end.getDate()).toBe(20);
  });

  it("returns null for an invalid week", () => {
    expect(getWeekRange("invalid")).toBeNull();
  });

  it("formats a valid week", () => {
    expect(formatWeekRange("2026-12-14_2026-12-20")).toContain("2026");
  });

  it("returns the input when the week is invalid", () => {
    expect(formatWeekRange("invalid")).toBe("invalid");
  });
});