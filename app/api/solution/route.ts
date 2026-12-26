import { solutionCollection, db } from "@/models/name";
import { databases, users } from "@/models/server/config";
import { NextRequest, NextResponse } from "next/server";
import { ID } from "node-appwrite";
import { UserPrefs } from "@/store/Auth"
import { getAuthenticatedUser } from "@/lib/serverAuth";

export async function POST(request: NextRequest) {
    try {
        const user = await getAuthenticatedUser(request);
        if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        const { riskId, solution } = await request.json();
        if (
            typeof riskId !== "string" ||
            typeof solution !== "string" ||
            !riskId.trim() ||
            !solution.trim()
        ) {
            return NextResponse.json({ error: "Invalid solution" }, { status: 400 });
        }

        const response = await databases.createDocument(db, solutionCollection, ID.unique(), {
            content: solution,
            authorId: user.$id,
            riskId: riskId,
        });

        // Increase author reputation
        const prefs = await users.getPrefs<UserPrefs>(user.$id);
        await users.updatePrefs(user.$id, {
            reputation: Number(prefs.reputation) + 1,
        });

        return NextResponse.json(response, { status: 201 });
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : "Error creating answer";
        const errorStatus = (error as { status?: number; code?: number })?.status ||
            (error as { status?: number; code?: number })?.code ||
            500;

        return NextResponse.json(
            { error: errorMessage },
            { status: errorStatus }
        );
    }
}

export async function DELETE(request: NextRequest) {
    try {
        const user = await getAuthenticatedUser(request);
        if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        const { solutionId } = await request.json();

        const answer = await databases.getDocument(db, solutionCollection, solutionId);
        if (answer.authorId !== user.$id && user.prefs?.role !== "admin") {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
        const response = await databases.deleteDocument(db, solutionCollection, solutionId);

        // Decrease the reputation
        const prefs = await users.getPrefs<UserPrefs>(answer.authorId);
        await users.updatePrefs(answer.authorId, {
            reputation: Number(prefs.reputation) - 1,
        });

        return NextResponse.json({ data: response }, { status: 200 });
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : "Error deleting the answer";
        const errorStatus = (error as { status?: number; code?: number })?.status ||
            (error as { status?: number; code?: number })?.code ||
            500;

        return NextResponse.json(
            { message: errorMessage },
            { status: errorStatus }
        );
    }
}
