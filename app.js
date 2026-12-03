const DEFAULT_AVATAR = "https://tr.rbxcdn.com/30DAY-AvatarHeadshot-Default-Png/150/150/AvatarHeadshot/Png/noFilter";
const DEFAULT_BANNER = "https://placehold.co/1280x420/1b2438/60a5fa?text=slshare.xyz";

const DEFAULT_PROFILE = {
  displayName: "Guest Builder",
  username: "guest_builder",
  bio: "Luau scripts & Asset IDs.",
  linkBio: "https://slshare.xyz",
  avatar: DEFAULT_AVATAR,
  banner: DEFAULT_BANNER
};

const SEED_POSTS = [
  {
    id: "post-demo-1",
    title: "Glass Shiftlock & Wallhop",
    description: "Camera & movement module for Roblox.\nSmooth controls for touch and keyboard.\nEasy to configure inside any obby or tower place.\nIncludes clean sensitivity and toggle states.\nLightweight Luau implementation.",
    category: "Script",
    tags: ["#ui", "#obby", "#studiolite"],
    thumbnails: [
      "https://placehold.co/1280x720/172554/60a5fa?text=Slide+1",
      "https://placehold.co/1280x720/064e3b/34d399?text=Slide+2",
      "https://placehold.co/1280x720/4c1d95/c084fc?text=Slide+3"
    ],
    ambientGlow: "rgba(96, 165, 250, 0.72)",
    tutorialUrl: "https://www.youtube.com",
    websiteUrl: "",
    scripts: [
      {
        locationLabel: "ReplicatedStorage",
        code: `-- ModuleScript\nlocal Config = {\n  Smoothness = 0.2,\n  MaxWallhop = 3\n}\nreturn Config`
      }
    ],
    assets: [{ label: "Click SFX", id: "9119713951" }],
    author: "Guest Builder",
    authorHandle: "guest_builder",
    createdAt: "Dec 2, 2026",
    views: 215,
    likes: 34,
    favorites: 18,
    comments: [
      {
        id: "cm-1",
        author: "Guest Builder",
        time: "12m",
        text: "Works cleanly.",
        likes: 2,
        replies: [{ author: "RBLX_Dev", time: "4m", text: "Thanks!" }]
      }
    ]
  }
];

function getPostsData() {
  const raw = localStorage.getItem("slshare_posts_v6");
  if (!raw) {
    localStorage.setItem("slshare_posts_v6", JSON.stringify(SEED_POSTS));
    return SEED_POSTS;
  }
  return JSON.parse(raw);
}

function savePostsData(list) {
  localStorage.setItem("slshare_posts_v6", JSON.stringify(list));
}

function getProfileData() {
  const raw = localStorage.getItem("slshare_profile_v6");
  return raw ? { ...DEFAULT_PROFILE, ...JSON.parse(raw) } : { ...DEFAULT_PROFILE };
}

function saveProfileData(prof) {
  localStorage.setItem("slshare_profile_v6", JSON.stringify(prof));
}

function getInteractions() {
  return JSON.parse(
    localStorage.getItem("slshare_interactions_v6") ||
      '{"likedPosts":[],"favoritedPosts":[],"likedComments":[]}'
  );
}

function saveInteractions(inter) {
  localStorage.setItem("slshare_interactions_v6", JSON.stringify(inter));
}

function esc(v = "") {
  return String(v).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function countTotalComments(comments = []) {
  return (comments || []).reduce((acc, c) => acc + 1 + ((c.replies && c.replies.length) || 0), 0);
}

async function fetchWithSkeletonDelay(taskFn, minSkeletonMs = 450) {
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const isSlowNet = !navigator.onLine || (conn && (conn.rtt > 350 || /2g|slow-2g/.test(conn.effectiveType || "")));
  const targetMin = isSlowNet ? Math.max(minSkeletonMs, 1400) : minSkeletonMs;

  const start = performance.now();
  const result = await Promise.resolve().then(taskFn);
  const elapsed = performance.now() - start;
  if (elapsed < targetMin) {
    await new Promise((r) => setTimeout(r, targetMin - elapsed));
  }
  return result;
}

function highlightCode(code = "") {
  const kw = /\b(local|function|return|if|then|else|elseif|end|for|while|do|in|or|and|not|true|false|nil)\b/g;
  const str = /(".*?"|'.*?'|\[\[[\s\S]*?\]\])/g;
  const com = /(--[^\n]*)/g;
  const num = /\b(\d+(?:\.\d+)?)\b/g;

  const bag = [];
  const put = (m, cls) => {
    const key = `%%SYN_${bag.length}%%`;
    bag.push(`<span class="${cls}">${esc(m)}</span>`);
    return key;
  };

  let res = String(code)
    .replace(com, (m) => put(m, "syn-com"))
    .replace(str, (m) => put(m, "syn-str"));

  res = esc(res)
    .replace(kw, `<span class="syn-kw">$1</span>`)
    .replace(num, `<span class="syn-num">$1</span>`);

  bag.forEach((html, i) => {
    res = res.replace(`%%SYN_${i}%%`, html);
  });
  return res;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function cropTo16x9(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const tw = 1280, th = 720;
      const tr = tw / th, sr = img.width / img.height;
      let sx = 0, sy = 0, sw = img.width, sh = img.height;
      if (sr > tr) { sw = img.height * tr; sx = (img.width - sw) / 2; }
      else if (sr < tr) { sh = img.width / tr; sy = (img.height - sh) / 2; }
      const canvas = document.createElement("canvas");
      canvas.width = tw;
      canvas.height = th;
      canvas.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, tw, th);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.86));
    };
    img.onerror = reject;
    img.src = url;
  });
}

function getAmbientGlowFromImage(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = 16; c.height = 9;
        const ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0, 16, 9);
        const d = ctx.getImageData(0, 0, 16, 9).data;
        let r = 0, g = 0, b = 0, n = 0;
        for (let i = 0; i < d.length; i += 4) {
          r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
        }
        resolve(`rgba(${Math.round(r / n)}, ${Math.round(g / n)}, ${Math.round(b / n)}, 0.72)`);
      } catch {
        resolve("rgba(59, 130, 246, 0.68)");
      }
    };
    img.onerror = () => resolve("rgba(59, 130, 246, 0.68)");
    img.src = dataUrl;
  });
}

function initLenisOnly() {
  if (window.Lenis) {
    const lenis = new window.Lenis({ smoothWheel: true, duration: 1.05 });
    const tick = (time) => {
      lenis.raf(time);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    if (window.gsap && window.ScrollTrigger) {
      lenis.on("scroll", window.ScrollTrigger.update);
    }
  }
  if (window.gsap && window.ScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
  }
}

/* GSAP hanya saat scroll ke bawah */
function applyDownwardScrollGsap(selector) {
  if (!window.gsap || !window.ScrollTrigger) return;
  window.ScrollTrigger.getAll().forEach((st) => st.kill());
  let lastY = window.scrollY;

  window.gsap.utils.toArray(selector).forEach((el) => {
    window.gsap.set(el, { y: 18, opacity: 0.45 });
    window.ScrollTrigger.create({
      trigger: el,
      start: "top 92%",
      onEnter: () => {
        if (window.scrollY >= lastY) {
          window.gsap.to(el, { y: 0, opacity: 1, duration: 0.45, ease: "power2.out", clearProps: "transform" });
        } else {
          window.gsap.set(el, { y: 0, opacity: 1 });
        }
        lastY = window.scrollY;
      },
      onUpdate: (self) => {
        if (self.direction === 1 && self.progress > 0.05) {
          window.gsap.to(el, { y: 0, opacity: 1, duration: 0.35, ease: "power2.out", clearProps: "transform" });
        }
        lastY = window.scrollY;
      }
    });
  });
}

function syncProfileHeaderBadges() {
  const prof = getProfileData();
  document.querySelectorAll("#menuDisplayName").forEach((el) => (el.textContent = prof.displayName));
  document.querySelectorAll("#menuHandleText").forEach((el) => (el.textContent = `@${prof.username}`));
  document.querySelectorAll("#menuAvatarImg").forEach((el) => (el.src = prof.avatar || DEFAULT_AVATAR));
}

document.addEventListener("DOMContentLoaded", () => {
  const savedTheme = localStorage.getItem("slshare_theme_v6") || "dark";
  document.documentElement.setAttribute("data-theme", savedTheme);

  const themeStateEl = document.getElementById("menuThemeState");
  if (themeStateEl) themeStateEl.textContent = savedTheme === "dark" ? "Dark" : "Light";

  syncProfileHeaderBadges();

  const navbar = document.getElementById("mainNavbar");
  const openSearchBtn = document.getElementById("openSearchBtn");
  const closeSearchBtn = document.getElementById("closeSearchBtn");
  const searchInput = document.getElementById("searchInput");
  const openNotifBtn = document.getElementById("openNotifBtn");
  const closeNotifBtn = document.getElementById("closeNotifBtn");
  const notifModal = document.getElementById("notifModal");
  const openBurgerBtn = document.getElementById("openBurgerBtn");
  const burgerDropdown = document.getElementById("burgerDropdown");
  const menuThemeBtn = document.getElementById("menuThemeBtn");

  openSearchBtn?.addEventListener("click", () => {
    burgerDropdown?.classList.remove("open");
    navbar?.classList.add("search-active");
    setTimeout(() => searchInput?.focus(), 140);
  });

  closeSearchBtn?.addEventListener("click", () => {
    navbar?.classList.remove("search-active");
    if (searchInput) {
      searchInput.value = "";
      searchInput.dispatchEvent(new Event("input"));
    }
  });

  openNotifBtn?.addEventListener("click", () => {
    burgerDropdown?.classList.remove("open");
    notifModal?.classList.add("open");
  });

  closeNotifBtn?.addEventListener("click", () => notifModal?.classList.remove("open"));
  notifModal?.addEventListener("click", (e) => {
    if (e.target === notifModal) notifModal.classList.remove("open");
  });

  openBurgerBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    burgerDropdown?.classList.toggle("open");
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest("#burgerDropdown") && !e.target.closest("#openBurgerBtn")) {
      burgerDropdown?.classList.remove("open");
    }
  });

  menuThemeBtn?.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("slshare_theme_v6", next);
    if (themeStateEl) themeStateEl.textContent = next === "dark" ? "Dark" : "Light";
  });

  initLenisOnly();

  if (document.getElementById("postGrid")) initHomePage();
  if (document.getElementById("uploadForm")) initUploadPage();
  if (document.getElementById("postDetailView")) initPostPage();
  if (document.getElementById("profileMainContent")) initProfilePage();

  if (window.lucide) window.lucide.createIcons();
});

function renderCardSkeletons(count = 4) {
  return Array.from({ length: count })
    .map(() => `
      <div class="post-card skel-card">
        <div class="skeleton-box skel-thumb"></div>
        <div class="skel-body">
          <div class="skeleton-box" style="height:16px; width:45%;"></div>
          <div class="skeleton-box" style="height:20px; width:85%;"></div>
          <div class="skeleton-box" style="height:14px; width:65%;"></div>
        </div>
      </div>
    `)
    .join("");
}

/* ================= HOME ================= */
function initHomePage() {
  const grid = document.getElementById("postGrid");
  const searchInput = document.getElementById("searchInput");
  const chips = document.querySelectorAll(".filter-chip");
  let activeCat = "ALL";
  let q = "";
  let renderToken = 0;

  async function renderFeed() {
    const currentToken = ++renderToken;
    grid.innerHTML = renderCardSkeletons(4);

    const posts = await fetchWithSkeletonDelay(() => {
      return getPostsData().filter((p) => {
        const matchCat = activeCat === "ALL" || p.category === activeCat;
        const term = q.toLowerCase();
        const matchTerm =
          !term ||
          p.title.toLowerCase().includes(term) ||
          p.category.toLowerCase().includes(term) ||
          (p.tags || []).some((t) => t.toLowerCase().includes(term));
        return matchCat && matchTerm;
      });
    }, 450);

    if (currentToken !== renderToken) return;

    if (!posts.length) {
      grid.innerHTML = `<p style="color:var(--text-secondary); grid-column:1/-1; text-align:center; padding:32px;">No posts found.</p>`;
      return;
    }

    grid.innerHTML = posts
      .map((p) => {
        const thumb = (p.thumbnails && p.thumbnails[0]) || "https://placehold.co/1280x720/1b2438/60a5fa?text=slshare.xyz";
        const tagsHtml = (p.tags || []).slice(0, 2).map((t) => `<span class="tag-chip">${esc(t)}</span>`).join("");
        return `
          <a href="post.html?id=${esc(p.id)}" class="post-card">
            <div class="home-thumb-container">
              <img src="${thumb}" alt="${esc(p.title)}" class="home-thumb-img" loading="lazy" />
              <div class="home-ambient-glow" style="--ambient-color:${esc(p.ambientGlow || "rgba(59,130,246,0.72)")};"></div>
            </div>
            <div class="card-body">
              <div class="meta-inline">
                <span class="cat-badge">${esc(p.category)}</span>
                ${tagsHtml}
              </div>
              <h3 class="card-title">${esc(p.title)}</h3>
              <div class="card-footer">
                <span>@${esc(p.authorHandle || p.author)}</span>
                <span>${esc(p.createdAt)}</span>
              </div>
            </div>
          </a>
        `;
      })
      .join("");

    applyDownwardScrollGsap(".post-card");
    if (window.lucide) window.lucide.createIcons();
  }

  chips.forEach((btn) => {
    btn.addEventListener("click", () => {
      chips.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeCat = btn.dataset.cat;
      renderFeed();
    });
  });

  searchInput?.addEventListener("input", (e) => {
    q = e.target.value;
    renderFeed();
  });

  renderFeed();
}

/* ================= UPLOAD ================= */
function initUploadPage() {
  const skel = document.getElementById("uploadSkeleton");
  const panel = document.getElementById("uploadFormPanel");

  fetchWithSkeletonDelay(() => true, 400).then(() => {
    if (skel) skel.style.display = "none";
    if (panel) panel.style.display = "block";
    applyDownwardScrollGsap(".glass-subcard");
  });

  const dropArea = document.getElementById("thumbDropArea");
  const thumbInput = document.getElementById("thumbInput");
  const previewGrid = document.getElementById("thumbPreviewGrid");
  const upCategory = document.getElementById("upCategory");
  const websiteFieldWrap = document.getElementById("websiteFieldWrap");
  const scriptListWrap = document.getElementById("scriptListWrap");
  const assetListWrap = document.getElementById("assetListWrap");
  const upTags = document.getElementById("upTags");

  let thumbsList = [];

  function drawPreviews() {
    previewGrid.innerHTML = thumbsList
      .map((src, i) => `
        <div class="thumb-mini-card">
          <img src="${src}" alt="Thumb ${i + 1}" />
          <button type="button" class="circle-btn remove-thumb-btn" data-i="${i}" style="position:absolute; top:5px; right:5px; width:24px; height:24px;">
            <i data-lucide="x" size="12"></i>
          </button>
        </div>
      `)
      .join("");

    previewGrid.querySelectorAll(".remove-thumb-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        thumbsList.splice(Number(btn.dataset.i), 1);
        drawPreviews();
      });
    });
    if (window.lucide) window.lucide.createIcons();
  }

  dropArea.addEventListener("click", () => thumbInput.click());
  thumbInput.addEventListener("change", async (e) => {
    for (const file of Array.from(e.target.files || [])) {
      thumbsList.push(await cropTo16x9(file));
    }
    drawPreviews();
    thumbInput.value = "";
  });

  document.querySelectorAll(".rec-tag").forEach((btn) => {
    btn.addEventListener("click", () => {
      const t = btn.dataset.tag;
      if (!upTags.value.includes(t)) upTags.value = `${upTags.value} ${t}`.trim();
    });
  });

  upCategory.addEventListener("change", () => {
    websiteFieldWrap.style.display = upCategory.value === "Website" ? "block" : "none";
  });

  function addScriptRow(loc = "ReplicatedStorage", code = "") {
    const div = document.createElement("div");
    div.className = "glass-subcard sc-item-row";
    div.innerHTML = `
      <div style="display:flex; gap:8px; margin-bottom:8px;">
        <input type="text" class="glass-input sc-loc" placeholder="Service" value="${esc(loc)}" />
        <button type="button" class="btn-secondary-glass del-item-btn"><i data-lucide="trash-2" size="14"></i></button>
      </div>
      <textarea class="glass-input mono-text sc-code" placeholder="-- Luau code">${esc(code)}</textarea>
    `;
    div.querySelector(".del-item-btn").addEventListener("click", () => div.remove());
    scriptListWrap.appendChild(div);
    if (window.lucide) window.lucide.createIcons();
  }

  function addAssetRow(label = "", idVal = "") {
    const div = document.createElement("div");
    div.className = "glass-subcard as-item-row";
    div.innerHTML = `
      <div style="display:flex; gap:8px;">
        <input type="text" class="glass-input as-label" placeholder="Name" value="${esc(label)}" />
        <input type="text" class="glass-input mono-text as-id" placeholder="ID" value="${esc(idVal)}" />
        <button type="button" class="btn-secondary-glass del-item-btn"><i data-lucide="trash-2" size="14"></i></button>
      </div>
    `;
    div.querySelector(".del-item-btn").addEventListener("click", () => div.remove());
    assetListWrap.appendChild(div);
    if (window.lucide) window.lucide.createIcons();
  }

  addScriptRow("ReplicatedStorage", "");
  addAssetRow("", "");

  document.getElementById("addScriptFieldBtn").addEventListener("click", () => addScriptRow("ServerScriptService", ""));
  document.getElementById("addAssetFieldBtn").addEventListener("click", () => addAssetRow("", ""));

  document.getElementById("uploadForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const prof = getProfileData();
    const tags = upTags.value.split(/[\s,]+/).filter(Boolean).map((t) => (t.startsWith("#") ? t : `#${t}`));
    const scripts = Array.from(document.querySelectorAll(".sc-item-row"))
      .map((row) => ({
        locationLabel: row.querySelector(".sc-loc").value.trim() || "Script",
        code: row.querySelector(".sc-code").value.trim()
      }))
      .filter((s) => s.code);

    const assets = Array.from(document.querySelectorAll(".as-item-row"))
      .map((row) => ({
        label: row.querySelector(".as-label").value.trim() || "Asset ID",
        id: row.querySelector(".as-id").value.trim()
      }))
      .filter((a) => a.id);

    const thumbs = thumbsList.length ? thumbsList : ["https://placehold.co/1280x720/1b2438/60a5fa?text=slshare.xyz"];
    const ambientGlow = await getAmbientGlowFromImage(thumbs[0]);

    const newPost = {
      id: "post-" + Date.now(),
      title: document.getElementById("upTitle").value.trim(),
      description: document.getElementById("upDesc").value.trim(),
      category: upCategory.value,
      tags: tags.length ? tags : ["#roblox"],
      thumbnails: thumbs,
      ambientGlow,
      tutorialUrl: document.getElementById("upTutorial").value.trim(),
      websiteUrl: upCategory.value === "Website" ? document.getElementById("upWebsite").value.trim() : "",
      scripts,
      assets,
      author: prof.displayName,
      authorHandle: prof.username,
      createdAt: new Date().toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" }),
      views: 1,
      likes: 0,
      favorites: 0,
      comments: []
    };

    const posts = getPostsData();
    posts.unshift(newPost);
    savePostsData(posts);
    window.location.href = `post.html?id=${newPost.id}`;
  });
}

/* ================= POST DETAIL ================= */
function initPostPage() {
  const view = document.getElementById("postDetailView");
  const lightboxModal = document.getElementById("lightboxModal");
  const lightboxImg = document.getElementById("lightboxPreviewImg");
  const closeLightboxBtn = document.getElementById("closeLightboxBtn");

  const commentBackdrop = document.getElementById("commentSheetBackdrop");
  const commentSheet = document.getElementById("commentBottomSheet");
  const commentTopChrome = document.getElementById("commentTopChrome");
  const openCommentSheetBtn = document.getElementById("openCommentSheetBtn");
  const closeCommentSheetBtn = document.getElementById("closeCommentSheetBtn");
  const commentSheetTitle = document.getElementById("commentSheetTitle");
  const commentSheetList = document.getElementById("commentSheetList");
  const sheetCommentForm = document.getElementById("sheetCommentForm");
  const sheetCommentInput = document.getElementById("sheetCommentInput");
  const replyingIndicator = document.getElementById("replyingIndicator");
  const replyingTargetText = document.getElementById("replyingTargetText");
  const cancelReplyBtn = document.getElementById("cancelReplyBtn");

  view.innerHTML = `
    <div class="skeleton-box" style="aspect-ratio:16/9; width:100%; border-radius:16px; margin-bottom:14px;"></div>
    <div class="skeleton-box" style="height:24px; width:68%; margin-bottom:10px;"></div>
    <div class="skeleton-box" style="height:16px; width:45%; margin-bottom:14px;"></div>
    <div class="skeleton-box" style="height:96px; width:100%; border-radius:16px;"></div>
  `;

  fetchWithSkeletonDelay(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    const posts = getPostsData();
    const postIdx = posts.findIndex((p) => p.id === id);
    return { posts, postIdx };
  }, 450).then(({ posts, postIdx }) => {
    if (postIdx === -1) {
      view.innerHTML = `<p>Post not found. <a href="index.html" style="color:var(--accent);">Back</a></p>`;
      return;
    }

    const post = posts[postIdx];
    post.views = (post.views || 0) + 1;
    savePostsData(posts);

    const thumbs = post.thumbnails && post.thumbnails.length ? post.thumbnails : ["https://placehold.co/1280x720/1b2438/60a5fa?text=slshare.xyz"];
    let currentSlide = 0;
    let timerRaf = null;
    let slideStartTime = performance.now();
    const SLIDE_DURATION = 5000;
    let descExpanded = false;
    let replyToCommentIdx = null;

    function pulseButtonGsapLoop(el) {
      if (!window.gsap || !el) return;
      window.gsap.killTweensOf(el);
      window.gsap.fromTo(
        el,
        { scale: 0.9, y: 1 },
        {
          scale: 1.08,
          y: -2,
          duration: 0.24,
          repeat: 3,
          yoyo: true,
          ease: "sine.inOut",
          clearProps: "transform"
        }
      );
    }

    function openLightbox(src) {
      if (!lightboxModal || !lightboxImg) return;
      lightboxImg.src = src;
      lightboxModal.classList.add("open");
      document.body.style.overflow = "hidden";
    }

    function closeLightbox() {
      if (!lightboxModal) return;
      lightboxModal.classList.remove("open");
      document.body.style.overflow = "";
    }

    closeLightboxBtn?.addEventListener("click", closeLightbox);
    lightboxModal?.addEventListener("click", (e) => {
      if (e.target === lightboxModal) closeLightbox();
    });

    function startCountdownLoop() {
      cancelAnimationFrame(timerRaf);
      slideStartTime = performance.now();
      if (thumbs.length <= 1) return;

      const step = (now) => {
        const elapsed = now - slideStartTime;
        const pct = Math.min(100, (elapsed / SLIDE_DURATION) * 100);
        const activeFill = view.querySelector(`.pill-dot-btn[data-dot="${currentSlide}"] .pill-countdown-fill`);
        if (activeFill) activeFill.style.width = `${pct}%`;

        if (elapsed >= SLIDE_DURATION) {
          goToSlide(currentSlide + 1, 1);
          return;
        }
        timerRaf = requestAnimationFrame(step);
      };
      timerRaf = requestAnimationFrame(step);
    }

    /* Animasi geser thumbnail ke kanan/kiri */
    function goToSlide(nextIdx, dir = 1) {
      currentSlide = (nextIdx + thumbs.length) % thumbs.length;
      const imgEl = document.getElementById("carouselImgEl");
      if (imgEl) {
        const outX = dir >= 0 ? "-18%" : "18%";
        const inX = dir >= 0 ? "18%" : "-18%";
        imgEl.style.transition = "transform 0.2s ease, opacity 0.18s ease";
        imgEl.style.transform = `translateX(${outX})`;
        imgEl.style.opacity = "0.15";

        setTimeout(() => {
          imgEl.src = thumbs[currentSlide];
          imgEl.style.transition = "none";
          imgEl.style.transform = `translateX(${inX})`;
          void imgEl.offsetWidth;
          imgEl.style.transition = "transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease";
          imgEl.style.transform = "translateX(0)";
          imgEl.style.opacity = "1";
        }, 160);
      }
      view.querySelectorAll(".pill-dot-btn").forEach((btn, i) => {
        btn.classList.toggle("active", i === currentSlide);
        const fill = btn.querySelector(".pill-countdown-fill");
        if (fill) fill.style.width = "0%";
      });
      startCountdownLoop();
    }

    function renderCommentsSheet() {
      const inter = getInteractions();
      const comments = post.comments || [];
      commentSheetTitle.textContent = `${countTotalComments(comments)} Comments`;

      if (!comments.length) {
        commentSheetList.innerHTML = `<p style="font-size:0.82rem; color:var(--text-secondary); text-align:center; padding:18px 0;">No comments yet.</p>`;
        return;
      }

      commentSheetList.innerHTML = comments
        .map((c, cIdx) => {
          const cid = c.id || `${post.id}-c-${cIdx}`;
          const isLiked = inter.likedComments.includes(cid);
          return `
            <div class="comment-card-item">
              <div style="display:flex; justify-content:space-between; font-size:0.75rem; color:var(--text-secondary); margin-bottom:4px;">
                <strong style="color:var(--text-primary);">@${esc(c.author)}</strong>
                <span>${esc(c.time)}</span>
              </div>
              <div style="font-size:0.86rem; line-height:1.45;">${esc(c.text)}</div>
              <div style="display:flex; gap:8px; margin-top:8px;">
                <button type="button" class="btn-secondary-glass cm-like-btn ${isLiked ? "active" : ""}" data-cidx="${cIdx}" style="padding:4px 10px; font-size:0.73rem;">
                  <i data-lucide="thumbs-up" size="12"></i> <span>${c.likes || 0}</span>
                </button>
                <button type="button" class="btn-secondary-glass cm-reply-btn" data-cidx="${cIdx}" style="padding:4px 10px; font-size:0.73rem;">
                  <i data-lucide="reply" size="12"></i> Reply
                </button>
              </div>
              ${(c.replies || []).length ? `
                <div style="margin-top:8px; padding-left:10px; border-left:2px solid var(--glass-border);">
                  ${c.replies.map((r) => `
                    <div style="font-size:0.8rem; margin-top:6px;">
                      <strong>@${esc(r.author)}</strong> <span style="color:var(--text-secondary); font-size:0.72rem;">• ${esc(r.time)}</span>
                      <div>${esc(r.text)}</div>
                    </div>
                  `).join("")}
                </div>
              ` : ""}
            </div>
          `;
        })
        .join("");

      commentSheetList.querySelectorAll(".cm-like-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          pulseButtonGsapLoop(btn);
          const cIdx = Number(btn.dataset.cidx);
          const c = post.comments[cIdx];
          const cid = c.id || `${post.id}-c-${cIdx}`;
          c.id = cid;
          const st = getInteractions();
          if (st.likedComments.includes(cid)) return;
          st.likedComments.push(cid);
          c.likes = (c.likes || 0) + 1;
          saveInteractions(st);
          posts[postIdx] = post;
          savePostsData(posts);
          renderCommentsSheet();
        });
      });

      commentSheetList.querySelectorAll(".cm-reply-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          pulseButtonGsapLoop(btn);
          replyToCommentIdx = Number(btn.dataset.cidx);
          const target = post.comments[replyToCommentIdx];
          replyingIndicator.style.display = "flex";
          replyingTargetText.textContent = `Replying @${target.author}`;
          sheetCommentInput.focus();
        });
      });

      if (window.lucide) window.lucide.createIcons();
    }

    function openCommentsSheet() {
      if (!commentBackdrop || !commentSheet) return;
      commentBackdrop.classList.add("open");
      commentSheet.classList.remove("expanded");
      commentSheet.style.height = "";
      document.body.style.overflow = "hidden";
      renderCommentsSheet();
    }

    function closeCommentsSheet() {
      if (!commentBackdrop || !commentSheet) return;
      commentBackdrop.classList.remove("open");
      commentSheet.classList.remove("expanded");
      commentSheet.style.height = "";
      document.body.style.overflow = "";
    }

    cancelReplyBtn?.addEventListener("click", () => {
      replyToCommentIdx = null;
      replyingIndicator.style.display = "none";
    });

    openCommentSheetBtn?.addEventListener("click", () => {
      pulseButtonGsapLoop(openCommentSheetBtn);
      openCommentsSheet();
    });

    closeCommentSheetBtn?.addEventListener("click", closeCommentsSheet);

    commentBackdrop?.addEventListener("click", (e) => {
      if (e.target === commentBackdrop) closeCommentsSheet();
    });

    /* Drag real-time mulus tanpa lompat tiba-tiba saat dilepas */
    let isDraggingComment = false;
    let dragStartY = 0;
    let dragStartHeight = 0;

    commentTopChrome?.addEventListener("pointerdown", (e) => {
      if (window.innerWidth >= 960 || e.target.closest("#closeCommentSheetBtn")) return;
      isDraggingComment = true;
      dragStartY = e.clientY;
      dragStartHeight = commentSheet.getBoundingClientRect().height;
      commentSheet.style.transition = "none";
      commentTopChrome.setPointerCapture?.(e.pointerId);
    });

    commentTopChrome?.addEventListener("pointermove", (e) => {
      if (!isDraggingComment || window.innerWidth >= 960) return;
      const dy = e.clientY - dragStartY;
      const nextH = Math.max(110, Math.min(window.innerHeight * 0.92, dragStartHeight + dy));
      commentSheet.style.height = `${nextH}px`;
    });

    const finishCommentDrag = () => {
      if (!isDraggingComment || window.innerWidth >= 960) return;
      isDraggingComment = false;
      commentSheet.style.transition = "";
      const h = commentSheet.getBoundingClientRect().height;
      if (h < 130) {
        closeCommentsSheet();
      } else if (h > window.innerHeight * 0.62) {
        commentSheet.classList.add("expanded");
        commentSheet.style.height = "";
      } else {
        commentSheet.classList.remove("expanded");
        commentSheet.style.height = `${Math.max(window.innerHeight * 0.3333, h)}px`;
      }
    };

    commentTopChrome?.addEventListener("pointerup", finishCommentDrag);
    commentTopChrome?.addEventListener("pointercancel", finishCommentDrag);

    sheetCommentForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = sheetCommentInput.value.trim();
      if (!text) return;
      const prof = getProfileData();
      post.comments = post.comments || [];

      if (replyToCommentIdx !== null && post.comments[replyToCommentIdx]) {
        post.comments[replyToCommentIdx].replies = post.comments[replyToCommentIdx].replies || [];
        post.comments[replyToCommentIdx].replies.push({
          author: prof.displayName,
          time: "Now",
          text
        });
        replyToCommentIdx = null;
        replyingIndicator.style.display = "none";
      } else {
        post.comments.unshift({
          id: "cm-" + Date.now(),
          author: prof.displayName,
          time: "Now",
          text,
          likes: 0,
          replies: []
        });
      }

      posts[postIdx] = post;
      savePostsData(posts);
      sheetCommentInput.value = "";
      renderCommentsSheet();
    });

    function isDescOverflowing() {
      const lines = (post.description || "").split("\n").length;
      return lines > 4 || (post.description || "").length > 160;
    }

    function renderPostPage() {
      const st = getInteractions();
      const isPostLiked = st.likedPosts.includes(post.id);
      const isPostFav = st.favoritedPosts.includes(post.id);
      const showSeeMore = isDescOverflowing();

      view.innerHTML = `
        <div class="post-carousel-stage" id="postCarouselStage">
          <img id="carouselImgEl" src="${thumbs[currentSlide]}" alt="${esc(post.title)}" class="post-carousel-slide" />
          <div class="post-carousel-glow" style="--ambient-color:${esc(post.ambientGlow || "rgba(59,130,246,0.68)")};"></div>
          ${thumbs.length > 1 ? `
            <button type="button" class="desktop-nav-arrow prev" id="prevSlideBtn" title="Prev">
              <i data-lucide="chevron-left" size="18"></i>
            </button>
            <button type="button" class="desktop-nav-arrow next" id="nextSlideBtn" title="Next">
              <i data-lucide="chevron-right" size="18"></i>
            </button>
            <div class="carousel-pill-bar">
              ${thumbs.map((_, i) => `
                <button type="button" class="pill-dot-btn ${i === currentSlide ? "active" : ""}" data-dot="${i}" aria-label="Slide ${i + 1}">
                  <span class="pill-countdown-fill"></span>
                </button>
              `).join("")}
            </div>
          ` : ""}
        </div>

        <div class="meta-inline" style="margin-top:14px;">
          <span class="cat-badge">${esc(post.category)}</span>
        </div>

        <h1 class="post-hero-title" style="font-size:1.35rem; line-height:1.3; margin-top:8px;">${esc(post.title)}</h1>

        <div style="display:flex; align-items:center; flex-wrap:wrap; gap:8px; font-size:0.82rem; color:var(--text-secondary); margin-top:6px;">
          <span>@${esc(post.authorHandle || post.author)}</span>
          <span>•</span>
          <span>${esc(post.createdAt)}</span>
          <span>•</span>
          <span style="display:inline-flex; align-items:center; gap:4px;">
            <i data-lucide="eye" size="14"></i> ${post.views}
          </span>
        </div>

        <div class="meta-inline" style="margin-top:8px;">
          ${(post.tags || []).map((t) => `<span class="tag-chip">${esc(t)}</span>`).join("")}
        </div>

        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin:14px 0 16px;">
          <button type="button" class="btn-secondary-glass ${isPostLiked ? "active" : ""}" id="likePostBtn">
            <i data-lucide="heart" size="15"></i> <span>${post.likes}</span>
          </button>

          <div style="display:flex; align-items:center; gap:8px;">
            <button type="button" class="btn-secondary-glass ${isPostFav ? "active" : ""}" id="favPostBtn">
              <i data-lucide="bookmark" size="15"></i> <span>${post.favorites}</span>
            </button>
            <button type="button" class="btn-secondary-glass" id="shareIconOnlyBtn" title="Share" aria-label="Share">
              <i data-lucide="share-2" size="15"></i>
            </button>
          </div>
        </div>

        <div class="glass-subcard desc-expand-card ${descExpanded ? "desc-full-wrap" : "desc-clamped-wrap"}" id="descExpandCard">
          <div class="field-label">Description</div>
          <p style="font-size:0.88rem; line-height:1.6;">
            <span>${esc(post.description)}</span>
            ${showSeeMore ? `
              <button type="button" class="see-more-inline-btn" id="toggleDescBtn">${descExpanded ? "Less" : "...More"}</button>
            ` : ""}
          </p>
        </div>

        <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:16px;">
          ${post.tutorialUrl ? `<a href="${esc(post.tutorialUrl)}" target="_blank" rel="noopener" class="btn-primary-glass post-gsap-btn"><i data-lucide="play-circle" size="17"></i> Tutorial</a>` : ""}
          ${post.websiteUrl ? `<a href="${esc(post.websiteUrl)}" target="_blank" rel="noopener" class="btn-secondary-glass post-gsap-btn" style="justify-content:center; padding:11px;"><i data-lucide="external-link" size="16"></i> Website</a>` : ""}
        </div>

        ${(post.scripts || []).length ? `
          <div class="glass-subcard">
            <div class="field-label">Script</div>
            ${post.scripts.map((sc, sIdx) => `
              <div class="script-glass-box">
                <div class="script-glass-head">
                  <span>${esc(sc.locationLabel || "Script")}</span>
                  <button type="button" class="copy-icon-btn copy-sc-btn" data-sidx="${sIdx}" title="Copy">
                    <i data-lucide="copy" size="14"></i>
                    <span class="copied-expand-text">copied</span>
                  </button>
                </div>
                <div class="script-scroll-area">${highlightCode(sc.code)}</div>
              </div>
            `).join("")}
          </div>
        ` : ""}

        ${(post.assets || []).length ? `
          <div class="glass-subcard" style="margin-bottom:0;">
            <div class="field-label">Asset IDs</div>
            ${post.assets.map((a) => `
              <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:10px 12px; background:var(--glass-bg); border:1px solid var(--glass-border-subtle); border-radius:12px; margin-bottom:8px;">
                <div>
                  <div style="font-size:0.75rem; color:var(--text-secondary);">${esc(a.label)}</div>
                  <div class="mono-text" style="font-weight:700;">${esc(a.id)}</div>
                </div>
                <button type="button" class="copy-icon-btn copy-as-btn" data-id="${esc(a.id)}" title="Copy">
                  <i data-lucide="copy" size="14"></i>
                  <span class="copied-expand-text">copied</span>
                </button>
              </div>
            `).join("")}
          </div>
        ` : ""}
      `;

      const stage = document.getElementById("postCarouselStage");
      let touchX = 0;
      stage?.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
      stage?.addEventListener("touchend", (e) => {
        const dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 36 && thumbs.length > 1) {
          const dir = dx < 0 ? 1 : -1;
          goToSlide(currentSlide + dir, dir);
        }
      }, { passive: true });

      stage?.addEventListener("click", () => openLightbox(thumbs[currentSlide]));

      document.getElementById("prevSlideBtn")?.addEventListener("click", (e) => {
        e.stopPropagation();
        pulseButtonGsapLoop(e.currentTarget);
        goToSlide(currentSlide - 1, -1);
      });

      document.getElementById("nextSlideBtn")?.addEventListener("click", (e) => {
        e.stopPropagation();
        pulseButtonGsapLoop(e.currentTarget);
        goToSlide(currentSlide + 1, 1);
      });

      view.querySelectorAll(".pill-dot-btn").forEach((dot) => {
        dot.addEventListener("click", (e) => {
          e.stopPropagation();
          const targetIdx = Number(dot.dataset.dot);
          goToSlide(targetIdx, targetIdx >= currentSlide ? 1 : -1);
        });
      });

      document.getElementById("toggleDescBtn")?.addEventListener("click", (e) => {
        pulseButtonGsapLoop(e.currentTarget);
        descExpanded = !descExpanded;
        const card = document.getElementById("descExpandCard");
        const btn = document.getElementById("toggleDescBtn");
        if (card) {
          card.classList.toggle("desc-full-wrap", descExpanded);
          card.classList.toggle("desc-clamped-wrap", !descExpanded);
        }
        if (btn) btn.textContent = descExpanded ? "Less" : "...More";
      });

      document.getElementById("likePostBtn")?.addEventListener("click", (e) => {
        pulseButtonGsapLoop(e.currentTarget);
        const cur = getInteractions();
        const i = cur.likedPosts.indexOf(post.id);
        if (i > -1) { cur.likedPosts.splice(i, 1); post.likes = Math.max(0, post.likes - 1); }
        else { cur.likedPosts.push(post.id); post.likes += 1; }
        saveInteractions(cur);
        posts[postIdx] = post;
        savePostsData(posts);
        renderPostPage();
      });

      document.getElementById("favPostBtn")?.addEventListener("click", (e) => {
        pulseButtonGsapLoop(e.currentTarget);
        const cur = getInteractions();
        const i = cur.favoritedPosts.indexOf(post.id);
        if (i > -1) { cur.favoritedPosts.splice(i, 1); post.favorites = Math.max(0, post.favorites - 1); }
        else { cur.favoritedPosts.push(post.id); post.favorites += 1; }
        saveInteractions(cur);
        posts[postIdx] = post;
        savePostsData(posts);
        renderPostPage();
      });

      document.getElementById("shareIconOnlyBtn")?.addEventListener("click", (e) => {
        pulseButtonGsapLoop(e.currentTarget);
        navigator.clipboard?.writeText(window.location.href);
        alert("Link copied.");
      });

      function triggerCopyExpand(btn, textToCopy) {
        navigator.clipboard?.writeText(textToCopy);
        pulseButtonGsapLoop(btn);
        btn.classList.add("is-copied");
        btn.innerHTML = `<i data-lucide="check" size="14"></i><span class="copied-expand-text">copied</span>`;
        if (window.lucide) window.lucide.createIcons();

        setTimeout(() => {
          btn.classList.remove("is-copied");
          btn.innerHTML = `<i data-lucide="copy" size="14"></i><span class="copied-expand-text">copied</span>`;
          if (window.lucide) window.lucide.createIcons();
        }, 3000);
      }

      view.querySelectorAll(".copy-sc-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const sc = post.scripts[Number(btn.dataset.sidx)];
          triggerCopyExpand(btn, sc.code);
        });
      });

      view.querySelectorAll(".copy-as-btn").forEach((btn) => {
        btn.addEventListener("click", () => triggerCopyExpand(btn, btn.dataset.id));
      });

      applyDownwardScrollGsap(".glass-subcard");
      startCountdownLoop();
      if (window.lucide) window.lucide.createIcons();
    }

    renderPostPage();
  });
}

/* ================= PROFILE ================= */
function initProfilePage() {
  const skel = document.getElementById("profileSkeleton");
  const mainContent = document.getElementById("profileMainContent");
  const editBackdrop = document.getElementById("editProfileBackdrop");
  const editDragZone = document.getElementById("editDragZone");
  const openEditBtn = document.getElementById("openEditProfileBtn");
  const closeEditBtn = document.getElementById("closeEditSheetBtn");
  const editForm = document.getElementById("editProfileForm");
  const tabBtns = document.querySelectorAll(".tiktok-tab-btn");
  const tabGrid = document.getElementById("profileTabGrid");

  const pickBannerArea = document.getElementById("pickBannerArea");
  const editBannerFile = document.getElementById("editBannerFile");
  const editBannerPreview = document.getElementById("editBannerPreview");

  const pickAvatarArea = document.getElementById("pickAvatarArea");
  const editAvatarFile = document.getElementById("editAvatarFile");
  const editAvatarPreview = document.getElementById("editAvatarPreview");

  let activeTab = "posts";
  let draftBanner = "";
  let draftAvatar = "";

  fetchWithSkeletonDelay(() => true, 400).then(() => {
    if (skel) skel.style.display = "none";
    if (mainContent) mainContent.style.display = "block";
    applyDownwardScrollGsap(".post-card");
  });

  function renderProfileInfo() {
    const prof = getProfileData();
    document.getElementById("profBannerImg").src = prof.banner || DEFAULT_BANNER;
    document.getElementById("profAvatarImg").src = prof.avatar || DEFAULT_AVATAR;
    document.getElementById("profDisplayName").textContent = prof.displayName;
    document.getElementById("profHandle").textContent = `@${prof.username}`;
    document.getElementById("profBio").textContent = prof.bio || "";
    const linkWrap = document.getElementById("profLinkWrap");
    linkWrap.innerHTML = prof.linkBio
      ? `<a href="${esc(prof.linkBio)}" target="_blank" rel="noopener" style="color:var(--accent); font-size:0.82rem; text-decoration:none; display:inline-flex; align-items:center; gap:5px;"><i data-lucide="link" size="14"></i> ${esc(prof.linkBio)}</a>`
      : "";
    syncProfileHeaderBadges();
    if (window.lucide) window.lucide.createIcons();
  }

  function renderTabPosts() {
    const prof = getProfileData();
    const posts = getPostsData();
    const inter = getInteractions();

    let items = [];
    if (activeTab === "posts") {
      items = posts.filter((p) => p.authorHandle === prof.username || p.author === prof.displayName);
    } else if (activeTab === "favorites") {
      items = posts.filter((p) => inter.favoritedPosts.includes(p.id));
    } else if (activeTab === "liked") {
      items = posts.filter((p) => inter.likedPosts.includes(p.id));
    }

    if (!items.length) {
      tabGrid.innerHTML = `<p style="color:var(--text-secondary); grid-column:1/-1; text-align:center; padding:24px;">No items.</p>`;
      return;
    }

    tabGrid.innerHTML = items
      .map((p) => {
        const thumb = (p.thumbnails && p.thumbnails[0]) || "https://placehold.co/1280x720/1b2438/60a5fa?text=slshare.xyz";
        return `
          <a href="post.html?id=${esc(p.id)}" class="post-card">
            <div class="home-thumb-container">
              <img src="${thumb}" alt="${esc(p.title)}" class="home-thumb-img" />
              <div class="home-ambient-glow" style="--ambient-color:${esc(p.ambientGlow || "rgba(59,130,246,0.72)")};"></div>
            </div>
            <div class="card-body">
              <div class="meta-inline"><span class="cat-badge">${esc(p.category)}</span></div>
              <h3 class="card-title">${esc(p.title)}</h3>
            </div>
          </a>
        `;
      })
      .join("");

    applyDownwardScrollGsap(".post-card");
    if (window.lucide) window.lucide.createIcons();
  }

  function openEditSheet() {
    const prof = getProfileData();
    draftBanner = prof.banner || DEFAULT_BANNER;
    draftAvatar = prof.avatar || DEFAULT_AVATAR;
    editBannerPreview.src = draftBanner;
    editAvatarPreview.src = draftAvatar;
    document.getElementById("editNameInput").value = prof.displayName || "";
    document.getElementById("editHandleInput").value = prof.username || "";
    document.getElementById("editBioInput").value = prof.bio || "";
    document.getElementById("editLinkBioInput").value = prof.linkBio || "";
    editBackdrop?.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeEditSheet() {
    editBackdrop?.classList.remove("open");
    document.body.style.overflow = "";
  }

  openEditBtn?.addEventListener("click", openEditSheet);
  closeEditBtn?.addEventListener("click", closeEditSheet);
  editBackdrop?.addEventListener("click", (e) => {
    if (e.target === editBackdrop) closeEditSheet();
  });

  let editDragStartY = 0;
  editDragZone?.addEventListener("pointerdown", (e) => {
    if (e.target.closest("#closeEditSheetBtn")) return;
    editDragStartY = e.clientY;
  });
  editDragZone?.addEventListener("pointerup", (e) => {
    if (e.clientY - editDragStartY > 45) closeEditSheet();
  });

  pickBannerArea?.addEventListener("click", () => editBannerFile?.click());
  editBannerFile?.addEventListener("change", async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    draftBanner = await readFileAsDataUrl(f);
    editBannerPreview.src = draftBanner;
  });

  pickAvatarArea?.addEventListener("click", () => editAvatarFile?.click());
  editAvatarFile?.addEventListener("change", async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    draftAvatar = await readFileAsDataUrl(f);
    editAvatarPreview.src = draftAvatar;
  });

  editForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const updated = {
      banner: draftBanner || DEFAULT_BANNER,
      avatar: draftAvatar || DEFAULT_AVATAR,
      displayName: document.getElementById("editNameInput").value.trim() || "Guest Builder",
      username: (document.getElementById("editHandleInput").value.trim() || "guest_builder").replace(/^@/, ""),
      bio: document.getElementById("editBioInput").value.trim(),
      linkBio: document.getElementById("editLinkBioInput").value.trim()
    };
    saveProfileData(updated);
    closeEditSheet();
    renderProfileInfo();
    renderTabPosts();
  });

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      tabBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeTab = btn.dataset.tab;
      renderTabPosts();
    });
  });

  renderProfileInfo();
  renderTabPosts();
}
