import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabaseClient";

const VALID_LANGUAGES = ["Python", "JavaScript", "Rust"] as const;
type Language = (typeof VALID_LANGUAGES)[number];

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lang = searchParams.get("lang") as Language | null;

  if (!lang || !VALID_LANGUAGES.includes(lang)) {
    return new NextResponse("无效的语言参数", { status: 400 });
  }

  const { error } = await supabase.from("votes").insert({ language: lang });

  if (error) {
    console.error("记录投票失败", error);
    return new NextResponse("记录投票失败", { status: 500 });
  }

  return new NextResponse(
    `
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charSet="utf-8" />
    <title>投票成功</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      body { font-family: system-ui, -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", sans-serif; background: #f4f4f5; margin: 0; padding: 0; }
      .card { max-width: 420px; margin: 80px auto; background: white; border-radius: 24px; padding: 24px 24px 20px; box-shadow: 0 10px 35px rgba(15,23,42,0.12); text-align: center; }
      h1 { font-size: 22px; margin: 0 0 8px; }
      p { margin: 0; color: #6b7280; font-size: 14px; }
      .lang { font-weight: 600; color: #111827; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>投票成功</h1>
      <p>你为 <span class="lang">${lang}</span> 投出了一票，可以直接关闭此页面。</p>
    </div>
  </body>
</html>
    `.trim(),
    {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8"
      }
    }
  );
}

