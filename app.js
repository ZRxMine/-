
const SUPABASE_URL = "https://kzjslikrpddgdfrsmpbz.supabase.co/rest/v1/";
const SUPABASE_KEY = "sb_publishable_l4jXV8OsTFfpXANDGVckAA_cvaWi5IF";

const sb = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

const $ = (id) => document.getElementById(id);

function message(id, text) {
  $(id).textContent = text;
}

// ثبت نام
$("signup").addEventListener("click", async () => {
  const email = $("email").value.trim();
  const password = $("password").value;

  const { error } = await sb.auth.signUp({
    email,
    password
  });

  message("authMessage", error
    ? error.message
    : "ثبت‌نام انجام شد. اگر تأیید ایمیل فعال است، ایمیلت را بررسی کن."
  );
});

// ورود
$("login").addEventListener("click", async () => {
  const { error } = await sb.auth.signInWithPassword({
    email: $("email").value.trim(),
    password: $("password").value
  });

  message("authMessage", error
    ? error.message
    : "با موفقیت وارد شدی.");

  if (!error) await refresh();
});

// خروج
$("logout").addEventListener("click", async () => {
  const { error } = await sb.auth.signOut();

  message("authMessage", error
    ? error.message
    : "از حساب خارج شدی.");

  await refresh();
});

// ارسال خبر
$("newsForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const { data: { user }, error: userError } =
    await sb.auth.getUser();

  if (userError || !user) {
    message("submitMessage", "ابتدا وارد حساب کاربری شو.");
    return;
  }

  const title = $("title").value.trim();
  const content = $("content").value.trim();
  const image = $("image").value.trim();

  if (!title || !content) {
    message("submitMessage", "عنوان و متن خبر الزامی است.");
    return;
  }

  const { error } = await sb.from("news").insert({
    title,
    content,
    image_url: image || null,
    author_id: user.id,
    status: "pending"
  });

  if (error) {
    message("submitMessage", "خطا: " + error.message);
    return;
  }

  $("newsForm").reset();

  message("submitMessage",
    "خبر ارسال شد و منتظر تأیید مدیر است.");

  await loadMyNews();
});

// نمایش اخبار تأییدشده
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
    return;
  }

  container.replaceChildren();

  if (!data.length) {
    container.textContent = "هنوز خبری منتشر نشده است.";
    return;
  }

  data.forEach((news) => {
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

    card.append(title);

    if (news.image_url) {
      try {
        const url = new URL(news.image_url);

        if (url.protocol === "https:") {
          const img = document.createElement("img");
          img.src = url.href;
          img.alt = news.title;
          img.loading = "lazy";
          card.append(img);
        }
      } catch {
        // آدرس عکس نامعتبر است؛ عکس نمایش داده نمی‌شود.
      }
    }

    card.append(content, date);
    container.append(card);
  });
}

// نمایش خبرهای ارسال شده توسط کاربر
async function loadMyNews() {
  const container = $("myNews");

  const { data: { user } } = await sb.auth.getUser();

  if (!user) {
    container.textContent = "برای مشاهده وارد حساب شو.";
    return;
  }

  const { data, error } = await sb
    .from("news")
    .select("title,status,created_at")
    .eq("author_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    container.textContent = "خطا در دریافت خبرهای شما.";
    return;
  }

  container.replaceChildren();

  if (!data.length) {
    container.textContent = "هنوز خبری ارسال نکرده‌ای.";
    return;
  }

  data.forEach((news) => {
    const item = document.createElement("p");
    item.textContent =
      news.title + " — " + statusText(news.status);
    container.append(item);
  });
}

function statusText(status) {
  const labels = {
    pending: "در انتظار تأیید",
    published: "منتشر شده",
    rejected: "رد شده"
  };

  return labels[status] || status;
}

// بررسی وضعیت ورود
async function refresh() {
  const { data: { user } } = await sb.auth.getUser();

  $("logout").hidden = !user;

  await loadNews();
  await loadMyNews();
}

sb.auth.onAuthStateChange(() => {
  refresh();
});

// اجرای اولیه
refresh();
