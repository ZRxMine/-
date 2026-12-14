
const SUPABASE_URL = "https://kzjslikrpddgdfrsmpbz.supabase.co/rest/v1/";
const SUPABASE_KEY = "sb_publishable_l4jXV8OsTFfpXANDGVckAA_cvaWi5IF";

const sb = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

const $ = id => document.getElementById(id);

// ارسال خبر بدون ثبت نام
$("newsForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const button = $("sendButton");
  const message = $("submitMessage");

  const title = $("title").value.trim();
  const content = $("content").value.trim();
  const image = $("image").value.trim();

  if (!title || !content) {
    message.textContent = "عنوان و متن خبر الزامی است.";
    return;
  }

  if (title.length > 150 || content.length > 20000) {
    message.textContent = "متن یا عنوان بیش از حد طولانی است.";
    return;
  }

  // فقط لینک HTTPS برای عکس پذیرفته می‌شود
  if (image) {
    try {
      const url = new URL(image);

      if (url.protocol !== "https:") {
        throw new Error("Invalid image URL");
      }
    } catch {
      message.textContent = "لینک عکس معتبر نیست.";
      return;
    }
  }

  button.disabled = true;
  message.textContent = "در حال ارسال خبر...";

  try {
    const { error } = await sb
      .from("news")
      .insert({
        title: title,
        content: content,
        image_url: image || null,
        author_id: null,
        status: "pending"
      });

    if (error) throw error;

    $("newsForm").reset();

    message.textContent =
      "خبر با موفقیت ارسال شد و منتظر تأیید مدیر است.";

  } catch (error) {
    console.error(error);
    message.textContent =
      "ارسال خبر انجام نشد. تنظیمات دیتابیس را بررسی کنید.";
  } finally {
    button.disabled = false;
  }
});

// نمایش اخبار منتشرشده
async function loadNews() {
  const container = $("newsList");

  container.textContent = "در حال دریافت اخبار...";

  const { data, error } = await sb
    .from("news")
    .select("id,title,content,image_url,created_at")
    .eq("status", "published")
    .order("created_at", { ascending: false });

  if (error) {
    container.textContent = "خطا در دریافت اخبار.";
    console.error(error);
    return;
  }

  container.replaceChildren();

  if (!data || data.length === 0) {
    container.textContent = "هنوز خبری منتشر نشده است.";
    return;
  }

  data.forEach(news => {
    const card = document.createElement("article");
    card.className = "news-card";

    const title = document.createElement("h3");
    title.textContent = news.title;

    const content = document.createElement("p");
    content.textContent = news.content;

    const date = document.createElement("p");
    date.className = "news-date";
    date.textContent = new Date(news.created_at)
      .toLocaleDateString("fa-IR");

    card.appendChild(title);

    if (news.image_url) {
      const img = document.createElement("img");
      img.src = news.image_url;
      img.alt = news.title;
      img.loading = "lazy";
      img.referrerPolicy = "no-referrer";
      img.onerror = () => img.remove();
      card.appendChild(img);
    }

    card.appendChild(content);
    card.appendChild(date);

    container.appendChild(card);
  });
}

// اجرای اولیه
loadNews();
