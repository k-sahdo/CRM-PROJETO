import { describe, expect, it } from "vitest";
import { contactSchema, dealSchema } from "../validation";

const contact = {
  first_name: " Larissa ",
  last_name: "Okafor",
  email: "larissa@example.com",
  phone: "",
  job_title: "",
  status: "lead" as const,
  company_id: "",
};

describe("contactSchema", () => {
  it("trims text and turns empty optional fields into null", () => {
    const result = contactSchema.parse(contact);
    expect(result.first_name).toBe("Larissa");
    expect(result.phone).toBeNull();
    expect(result.company_id).toBeNull();
  });

  it("rejects an invalid e-mail with a readable message", () => {
    const result = contactSchema.safeParse({ ...contact, email: "larissa@" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe("Este e-mail não parece válido.");
  });

  it("asks for a full phone number", () => {
    const result = contactSchema.safeParse({ ...contact, phone: "(11) 9876" });
    expect(result.error?.issues[0].path).toEqual(["phone"]);
  });
});

describe("dealSchema", () => {
  const deal = {
    title: "Loja virtual",
    value: "",
    stage: "lead" as const,
    expected_close: "",
    notes: "",
    company_id: "3",
    contact_id: "",
  };

  it.each([
    ["12500", 12500],
    ["12.500", 12500],
    ["12.500,50", 12500.5],
  ])("reads %s as %d", (value, expected) => {
    expect(dealSchema.parse({ ...deal, value }).value).toBe(expected);
  });

  it("rejects text and negative values", () => {
    expect(dealSchema.safeParse({ ...deal, value: "doze" }).success).toBe(false);
    expect(dealSchema.safeParse({ ...deal, value: "-10" }).success).toBe(false);
  });

  it("converts ids to numbers", () => {
    expect(dealSchema.parse({ ...deal, value: "1" }).company_id).toBe(3);
  });
});
