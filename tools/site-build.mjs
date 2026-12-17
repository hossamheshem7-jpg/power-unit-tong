import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';

// Site root is one level up from tools/.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = path.join(ROOT, 'content');
const MODULES_DIR = path.join(ROOT, 'modules');
const JS_DIR = path.join(ROOT, 'assets', 'js');

const modules = JSON.parse(fs.readFileSync(path.join(CONTENT, 'modules.json'), 'utf8'));
const byId = new Map(modules.map((m) => [m.id, m]));

const BRAND = 'البور يونت والتونج';
const BRAND_SUB = 'Power Unit & Tong — من الزيت إلى الوصلة';
const PDF_REL = 'assets/files/power-unit-tong-course.pdf';

function pdfInfo() {
  const abs = path.join(ROOT, PDF_REL);
  if (!fs.existsSync(abs)) return { exists: false, size: 0, label: 'PDF' };
  const size = fs.statSync(abs).size;
  const mb = size / (1024 * 1024);
  return { exists: true, size, label: `PDF · ${mb.toFixed(mb >= 10 ? 0 : 1)} MB` };
}

const stageOrder = ['concept', 'operation', 'maintenance', 'faults'];
const stageInfo = {
  concept: {
    label: 'المفاهيم',
    num: '01',
    icon: '📘',
    desc: 'افهم وحدة القدرة والهيدروليك والتونج والوصلة قبل أن تلمس أي صمام أو خرطوم.'
  },
  operation: {
    label: 'التشغيل',
    num: '02',
    icon: '▶️',
    desc: 'إعداد وتشغيل من وحدة القدرة إلى الوصلة: ضغط صحيح، صفر صحيح، وربطة موثقة.'
  },
  maintenance: {
    label: 'الصيانة',
    num: '03',
    icon: '🧰',
    desc: 'فحص يومي قصير لوحدة القدرة والتونج والجام يمنع أعطالًا طويلة.'
  },
  faults: {
    label: 'الأعطال والإصلاح',
    num: '04',
    icon: '🛠️',
    desc: 'تشخيص منظم من المضخة إلى التونج إلى الجام، مع سلامة صارمة وجودة بيانات.'
  }
};

const domainInfo = {
  fundamentals: { label: 'أساسيات', short: 'أ', cls: 'dom-f' },
  equipment: { label: 'معدات', short: 'م', cls: 'dom-e' },
  operations: { label: 'عمليات', short: 'ع', cls: 'dom-o' }
};

const totalMinutes = modules.reduce((s, m) => s + m.minutes, 0);
const totalModules = modules.length;
const partCount = (part) => modules.filter((m) => m.part === part).length;

const quizById = new Map();
for (const m of modules) {
  quizById.set(m.id, JSON.parse(fs.readFileSync(path.join(CONTENT, 'quiz', `${m.id}.json`), 'utf8')));
}
const totalQuestions = [...quizById.values()].reduce((s, q) => s + q.length, 0);

const esc = (s) =>
  String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const jsonForScript = (obj) =>
  JSON.stringify(obj).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

const UNITS =
  'ft-lb|ft·lb|ft/lb|N·m|Nm|kg-m|ppm|psi|kPa|MPa|bar|lb/ft|lb|in|ft|rpm|min|s|mm|°C|%|SG';
const UNIT_RE = new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*(${UNITS})(?![\\p{L}\\p{N}])`, 'gu');

function wrapUnits(text) {
  return text.replace(UNIT_RE, '<bdi dir="ltr">$1 $2</bdi>');
}

function rich(s) {
  return wrapUnits(esc(s));
}

// Wrap number + Latin unit pairs so Arabic RTL layout does not reorder them.
// Fenced and inline code are left untouched.
function fixUnits(md) {
  return md
    .split(/(```[\s\S]*?```|`[^`\n]*`)/g)
    .map((part, i) => (i % 2 ? part : wrapUnits(part)))
    .join('');
}

const fmtMinutes = (m) => {
  if (m < 60) return `${m} دقيقة`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  const hours = h === 1 ? 'ساعة' : h === 2 ? 'ساعتان' : `${h} ساعات`;
  return r ? `${hours} و${r} دقيقة` : hours;
};

function head({ title, description, prefix }) {
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#0b4f6c">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet">
<script>
(function () {
  try {
    var key = 'jtc-theme-v1';
    var theme = localStorage.getItem(key);
    if (theme !== 'dark' && theme !== 'light') {
      theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    if (theme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
  } catch (e) {}
})();
</script>
<link rel="stylesheet" href="${prefix}assets/css/style.css">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='20' fill='%230b4f6c'/><text x='50' y='70' font-size='50' text-anchor='middle' fill='%23ffd75e' font-family='Arial' font-weight='bold'>JT</text></svg>">
</head>`;
}

function header(prefix, page) {
  const link = (target, key, label) =>
    `<a href="${prefix}${target}" data-nav="${key}"${page === key ? ' class="active"' : ''}>${label}</a>`;
  return `<header class="site-header">
  <div class="container header-inner">
    <a class="brand" href="${prefix}index.html" aria-label="الصفحة الرئيسية">
      <span class="brand-mark" aria-hidden="true">JT</span>
      <span><span class="b-title">البور يونت والتونج</span><small>${BRAND_SUB}</small></span>
    </a>
    <nav class="nav-links" id="nav" aria-label="التنقل الرئيسي">
      ${link('index.html', 'home', 'الرئيسية')}
      ${link('roadmap.html', 'roadmap', 'خريطة المسار')}
      ${link('power-unit.html', 'power-unit', 'دليل البور يونت')}
      ${link('reference.html', 'reference', 'المرجع')}
      ${link('exam.html', 'exam', 'الاختبار النهائي')}
      ${link('resources.html', 'resources', 'المصادر')}
    </nav>
    <div class="header-progress" title="تقدمك في المسار">
      <div class="progress-top"><span>تقدمك</span><span data-progress-text>0%</span></div>
      <div class="progress-track"><div class="progress-fill" data-progress-fill></div></div>
    </div>
    <button class="theme-btn" id="theme-toggle" type="button" aria-label="التبديل إلى الوضع الداكن" title="الوضع الداكن" aria-pressed="false">🌙</button>
    <button class="menu-btn" type="button" aria-label="فتح القائمة" aria-expanded="false">☰</button>
  </div>
</header>`;
}

function footer(prefix) {
  return `<footer class="site-footer">
  <div class="container footer-grid">
    <div>© <span id="year">2026</span> ${BRAND} — مادة تدريبية لفنيي وحدة القدرة والتونج.</div>
    <div>
      <a href="${prefix}roadmap.html">خريطة المسار</a> ·
      <a href="${prefix}power-unit.html">دليل البور يونت</a> ·
      <a href="${prefix}reference.html">المرجع</a> ·
      <a href="${prefix}exam.html">الاختبار النهائي</a> ·
      <a href="${prefix}resources.html">المصادر</a>${pdfInfo().exists ? ` ·
      <a href="${prefix}${PDF_REL}" download>تحميل الكورس PDF</a>` : ''}
    </div>
  </div>
</footer>`;
}

function layout({ title, description, page, prefix = '', moduleId = '', content, extraScript = '' }) {
  return `${head({ title, description, prefix })}
<body data-page="${page}" data-total="${totalModules}"${moduleId ? ` data-module="${moduleId}"` : ''}>
<a class="skip-link" href="#main">تجاوز إلى المحتوى</a>
${header(prefix, page)}
<main id="main">
${content}
</main>
${footer(prefix)}
${extraScript}
<script src="${prefix}assets/js/app.js"></script>
</body>
</html>`;
}

/* ---------------- module card ---------------- */
function moduleCard(m) {
  const dom = domainInfo[m.part];
  const st = stageInfo[m.stage];
  return `<article class="module-card" data-course-card="${m.id}">
    <span class="done-badge">✓ مكتملة</span>
    <div class="icon" aria-hidden="true">${m.icon}</div>
    <div class="meta"><span class="badge ${dom.cls}">${dom.short}</span><span class="badge stage-${m.stage}">${st.label}</span><span>${m.minutes} دقيقة</span><span>· 5 أسئلة</span></div>
    <h3><a href="modules/${m.id}.html">${esc(m.title)}</a></h3>
    <p>${esc(m.subtitle)}</p>
    <a class="btn btn-outline" href="modules/${m.id}.html" style="align-self:flex-start;padding:8px 16px;font-size:14px">افتح الوحدة</a>
  </article>`;
}

function stageHead(stage) {
  const s = stageInfo[stage];
  return `<div class="part-head">
      <div class="num">${s.num}</div>
      <div><h2>${s.icon} ${s.label}</h2><p>${esc(s.desc)}</p></div>
    </div>`;
}

/* ---------------- home ---------------- */
function buildHome() {
  const stageSections = stageOrder
    .map((stage) => {
      const list = modules.filter((m) => m.stage === stage);
      return `<div class="stage-block">
    ${stageHead(stage)}
    <div class="grid grid-3">${list.map(moduleCard).join('')}</div>
  </div>`;
    })
    .join('');

  const content = `
<section class="hero">
  <div class="container">
    <div class="hero-grid">
      <div>
        <span class="kicker">مسار تدريبي متكامل · ${totalModules} وحدات</span>
        <h1>من <em>الزيت</em> إلى <em>الوصلة</em></h1>
        <p class="lead">مسار متخصص في وحدة القدرة الهيدروليكية (Power Unit) وعلاقتها بالتونج: كيف يصنع الزيت المضغوط العزم والسرعة، كيف تُضبط الوحدة والتونج، وكيف يقيس الجام الربطة ويوثّقها.</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="modules/j1.html">ابدأ الوحدة الأولى</a>
          <a class="btn btn-ghost" href="power-unit.html">دليل البور يونت</a>
          ${pdfInfo().exists ? `<a class="btn btn-ghost" href="${PDF_REL}" download>⬇ تحميل الكورس PDF</a>` : ''}
        </div>
        <div class="stats" style="margin-top:34px">
          <div class="stat"><b>${totalModules}</b><span>وحدة تدريبية</span></div>
          <div class="stat"><b>${totalQuestions}</b><span>سؤال اختبار</span></div>
          <div class="stat"><b>${Math.floor(totalMinutes / 60)}</b><span>ساعة و${totalMinutes % 60} دقيقة</span></div>
          <div class="stat"><b>70%</b><span>حد النجاح النهائي</span></div>
        </div>
      </div>
      <aside class="hero-panel">
        <h3>ماذا ينتظرك؟</h3>
        <ul>
          <li><span>💧</span><div><b>${partCount('fundamentals')} وحدات أساسيات</b><br>الضغط والتصرف، الوصلة والعزم، الجام ومسار الإشارة.</div></li>
          <li><span>⚙️</span><div><b>${partCount('equipment')} وحدات معدات</b><br>تشريح وحدة القدرة، والتونج وعلاقته بالضغط والتصرف.</div></li>
          <li><span>🛢️</span><div><b>${partCount('operations')} وحدات تشغيل وصيانة وأعطال</b><br>الإعداد، الربط والإنزال، الفحص، التشخيص، والسلامة.</div></li>
          <li><span>✅</span><div><b>اختبار قصير لكل وحدة</b><br>5 أسئلة مع شرح الإجابة، والنجاح 80%.</div></li>
        </ul>
        <div style="margin-top:16px;padding-top:14px;border-top:1px solid rgba(255,255,255,.16)">
          <div class="progress-top" style="color:#d7e6ee"><span>تقدمك الحالي</span><span data-progress-text>0%</span></div>
          <div class="progress-track" style="background:rgba(255,255,255,.16)"><div class="progress-fill" data-progress-fill></div></div>
          <p style="margin:8px 0 0;font-size:13px;color:#cfe2ea"><span data-progress-count>0 من ${totalModules}</span> وحدة مكتملة</p>
        </div>
      </aside>
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">المسار</span>
      <h2>أربع مراحل من الفهم إلى الإصلاح</h2>
      <p>كل مرحلة تبني على التي قبلها: مفاهيم وحدة القدرة والهيدروليك والتونج والوصلة، ثم إعداد وتشغيل آمن، ثم صيانة وقائية، ثم تشخيص وإصلاح مع سلامة وجودة بيانات.</p>
    </div>
    ${stageSections}

    <div class="summary-box trs-highlight">
      <div>
        <span class="badge dom-e">POWER UNIT &amp; TONG</span>
        <h3 style="margin-top:10px">المحور: وحدة القدرة التي تشغّل التونج</h3>
        <p>تسع وحدات تمشي معك من الزيت إلى الوصلة: كيف تنتج وحدة القدرة الضغط والتصرف، كيف يحوّلهما التونج إلى عزم وسرعة، كيف تُضبط النافذة وتُعاير، ثم التشغيل والصيانة والأعطال والسلامة. والجام هو أداة القياس والتوثيق التي تثبت أن الربطة صحيحة.</p>
      </div>
      <div class="trs-actions">
        <a class="btn btn-teal" href="power-unit.html">افتح دليل البور يونت</a>
        <a class="btn btn-outline" href="reference.html">المرجع الرقمي</a>
        <a class="btn btn-outline" href="modules/j1.html">ابدأ J1</a>
      </div>
    </div>
  </div>
</section>

<section class="section alt">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">طريقة العمل</span>
      <h2>كيف تستفيد من المسار؟</h2>
    </div>
    <div class="grid grid-3">
      <article class="module-card"><div class="icon">1️⃣</div><h3>افهم الوصلة</h3><p>كل وحدة تبدأ بأهداف واضحة، ثم شرح مبسّط وجداول مرجعية وأخطاء شائعة.</p></article>
      <article class="module-card"><div class="icon">2️⃣</div><h3>اضبط ثم شغّل</h3><p>قسم «التشغيل خطوة بخطوة» يحوّل النظرية إلى إجراء تقدر تنفذه في الوردية.</p></article>
      <article class="module-card"><div class="icon">3️⃣</div><h3>صِن ثم شخّص</h3><p>جدول صيانة وأعطال شائعة في كل وحدة، مع إجراء إصلاح واختبار قبول.</p></article>
    </div>
    <div class="summary-box" style="margin-top:26px">
      <h3 style="margin-top:0">جاهز للاختبار النهائي؟</h3>
      <p>بعد إكمال الوحدات، جرّب الاختبار النهائي: 20 سؤالًا عشوائيًا من بنك من ${totalQuestions} سؤالًا، مدة 25 دقيقة، والنجاح 70%.</p>
      <a class="btn btn-teal" href="exam.html">الاختبار النهائي</a>
      <a class="btn btn-outline" href="resources.html" style="margin-inline-start:8px">كيف تستخدم المصادر؟</a>
    </div>
  </div>
</section>`;

  return layout({
    title: `${BRAND} — وحدة القدرة والتونج للفنيين`,
    description:
      'مسار تدريبي عربي مبسّط في وحدة القدرة (Power Unit) والتونج: الهيدروليك، المعدات، الإعداد، التشغيل، الصيانة، الأعطال، والسلامة.',
    page: 'home',
    content
  });
}

/* ---------------- roadmap ---------------- */
function buildRoadmap() {
  const stageBlocks = stageOrder
    .map((stage) => {
      const list = modules.filter((m) => m.stage === stage);
      const timeline = list
        .map(
          (m) => `<div class="tl-item">
      <h3><a href="modules/${m.id}.html">${m.code} — ${esc(m.title)}</a></h3>
      <p>${esc(m.subtitle)} · ${fmtMinutes(m.minutes)} · 5 أسئلة</p>
    </div>`
        )
        .join('');
      return `${stageHead(stage)}
    <div class="timeline">${timeline}</div>`;
    })
    .join('');

  const content = `
<section class="section">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">خريطة المسار</span>
      <h2>خطتك من المفهوم إلى الإصلاح</h2>
      <p>رتّبنا الوحدات في أربع مراحل: المفاهيم أولًا، ثم التشغيل، ثم الصيانة، ثم الأعطال والإصلاح. المسار يبدأ من وحدة القدرة والهيدروليك، ويعبر التونج والوصلة، وينتهي بالسلامة وجودة البيانات.</p>
    </div>

    <div class="summary-box" style="display:flex;gap:18px;align-items:center;flex-wrap:wrap">
      <div style="flex:1;min-width:220px">
        <b>تقدمك: <span data-progress-count>0 من ${totalModules}</span> وحدة</b>
        <div class="progress-track" style="margin-top:8px"><div class="progress-fill" data-progress-fill></div></div>
      </div>
      <div><span class="badge amber">النجاح في الاختبار النهائي 70%</span></div>
      <a class="btn btn-teal" href="exam.html">اذهب للاختبار</a>
    </div>

    ${stageBlocks}

    <div class="part-head" style="margin-top:42px">
      <div class="num">📅</div>
      <div><h2>جدول تدريبي مقترح</h2><p>ست جلسات قصيرة، كل جلسة تنتهي باختبار وحداتها.</p></div>
    </div>
    <div class="summary-box">
      <table>
        <thead><tr><th>الجلسة</th><th>الوحدات</th><th>التركيز</th></tr></thead>
        <tbody>
          <tr><td>1</td><td>J1 · J2</td><td>مدخل البور يونت والتونج، وأساسيات الهيدروليك</td></tr>
          <tr><td>2</td><td>J3 · J4</td><td>تشريح وحدة القدرة، والتونج وعلاقته بها</td></tr>
          <tr><td>3</td><td>J5</td><td>الوصلة والعزم واللفات والجام</td></tr>
          <tr><td>4</td><td>J6</td><td>الإعداد والتشغيل من وحدة القدرة إلى الوصلة</td></tr>
          <tr><td>5</td><td>J7 · J8</td><td>الصيانة والفحص اليومي، والأعطال والإصلاح</td></tr>
          <tr><td>6</td><td>J9 + الاختبار</td><td>السلامة والجودة والتحكم في البئر، ثم الاختبار النهائي</td></tr>
        </tbody>
      </table>
    </div>

    <div class="callout info" style="margin-top:26px">
      <b>نصيحة للترتيب</b>
      <p>لا تنتقل إلى J4 قبل فهم J2، لأن علاقة الضغط بالعزم والتصرف بالسرعة هي مفتاح فهم التونج. وإذا كنت تعمل في TRS بالفعل، ابدأ بـ J1 ثم J3 لمراجعة وحدة القدرة، وارجع إلى J2 عند الحاجة.</p>
    </div>
  </div>
</section>`;

  return layout({
    title: `خريطة المسار — ${BRAND}`,
    description: 'ترتيب وحدات وحدة القدرة والتونج في أربع مراحل: المفاهيم، التشغيل، الصيانة، الأعطال والإصلاح.',
    page: 'roadmap',
    content
  });
}

/* ---------------- Power Unit overview ---------------- */
function buildPowerUnit() {
  const content = `
<section class="module-hero">
  <div class="container">
    <div class="crumbs"><a href="index.html">الرئيسية</a> · <a href="roadmap.html">خريطة المسار</a> · دليل البور يونت</div>
    <h1>دليل البور يونت والتونج</h1>
    <p class="sub">من الزيت المضغوط إلى الوصلة: كيف تنتج وحدة القدرة الضغط والتصرف، وكيف يحوّلهما التونج إلى عزم وسرعة، وكيف يقيس الجام النتيجة.</p>
    <div class="meta">
      <span>Hydraulic Power Unit</span>
      <span>${totalModules} وحدات</span>
      <span>TRS</span>
      <span>عمل ميداني</span>
    </div>
  </div>
</section>

<div class="container" style="padding:36px 0 60px">
  <div class="grid grid-2" style="align-items:stretch">
    <div class="article" style="margin:0">
      <h2 style="margin-top:0">ما هي وحدة القدرة؟</h2>
      <p><b>وحدة القدرة (Power Unit / HPU)</b> هي مصدر الطاقة الهيدروليكية في منظومة التونج. محرك (ديزل أو كهربائي) يدير مضخة، والمضخة تدفع الزيت من الخزان عبر صمامات وخراطيم إلى المحرك الهيدروليكي في التونج.</p>
      <p>وحدة القدرة تحدد <b>الضغط</b> (ومن ثم العزم) و<b>التصرف</b> (ومن ثم السرعة). إذا كانت الوحدة ضعيفة، لن ينقذ التونج الموقف؛ وإذا كان التونج غير مطابق، لن تعوض الوحدة. العلاقة بينهما هي قلب هذا المسار.</p>
      <div class="callout info">
        <b>ثلاثة عناصر</b>
        <p>وحدة القدرة = المصدر. التونج = التطبيق. الجام = القياس والتوثيق. افهم الثلاثة معًا، ولا تحكم على واحد بمعزل عن الآخر.</p>
      </div>
    </div>
    <div class="article" style="margin:0">
      <h2 style="margin-top:0">سلسلة القدرة في ست خطوات</h2>
      <ol class="trs-flow">
        <li><b>المحرك</b><span>ديزل أو كهرباء يدير المضخة.</span></li>
        <li><b>المضخة</b><span>تحوّل الحركة إلى تصرف وضغط.</span></li>
        <li><b>الصمامات</b><span>تحمي وتحدد الاتجاه والسرعة.</span></li>
        <li><b>الخراطيم</b><span>تنقل الزيت إلى التونج.</span></li>
        <li><b>المحرك الهيدروليكي</b><span>يدير الفكوك ويعطي العزم.</span></li>
        <li><b>الجام</b><span>يقيس العزم واللفات ويسجل.</span></li>
      </ol>
    </div>
  </div>

  <div class="jt-steps" aria-label="سلسلة القدرة">
    <div class="jt-step"><em>01</em><b>Prime Mover</b><span>محرك الوحدة</span></div>
    <div class="jt-step"><em>02</em><b>Pump</b><span>ضغط وتصرف</span></div>
    <div class="jt-step"><em>03</em><b>Valves</b><span>حماية وتحكم</span></div>
    <div class="jt-step"><em>04</em><b>Hoses</b><span>نقل الزيت</span></div>
    <div class="jt-step"><em>05</em><b>Tong</b><span>عزم وسرعة</span></div>
  </div>

  <div class="grid grid-2" style="margin-top:14px">
    <div class="summary-box" style="margin:0">
      <h3 style="margin-top:0">الضغط مقابل التصرف</h3>
      <table>
        <thead><tr><th>الكمية</th><th>تؤثر على</th><th>زيادتها تعني</th></tr></thead>
        <tbody>
          <tr><td>الضغط (Pressure)</td><td>العزم (Torque)</td><td>شد أكبر، حرارة أعلى</td></tr>
          <tr><td>التصرف (Flow)</td><td>السرعة (RPM)</td><td>دوران أسرع</td></tr>
          <tr><td>القدرة (Power)</td><td>الإنجاز الكلي</td><td>حاجة أكبر للتبريد</td></tr>
        </tbody>
      </table>
      <p class="muted" style="margin-bottom:0;font-size:13.5px">لا تزد الضغط لتعويض البطء؛ البطء مشكلة تصرف.</p>
    </div>
    <div class="summary-box" style="margin:0">
      <h3 style="margin-top:0">ماذا يقيس الجام؟</h3>
      <ul class="trs-safety">
        <li>العزم عبر حساس على منفذ العزم.</li>
        <li>عدد اللفات عبر Encoder.</li>
        <li>الزمن واتجاه الدوران.</li>
        <li>منحنى العزم مقابل اللفات.</li>
        <li>سجل قابل للمراجعة لكل وصلة.</li>
      </ul>
      <p class="muted" style="margin-bottom:0;font-size:13.5px">الجام يقيس الواقع؛ لا يصلح ضعف وحدة القدرة أو تلف الخيط.</p>
    </div>
  </div>

  <div class="part-head" style="margin-top:40px">
    <div class="num">⚙️</div>
    <div><h2>مسار البور يونت والتونج الكامل — تسع وحدات</h2><p>من مدخل المهنة إلى السلامة وجودة البيانات، بترتيب يبني كل وحدة على التي قبلها.</p></div>
  </div>
  <div class="grid grid-3">${modules.map(moduleCard).join('')}</div>

  <div class="grid grid-2" style="margin-top:34px">
    <div class="summary-box" style="margin:0">
      <h3 style="margin-top:0">أدوار الطاقم</h3>
      <table>
        <thead><tr><th>الدور</th><th>المسؤولية</th></tr></thead>
        <tbody>
          <tr><td>مشرف TRS</td><td>الخطة، اعتماد العزم، والقرار النهائي</td></tr>
          <tr><td>مشغل وحدة القدرة</td><td>تشغيل المضخة وضبط الضغط والتصرف ومراقبة الحرارة</td></tr>
          <tr><td>مشغل التونج</td><td>تشغيل التونج وتطبيق العزم</td></tr>
          <tr><td>مشغل الجام</td><td>الإعداد، المراقبة، التسجيل، والتحقق</td></tr>
          <tr><td>المثبّت (Stabber)</td><td>إدخال الأنبوب وتوجيهه بأمان</td></tr>
          <tr><td>عامل الأرضية</td><td>تجهيز الأنابيب والمعدات</td></tr>
          <tr><td>مشغل الرافعة</td><td>الرفع والإنزال وفق الإشارات</td></tr>
        </tbody>
      </table>
    </div>
    <div class="summary-box" style="margin:0">
      <h3 style="margin-top:0">قواعد سلامة ثابتة</h3>
      <ul class="trs-safety">
        <li>لا تقف تحت حمل معلق.</li>
        <li>لا تضع يدك بين الأنبوب والفكوك.</li>
        <li>لا تبحث عن تسريب هيدروليكي بيدك.</li>
        <li>أوقف واعزل الضغط قبل لمس الخراطيم أو الحساسات.</li>
        <li>حرّر ضغط المركم قبل أي صيانة.</li>
        <li>اربط دائمًا بالعزم المعتمد، لا بالتقدير.</li>
        <li>أوقف العمل عند أي خيط متقاطع أو قراءة غير منطقية.</li>
      </ul>
      <p class="muted" style="margin-bottom:0;font-size:13.5px">راجع خطة التحكم في البئر وH2S الخاصة بموقعك؛ فهي تختلف حسب البئر.</p>
    </div>
  </div>

  <div class="callout tip" style="margin-top:30px">
    <b>المرجع الرقمي</b>
    <p>جمعنا في صفحة المرجع: شرح الضغط والتصرف، إعدادات وحدة القدرة النموذجية، جداول عزم تدريبية، جدول أعطال سريعًا، ومصطلحات. الأرقام للتدريب والمراجعة، ويجب التحقق منها مقابل جدول المصنع الحالي وإجراء الشركة قبل أي استخدام تشغيلي.</p>
    <a class="btn btn-teal" href="reference.html">افتح المرجع</a>
    <a class="btn btn-outline" href="modules/j3.html" style="margin-inline-start:8px">ابدأ من وحدة القدرة</a>
    <a class="btn btn-outline" href="resources.html" style="margin-inline-start:8px">كيف تستخدم المصادر؟</a>
  </div>
</div>`;

  return layout({
    title: `دليل البور يونت والتونج | ${BRAND}`,
    description:
      'دليل وحدة القدرة والتونج: الضغط والتصرف، سلسلة القدرة، أدوار الطاقم، الوحدات التسع، وقواعد السلامة.',
    page: 'power-unit',
    content
  });
}

/* ---------------- module pages ---------------- */
function sidebar(currentId) {
  return `<aside class="sidebar" aria-label="وحدات المسار">
    ${stageOrder
      .map((stage) => {
        const list = modules.filter((m) => m.stage === stage);
        return `<h4>${stageInfo[stage].label}</h4>` +
          list
            .map(
              (m) =>
                `<a href="${m.id}.html" data-side-id="${m.id}"${m.id === currentId ? ' aria-current="page"' : ''}><span class="dot"></span><span>${m.code} — ${esc(m.title)}</span></a>`
            )
            .join('');
      })
      .join('')}
  </aside>`;
}

function practiceBlock(m) {
  const hasOp = Array.isArray(m.operation) && m.operation.length;
  const hasMt = Array.isArray(m.maintenance) && m.maintenance.length;
  const hasFl = Array.isArray(m.faults) && m.faults.length;
  if (!hasOp && !hasMt && !hasFl) return '';

  const op = hasOp
    ? `<section class="pcard pcard-op">
        <h3>▶️ التشغيل خطوة بخطوة</h3>
        <ol>${m.operation.map((x) => `<li>${rich(x)}</li>`).join('')}</ol>
      </section>`
    : '';

  const mt = hasMt
    ? `<section class="pcard pcard-mt">
        <h3>🧰 الصيانة الدورية</h3>
        <table>
          <thead><tr><th>البند</th><th>التكرار</th><th>القبول</th></tr></thead>
          <tbody>${m.maintenance
            .map((x) => `<tr><td>${rich(x.task)}</td><td>${rich(x.when)}</td><td>${rich(x.ok)}</td></tr>`)
            .join('')}</tbody>
        </table>
      </section>`
    : '';

  const fl = hasFl
    ? `<section class="pcard pcard-fl">
        <h3>🛠️ أعطال شائعة</h3>
        <table>
          <thead><tr><th>العَرَض</th><th>السبب المحتمل</th><th>الإجراء</th></tr></thead>
          <tbody>${m.faults
            .map((x) => `<tr><td>${rich(x.symptom)}</td><td>${rich(x.cause)}</td><td>${rich(x.action)}</td></tr>`)
            .join('')}</tbody>
        </table>
      </section>`
    : '';

  return `<div class="practice">
    <div class="practice-head">
      <span class="eyebrow">تطبيق ميداني</span>
      <h2>التشغيل والصيانة والأعطال</h2>
      <p>حوّل مفهوم الوحدة إلى إجراء: ماذا تفعل عند التشغيل، ماذا تفحص دوريًا، وماذا تفعل عند ظهور العَرَض.</p>
    </div>
    <div class="practice-grid">${op}${mt}${fl}</div>
  </div>`;
}

function buildModule(m) {
  const md = fs.readFileSync(path.join(CONTENT, `${m.id}.md`), 'utf8');
  const body = marked
    .parse(fixUnits(md), { gfm: true, breaks: false })
    .replace(/<table>/g, '<div class="table-scroll"><table>')
    .replace(/<\/table>/g, '</table></div>');
  const quiz = quizById.get(m.id);

  const idx = modules.findIndex((x) => x.id === m.id);
  const prev = modules[idx - 1];
  const next = modules[idx + 1];

  const objectives = `<div class="obj-box">
    <h3>أهداف الوحدة</h3>
    <ul>${m.objectives.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>
  </div>`;

  const nav = `<div class="mod-nav">
    ${prev ? `<a href="${prev.id}.html"><small>السابق · ${prev.code}</small>${esc(prev.title)}</a>` : '<span>بداية المسار</span>'}
    ${next ? `<a class="next" href="${next.id}.html"><small>التالي · ${next.code}</small>${esc(next.title)}</a>` : '<a class="next" href="../exam.html"><small>النهاية</small>الاختبار النهائي</a>'}
  </div>`;

  const dom = domainInfo[m.part];
  const st = stageInfo[m.stage];

  const content = `
<section class="module-hero">
  <div class="container">
    <div class="crumbs"><a href="../index.html">الرئيسية</a> · <a href="../roadmap.html">خريطة المسار</a> · ${m.code}</div>
    <h1>${esc(m.title)}</h1>
    <p class="sub">${esc(m.subtitle)}</p>
    <div class="meta">
      <span class="badge ${dom.cls}">${dom.label}</span>
      <span class="badge stage-${m.stage}">${st.label}</span>
      <span>${m.code}</span>
      <span>${fmtMinutes(m.minutes)}</span>
      <span>5 أسئلة · النجاح <bdi>80%</bdi></span>
      <button class="btn btn-ghost" type="button" onclick="window.print()" style="padding:5px 12px;font-size:12.5px">طباعة الوحدة</button>
      ${pdfInfo().exists ? `<a class="btn btn-ghost" href="../${PDF_REL}" download style="padding:5px 12px;font-size:12.5px">تحميل PDF</a>` : ''}
    </div>
  </div>
</section>

<div class="container module-wrap">
  ${sidebar(m.id)}
  <div class="content">
    <div class="article">
      ${objectives}
      ${body}
    </div>

    ${practiceBlock(m)}

    <div class="quiz" id="quiz-app" aria-live="polite"></div>
    <script type="application/json" id="quiz-data">${jsonForScript(quiz)}</script>

    <div class="complete-bar">
      <button class="btn btn-teal" id="mark-complete" data-id="${m.id}" type="button">علّم الوحدة كمكتملة</button>
      <p id="complete-msg">اقرأ الوحدة وجرّب التشغيل والصيانة، ثم اجتز الاختبار وسجّل إكمالها.</p>
    </div>

    ${nav}
  </div>
</div>`;

  return layout({
    title: `${m.code} — ${m.title} | ${BRAND}`,
    description: m.subtitle,
    page: 'module',
    moduleId: m.id,
    prefix: '../',
    content
  });
}

/* ---------------- reference ---------------- */
function refTable(headers, rows, note = '') {
  return `<div class="table-scroll"><table class="ref-table">
    <thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
    <tbody>${rows
      .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`)
      .join('')}</tbody>
  </table></div>${note ? `<p class="table-note">${note}</p>` : ''}`;
}

function buildReference() {
  const windows = refTable(
    ['المفهوم', 'المعنى', 'القرار'],
    [
      ['Minimum Torque', 'أقل عزم مقبول للوصلة', 'أقل من ذلك = رفض وإعادة تقييم'],
      ['Optimum Torque', 'العزم المستهدف من الجدول المعتمد', 'هو نقطة التوقف الطبيعية'],
      ['Maximum Torque', 'أعلى عزم مسموح دون خطر', 'تجاوزه = توقف وفحص الوصلة'],
      ['Turns Window', 'عدد اللفات المتوقع بين بداية الربط والكتف', 'خارج النافذة = رفض حتى الفحص'],
      ['Shoulder Contact', 'لحظة ملامسة الكتف وارتفاع ميل المنحنى', 'غيابها = خيط ناقص أو مشكلة'],
      ['Free Running', 'تدوير منخفض العزم قبل الكتف', 'ارتفاع مبكر = تقاطع أو تلوث']
    ],
    'هذه تعريفات تدريبية. القيم الفعلية تأتي من جدول الشركة/المصنع لنوع الوصلة والقطر والوزن والدرجة.'
  );

  const sequence = refTable(
    ['المرحلة', 'ما يحدث', 'ما تراقبه', 'الخطأ الشائع'],
    [
      ['Stab', 'إدخال الخيط في الأنثى', 'المحاذاة وعدم الاصطدام', 'الإنزال السريع وضرب الكتف'],
      ['Spin-In', 'اشتباك عدة خيوط', 'المقاومة وعدد اللفات', 'بدء العزم الكامل مبكرًا'],
      ['Shoulder', 'ملامسة الكتف', 'ارتفاع ميل المنحنى', 'تجاهل الارتفاع المبكر'],
      ['Final Make-Up', 'الوصول إلى العزم المثالي', 'العزم واللفات معًا', 'تجاوز الحد الأقصى'],
      ['Record', 'حفظ الوصلة', 'رقم الوصلة والوقت', 'تسجيل ناقص أو تخمين']
    ],
    'التسلسل واحد في التبطين والمواسير، لكن العزم والمقاسات والأدوات تختلف.'
  );

  const hydraulics = refTable(
    ['الكمية', 'المعنى', 'الوحدة', 'تؤثر على'],
    [
      ['الضغط (Pressure)', 'قوة الزيت على وحدة المساحة', 'bar / psi / MPa', 'العزم (Torque)'],
      ['التصرف (Flow)', 'حجم الزيت في وحدة الزمن', 'L/min / gpm', 'السرعة (RPM)'],
      ['القدرة (Power)', 'حاصل الضغط × التصرف', 'kW / hp', 'الإنجاز والحرارة'],
      ['صمام الأمان', 'يحد الضغط الأعلى', '—', 'حماية المضخة والخراطيم'],
      ['خط التصريف', 'يعيد التسريب الداخلي بضغط منخفض', '—', 'سلامة السيلات والعزم']
    ],
    'الضغط ينشأ من مقاومة الحمل، والمضخة تصنع التصرف. لا تحكم على الوحدة من عداد واحد.'
  );

  const hpuSettings = refTable(
    ['البند', 'مثال إرشادي', 'ملاحظة'],
    [
      ['ضغط التشغيل', '150–250 bar', 'حسب التونج والعزم المطلوب'],
      ['ضبط صمام الأمان', 'أعلى من التشغيل بنسبة صغيرة', 'حسب دليل المصنع'],
      ['التصرف', '40–100 L/min', 'يحدد سرعة الدوران'],
      ['حرارة الزيت', '40–60 °C', 'حسب الشركة والزيت'],
      ['لزوجة الزيت', 'ISO VG 46 أو 68', 'حسب المناخ والمواصفة'],
      ['فلتر الرجوع', 'حسب مؤشر الانسداد', 'لا تتجاوز الـBypass']
    ],
    'أمثلة تدريبية فقط. اعتمد دليل المصنع وجدول الشركة للمعدة الفعلية.'
  );

  const drop = refTable(
    ['العامل', 'الأثر على فقد الضغط', 'الإجراء'],
    [
      ['خرطوم أطول', 'فقد أكبر', 'استخدم الطول اللازم فقط'],
      ['قطر أصغر', 'فقد أكبر وسرعة أقل', 'استخدم المقاس المعتمد'],
      ['انثناء حاد أو وصلة ضيقة', 'فقد موضعي وحرارة', 'أعد التوجيه واستبدل الوصلة'],
      ['تصرف أعلى', 'فقد أكبر', 'اضبط التصرف حسب التشغيل'],
      ['زيت بارد/لزوجة عالية', 'فقد أكبر مؤقتًا', 'اترك الزيت يسخن قبل الحمل'],
      ['فلتر مسدود', 'فقد وارتفاع حرارة', 'غيّر العنصر']
    ],
    'إذا كان الضغط سليمًا عند الوحدة ومنخفضًا عند التونج، فالمشكلة في المسار غالبًا.'
  );

  const eueTorque = refTable(
    ['القطر (in)', 'الوزن (lb/ft)', 'الدرجة', 'Minimum ft-lb (kg-m)', 'Optimum ft-lb (kg-m)', 'Maximum ft-lb (kg-m)'],
    [
      ['2-3/8', '4.70', 'H-40', '740 (100)', '990 (135)', '1,240 (170)'],
      ['2-3/8', '4.70', 'J-55', '970 (135)', '1,290 (180)', '1,610 (225)'],
      ['2-3/8', '4.70', 'C-75', '1,280 (175)', '1,700 (235)', '2,130 (295)'],
      ['2-3/8', '4.70', 'N-80', '1,350 (185)', '1,800 (250)', '2,250 (310)'],
      ['2-3/8', '4.70', 'P-105', '1,700 (235)', '2,270 (315)', '2,840 (395)'],
      ['2-7/8', '6.50', 'H-40', '940 (130)', '1,250 (175)', '1,560 (215)'],
      ['2-7/8', '6.50', 'J-55', '1,240 (170)', '1,650 (230)', '2,060 (285)'],
      ['2-7/8', '6.50', 'C-75', '1,630 (225)', '2,170 (300)', '2,710 (375)'],
      ['2-7/8', '6.50', 'N-80', '1,730 (240)', '2,300 (320)', '2,880 (400)'],
      ['2-7/8', '6.50', 'P-105', '2,180 (300)', '2,910 (400)', '3,640 (505)'],
      ['3-1/2', '9.30', 'J-55', '1,710 (235)', '2,280 (315)', '2,850 (395)'],
      ['3-1/2', '9.30', 'P-105', '3,040 (420)', '4,050 (560)', '5,060 (700)'],
      ['4-1/2', '12.75', 'N-80', '3,020 (420)', '4,020 (555)', '5,030 (695)']
    ],
    'قيم تدريبية مختارة من جداول عزم مرجعية شائعة (Weatherford Red Book 2002، صفحة 19-79). تحقق من جدول المصنع الحالي وإجراء الشركة قبل الاستخدام.'
  );

  const nueTorque = refTable(
    ['القطر (in)', 'الوزن (lb/ft)', 'الدرجة', 'Minimum ft-lb (kg-m)', 'Optimum ft-lb (kg-m)', 'Maximum ft-lb (kg-m)'],
    [
      ['2-3/8', '4.60', 'J-55', '460 (65)', '610 (85)', '760 (105)'],
      ['2-3/8', '4.60', 'N-80', '640 (90)', '850 (120)', '1,060 (145)'],
      ['2-3/8', '4.60', 'P-105', '960 (135)', '1,280 (175)', '1,600 (220)'],
      ['2-7/8', '6.40', 'J-55', '790 (110)', '1,050 (145)', '1,310 (180)'],
      ['2-7/8', '6.40', 'N-80', '1,100 (150)', '1,470 (205)', '1,840 (255)'],
      ['2-7/8', '6.40', 'P-105', '1,390 (190)', '1,850 (255)', '2,310 (320)']
    ],
    'قيم تدريبية مختارة (Red Book 2002، صفحة 19-80). لا تخلط جدول NUE بجدول EUE؛ الفرق قد يقارب الضعف لنفس القطر.'
  );

  const dims = refTable(
    ['القطر (in)', 'الوزن (lb/ft)', 'السماكة (in)', 'ID (in)', 'Drift (in)', 'قطر الوصلة (in)', 'طول الوصلة (in)', 'خيط الذكر (in)', 'خيوط/بوصة'],
    [
      ['2-3/8', '4.70', '0.190', '1.995', '1.901', '2.91', '4-7/8', '1.938', '8'],
      ['2-7/8', '6.50', '0.217', '2.441', '2.347', '3.46', '5-1/4', '2.125', '8'],
      ['3-1/2', '9.30', '0.254', '2.992', '2.867', '4.500', '5-3/4', '2.375', '8'],
      ['4-1/2', '12.75', '0.271', '3.958', '3.833', '5.563', '6-1/4', '2.625', '8']
    ],
    'قيم مختارة للتدريب من جداول أبعاد مواسير EUE. الـDrift أداة فحص: إذا لم تمر داخل الأنبوب فالأنبوب مرفوض حتى لو كان القطر الظاهري سليمًا.'
  );

  const faults = refTable(
    ['العَرَض', 'السبب المحتمل', 'الإجراء الميداني'],
    [
      ['لا عزم ولا لفات', 'وحدة مطفأة أو كابل رئيسي أو طاقة', 'افحص المصدر والكابل الرئيسي ثم أعد التشغيل'],
      ['عزم موجود واللفات صفر', 'Encoder أو كابله أو تثبيته', 'أعد التثبيت والمسافة واختبر يدويًا'],
      ['قراءة عزم ثابتة', 'قناة معلقة أو وضع Hold أو حساس معطل', 'أعد تشغيل القناة وافحص الحساس'],
      ['قراءة متذبذبة', 'كابل مرتخٍ أو موصل رطب أو اهتزاز', 'ثبّت ونظّف وجفّف ثم أعد التحقق'],
      ['عزم أعلى دائمًا', 'صفر خاطئ أو معايرة منتهية', 'أعد الصفر والمعايرة بحمل معروف'],
      ['منحنى غير منطقي', 'إعداد وصلة/قطر خاطئ أو Encoder', 'راجع الإعداد ثم مسار اللفات'],
      ['التونج ينزلق', 'فكوك تالفة أو مقاس خاطئ أو شحم', 'استبدل/نظّف وطابق المقاس']
    ],
    'ابدأ دائمًا من الأبسط: الطاقة، الكابل، الموصل، التثبيت، ثم الحساس والبرنامج.'
  );

  const h2s = refTable(
    ['التركيز (ppm)', 'التأثير التقريبي'],
    [
      ['1', 'يمكن شمه'],
      ['10', 'حد التعرض لثماني ساعات'],
      ['20', 'سقف التعرض للعامل'],
      ['100', 'فقدان الشم خلال دقائق، حرقة حلق وصداع'],
      ['500', 'فقدان التوازن والتفكير خلال 15 دقيقة'],
      ['700', 'فقدان وعي فوري وتشنجات'],
      ['1,000', 'فقدان وعي فوري، تلف دماغي أو وفاة']
    ],
    'الرائحة ليست مقياس أمان؛ التركيزات العالية تفقد حاسة الشم. اتبع خطة H2S المعتمدة في موقعك.'
  );

  const glossary = refTable(
    ['المصطلح', 'المعنى'],
    [
      ['JAM', 'Joint Analyzed Make-Up — نظام تحليل ومراقبة ربطة الوصلة'],
      ['Power Tong', 'المفتاح الهيدروليكي الذي يطبق عزم الربط'],
      ['Backup Tong', 'تونج احتياطي يمنع دوران العمود'],
      ['Make-Up / Break-Out', 'ربط الوصلة / فك الوصلة'],
      ['Shoulder', 'كتف الوصلة الذي يحمل الشد ويحقق الإحكام'],
      ['Turns', 'عدد لفات الربط'],
      ['Torque', 'عزم الربط'],
      ['Thread Compound', 'شحم الخيوط الذي يحدد معامل الاحتكاك'],
      ['Galling', 'تمزق معدني في الخيط'],
      ['Tally', 'سجل أطوال وأرقام الأنابيب'],
      ['Spin-In', 'التدوير السريع لاشتباك الخيوط'],
      ['Zero / Calibration', 'تصفير القناة / معايرة الحساس والتحقق']
    ]
  );

  const content = `
<section class="module-hero">
  <div class="container">
    <div class="crumbs"><a href="index.html">الرئيسية</a> · <a href="power-unit.html">دليل البور يونت</a> · المرجع</div>
    <h1>المرجع الرقمي لوحدة القدرة والتونج</h1>
    <p class="sub">الضغط والتصرف والقدرة، إعدادات وحدة القدرة، فقد الضغط، نافذة العزم واللفات، جداول عزم EUE وNUE، الأعطال، H2S، والمصطلحات.</p>
    <div class="meta">
      <span>مرجع تدريبي</span>
      <span>${totalModules} وحدات مرتبطة</span>
      <span>يُحدَّث مع إصدارات المصنع</span>
    </div>
  </div>
</section>

<div class="container ref-wrap">
  <div class="callout warn">
    <b>اقرأ هذا قبل أي رقم</b>
    <p>هذه الصفحة مادة تدريبية. القيم مختارة من مراجع شائعة وقد تختلف بين المصنعين وإصدارات الجداول. قبل أي استخدام تشغيلي، تحقق من جدول المصنع الحالي، شهادة الأنبوب/الوصلة، وإجراء الشركة المعتمد. لا تستخدم هذه الصفحة بديلًا عن برنامج تصميم العمود أو موافقة المهندس أو المشرف.</p>
  </div>

  <nav class="ref-nav" aria-label="محتويات المرجع">
    <a href="#hydraulics">الضغط والتصرف</a>
    <a href="#hpu-settings">إعدادات الوحدة</a>
    <a href="#drop">فقد الضغط</a>
    <a href="#windows">نافذة العزم</a>
    <a href="#sequence">تسلسل الربطة</a>
    <a href="#torque">جداول العزم</a>
    <a href="#dims">الأبعاد</a>
    <a href="#turns">حساب اللفات</a>
    <a href="#faults">أعطال سريعة</a>
    <a href="#units">تحويل الوحدات</a>
    <a href="#h2s">H2S</a>
    <a href="#glossary">المصطلحات</a>
  </nav>

  <p class="table-hint">📱 على الجوال: اسحب الجداول أفقيًا لرؤية بقية الأعمدة.</p>

  <section class="ref-section" id="hydraulics">
    <h2>1. الضغط والتصرف والقدرة</h2>
    <p>وحدة القدرة تصنع <b>تصرفًا</b>، والمقاومة تصنع <b>ضغطًا</b>. التونج يحوّل الضغط إلى عزم والتصرف إلى سرعة. هذه العلاقة هي مفتاح كل تشخيص.</p>
    <div class="formula">P = F / A</div>
    <div class="formula">Power (kW) = P (bar) × Q (L/min) / 600</div>
    <div class="formula">Speed (rpm) ≈ Flow (L/min) × 1000 / Displacement (cm³/rev)</div>
    ${hydraulics}
    <div class="callout info">
      <b>مثال سريع</b>
      <p>ضغط <bdi>200 bar</bdi> وتصرف <bdi>60 L/min</bdi> = قدرة هيدروليكية تقريبية <bdi>20 kW</bdi>. إذا كان التونج بطيئًا والضغط سليم، فابحث في التصرف لا في الضغط.</p>
    </div>
  </section>

  <section class="ref-section" id="hpu-settings">
    <h2>2. إعدادات وحدة القدرة النموذجية</h2>
    <p>هذه أمثلة تدريبية لتوضيح ما يُضبط عادة. المعدة الفعلية لها قيمها من المصنع والشركة.</p>
    ${hpuSettings}
  </section>

  <section class="ref-section" id="drop">
    <h2>3. فقد الضغط بين الوحدة والتونج</h2>
    <p>الضغط عند المضخة ليس الضغط عند المحرك. المسار الطويل أو الضيق يأكل جزءًا من الضغط ويحوّله إلى حرارة.</p>
    ${drop}
  </section>

  <section class="ref-section" id="windows">
    <h2>4. نافذة العزم واللفات</h2>
    <p>الوصلة لا تُقبل برقم عزم واحد. تُقبل عندما يقع العزم داخل النافذة <b>و</b> يكون عدد اللفات منطقيًا <b>و</b> يظهر شكل منحنى سليم عند الكتف.</p>
    ${windows}
    <div class="callout warn">
      <b>قاعدة القبول</b>
      <p>عزم داخل النافذة مع لفّات غير منطقية = ربطة مشبوهة. لا تقبلها لمجرد أن الرقم «أخضر» على الشاشة.</p>
    </div>
  </section>

  <section class="ref-section" id="sequence">
    <h2>5. تسلسل الربطة</h2>
    <p>نفس التسلسل في كل وصلة. الاختلاف في الأداة والعزم والمقاس، لا في المنطق.</p>
    ${sequence}
  </section>

  <section class="ref-section" id="torque">
    <h2>6. جداول العزم التدريبية</h2>
    <p>استهدف <b>Optimum</b>، ولا تنزل تحت <b>Minimum</b> أو تتجاوز <b>Maximum</b>. اختر الجدول حسب نوع الوصلة والقطر والوزن والدرجة.</p>
    <h3>EUE — External Upset</h3>
    ${eueTorque}
    <h3>NUE — Non-Upset</h3>
    ${nueTorque}
  </section>

  <section class="ref-section" id="dims">
    <h2>7. أبعاد مواسير EUE</h2>
    <p>الـDrift هو أداة الفحص؛ إذا لم تمر داخل الأنبوب، فالأنبوب مرفوض حتى لو كان القطر الظاهري سليمًا.</p>
    ${dims}
  </section>

  <section class="ref-section" id="turns">
    <h2>8. كيف تحسب اللفات المتوقعة؟</h2>
    <p>عدد اللفات يعتمد على طول الاشتباك وعدد الخيوط في البوصة. العلاقة التقريبية:</p>
    <div class="formula">Turns ≈ Engaged Length (in) ÷ (1 ÷ TPI)</div>
    <p>مثال: خيط <bdi>8 TPI</bdi> يعني أن كل لفة تقدّم الخيط <bdi>1/8 = 0.125 in</bdi>. إذا كان طول الاشتباك <bdi>1.2 in</bdi> فالتوقع التقريبي:</p>
    <div class="formula">Turns ≈ 1.2 ÷ 0.125 ≈ 9.6 turns</div>
    <p class="muted">هذا حساب تقريبي لفهم العلاقة، وليس بديلًا عن نافذة اللفات المعتمدة. استخدم نافذة الشركة/المصنع، وتذكّر أن اللفات تُقاس عادة من نقطة مرجعية محددة لا من الصفر المطلق.</p>
  </section>

  <section class="ref-section" id="faults">
    <h2>9. جدول أعطال سريع</h2>
    <p>قبل أي فحص: أوقف العمل واعزل الطاقة وتحرير الضغط. ابدأ من الأبسط.</p>
    ${faults}
  </section>

  <section class="ref-section" id="units">
    <h2>10. تحويل الوحدات</h2>
    <div class="formula">N·m = ft-lb × 1.3558</div>
    <div class="formula">ft-lb = N·m × 0.7376</div>
    <div class="formula">1 kg-m = 7.233 ft-lb</div>
    <p>عند المقارنة بين جدول بوحدات ft-lb وشاشة بوحدات N·m، حوّل أولًا ثم قارن. لا تقارن رقمين بوحدتين مختلفتين.</p>
  </section>

  <section class="ref-section" id="h2s">
    <h2>11. H2S — كبريتيد الهيدروجين</h2>
    <p>غاز سام عديم اللون. الرائحة ليست وسيلة أمان لأن التركيزات العالية تفقد الشم.</p>
    ${h2s}
    <div class="callout warn">
      <b>الاستجابة</b>
      <p>اخرج، أطلق الإنذار، ارتدِ SCBA، لا تنقذ بدون جهاز تنفس، واطلب المساعدة الطبية. اتبع خطة الطوارئ المعتمدة في موقعك.</p>
    </div>
  </section>

  <section class="ref-section" id="glossary">
    <h2>12. مصطلحات سريعة</h2>
    ${glossary}
  </section>

  <div class="callout info">
    <b>ملاحظة مرجعية</b>
    <p>الجداول العددية مختارة من Weatherford Technical Data Handbook (2002) لأغراض التدريب والمراجعة. عند النشر العام أو الاستخدام التشغيلي، اعتمد أحدث جداول المصنع وإجراءات الشركة، وتأكد من ترخيص أي مرجع تنقله.</p>
    <a class="btn btn-teal" href="modules/j6.html">راجع الإعداد والتشغيل</a>
    <a class="btn btn-outline" href="power-unit.html" style="margin-inline-start:8px">العودة إلى دليل البور يونت</a>
  </div>
</div>`;

  return layout({
    title: `المرجع — وحدة القدرة والتونج | ${BRAND}`,
    description:
      'مرجع وحدة القدرة والتونج: الضغط والتصرف والقدرة، إعدادات الوحدة، فقد الضغط، نافذة العزم، جداول EUE وNUE، الأعطال، H2S، والمصطلحات.',
    page: 'reference',
    content
  });
}

/* ---------------- exam ---------------- */
function buildExam() {
  const content = `
<section class="exam-shell">
  <div class="exam-card">
    <div class="crumbs" style="font-size:13px;color:#7b909b;margin-bottom:10px"><a href="index.html">الرئيسية</a> · <a href="roadmap.html">خريطة المسار</a> · الاختبار النهائي</div>
    <div id="exam-app"></div>
  </div>
</section>
<div class="container" style="padding-bottom:50px">
  <div class="callout tip">
    <b>قبل أن تبدأ</b>
    <p>الاختبار يختار 20 سؤالًا عشوائيًا من بنك الوحدات. راجع الوحدات أولًا، وتأكد من إكمال الاختبارات القصيرة. يمكنك إعادة الاختبار لتحسين أفضل نتيجة.</p>
  </div>
</div>`;

  return layout({
    title: `الاختبار النهائي — ${BRAND}`,
    description: 'اختبار نهائي من 20 سؤالًا عشوائيًا، مدة 25 دقيقة، والنجاح 70%.',
    page: 'exam',
    content,
    extraScript: '<script src="assets/js/exam-data.js"></script>'
  });
}

/* ---------------- resources ---------------- */
function buildResources() {
  const pdf = pdfInfo();
  const content = `
<section class="section">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">المصادر</span>
      <h2>كيف تبني معرفتك بعد الموقع؟</h2>
      <p>هذا الموقع مادة تدريبية منظمة، وليس بديلًا عن دليل المصنع أو إجراء الشركة. هنا نوضح ما يجب أن يكون بين يديك، وكيف تستخدمه مع المسار.</p>
    </div>

    ${pdf.exists ? `<div class="pdf-banner">
      <div class="pdf-badge" aria-hidden="true">PDF</div>
      <div class="pdf-copy">
        <b>نسخة الكورس الكاملة <span class="pdf-tag">${esc(pdf.label)}</span></b>
        <span>كل الوحدات التسع، أهدافها وجداول التشغيل والصيانة والأعطال، وبنك الأسئلة الـ${totalQuestions} مع الإجابات والشرح — جاهزة للطباعة والمراجعة.</span>
      </div>
      <a class="btn btn-teal" href="${PDF_REL}" download>⬇ حمّل الكورس PDF</a>
    </div>` : ''}

    <div class="grid grid-2">
      <div class="file-card">
        <div class="ficon">OEM</div>
        <div style="flex:1">
          <b>دليل المصنع (OEM Manual)</b>
          <span>التونج، الفكوك، حساس العزم، الـEncoder، ووحدة الجام. هو المرجع الأول للمقاسات وقطع الغيار وإجراءات المعايرة.</span>
        </div>
      </div>
      <div class="file-card">
        <div class="ficon">SOP</div>
        <div style="flex:1">
          <b>إجراء الشركة (Company SOP)</b>
          <span>خطوات ما قبل العمل، نافذة العزم، الصفر والمعايرة، الفحص اليومي، والتصرف عند الرفض. هو الحاكم عند التعارض.</span>
        </div>
      </div>
      <div class="file-card">
        <div class="ficon book">API</div>
        <div style="flex:1">
          <b>معايير API ذات الصلة</b>
          <span>مراجع الخيوط والوصلات وتصنيف المواسير. استخدم الإصدار المعتمد في شركتك، لا نسخة متداولة قديمة.</span>
        </div>
      </div>
      <div class="file-card">
        <div class="ficon">LOG</div>
        <div style="flex:1">
          <b>سجل الوصلات وتقارير الوردية</b>
          <span>بيانات الجام ليست أرشيفًا؛ إنها دليل الجودة. تعلّم كيف تقرأ التقرير وتطابق كل وصلة مع رقمها.</span>
        </div>
      </div>
    </div>

    <div class="part-head" style="margin-top:42px">
      <div class="num">📌</div>
      <div><h2>كيف تستخدم هذه الصفحة؟</h2><p>المصادر للتفاصيل، والوحدات للمسار، والمرجع للمراجعة السريعة.</p></div>
    </div>

    <div class="grid grid-3">
      <article class="module-card"><div class="icon">🔍</div><h3>للتفاصيل</h3><p>ارجع إلى دليل المصنع عند الحاجة إلى رسومات أو أرقام قطع أو إجراء معايرة محدد.</p></article>
      <article class="module-card"><div class="icon">🧭</div><h3>للتدريب</h3><p>اتبع ترتيب الوحدات واختباراتها؛ فهي تلخص ما تحتاجه للتطبيق العملي خطوة بخطوة.</p></article>
      <article class="module-card"><div class="icon">🏭</div><h3>للمعدة</h3><p>اعتمد مواصفات المعدة الفعلية ورقم الحساس؛ الأرقام في الموقع إرشادية وتدريبية.</p></article>
    </div>

    <div class="summary-box">
      <h3 style="margin-top:0">جدول تدريبي مقترح</h3>
      <table>
        <thead><tr><th>الجلسة</th><th>الوحدات</th><th>المدة التقريبية</th></tr></thead>
        <tbody>
          <tr><td>1</td><td>J1 · J2</td><td>ساعتان و35 دقيقة</td></tr>
          <tr><td>2</td><td>J3 · J4</td><td>3 ساعات</td></tr>
          <tr><td>3</td><td>J5</td><td>ساعة و30 دقيقة</td></tr>
          <tr><td>4</td><td>J6</td><td>ساعة و30 دقيقة</td></tr>
          <tr><td>5</td><td>J7 · J8</td><td>ساعتان و50 دقيقة</td></tr>
          <tr><td>6</td><td>J9 + الاختبار</td><td>ساعة و25 دقيقة + الاختبار</td></tr>
        </tbody>
      </table>
    </div>

    <div class="callout info" style="margin-top:24px">
      <b>ملاحظة مهمة</b>
      <p>هذا الموقع مادة تدريبية داخلية. عند النشر العام أو الاستخدام التشغيلي، تأكد من صلاحية استخدام أي مرجع تنقله، واعتمد أحدث جداول المصنع وإجراءات الشركة. لا تستخدم الموقع لاتخاذ قرار على بئر حقيقي دون التحقق من المشرف والمصادر المعتمدة.</p>
    </div>
  </div>
</section>`;

  return layout({
    title: `المصادر — ${BRAND}`,
    description: 'كيف تستخدم مصادر وحدة القدرة والتونج: دليل المصنع، إجراء الشركة، معايير API، وسجل الوصلات، مع جدول تدريبي مقترح.',
    page: 'resources',
    content
  });
}

/* ---------------- full-course PDF page ---------------- */
function buildPdfPage() {
  const pdf = pdfInfo();
  const now = new Date();
  const monthNames = [
    'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
  ];
  const dateLabel = `${monthNames[now.getMonth()]} ${now.getFullYear()}`;

  const toc = modules
    .map(
      (m) => `<li><a href="#${m.id}"><span class="toc-code">${m.code}</span><span class="toc-title">${esc(m.title)}</span><span class="toc-meta">${fmtMinutes(m.minutes)}</span></a></li>`
    )
    .join('');

  const stageTable = stageOrder
    .map((stage) => {
      const list = modules.filter((m) => m.stage === stage);
      return `<tr><td><b>${stageInfo[stage].label}</b></td><td>${list.map((m) => m.code).join(' · ')}</td><td>${esc(stageInfo[stage].desc)}</td></tr>`;
    })
    .join('');

  const moduleSections = modules
    .map((m) => {
      const md = fs.readFileSync(path.join(CONTENT, `${m.id}.md`), 'utf8');
      const body = marked.parse(fixUnits(md), { gfm: true, breaks: false });
      const dom = domainInfo[m.part];
      const st = stageInfo[m.stage];

      const op = Array.isArray(m.operation) && m.operation.length
        ? `<section class="pdf-pcard"><h3>التشغيل خطوة بخطوة</h3><ol>${m.operation.map((x) => `<li>${rich(x)}</li>`).join('')}</ol></section>`
        : '';
      const mt = Array.isArray(m.maintenance) && m.maintenance.length
        ? `<section class="pdf-pcard"><h3>الصيانة الدورية</h3><table><thead><tr><th>البند</th><th>التكرار</th><th>القبول</th></tr></thead><tbody>${m.maintenance
            .map((x) => `<tr><td>${rich(x.task)}</td><td>${rich(x.when)}</td><td>${rich(x.ok)}</td></tr>`)
            .join('')}</tbody></table></section>`
        : '';
      const fl = Array.isArray(m.faults) && m.faults.length
        ? `<section class="pdf-pcard"><h3>أعطال شائعة</h3><table><thead><tr><th>العَرَض</th><th>السبب المحتمل</th><th>الإجراء</th></tr></thead><tbody>${m.faults
            .map((x) => `<tr><td>${rich(x.symptom)}</td><td>${rich(x.cause)}</td><td>${rich(x.action)}</td></tr>`)
            .join('')}</tbody></table></section>`
        : '';

      const practice = op || mt || fl
        ? `<div class="pdf-practice"><h2>التطبيق الميداني</h2>${op}${mt}${fl}</div>`
        : '';

      return `<section class="pdf-module" id="${m.id}">
  <div class="pdf-module-head">
    <div class="code">${m.code} · ${dom.label}</div>
    <h1>${esc(m.title)}</h1>
    <p>${esc(m.subtitle)}</p>
    <div class="pdf-chips"><span>${st.label}</span><span>${fmtMinutes(m.minutes)}</span><span>5 أسئلة · النجاح 80%</span></div>
  </div>
  <div class="pdf-obj">
    <h2>أهداف الوحدة</h2>
    <ul>${m.objectives.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>
  </div>
  <div class="pdf-body">${body}</div>
  ${practice}
</section>`;
    })
    .join('');

  const quizAppendix = modules
    .map((m) => {
      const quiz = quizById.get(m.id);
      return `<div class="pdf-quiz-block">
  <h2>${m.code} — ${esc(m.title)}</h2>
  <ol class="pdf-questions">
    ${quiz
      .map(
        (item) => `<li>
      <p class="pq">${rich(item.q)}</p>
      <ol class="pdf-options" type="a">
        ${item.options
          .map(
            (opt, i) =>
              `<li${i === item.answer ? ' class="correct"' : ''}>${rich(opt)}${i === item.answer ? ' <span class="tick">✓</span>' : ''}</li>`
          )
          .join('')}
      </ol>
      <p class="pdf-answer"><b>الإجابة:</b> ${rich(item.options[item.answer])}. ${rich(item.explain || '')}</p>
    </li>`
      )
      .join('')}
  </ol>
</div>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${BRAND} — نسخة PDF للكورس الكامل</title>
<meta name="description" content="نسخة PDF كاملة من كورس البور يونت والتونج: الوحدات التسع، التشغيل والصيانة والأعطال، وبنك الأسئلة مع الإجابات.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet">
<style>
  :root {
    --ink: #12232e; --muted: #4b626e; --teal: #0b4f6c; --teal-2: #0e6b8f;
    --amber: #b07d00; --line: #d7e2e8; --soft: #f4f8fa;
  }
  * { box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  body {
    margin: 0; background: #fff; color: var(--ink);
    font-family: "Tajawal", "Segoe UI", Tahoma, Arial, sans-serif;
    line-height: 1.8; font-size: 11pt;
  }
  a { color: inherit; text-decoration: none; }
  .pdf-doc { width: min(190mm, 100%); margin: 0 auto; padding: 10mm 0 16mm; }
  .pdf-small { font-size: 8.8pt; color: var(--muted); }

  /* Cover */
  .pdf-cover {
    min-height: 240mm; display: flex; flex-direction: column; justify-content: center;
    text-align: center; page-break-after: always; position: relative;
  }
  .pdf-cover .mark {
    width: 76px; height: 76px; border-radius: 22px; margin: 0 auto 18px;
    background: linear-gradient(135deg, #0b4f6c, #0e6b8f); color: #fff;
    display: grid; place-items: center; font-size: 34px; font-weight: 800;
    box-shadow: 0 10px 24px rgba(11,79,108,.22);
  }
  .pdf-cover .cover-kicker { margin: 0 0 4mm; color: var(--teal-2); font-weight: 800; font-size: 10pt; letter-spacing: .04em; }
  .pdf-cover h1 { font-size: 34pt; margin: 0 0 2mm; line-height: 1.25; }
  .pdf-cover .en { margin: 0; color: var(--teal-2); font-size: 13pt; letter-spacing: .12em; font-weight: 700; }
  .pdf-cover .rule { width: 90px; height: 4px; background: #e0a800; margin: 7mm auto; border-radius: 99px; }
  .pdf-cover .desc { max-width: 138mm; margin: 0 auto; color: #3e5460; font-size: 12pt; }
  .pdf-cover .stats {
    display: flex; justify-content: center; gap: 10mm; flex-wrap: wrap;
    list-style: none; margin: 12mm 0 0; padding: 0;
  }
  .pdf-cover .stats li { min-width: 30mm; }
  .pdf-cover .stats b { display: block; font-size: 20pt; color: var(--teal); line-height: 1.2; }
  .pdf-cover .stats span { font-size: 9.5pt; color: var(--muted); }
  .pdf-cover .cover-note {
    position: absolute; bottom: 0; left: 0; right: 0;
    border-top: 1px solid var(--line); padding-top: 3mm;
    font-size: 8.8pt; color: #6b7f8a;
  }

  /* About + TOC */
  .pdf-about, .pdf-toc { page-break-after: always; }
  .pdf-about h1, .pdf-toc h1 {
    font-size: 22pt; color: var(--teal); margin: 0 0 5mm;
    border-bottom: 3px solid #e0a800; padding-bottom: 2mm;
  }
  .pdf-about h2 { font-size: 13pt; color: var(--teal-2); margin: 7mm 0 2mm; break-after: avoid; }
  .pdf-about p, .pdf-about li { font-size: 10pt; }
  .pdf-about ol, .pdf-about ul { padding-right: 6mm; }
  .pdf-callout {
    background: #fff6da; border-right: 5px solid #e0a800; border-radius: 6px;
    padding: 3mm 4mm; color: #4a3c00; font-size: 9.3pt; margin: 4mm 0; break-inside: avoid;
  }
  .pdf-callout b { display: block; margin-bottom: 1mm; }
  .pdf-toc ol { list-style: none; padding: 0; margin: 0; }
  .pdf-toc li { border-bottom: 1px solid #e3ebef; padding: 2.2mm 0; }
  .pdf-toc a { display: flex; align-items: baseline; gap: 3mm; }
  .pdf-toc .toc-code { color: var(--teal-2); font-weight: 800; min-width: 13mm; }
  .pdf-toc .toc-title { flex: 1; font-weight: 700; font-size: 10.5pt; }
  .pdf-toc .toc-meta { font-size: 8.5pt; color: #6b7f8a; white-space: nowrap; }
  .pdf-about table, .pdf-body table, .pdf-pcard table {
    width: 100%; border-collapse: collapse; margin: 3mm 0 4mm;
    font-size: 8.8pt; border: 1px solid var(--line);
  }
  .pdf-about th, .pdf-body th, .pdf-pcard th {
    background: var(--teal); color: #fff; padding: 2mm 2.5mm;
    text-align: right; font-weight: 700;
  }
  .pdf-about td, .pdf-body td, .pdf-pcard td {
    border-top: 1px solid var(--line); padding: 1.8mm 2.5mm;
    vertical-align: top; unicode-bidi: plaintext;
  }
  .pdf-about tbody tr:nth-child(even) td,
  .pdf-body tbody tr:nth-child(even) td { background: #f6fafb; }
  .pdf-about tr, .pdf-body tr, .pdf-pcard tr { break-inside: avoid; }

  /* Modules */
  .pdf-module { page-break-before: always; }
  .pdf-module-head {
    background: linear-gradient(135deg, #082f42, #0b4f6c); color: #fff;
    border-radius: 12px; padding: 8mm 9mm; margin-bottom: 6mm;
    break-inside: avoid;
  }
  .pdf-module-head .code { font-size: 8.8pt; letter-spacing: .1em; color: #ffe08a; font-weight: 800; }
  .pdf-module-head h1 { font-size: 22pt; margin: 1.5mm 0 2mm; line-height: 1.35; }
  .pdf-module-head p { margin: 0; color: #d7e6ee; font-size: 10.5pt; }
  .pdf-chips { display: flex; gap: 2mm; flex-wrap: wrap; margin-top: 4mm; }
  .pdf-chips span {
    font-size: 8.3pt; background: rgba(255,255,255,.12);
    border: 1px solid rgba(255,255,255,.2); border-radius: 99px;
    padding: 1mm 3mm; color: #eaf4f8;
  }
  .pdf-obj {
    background: #f2f8fb; border: 1px solid #d6e7ef; border-right: 5px solid var(--teal-2);
    border-radius: 8px; padding: 4mm 5mm; margin: 0 0 5mm; break-inside: avoid;
  }
  .pdf-obj h2 { font-size: 12.5pt; color: var(--teal); margin: 0 0 2mm; border: 0; padding: 0; }
  .pdf-obj ul { margin: 0; padding-right: 5mm; }
  .pdf-obj li { font-size: 9.6pt; margin: 1mm 0; }
  .pdf-body h2 {
    font-size: 15pt; color: var(--teal); border-bottom: 2px solid #eef2f5;
    padding-bottom: 1.8mm; margin: 7mm 0 3mm; break-after: avoid;
  }
  .pdf-body h3 { font-size: 12pt; color: var(--teal-2); margin: 5mm 0 2mm; break-after: avoid; }
  .pdf-body h4 { font-size: 10.5pt; margin: 4mm 0 1.5mm; break-after: avoid; }
  .pdf-body p { margin: 0 0 2.5mm; }
  .pdf-body ul, .pdf-body ol { margin: 0 0 3mm; padding-right: 6mm; }
  .pdf-body li { margin: 1mm 0; }
  .pdf-body strong, .pdf-body b { color: #0b3f55; }
  .pdf-body blockquote {
    margin: 3mm 0; padding: 3mm 4mm; background: #fff6da;
    border-right: 4px solid #e0a800; border-radius: 6px; color: #4a3c00;
    break-inside: avoid;
  }
  .pdf-body blockquote p:last-child { margin: 0; }
  .pdf-body code {
    background: #eef4f7; border: 1px solid #dde8ee; border-radius: 4px;
    padding: 0 1.5mm; font-size: .9em; direction: ltr; unicode-bidi: isolate;
  }
  .pdf-body pre {
    direction: ltr; text-align: left; white-space: pre-wrap;
    background: #0c2b36; color: #d9f2f7; border-radius: 6px;
    padding: 3mm 4mm; font-size: 8.8pt; overflow: hidden;
  }
  .pdf-body pre code { background: none; border: 0; color: inherit; padding: 0; }
  .pdf-body .callout {
    border: 1px solid #c8deea; background: #eef5f9; color: var(--teal);
    border-radius: 6px; padding: 3mm 4mm; margin: 3mm 0; break-inside: avoid;
  }
  .pdf-body .callout b { display: block; margin-bottom: 1mm; }
  .pdf-body .callout.warn { background: #fff4f2; border-color: #f3c9c2; color: #83261b; }
  .pdf-body .callout.tip { background: #eef8f2; border-color: #bfe8d2; color: #175c3c; }

  /* Practice */
  .pdf-practice { margin-top: 7mm; }
  .pdf-practice > h2 {
    font-size: 15pt; color: var(--teal); border-bottom: 2px solid #eef2f5;
    padding-bottom: 1.8mm; margin: 0 0 4mm; break-after: avoid;
  }
  .pdf-pcard {
    border: 1px solid var(--line); border-radius: 8px; padding: 3.5mm 4.5mm;
    margin: 0 0 4mm; break-inside: avoid;
  }
  .pdf-pcard h3 { font-size: 11.5pt; color: var(--teal-2); margin: 0 0 2mm; }
  .pdf-pcard ol, .pdf-pcard ul { margin: 0; padding-right: 5mm; }
  .pdf-pcard li { font-size: 9.4pt; margin: 1mm 0; }
  .pdf-pcard table { margin: 0; }
  .pdf-pcard th { background: #e8f2f7; color: var(--ink); }

  /* Quiz appendix */
  .pdf-appendix { page-break-before: always; }
  .pdf-appendix > h1 {
    font-size: 22pt; color: var(--teal); margin: 0 0 4mm;
    border-bottom: 3px solid #e0a800; padding-bottom: 2mm;
  }
  .pdf-quiz-block { margin: 0 0 6mm; }
  .pdf-quiz-block h2 {
    font-size: 13pt; color: var(--teal-2); margin: 0 0 2mm;
    border-bottom: 1px solid #e3ebef; padding-bottom: 1.5mm; break-after: avoid;
  }
  .pdf-questions { margin: 0; padding-right: 5mm; }
  .pdf-questions > li { margin: 0 0 4mm; break-inside: avoid; }
  .pdf-questions .pq { font-weight: 700; margin: 0 0 1.5mm; font-size: 9.8pt; }
  .pdf-options { list-style: lower-alpha; margin: 0 0 1.5mm; padding-right: 6mm; }
  .pdf-options li { font-size: 9.1pt; margin: .5mm 0; }
  .pdf-options li.correct { color: #166b45; font-weight: 700; }
  .pdf-options .tick { font-weight: 800; }
  .pdf-answer {
    font-size: 8.9pt; background: #f2f8fb; border-right: 3px solid var(--teal-2);
    padding: 1.5mm 2.5mm; border-radius: 4px; margin: 0;
  }

  @media print {
    .pdf-doc { width: auto; padding: 0; }
    .pdf-cover { min-height: 0; height: 245mm; }
    .pdf-cover .cover-note { position: static; margin-top: 8mm; }
  }
</style>
</head>
<body>
<div class="pdf-doc">

  <section class="pdf-cover">
    <div class="mark">JT</div>
    <p class="cover-kicker">دليل تدريبي عربي · نسخة PDF كاملة</p>
    <h1>${BRAND}</h1>
    <p class="en">POWER UNIT &amp; TONG</p>
    <div class="rule"></div>
    <p class="desc">من الزيت إلى الوصلة: وحدة القدرة الهيدروليكية (HPU)، والتونج (Power Tong)، والجام (JAM) — مفاهيم وتشغيل وصيانة وأعطال وسلامة.</p>
    <ul class="stats">
      <li><b>${totalModules}</b><span>وحدات تدريبية</span></li>
      <li><b>${totalQuestions}</b><span>سؤالًا بنكيًا</span></li>
      <li><b>${Math.floor(totalMinutes / 60)}</b><span>ساعة و${totalMinutes % 60} دقيقة</span></li>
      <li><b>70%</b><span>حد النجاح النهائي</span></li>
    </ul>
    <p class="cover-note">${dateLabel}${pdf.exists ? ` · ${esc(pdf.label)}` : ''} · مادة تدريبية للفنيين — الأرقام إرشادية ويجب التحقق منها مقابل جدول المصنع وإجراء الشركة.</p>
  </section>

  <section class="pdf-about">
    <h1>عن هذا الدليل</h1>
    <p>هذا الملف نسخة كاملة من موقع «${BRAND}». يشرح العلاقة بين وحدة القدرة الهيدروليكية (Power Unit / HPU) والتونج (Power Tong) في خدمات إنزال المواسير (TRS): كيف ينتج الزيت المضغوط الضغط والتصرف، وكيف يحوّلهما التونج إلى عزم وسرعة، وكيف يقيس الجام (JAM) الربطة ويوثّقها.</p>
    <p>الوحدات مرتبة في أربع مراحل: المفاهيم، ثم التشغيل، ثم الصيانة، ثم الأعطال والإصلاح. كل وحدة تحتوي على أهداف واضحة، شرح مبسّط، جداول تشغيل وصيانة وأعطال، وخمسة أسئلة للمراجعة. وفي نهاية الملف بنك الأسئلة الكامل مع الإجابات والشرح.</p>
    <div class="pdf-callout"><b>قبل أي استخدام تشغيلي</b>القيم والأرقام في هذا الدليل تدريبية وإرشادية. اعتمد دائمًا أحدث جدول من المصنع، وشهادة الأنبوب/الوصلة، وإجراء الشركة المعتمد، وقرار المشرف المسؤول.</div>
    <h2>كيف تستخدم النسخة المطبوعة؟</h2>
    <ol>
      <li>ابدأ بمراجعة المحتويات واختر الوحدة أو المرحلة التي تحتاجها.</li>
      <li>اقرأ الأهداف أولًا، ثم الشرح، ثم جداول التشغيل والصيانة والأعطال.</li>
      <li>حل أسئلة الوحدة في نهاية الملف قبل الانتقال إلى الوحدة التالية.</li>
      <li>استخدم الدليل كمرجع سريع في الوردية، وليس بديلًا عن إجراء الموقع.</li>
    </ol>
    <h2>مراحل المسار</h2>
    <table>
      <thead><tr><th>المرحلة</th><th>الوحدات</th><th>التركيز</th></tr></thead>
      <tbody>${stageTable}</tbody>
    </table>
    <p class="pdf-small">المدة الإجمالية التقديرية: ${fmtMinutes(totalMinutes)} · ${totalModules} وحدات · ${totalQuestions} سؤالًا.</p>
  </section>

  <section class="pdf-toc">
    <h1>المحتويات</h1>
    <ol>
      ${toc}
      <li><a href="#quiz-bank"><span class="toc-code">Q</span><span class="toc-title">ملحق — بنك الأسئلة والإجابات</span><span class="toc-meta">${totalQuestions} سؤالًا</span></a></li>
    </ol>
    <p class="pdf-small" style="margin-top:6mm">هذه القائمة مرجع للطباعة. عند فتح الملف كصفحة HTML تعمل الروابط للانتقال المباشر إلى كل وحدة.</p>
  </section>

  ${moduleSections}

  <section class="pdf-appendix" id="quiz-bank">
    <h1>ملحق — بنك الأسئلة والإجابات</h1>
    <p>${totalQuestions} سؤالًا تغطي الوحدات التسع. الإجابة الصحيحة معلَّمة بعلامة ✓، ويليها شرح مختصر. استخدمها للمراجعة بعد قراءة الوحدة، ثم جرّب الاختبار النهائي على الموقع.</p>
    ${quizAppendix}
  </section>

</div>
</body>
</html>`;
}

/* ---------------- write ---------------- */
fs.mkdirSync(MODULES_DIR, { recursive: true });
fs.mkdirSync(JS_DIR, { recursive: true });

fs.writeFileSync(path.join(ROOT, 'index.html'), buildHome(), 'utf8');
fs.writeFileSync(path.join(ROOT, 'roadmap.html'), buildRoadmap(), 'utf8');
fs.writeFileSync(path.join(ROOT, 'power-unit.html'), buildPowerUnit(), 'utf8');
fs.writeFileSync(path.join(ROOT, 'reference.html'), buildReference(), 'utf8');
fs.writeFileSync(path.join(ROOT, 'exam.html'), buildExam(), 'utf8');
fs.writeFileSync(path.join(ROOT, 'resources.html'), buildResources(), 'utf8');
fs.writeFileSync(path.join(ROOT, 'course-pdf.html'), buildPdfPage(), 'utf8');

for (const m of modules) {
  fs.writeFileSync(path.join(MODULES_DIR, `${m.id}.html`), buildModule(m), 'utf8');
}

const bank = [];
for (const m of modules) {
  for (const item of quizById.get(m.id)) {
    bank.push({
      q: item.q,
      options: item.options,
      answer: item.answer,
      explain: item.explain,
      module: `${m.code} — ${m.title}`,
      stage: stageInfo[m.stage].label
    });
  }
}

const examJs = `/* Generated by tools/site-build.mjs — do not edit manually */\nwindow.EXAM_BANK = ${jsonForScript(bank)};\n`;
fs.writeFileSync(path.join(JS_DIR, 'exam-data.js'), examJs, 'utf8');

console.log('modules:', totalModules);
console.log('quiz questions in bank:', totalQuestions);
console.log('pages written:', 6 + totalModules);
console.log('pdf source page:', 'course-pdf.html', pdfInfo().exists ? `(${pdfInfo().label})` : '(PDF not generated yet)');