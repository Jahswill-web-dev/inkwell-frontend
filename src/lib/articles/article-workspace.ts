import type { Article } from "./article";
import { agencyStatusLabels } from "@/lib/dashboard/agency-dashboard";
import { toAgencyArticleSummary } from "@/lib/dashboard/agency-view-model";

export function toArticleWorkspaceViewModel(
  article: Article,
  currentWriter: string,
) {
  const summary = toAgencyArticleSummary(article, currentWriter);
  return {
    article,
    clientName: summary.clientName,
    assignee: summary.assignee,
    dueDate: summary.dueDate,
    status: summary.status,
    statusLabel: agencyStatusLabels[summary.status],
    sourceSummary: `${article.notes.length.toLocaleString()} characters of setup context and source material`,
  };
}

export type ArticleWorkspaceViewModel = ReturnType<
  typeof toArticleWorkspaceViewModel
>;
