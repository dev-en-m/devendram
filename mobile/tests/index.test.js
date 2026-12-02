import { render, screen } from "@testing-library/react-native";
import Home from "../src/app/index";

test("shows the brand name", async () => {
  await render(<Home />);
  expect(screen.getByText("Devendra")).toBeTruthy();
});
