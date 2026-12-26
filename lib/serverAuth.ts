import env from "@/app/env";
import { UserPrefs } from "@/store/Auth";
import { Account, Client, Models } from "node-appwrite";
import { NextRequest } from "next/server";

export async function getAuthenticatedUser(
  request: NextRequest
): Promise<Models.User<UserPrefs> | null> {
  try {
    const authorization = request.headers.get("authorization");
    const jwt = authorization?.startsWith("Bearer ")
      ? authorization.slice(7).trim()
      : null;

    const client = new Client()
      .setEndpoint(env.appwrite.endpoint)
      .setProject(env.appwrite.projectId);

    if (jwt) {
      client.setJWT(jwt);
    } else {
      const cookieStore = request.cookies;
      const sessionCookie =
        cookieStore.get(`a_session_${env.appwrite.projectId}`) ??
        cookieStore
          .getAll()
          .find((cookie) => cookie.name.startsWith("a_session_"));

      if (!sessionCookie?.value) {
        return null;
      }
      client.setSession(sessionCookie.value);
    }

    return await new Account(client).get<UserPrefs>();
  } catch (error) {
    console.error("Error validating authenticated user:", error);
    return null;
  }
}

export async function requireAdmin(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) return { user: null, error: "Unauthorized" as const, status: 401 };
  if (user.prefs?.role !== "admin") {
    return { user: null, error: "Forbidden" as const, status: 403 };
  }
  return { user, error: null, status: 200 };
}
