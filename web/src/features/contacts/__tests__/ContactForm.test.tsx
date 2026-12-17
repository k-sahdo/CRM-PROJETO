import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ContactForm } from "../ContactForm";

function renderForm(onSubmit = vi.fn().mockResolvedValue(undefined)) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ContactForm id="form" onSubmit={onSubmit} onError={vi.fn()} />
      <button type="submit" form="form">
        Salvar
      </button>
    </QueryClientProvider>,
  );
  return onSubmit;
}

describe("ContactForm", () => {
  it("shows messages next to the fields and does not submit", async () => {
    const onSubmit = renderForm();
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));

    expect(await screen.findByText("Informe o nome.")).toBeInTheDocument();
    expect(screen.getByLabelText("E-mail")).toHaveAccessibleDescription("Informe o e-mail.");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("formats the phone while typing and submits clean data", async () => {
    const onSubmit = renderForm();
    await userEvent.type(screen.getByLabelText("Nome"), "Paula");
    await userEvent.type(screen.getByLabelText("Sobrenome"), "Moreira");
    await userEvent.type(screen.getByLabelText("E-mail"), "paula@example.com");
    await userEvent.type(screen.getByLabelText("Telefone (opcional)"), "11987654321");

    expect(screen.getByLabelText("Telefone (opcional)")).toHaveValue("(11) 98765-4321");

    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));

    expect(onSubmit).toHaveBeenCalledWith({
      first_name: "Paula",
      last_name: "Moreira",
      email: "paula@example.com",
      phone: "(11) 98765-4321",
      job_title: null,
      status: "lead",
      company_id: null,
    });
  });
});
