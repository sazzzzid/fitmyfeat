"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { articleCreate, articlePatch, feedbackActions, feedbackCreate } from "@/features/platform-support/components/support-form";
import { chosenGym, SupportGymSelect, useSupportGyms } from "@/features/platform-support/components/support-gym-select";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { FormField } from "@/components/layout/form-field";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { platformSupportKeys } from "@/features/platform-support/api/platform-support.keys";
import {
  createArticle,
  createFeedback,
  updateArticle,
  updateFeedback,
} from "@/features/platform-support/api/support.fetchers";
import { formatDateTime } from "@/lib/format";
import type { SupportArticle } from "@/features/platform-support/types/support";
import { useSupportArticles, useSupportFeedback } from "@/features/platform-support/api/platform-support.hooks";

export function SupportKnowledge() {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <Articles />
      <Feedback />
    </div>
  );
}

function Articles() {
  const queryClient = useQueryClient();
  const list = useSupportArticles();
  const [selected, setSelected] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const article = list.data?.articles.find((item) => item.code === selected) ?? null;

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h2 className="text-base font-semibold">Knowledge base</h2>
      {list.isPending ? <LoadingBlock /> : null}
      {list.isError ? <ErrorBlock message={getErrorMessage(list.error)} onRetry={() => void list.refetch()} /> : null}
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      {list.data && list.data.articles.length === 0 ? <EmptyBlock title="No articles." /> : null}
      <ul className="text-sm">
        {list.data?.articles.map((item) => (
          <li key={item.code} className="border-t border-border py-3 first:border-t-0 first:pt-0">
            <button type="button" className="w-full text-left" onClick={() => setSelected(item.code)}>
              <span className={selected === item.code ? "font-semibold" : "font-medium"}>{item.title}</span>
              <span className="mt-0.5 block text-muted-foreground">{item.code} · {item.status}</span>
            </button>
          </li>
        ))}
      </ul>
      {article ? (
        <ArticleEditor
          key={`${article.code}:${article.updatedAt}`}
          article={article}
          onSaved={() => queryClient.invalidateQueries({ queryKey: platformSupportKeys.supportArticles })}
        />
      ) : null}
      <form
        className="grid gap-3 sm:grid-cols-2"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const request = articleCreate({ code, title, body });
          if ("error" in request) {
            setMessage(request.error);
            return;
          }
          setPending(true);
          setMessage(null);
          void createArticle(request)
            .then(async (created) => {
              setCode("");
              setTitle("");
              setBody("");
              setSelected(created.code);
              toast.add({ title: "Article saved as a draft", type: "success" });
              await queryClient.invalidateQueries({ queryKey: platformSupportKeys.supportArticles });
            })
            .catch((error: unknown) => setMessage(getErrorMessage(error)))
            .finally(() => setPending(false));
        }}
      >
        <h3 className="text-base font-semibold sm:col-span-2">New article</h3>
        <FormField id="article-code" label="Code" value={code} onChange={(event) => setCode(event.target.value)} />
        <FormField id="article-title" label="Title" value={title} onChange={(event) => setTitle(event.target.value)} />
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="article-body">Body</Label>
          <Textarea id="article-body" value={body} onChange={(event) => setBody(event.target.value)} />
        </div>
        <Button type="submit" disabled={pending}>{pending ? "Saving" : "Save draft"}</Button>
      </form>
    </section>
  );
}

function ArticleEditor({ article, onSaved }: { article: SupportArticle; onSaved: () => void }) {
  const [title, setTitle] = useState(article.title);
  const [body, setBody] = useState(article.body);
  const [status, setStatus] = useState<string>(article.status);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="grid gap-3"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const patch = articlePatch(article, { title, body, status });
        if ("error" in patch) {
          setMessage(patch.error);
          return;
        }
        setPending(true);
        setMessage(null);
        void updateArticle(article.code, patch)
          .then(async () => {
            toast.add({ title: "Article saved", type: "success" });
            onSaved();
          })
          .catch((error: unknown) => setMessage(getErrorMessage(error)))
          .finally(() => setPending(false));
      }}
    >
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <p className="text-sm text-muted-foreground">{article.code} · {article.actorEmail} · {formatDateTime(article.updatedAt)}</p>
      <FormField id="article-edit-title" label="Title" value={title} onChange={(event) => setTitle(event.target.value)} />
      <div className="space-y-2">
        <Label htmlFor="article-edit-body">Body</Label>
        <Textarea id="article-edit-body" value={body} onChange={(event) => setBody(event.target.value)} />
      </div>
      <ChoiceSelect id="article-status" label="Status" value={status} items={[{ value: "draft", label: "Draft" }, { value: "published", label: "Published" }]} onChange={setStatus} />
      <Button type="submit" disabled={pending}>{pending ? "Saving" : "Save article"}</Button>
    </form>
  );
}

function Feedback() {
  const queryClient = useQueryClient();
  const list = useSupportFeedback();
  const gyms = useSupportGyms();
  const [gymId, setGymId] = useState("");
  const selectedGym = chosenGym(gyms, gymId);
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h2 className="text-base font-semibold">Feedback</h2>
      {list.isPending ? <LoadingBlock /> : null}
      {list.isError ? <ErrorBlock message={getErrorMessage(list.error)} onRetry={() => void list.refetch()} /> : null}
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      {list.data && list.data.feedback.length === 0 ? <EmptyBlock title="No feedback." /> : null}
      <ul className="text-sm">
        {list.data?.feedback.map((row) => (
          <li key={row.id} className="space-y-1 border-t border-border py-3 first:border-t-0 first:pt-0">
            <p className="font-medium">{row.gymName ?? "Unnamed gym"} · {row.rating} · {row.status}</p>
            <p>{row.comment}</p>
            <p className="text-muted-foreground">{row.actorEmail} · {formatDateTime(row.createdAt)}</p>
            <div className="mt-2 flex gap-2">
              {feedbackActions(row.status).map((status) => (
                <Button
                  key={status}
                  type="button"
                  variant="outline"
                  disabled={pending !== null}
                  onClick={() => {
                    setPending(row.id);
                    setMessage(null);
                    void updateFeedback(row.id, status)
                      .then(() => queryClient.invalidateQueries({ queryKey: platformSupportKeys.supportFeedback }))
                      .catch((error: unknown) => setMessage(getErrorMessage(error)))
                      .finally(() => setPending(null));
                  }}
                >
                  Mark {status}
                </Button>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <form
        className="grid gap-3 sm:grid-cols-2"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const request = feedbackCreate({ gymId: selectedGym, rating, comment });
          if ("error" in request) {
            setMessage(request.error);
            return;
          }
          setPending("create");
          setMessage(null);
          void createFeedback(request)
            .then(async () => {
              setComment("");
              toast.add({ title: "Feedback recorded", type: "success" });
              await queryClient.invalidateQueries({ queryKey: platformSupportKeys.supportFeedback });
            })
            .catch((error: unknown) => setMessage(getErrorMessage(error)))
            .finally(() => setPending(null));
        }}
      >
        <SupportGymSelect id="feedback-gym" label="Gym" value={selectedGym} items={gyms} onChange={setGymId} />
        <ChoiceSelect id="feedback-rating" label="Rating" value={rating} items={["1", "2", "3", "4", "5"].map((value) => ({ value, label: value }))} onChange={setRating} />
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="feedback-comment">Comment</Label>
          <Textarea id="feedback-comment" value={comment} onChange={(event) => setComment(event.target.value)} />
        </div>
        <Button type="submit" disabled={pending !== null || selectedGym === "none"}>{pending === "create" ? "Saving" : "Record feedback"}</Button>
      </form>
    </section>
  );
}
