export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    /** Field name -> message, when the server could point at a field. */
    public fields: Record<string, string> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}
