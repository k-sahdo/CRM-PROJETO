import { describe, expect, it } from "vitest";
import type { Deal, Stage } from "../api";
import { reorder } from "../queries";

let nextId = 1;
const deal = (title: string, stage: Stage, position: number) =>
  ({ id: nextId++, title, stage, position, value: 0 }) as Deal;

const column = (deals: Deal[], stage: Stage) =>
  deals
    .filter((d) => d.stage === stage)
    .sort((a, b) => a.position - b.position)
    .map((d) => d.title);

describe("reorder", () => {
  const board = [
    deal("A", "lead", 0),
    deal("B", "lead", 1),
    deal("C", "lead", 2),
    deal("X", "proposal", 0),
    deal("Y", "proposal", 1),
  ];

  it("moves a card to another column and closes the gap it left", () => {
    const result = reorder(board, board[0].id, "proposal", 1);
    expect(column(result, "lead")).toEqual(["B", "C"]);
    expect(column(result, "proposal")).toEqual(["X", "A", "Y"]);
    expect(result.find((d) => d.title === "B")?.position).toBe(0);
  });

  it("reorders inside the same column", () => {
    const result = reorder(board, board[2].id, "lead", 0);
    expect(column(result, "lead")).toEqual(["C", "A", "B"]);
  });

  it("clamps positions past the end", () => {
    const result = reorder(board, board[0].id, "won", 10);
    expect(column(result, "won")).toEqual(["A"]);
    expect(result.find((d) => d.title === "A")?.position).toBe(0);
  });

  it("does not mutate the original list", () => {
    const copy = structuredClone(board);
    reorder(board, board[0].id, "proposal", 0);
    expect(board).toEqual(copy);
  });
});
