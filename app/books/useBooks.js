"use client";

import { useEffect, useState } from "react";
import { publicBooks } from "../../lib/api.js";
import { mergeBooks } from "../../shared/books.js";

export function useBooks(initial) {
  const [books, setBooks] = useState(initial);
  useEffect(() => {
    publicBooks().then((rows) => rows && setBooks(mergeBooks(rows)));
  }, []);
  return books;
}
