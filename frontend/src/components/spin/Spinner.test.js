import { render } from "@testing-library/react";
import { Loader, Loader2, Spinner } from "./Spinner";

describe("Spinner", () => {
  it("renders the spinning element", () => {
    const { container } = render(<Spinner />);
    expect(container.querySelector(".animate-spin")).toBeInTheDocument();
  });
});

describe("Loader", () => {
  it("renders three bars", () => {
    const { container } = render(<Loader />);
    expect(container.querySelectorAll(".loader .bar")).toHaveLength(3);
  });
});

describe("Loader2", () => {
  it("renders three bars", () => {
    const { container } = render(<Loader2 />);
    expect(container.querySelectorAll(".loader .bar")).toHaveLength(3);
  });
});