export class NavigationSessionError extends Error {
  constructor(
    public readonly code: string,
    public readonly statusCode: number,
    message: string
  ) {
    super(message);

    this.name = "NavigationSessionError";
  }
}