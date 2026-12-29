import { BookForm } from "@/components/book-form";
export default async function New({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return <BookForm error={(await searchParams).error} />;
}
