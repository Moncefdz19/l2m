// l2m-customizer.js — نسخة مصححة ومضبوطة 100%
(function () {
  const STORAGE_KEY = "L2M_CUSTOM_TEXTS_V2";
  // كلمة السر الافتراضية مشفرة SHA-256 هي: 2026
  const DEFAULT_PIN_SHA256 = "158a323a7ba44870f23d96f1516dd70aa48e9a72db4ebb026b0a89e212a208ab";

  const DEFAULT_CARDS = [
    {
      tag: "01 / تصميم تكتيكي متكامل",
      title: "ياقة كاغول عالية بأربطة وأزرار كبس",
      desc: "ياقة مرتفعة بلمسة ستريت وير عصرية مزودة بأربطة سحب قابلة للضبط مع مشابك معدنية مربعة وأزرار كبس، لتمنحك دفئاً وحضوراً قوياً حول الرقبة."
    },
    {
      tag: "02 / حماية مخفية",
      title: "قفازات تحت الهودي",
      desc: "قفازات شتوية مرنة ومخفية بذكاء بين الهودي والبطن، يمكنك إخراجها فوراً عند البرد أو إخفاؤها بكل سهولة."
    },
    {
      tag: "03 / لمسة عملية دقيقة",
      title: "إكسسوارات أربطة وتشطيبات متقنة",
      desc: "أربطة مدعومة بأقفال معدنية أنيقة وحلقات تثبيت موزعة بدقة على القبعة والياقة، تمنح الهودي توازناً بصرياً واضحاً وتفصيلاً مميزاً بدون أي تطريز إضافي."
    },
    {
      tag: "04 / جودة الخامة",
      title: "قماش مولتون أسود فاهي",
      desc: "قماش شتوي فاخر يحافظ على هيكل القصة الفضفاضة (Extra Oversized Fit) والقبعة الضخمة ويمنحك إطلالة راقية."
    }
  ];

  let isUnlocked = false;

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (saved && Array.isArray(saved.cards) && saved.cards.length === 4) {
        return {
          pinSha256: saved.pinSha256 || DEFAULT_PIN_SHA256,
          cards: saved.cards
        };
      }
    } catch (_) {}
    return {
      pinSha256: DEFAULT_PIN_SHA256,
      cards: JSON.parse(JSON.stringify(DEFAULT_CARDS))
    };
  }

  let state = loadState();

  async function sha256Hex(text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
  }

  // تطبيق نصوص البطاقات الأربع في الصفحة الرئيسية
  function applyCardsToMainPage() {
    const detailsSection =
      document.querySelector("#details, [id*='detail'], [id*='feature']") ||
      Array.from(document.querySelectorAll("section")).find(s => /ENGINEERED DETAILS|لماذا هودي L2M/i.test(s.textContent));

    if (!detailsSection) return;

    const cards = Array.from(detailsSection.querySelectorAll("div")).filter(div => {
      return div.querySelector("h3, h4") && div.querySelector("p") && div.querySelectorAll("h3, h4").length === 1 && div.children.length <= 5;
    }).slice(0, 4);

    cards.forEach((card, i) => {
      const data = state.cards[i];
      if (!data) return;
      const h = card.querySelector("h3, h4");
      const p = card.querySelector("p");
      const tag = Array.from(card.querySelectorAll("span, p, div")).find(el =>
        el !== h && el !== p && el.children.length === 0 && /^\s*0?[1-4]\s*\//.test(el.textContent || "")
      );
      if (tag && data.tag) tag.textContent = data.tag;
      if (h && data.title) h.textContent = data.title;
      if (p && data.desc) p.textContent = data.desc;
    });
  }

  // قفل الإعدادات: منع فتحها إلا بعد إدخال كلمة السر الصحيحة
  function setupSecurityLock() {
    document.addEventListener("click", async function (e) {
      const trigger = e.target.closest("button, a");
      if (!trigger) return;

      const label = (trigger.getAttribute("aria-label") || trigger.getAttribute("title") || trigger.textContent || "").trim();
      const isSettingsBtn =
        /إعدادات|لوحة التحكم|إدارة المتجر|admin/i.test(label) ||
        (trigger.querySelector("svg") && trigger.closest("header, nav, footer") && !trigger.getAttribute("href"));

      if (!isSettingsBtn) return;

      if (!isUnlocked) {
        e.preventDefault();
        e.stopImmediatePropagation();

        const entered = prompt("أدخل كلمة سر الإعدادات (الافتراضية: 2026):");
        if (!entered) return;

        const hashed = await sha256Hex(entered.trim());
        if (hashed !== state.pinSha256) {
          alert("كلمة السر غير صحيحة!");
          return;
        }

        isUnlocked = true;
        // إعادة النقر بعد فتح القفل لفتح نافذة الإعدادات الأصلية
        trigger.click();
        setTimeout(injectCleanCardsEditor, 150);
      } else {
        setTimeout(injectCleanCardsEditor, 150);
      }
    }, true);
  }

  // إضافة محرر البطاقات فقط داخل نافذة الإعدادات الأصلية دون كسر زر الإغلاق
  function injectCleanCardsEditor() {
    const adminModal = document.querySelector("#adminPanelModal, #adminModal, [id*='admin'][class*='fixed']");
    if (!adminModal) return;

    // التأكد أن زر الإغلاق (× أو إغلاق) يعمل دائماً
    adminModal.querySelectorAll("button").forEach(b => {
      if ((b.textContent || "").trim() === "×" || /إغلاق|خروج|close/i.test(b.textContent || "")) {
        b.onclick = function () {
          adminModal.classList.add("hidden");
          adminModal.style.display = "none";
        };
      }
    });

    if (document.getElementById("l2m-cards-only-editor")) return;

    const scrollArea = adminModal.querySelector(".overflow-y-auto, #panel-general, .space-y-4") || adminModal;
    const wrapper = document.createElement("div");
    wrapper.id = "l2m-cards-only-editor";
    wrapper.style.cssText = "margin-top:16px;padding:14px;border-radius:12px;background:#12141c;border:1px solid rgba(255,255,255,0.15);color:#fff;direction:rtl;text-align:right;";

    wrapper.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <strong style="font-size:14px;">تعديل البطاقات الأربع</strong>
        <button type="button" id="l2mCloseAllBtn" style="padding:5px 12px;border-radius:8px;background:#ef4444;color:#fff;border:none;font-weight:700;cursor:pointer;">خروج من الإعدادات ✕</button>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;">
        ${state.cards.map((c, i) => `
          <div style="padding:10px;border-radius:8px;background:#090a0f;border:1px solid rgba(255,255,255,0.1);display:flex;flex-direction:column;gap:6px;">
            <span style="font-size:11px;color:#9ca3af;">البطاقة #${i + 1}</span>
            <input id="l2m_tag_${i}" type="text" value="${c.tag.replace(/"/g, "&quot;")}" style="padding:6px 8px;border-radius:6px;background:#181b26;color:#fff;border:1px solid rgba(255,255,255,0.12);font-size:12px;" />
            <input id="l2m_title_${i}" type="text" value="${c.title.replace(/"/g, "&quot;")}" style="padding:6px 8px;border-radius:6px;background:#181b26;color:#fff;border:1px solid rgba(255,255,255,0.12);font-size:12px;font-weight:700;" />
            <textarea id="l2m_desc_${i}" rows="2" style="padding:6px 8px;border-radius:6px;background:#181b26;color:#fff;border:1px solid rgba(255,255,255,0.12);font-size:12px;">${c.desc}</textarea>
          </div>
        `).join("")}
      </div>
      <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
        <button type="button" id="l2mSaveCardsBtn" style="padding:8px 16px;border-radius:8px;background:#10b981;color:#000;font-weight:800;border:none;cursor:pointer;">حفظ البطاقات</button>
        <input id="l2mPinChangeInp" type="password" placeholder="كلمة سر جديدة (اختياري)" style="padding:7px 10px;border-radius:8px;background:#181b26;color:#fff;border:1px solid rgba(255,255,255,0.15);font-size:12px;" />
        <button type="button" id="l2mPinChangeBtn" style="padding:8px 12px;border-radius:8px;background:#3f3f46;color:#fff;font-weight:700;border:none;cursor:pointer;font-size:12px;">تحديث كلمة السر</button>
      </div>
    `;

    scrollArea.appendChild(wrapper);

    wrapper.querySelector("#l2mCloseAllBtn").addEventListener("click", () => {
      adminModal.classList.add("hidden");
      adminModal.style.display = "none";
      isUnlocked = false;
    });

    wrapper.querySelector("#l2mSaveCardsBtn").addEventListener("click", () => {
      state.cards = [0, 1, 2, 3].map(i => ({
        tag: wrapper.querySelector(`#l2m_tag_${i}`).value.trim(),
        title: wrapper.querySelector(`#l2m_title_${i}`).value.trim(),
        desc: wrapper.querySelector(`#l2m_desc_${i}`).value.trim()
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      applyCardsToMainPage();
      alert("تم حفظ وتطبيق تعديلات البطاقات!");
    });

    wrapper.querySelector("#l2mPinChangeBtn").addEventListener("click", async () => {
      const newPass = wrapper.querySelector("#l2mPinChangeInp").value.trim();
      if (!newPass) return alert("اكتب كلمة السر الجديدة أولاً.");
      state.pinSha256 = await sha256Hex(newPass);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      wrapper.querySelector("#l2mPinChangeInp").value = "";
      alert("تم تحديث كلمة السر بنجاح!");
    });
  }

  setupSecurityLock();
  window.addEventListener("DOMContentLoaded", applyCardsToMainPage);
})();