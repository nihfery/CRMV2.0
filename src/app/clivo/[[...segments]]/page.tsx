import type { Metadata } from "next";
import { Workspace } from "@/components/sites/clivo/workspace";
import { readRoute } from "@/components/sites/clivo/routes";

interface RouteProps {
  params: Promise<{ segments?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const pagePath = (segments: string[] = []) => "/clivo/" + segments.map(encodeURIComponent).join("/");

export async function generateMetadata({ params }: RouteProps): Promise<Metadata> {
  const { segments } = await params;
  return { title: readRoute(pagePath(segments)).title };
}

export default async function ClivoPage({ params, searchParams }: RouteProps) {
  const [{ segments = [] }, search] = await Promise.all([params, searchParams]);
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) {
    if (typeof value === "string") query.set(key, value);
    else value?.forEach((item) => query.append(key, item));
  }
  const path = pagePath(segments);
  return <Workspace initialUrl={path + (query.size ? "?" + query : "")} />;
}
