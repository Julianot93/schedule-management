import {
  cn,
  formatDate,
  formatTime,
  formatDateTime,
  getDayName,
  isToday,
  getSessionStatusColor,
  getWeekRange,
  formatWeekRange,
  truncate,
  getInitials,
} from "./utils";

describe("cn", () => {
  it("joins the truthy classes", () => {
    expect(cn("a", false, null, undefined, "b")).toBe("a b");
  });

  it("returns an empty string when there is no class", () => {
    expect(cn()).toBe("");
  });
});

describe("formatDate", () => {
  it("returns an empty string for an empty value", () => {
    expect(formatDate("")).toBe("");
  });

  it("formats a date", () => {
    const value = "2026-12-25T12:00:00";
    expect(formatDate(value)).toBe(
      new Date(value).toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }),
    );
  });
});

describe("formatTime", () => {
  it("returns an empty string for an empty value", () => {
    expect(formatTime("")).toBe("");
  });

  it("keeps hours and minutes", () => {
    expect(formatTime("14:30:45")).toBe("14:30");
  });
});

describe("formatDateTime", () => {
  it("formats date and time", () => {
    const value = "2026-12-25T12:00:00";
    expect(formatDateTime(value)).toBe(
      new Date(value).toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    );
  });
});

describe("getDayName", () => {
  it("returns Monday for a Monday", () => {
    expect(getDayName("2026-12-21T12:00:00")).toBe("Lundi");
  });

  it("returns Sunday for a Sunday", () => {
    expect(getDayName("2026-12-20T12:00:00")).toBe("Dimanche");
  });

  it("returns an empty string for an empty value", () => {
    expect(getDayName("")).toBe("");
  });
});

describe("isToday", () => {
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

  it("returns false for an empty value", () => {
    expect(isToday("")).toBe(false);
  });
});

describe("getSessionStatusColor", () => {
  it("maps confirmed sessions", () => {
    expect(getSessionStatusColor("Confirmé")).toBe(
      "bg-emerald-100 text-emerald-600",
    );
  });

  it("maps cancelled sessions", () => {
    expect(getSessionStatusColor("Annulé")).toBe(
      "bg-red-100 text-red-600",
    );
  });

  it("maps finished sessions", () => {
    expect(getSessionStatusColor("Terminé")).toBe(
      "bg-ift-background text-ift-muted",
    );
  });

  it("maps modified rooms", () => {
    expect(getSessionStatusColor("Salle modifiée")).toBe(
      "bg-amber-100 text-amber-600",
    );
  });

  it("falls back for unknown statuses", () => {
    expect(getSessionStatusColor("Inconnu")).toBe(
      "bg-ift-background text-ift-primary",
    );
  });
});

describe("week helpers", () => {
  it("formats a week range", () => {
    expect(getWeekRange("2026-12-14_2026-12-20")).toContain("2026");
  });

  it("returns an empty string for an invalid week", () => {
    expect(getWeekRange("invalid")).toBe("");
  });

  it("delegates formatWeekRange to getWeekRange", () => {
    expect(formatWeekRange("2026-12-14_2026-12-20")).toBe(
      getWeekRange("2026-12-14_2026-12-20"),
    );
  });
});

describe("truncate", () => {
  it("returns an empty string for an empty value", () => {
    expect(truncate("", 5)).toBe("");
  });

  it("returns the text when it is short enough", () => {
    expect(truncate("abc", 5)).toBe("abc");
  });

  it("truncates with an ellipsis", () => {
    expect(truncate("abcdef", 3)).toBe("abc...");
  });
});

describe("getInitials", () => {
  it("builds initials from the first letters", () => {
    expect(getInitials("Dupont", "Jean")).toBe("JD");
  });
});