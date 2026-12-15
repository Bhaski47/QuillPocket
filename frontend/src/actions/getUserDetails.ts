import { User } from "@/types";
import axios from "axios";
import { cookies } from "next/headers";

export async function getUserDetails(): Promise<
  User | null | { redirect: string }
> {
  try {
    const token = (await cookies()).get("token")?.value;
    if (!token) {
      return { redirect: "/auth" };
    }
    const apiHost =
      process.env.NEXT_PUBLIC_API_URL ||
      process.env.host ||
      "http://localhost:8080";
    let res = await axios.get(`${apiHost}/user/getUserDetails`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    res = res.data;
    return res.data[0] as User;
  } catch (error) {
    console.warn("Error fetching user details:", axios.isAxiosError(error) ? error.response?.status : "unexpected error");
    return null;
  }
}
