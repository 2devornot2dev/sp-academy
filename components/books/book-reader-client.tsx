// components/books/book-reader-client.tsx
"use client";

import { useRouter } from "next/navigation";
import {
  BookWrapper,
  type BookWrapperProps,
  type RelatedBookItem,
} from "../spoon-books/book-wrapper";
import { saveBookProgress } from "@/app/actions/book-actions";
import { PronunciationProvider } from "@/context/pronunciation-context";
import { buildBookReaderHref } from "@/lib/books/reading-pair";

type ClientProps = Omit<BookWrapperProps, "onBackToLibrary" | "onSaveProgress"> & {
  relatedBooks?: RelatedBookItem[];
};

export function BookReaderClient(props: ClientProps) {
  const router = useRouter();

  return (
    <PronunciationProvider>
      <BookWrapper
        {...props}
        onBackToLibrary={() => router.push("/books")}
        onSelectBook={(slug) =>
          router.push(
            buildBookReaderHref(slug, props.initialPairMode ?? "target-native"),
          )
        }
        onSaveProgress={saveBookProgress}
      />
    </PronunciationProvider>
  );
}