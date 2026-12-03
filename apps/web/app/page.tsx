import { connection } from "next/server";
import { api } from "@/lib/api";

export default async function Home() {
  await connection();
  const { data } = await api.health.get().catch(() => ({ data: null }));

  return <p>API: {data?.status ?? "unreachable"}</p>;
}
