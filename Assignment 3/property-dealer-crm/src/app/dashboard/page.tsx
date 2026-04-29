"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";

export default function DashboardPage() {
  const router = useRouter();

  useEffect(() => {
    const checkUser = async () => {
      try {
        const res = await axios.get("/api/auth/me");

        const role = res.data.user.role;

        if (role === "admin") {
          router.push("/dashboard/admin");
        } else {
          router.push("/dashboard/agent");
        }
      } catch (error) {
        router.push("/login");
      }
    };

    checkUser();
  }, [router]);

  return <div>Loading Dashboard...</div>;
}