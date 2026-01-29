"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { supabase } from "@/lib/supabaseClient";

const LANGUAGES = ["Python", "JavaScript", "Rust"] as const;
type Language = (typeof LANGUAGES)[number];

function RollingNumber({
  value,
  className
}: {
  value: number;
  className?: string;
}) {
  const digits = String(value).split("");
  const digitHeightRem = 1.25; // matches h-5

  return (
    <span className={className} aria-label={String(value)}>
      <span className="inline-flex items-baseline gap-[1px] tabular-nums">
        {digits.map((char, idx) => {
          if (char === "-") {
            return (
              <span key={`sign-${idx}`} className="leading-5">
                -
              </span>
            );
          }

          const digit = Number(char);
          const style = {
            ["--digit" as never]: digit
          } satisfies CSSProperties;

          return (
            <span
              key={`d-${idx}`}
              className="relative h-5 w-[0.72em] overflow-hidden leading-5"
            >
              <span
                className="flex flex-col transition-transform duration-500 ease-out will-change-transform"
                style={{
                  ...style,
                  transform: `translateY(calc(var(--digit) * -${digitHeightRem}rem))`
                }}
              >
                {Array.from({ length: 10 }, (_, n) => (
                  <span key={n} className="h-5 leading-5">
                    {n}
                  </span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}

export default function Page() {
  const languages = useMemo(() => [...LANGUAGES] as Language[], []);
  const [votes, setVotes] = useState<Record<Language, number>>({
    Python: 0,
    JavaScript: 0,
    Rust: 0
  });
  const [loading, setLoading] = useState(true);
  const [origin, setOrigin] = useState<string | null>(null);
  const totalVotes = useMemo(
    () => languages.reduce((sum, lang) => sum + votes[lang], 0),
    [languages, votes]
  );

  useEffect(() => {
    // 获取当前部署域名，用于生成二维码里的完整链接
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  useEffect(() => {
    async function loadVotes() {
      setLoading(true);
      // 简单实现：把所有 votes 表里的记录拉下来，在前端做汇总
      const { data, error } = await supabase
        .from("votes")
        .select("language");

      if (error) {
        console.error("加载投票数据失败", error);
        setLoading(false);
        return;
      }

      const next: Record<Language, number> = {
        Python: 0,
        JavaScript: 0,
        Rust: 0
      };

      for (const row of data ?? []) {
        const lang = row.language as Language;
        if (lang && lang in next) {
          next[lang] += 1;
        }
      }

      setVotes(next);
      setLoading(false);
    }

    void loadVotes();
  }, [languages]);

  async function handleVote(language: Language) {
    // 既在页面里点击投票，也走统一的 /api/vote 接口
    try {
      const res = await fetch(`/api/vote?lang=${encodeURIComponent(language)}`);
      if (!res.ok) {
        console.error("投票失败", await res.text());
        return;
      }
      setVotes((prev) => ({ ...prev, [language]: prev[language] + 1 }));
    } catch (e) {
      console.error("投票请求异常", e);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-zinc-50 px-6 py-16">
      <div className="mx-auto flex w-full max-w-xl flex-col items-stretch">
        <section className="rounded-3xl bg-white/80 p-8 shadow-sm ring-1 ring-black/5 backdrop-blur sm:p-10">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            最佳编程语言投票
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            使用 Supabase 持久化存储，可以通过网页或手机扫码投票。
          </p>

          <div className="mt-4 rounded-2xl bg-blue-50/60 p-3 text-xs text-blue-800">
            <p>
              手机扫码投票说明：部署到公网（例如 Vercel）后，二维码会携带当前站点的公网地址，
              手机在任意网络下扫码访问即可完成投票。
            </p>
          </div>

          <div className="mt-8 space-y-3">
            {languages.map((language) => {
              const count = votes[language];
              const ratio = totalVotes > 0 ? count / totalVotes : 0;
              const percent = Math.round(ratio * 100);

              const voteUrl =
                origin != null
                  ? `${origin}/api/vote?lang=${encodeURIComponent(language)}`
                  : "";
              const qrSrc =
                voteUrl !== ""
                  ? `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(
                      voteUrl
                    )}`
                  : "";

              return (
                <div
                  key={language}
                  className="rounded-2xl bg-white p-5 shadow-[0_1px_1px_rgba(0,0,0,0.04),0_12px_30px_rgba(0,0,0,0.06)] ring-1 ring-zinc-200/70 transition-shadow duration-300 hover:shadow-[0_1px_1px_rgba(0,0,0,0.04),0_18px_42px_rgba(0,0,0,0.10)]"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-base font-medium">
                        {language}
                      </div>
                      <div className="mt-1 text-sm text-zinc-500">
                        {loading ? (
                          <span>加载中...</span>
                        ) : (
                          <>
                            <RollingNumber
                              value={count}
                              className="text-zinc-700"
                            />{" "}
                            票
                          </>
                        )}
                      </div>

                      {totalVotes > 0 ? (
                        <div className="mt-3">
                          <div className="flex items-center justify-between text-xs text-zinc-500">
                            <span>占比</span>
                            <span className="tabular-nums">{percent}%</span>
                          </div>
                          <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-100">
                            <div
                              className="h-full rounded-full bg-blue-600 transition-[width] duration-700 ease-out"
                              style={{ width: `${percent}%` }}
                              aria-hidden="true"
                            />
                          </div>
                        </div>
                      ) : null}
                    </div>

                    <div className="flex flex-col items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleVote(language)}
                        className="w-full shrink-0 rounded-full bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-all duration-200 hover:bg-blue-500 active:scale-[0.98] active:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/30 focus-visible:ring-offset-2 focus-visible:ring-offset-white"
                        aria-label={`为 ${language} 投票`}
                      >
                        网页投票
                      </button>

                      <div className="text-[10px] text-zinc-400">
                        或手机扫码投票
                      </div>

                      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white p-1 shadow-sm">
                        {qrSrc ? (
                          // 使用第三方服务生成二维码图片
                          // 部署到公网后，二维码中的链接即为公网可访问的投票地址
                          <img
                            src={qrSrc}
                            alt={`扫码为 ${language} 投票`}
                            className="h-28 w-28 object-contain"
                          />
                        ) : (
                          <div className="flex h-28 w-28 items-center justify-center text-[10px] text-zinc-400">
                            生成中...
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  
                </div>
              );
            })}
          </div>
        </section>

        <p className="mt-6 text-center text-xs text-zinc-400">
          数据存储在 Supabase 中 · 刷新页面不会丢失投票结果
        </p>
      </div>
    </main>
  );
}

