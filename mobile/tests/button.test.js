import { fireEvent, render, screen } from "@testing-library/react-native";
import Button from "../src/components/Button";
import { colors } from "../src/theme";

test("is a button with a touch target 44 high", async () => {
  const onPress = jest.fn();
  await render(<Button label="Edit" onPress={onPress} />);
  const button = screen.getByRole("button", { name: "Edit" });
  expect(button).toHaveStyle({ minHeight: 44 });
  await fireEvent.press(button);
  expect(onPress).toHaveBeenCalledTimes(1);
});

test("each kind has its own look", async () => {
  await render(
    <>
      <Button label="Plain" />
      <Button label="Danger" kind="danger" />
      <Button label="Outline" kind="outline" />
    </>
  );
  expect(screen.getByText("Plain")).toHaveStyle({ color: colors.muted });
  expect(screen.getByText("Danger")).toHaveStyle({ color: colors.danger });
  expect(screen.getByText("Outline")).toHaveStyle({ color: colors.text });
  expect(screen.getByRole("button", { name: "Outline" })).toHaveStyle({ borderWidth: 1 });
});

test("a selected button is green and tells the screen reader", async () => {
  await render(<Button label="All" selected />);
  expect(screen.getByText("All")).toHaveStyle({ color: colors.link, textDecorationLine: "underline" });
  expect(screen.getByRole("button", { name: "All", selected: true })).toBeTruthy();
});
