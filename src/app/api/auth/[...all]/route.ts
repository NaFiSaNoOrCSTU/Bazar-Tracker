import { getAuth, resetAuthCache } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

function isTopologyClosedError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { name?: string; message?: string; cause?: unknown };
  if (
    err.name === "MongoTopologyClosedError" ||
    (typeof err.message === "string" &&
      err.message.includes("Topology is closed"))
  ) {
    return true;
  }
  return isTopologyClosedError(err.cause);
}

async function handleAuthRequest(method: "GET" | "POST", req: Request) {
  try {
    const handler = toNextJsHandler(await getAuth());
    return await handler[method](req);
  } catch (error) {
    if (isTopologyClosedError(error)) {
      resetAuthCache();
    }

    if (process.env.NODE_ENV !== "production") {
      console.error(`Auth ${method} error:`, error);
    } else {
      console.error(
        `Auth ${method} error:`,
        error instanceof Error ? error.message : "Unknown error"
      );
    }
    throw error;
  }
}

export const POST = (req: Request) => handleAuthRequest("POST", req);
export const GET = (req: Request) => handleAuthRequest("GET", req);
