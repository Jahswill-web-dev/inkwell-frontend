import { useEffect, useState } from "react";
import { ArticleRequestError, getArticle } from "@/lib/articles/client";
import {
  toArticleWorkspaceViewModel,
  type ArticleWorkspaceViewModel,
} from "@/lib/articles/article-workspace";

type WorkspaceLoadState =
  | { type: "loading" }
  | { type: "ready"; workspace: ArticleWorkspaceViewModel }
  | { type: "not-found" }
  | { type: "unauthorized" }
  | { type: "error" };

async function loadWorkspace(articleId: string, currentWriter: string) {
  const article = await getArticle(articleId);
  return toArticleWorkspaceViewModel(article, currentWriter);
}

export function useArticleWorkspace(articleId: string, currentWriter: string) {
  const [retryKey, setRetryKey] = useState(0);
  const [state, setState] = useState<WorkspaceLoadState>({ type: "loading" });

  useEffect(() => {
    let active = true;
    loadWorkspace(articleId, currentWriter)
      .then((workspace) => {
        if (active) setState({ type: "ready", workspace });
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof ArticleRequestError && error.status === 404) {
          setState({ type: "not-found" });
        } else if (
          error instanceof ArticleRequestError &&
          error.status === 401
        ) {
          setState({ type: "unauthorized" });
        } else {
          setState({ type: "error" });
        }
      });
    return () => {
      active = false;
    };
  }, [articleId, currentWriter, retryKey]);

  return {
    state,
    retry() {
      setState({ type: "loading" });
      setRetryKey((value) => value + 1);
    },
  };
}
