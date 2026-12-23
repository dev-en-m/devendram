import { publicBooks } from "../../lib/api.js";
import { pageMeta } from "../../lib/og";
import { itemList } from "../../lib/schema";
import { mergeBooks } from "../../shared/books.js";
import BookList from "./BookList";

export const metadata = pageMeta("/books.html", "Free PDF Books by Devendra Mulewa, Software Engineer", "Short, free PDF books by Devendra Mulewa, a software engineer in India. Each book teaches one topic from first principles, with real code and measured results.");

export default async function Page() {
  const books = mergeBooks(await publicBooks());
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList("/books.html", "Books", books.map(({ title }) => title))) }} />
      <BookList initial={books} />
    </>
  );
}
