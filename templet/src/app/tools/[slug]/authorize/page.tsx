import { redirect } from "next/navigation";

interface AuthorizeRedirectProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ code?: string }>;
}

export default async function GenericToolAuthorizePage({ params, searchParams }: AuthorizeRedirectProps) {
  const { slug } = await params;
  const { code } = await searchParams;
  const query = code ? `?code=${encodeURIComponent(code)}` : "";
  redirect(`/tools/${encodeURIComponent(slug)}/activation${query}`);
}
