import { render, screen } from "@testing-library/react-native";
import Header from "../src/components/Header";

test("shows the monogram and the site name", async () => {
  await render(<Header />);
  expect(screen.getByText("DM", { includeHiddenElements: true })).toBeTruthy();
  expect(screen.getByText("Devendra Mulewa")).toHaveStyle({ textTransform: "uppercase" });
});
