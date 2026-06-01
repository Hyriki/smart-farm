import { generateToken } from "@/lib/utils";
import { verifyCredentials } from "@/db/controllers/userController";
import { VerifiedEmail } from "@/types";

function isDatabaseSchemaError(message: string) {
    return (
        message.includes("does not exist") ||
        message.includes("P2022") ||
        message.includes("Invalid `prisma.")
    );
}

export async function POST(request: Request){
    const body = await request.json();
    if (!body.email || !body.password){
        return Response.json(
            {error: "Missing email or password"},
            { status: 400 }
        )
    }

    try {
        const user = await verifyCredentials(body.email, body.password);
        const token = generateToken(user.id as number, user.email as VerifiedEmail, user.role as string);
        
        const isProduction = process.env.NODE_ENV === 'production';
        const cookieOptions = [
            `token=${token}`,
            `HttpOnly`,
            `Path=/`,
            `Max-Age=86400`,
            `SameSite=Lax`,
            ...(isProduction ? ['Secure'] : [])
        ].join('; ');
        
        return Response.json(
            {
                success: true,
                user
            },
            {
                headers: {
                    'Set-Cookie': cookieOptions
                },
                status: 200
            }
        )
        
    } catch (error) {
        const message = error instanceof Error ? error.message: "Internal server error";
        console.error("[Login] Error:", error);
        if (message.includes("User not found")){
            return Response.json(
                {error: message},
                {status: 404}
            )
        }
        if (message.includes("Invalid credentials")){
            return Response.json(
                {error: message},
                {status: 401}
            )
        }
        if (message.includes("Email not verified")){
            return Response.json(
                {error: "Your account is not verified. Please check your email."},
                {status: 403}
            )
        }
        if (isDatabaseSchemaError(message)){
            return Response.json(
                {error: "Database schema is out of date. Run Prisma migrations, regenerate the client, and restart the app."},
                {status: 500}
            )
        }
        return Response.json(
            {error: "Internal server error"},
            {status: 500}
        )
    }

}
