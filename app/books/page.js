import { pageMeta } from "../../lib/og";
import { itemList } from "../../lib/schema";
import { bookCover, books } from "../../shared/books.js";
import AskForm from "./AskForm";

export const metadata = pageMeta("/books.html", "Free PDF Books by Devendra Mulewa, Software Engineer", "Short, free PDF books by Devendra Mulewa, a software engineer in India. Each book teaches one topic from first principles, with real code and measured results.");

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList("/books.html", "Books", books.map(({ title }) => title))) }} />
      <section aria-labelledby="books-heading">
        <h1 id="books-heading" className="page-head">Books</h1>
        <p>Short books from the projects I build. They are free PDF files.</p>
        {books.map(({ slug, title, summary, pages }) => (
          <article key={slug} className="work-item book-item">
            <img className="book-cover" src={bookCover(slug)} alt="" width={300} height={480} />
            <div>
              <h2>{title}</h2>
              <p>{summary}</p>
              <p className="thing-date">{pages} pages</p>
            </div>
          </article>
        ))}
      </section>
      <AskForm books={books.map(({ slug, title }) => ({ slug, title }))} />
    </>
  );
}
