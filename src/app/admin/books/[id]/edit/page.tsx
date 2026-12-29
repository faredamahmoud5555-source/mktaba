import { BookForm } from "@/components/book-form";
export default async function Edit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  return <BookForm id={(await params).id} error={(await searchParams).error} />;
}
