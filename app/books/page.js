import { pageMeta } from "../../lib/og";
import { itemList } from "../../lib/schema";
import { books } from "../../shared/books.js";
import Download from "./Download";

export const metadata = pageMeta("/books.html", "Free PDF Books by Devendra Mulewa, Software Engineer", "Short, free PDF books by Devendra Mulewa, a software engineer in India. Each book teaches one topic from first principles, with real code and measured results.");

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList("/books.html", "Books", books.map(({ title }) => title))) }} />
      <section aria-labelledby="books-heading">
        <h1 id="books-heading" className="page-head">Books</h1>
        <p>Short books from the projects I build. They are free PDF files.</p>
        {books.map(({ slug, title, summary, pages }) => (
          <article key={slug} className="work-item">
            <h2>{title}</h2>
            <p>{summary}</p>
            <p className="thing-date">{pages} pages</p>
          </article>
        ))}
      </section>
      <Download books={books.map(({ slug, title }) => ({ slug, title }))} />
    </>
  );
}
