"use client";

import { useMemo, useState, useCallback, useEffect, useRef } from "react";
import { AdminQuestionListInput, useAdminQuestionList } from "@/resources/admin-question";
import { useDebounce } from "@/hooks/useDebounce";
import type { AdminQuestionSelectedMeta } from "./AdminQuestionSelector.types";

export const useAdminQuestionSelector = (
  value: string[],
  onChange: (selectedIds: string[], selectedMeta: AdminQuestionSelectedMeta[]) => void,
  filters?: Omit<AdminQuestionListInput, "page" | "pageSize" | "sort">
) => {
  const [searchValue, setSearchValue] = useState("");
  const debouncedSearch = useDebounce(searchValue, 300);

  const {
    data: listData,
    isLoading,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useAdminQuestionList({
    ...filters,
    q: debouncedSearch || undefined,
    pageSize: 20,
  });

  const allQuestions = useMemo(() => listData?.pages.flatMap((page) => page?.items ?? []) ?? [], [listData]);

  // Cache every question we've ever loaded (across pages and search changes),
  // so a previously selected question still has known text/type even after
  // the current search no longer shows it.
  const knownQuestionsRef = useRef(new Map<string, AdminQuestionSelectedMeta>());

  useEffect(() => {
    allQuestions.forEach((q) => {
      knownQuestionsRef.current.set(q.id, { id: q.id, questionText: q.questionText, type: q.type });
    });
  }, [allQuestions]);

  const handleToggleQuestion = useCallback(
    (questionId: string) => {
      const newValue = value.includes(questionId) ? value.filter((id) => id !== questionId) : [...value, questionId];

      const selectedMeta = newValue
        .map((id) => knownQuestionsRef.current.get(id))
        .filter((q): q is AdminQuestionSelectedMeta => Boolean(q));

      onChange(newValue, selectedMeta);
    },
    [value, onChange]
  );

  return {
    searchValue,
    setSearchValue,
    allQuestions,
    isLoading,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    handleToggleQuestion,
  };
};
