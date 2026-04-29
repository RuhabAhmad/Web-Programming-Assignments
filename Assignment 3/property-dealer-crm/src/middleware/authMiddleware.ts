import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

const JWT_SECRET = process.env.JWT_SECRET!;

export async function verifyAuth(requiredRole?: "admin" | "agent") {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
      return {
        authorized: false,
        message: "No token found",
      };
    }

    const decoded: any = jwt.verify(token, JWT_SECRET);

    // Role check
    if (requiredRole && decoded.role !== requiredRole) {
      return {
        authorized: false,
        message: "Access denied",
      };
    }

    return {
      authorized: true,
      user: decoded,
    };
  } catch (error) {
    return {
      authorized: false,
      message: "Invalid token",
    };
  }
}