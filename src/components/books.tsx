import Link from "next/link";
import { AddButton } from "@/components/cart-store";
import type { Book } from "@/lib/supabase";

export function Cover({ book }: { book: Book }) {
  return book.cover_image_url
    ? <img src={book.cover_image_url} alt={book.title} className="aspect-[2/3] w-full object-cover" />
    : <div className="flex aspect-[2/3] items-center justify-center bg-beige p-4 text-center font-serif text-2xl">{book.title}</div>;
}

export function BookGrid({ books }: { books: Book[] }) {
  if (!books.length) return <p className="text-brown">No books here yet.</p>;
  return (
    <ul className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
      {books.map((b) => (
        <li key={b.id}>
          <Link href={`/books/${b.id}`} className="group block hover:text-brown">
            <div className="shadow-md transition duration-300 group-hover:shadow-xl motion-safe:group-hover:-translate-y-1"><Cover book={b} /></div>
            <h3 dir="auto" className="mt-3 text-xl">{b.title}</h3>
            <p dir="auto">{b.author}</p>
            <p className="font-medium">{b.price} EGP</p>
          </Link>
            <AddButton id={b.id} stock={b.stock ?? 0} />
        </li>
      ))}
    </ul>
  );
}
