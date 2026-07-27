import { redirect } from "next/navigation";

export default function LegacyReportsPage() {
  redirect("/tong-quan?period=30d");
}
