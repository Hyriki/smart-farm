"use server";
import { prisma } from "@/lib/prisma";
import { CreateUserInput, HashedPassword } from "@/types";

export async function createUser(data: CreateUserInput){
    const user = await prisma.user.create({
        data: {
            name: data.name,
            email: data.email,
            password: data.password,
            role: data.role || "viewer",
            isVerified: true,
        }
    })
    return user;
}

export async function verifyUserWithToken(token: string) {
    void token;
    return null;
}

export async function verifyUserEmail(id: number) {
    return prisma.user.update({
        where: { id },
        data: { isVerified: true },
    });
}

export async function setResetPasswordToken(email: string, token: string, expires: Date) {
    void email;
    void token;
    void expires;
    throw new Error("Password reset tokens are not enabled in the compact schema");
}

export async function resetPasswordWithToken(token: string, newPassword: HashedPassword) {
    void token;
    void newPassword;
    return null;
}

export async function getUserByEmail(email: string) {
    const user = await prisma.user.findUnique({
        where: { email: email },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            isVerified: true,
            password: true,
        },
    });
    if (!user) {
        return null;
    }
    return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
        password: user.password,
    };
}
