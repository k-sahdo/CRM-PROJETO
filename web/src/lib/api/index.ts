import { createDemoApi } from "../demo/api";
import { createHttpApi } from "./http";

export * from "./types";
export { ApiError } from "./errors";

const baseUrl = process.env.NEXT_PUBLIC_API_URL;

/**
 * Without NEXT_PUBLIC_API_URL the app runs on a demo backend that lives in
 * localStorage, so the front end can be deployed and tried on its own.
 */
export const isDemo = !baseUrl;

export const api = baseUrl ? createHttpApi(baseUrl.replace(/\/$/, "")) : createDemoApi();
