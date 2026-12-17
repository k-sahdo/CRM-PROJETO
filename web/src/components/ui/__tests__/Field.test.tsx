import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Field } from "../Field";

describe("Field", () => {
  it("links the label, hint and error to the input", () => {
    render(
      <Field label="E-mail" required hint="Usamos para contato" error="Informe o e-mail.">
        {(props) => <input {...props} />}
      </Field>,
    );

    const input = screen.getByLabelText("E-mail");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Informe o e-mail.");
  });

  it("marks optional fields in the label", () => {
    render(<Field label="Cargo">{(props) => <input {...props} />}</Field>);
    expect(screen.getByLabelText("Cargo (opcional)")).not.toHaveAttribute("aria-invalid");
  });
});
