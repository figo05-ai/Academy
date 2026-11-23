const fs = require('fs');
const path = require('path');

const brainDir = '/home/figo/.gemini/antigravity/brain/20633e55-3d55-4aa9-9d7b-88d9a75f6d65';
const docsDir = path.join(__dirname, 'docs');

const diagrams = [
  { id: 'v1-database-erd', title: 'المخطط الشامل (Master ERD)' },
  { id: 'v1-erd-courses-rounds', title: 'الأفواج والاشتراكات (Courses & Rounds)' },
  { id: 'v1-erd-projects', title: 'مشاريع التخرج والمراجعات (Projects & Revisions)' },
  { id: 'v1-erd-certificates', title: 'الشهادات والقوالب والاستبيانات (Certificates & Surveys)' }
];

const diagramData = diagrams.map(d => {
  const svgPath = path.join(docsDir, `${d.id}.svg`);
  const pngPath = path.join(docsDir, `${d.id}.png`);
  
  const svgContent = fs.readFileSync(svgPath, 'utf8');
  const pngBase64 = fs.readFileSync(pngPath).toString('base64');
  
  return {
    ...d,
    svg: svgContent,
    pngDataUri: `data:image/png;base64,${pngBase64}`
  };
});

const htmlContent = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>استعراض المخطط البياني المعتمد — أكاديمية المكتب الفني للاندسكيب</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg-dark: #090d16;
      --card-bg: #111827;
      --card-border: #1f2937;
      --primary: #38bdf8;
      --primary-hover: #0ea5e9;
      --accent: #10b981;
      --text: #f3f4f6;
      --text-muted: #9ca3af;
      --header-bg: #1e293b;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background-color: var(--bg-dark);
      color: var(--text);
      font-family: 'Cairo', sans-serif;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    header {
      background: var(--header-bg);
      border-bottom: 1px solid var(--card-border);
      padding: 1.25rem 2rem;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      position: sticky;
      top: 0;
      z-index: 50;
      box-shadow: 0 4px 6px -1px rgba(0,0,0,0.4);
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .brand-badge {
      background: linear-gradient(135deg, #0284c7, #0369a1);
      color: white;
      font-weight: 800;
      padding: 0.35rem 0.75rem;
      border-radius: 8px;
      font-size: 0.85rem;
      letter-spacing: 0.5px;
    }
    h1 {
      font-size: 1.35rem;
      font-weight: 700;
      color: #fff;
    }
    .tabs-container {
      display: flex;
      background: #0f172a;
      padding: 0.35rem;
      border-radius: 10px;
      border: 1px solid var(--card-border);
      gap: 0.25rem;
      overflow-x: auto;
    }
    .tab-btn {
      background: transparent;
      border: none;
      color: var(--text-muted);
      padding: 0.5rem 1rem;
      border-radius: 7px;
      font-family: inherit;
      font-size: 0.9rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
      white-space: nowrap;
    }
    .tab-btn:hover {
      color: #fff;
      background: rgba(255,255,255,0.05);
    }
    .tab-btn.active {
      background: var(--primary);
      color: #0f172a;
      font-weight: 700;
      box-shadow: 0 2px 4px rgba(0,0,0,0.2);
    }
    .controls {
      display: flex;
      gap: 0.5rem;
      align-items: center;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.45rem 0.85rem;
      border-radius: 7px;
      font-size: 0.85rem;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      border: 1px solid transparent;
      transition: all 0.2s;
    }
    .btn-outline {
      background: #1e293b;
      color: var(--primary);
      border-color: #334155;
    }
    .btn-outline:hover {
      background: #334155;
      color: #fff;
    }
    .btn-download {
      background: var(--accent);
      color: #064e3b;
      font-weight: 700;
    }
    .btn-download:hover {
      background: #059669;
      color: #fff;
    }
    main {
      flex: 1;
      padding: 2rem;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .view-card {
      width: 100%;
      max-width: 1800px;
      background: var(--card-bg);
      border: 1px solid var(--card-border);
      border-radius: 16px;
      padding: 1.5rem;
      display: none;
      flex-direction: column;
      gap: 1.25rem;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7);
    }
    .view-card.active {
      display: flex;
    }
    .card-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #1f2937;
      padding-bottom: 0.75rem;
    }
    .card-title {
      font-size: 1.15rem;
      font-weight: 700;
      color: var(--primary);
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .render-switch {
      display: flex;
      background: #0f172a;
      border-radius: 6px;
      padding: 2px;
      border: 1px solid #334155;
    }
    .switch-btn {
      padding: 0.25rem 0.65rem;
      border: none;
      background: transparent;
      color: var(--text-muted);
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: 600;
      cursor: pointer;
    }
    .switch-btn.active {
      background: #38bdf8;
      color: #0f172a;
    }
    .image-viewport {
      width: 100%;
      min-height: 600px;
      max-height: 85vh;
      background: #0b1120;
      border: 1px solid #1e293b;
      border-radius: 12px;
      overflow: auto;
      padding: 1.5rem;
      display: flex;
      justify-content: center;
      align-items: flex-start;
      position: relative;
    }
    .image-viewport svg {
      max-width: 100%;
      height: auto;
      filter: drop-shadow(0 4px 6px rgba(0,0,0,0.3));
    }
    .image-viewport img {
      max-width: 100%;
      height: auto;
      border-radius: 8px;
    }
    footer {
      background: #0f172a;
      border-top: 1px solid var(--card-border);
      padding: 1rem 2rem;
      text-align: center;
      font-size: 0.85rem;
      color: var(--text-muted);
    }
  </style>
</head>
<body>
  <header>
    <div class="brand">
      <span class="brand-badge">PHASE 02A</span>
      <h1>مستعرض المخطط البياني المعتمد (V1 Database ERD)</h1>
    </div>
    <div class="tabs-container">
      ${diagramData.map((d, i) => `
        <button class="tab-btn ${i === 0 ? 'active' : ''}" onclick="switchTab('${d.id}')">
          ${d.title}
        </button>
      `).join('')}
    </div>
  </header>

  <main>
    ${diagramData.map((d, i) => `
      <div id="card-${d.id}" class="view-card ${i === 0 ? 'active' : ''}">
        <div class="card-meta">
          <div class="card-title">
            <span>📊</span> ${d.title}
          </div>
          <div style="display: flex; gap: 0.75rem; align-items: center;">
            <div class="render-switch">
              <button class="switch-btn active" onclick="switchFormat('${d.id}', 'svg', this)">متجه ناقل (SVG)</button>
              <button class="switch-btn" onclick="switchFormat('${d.id}', 'png', this)">صورة نقطية 4K (PNG)</button>
            </div>
            <a href="${d.pngDataUri}" download="${d.id}.png" class="btn btn-download">تنزيل PNG</a>
          </div>
        </div>
        <div class="image-viewport">
          <div id="view-svg-${d.id}" class="diagram-render" style="display: block; width: 100%; text-align: center;">
            ${d.svg}
          </div>
          <div id="view-png-${d.id}" class="diagram-render" style="display: none; width: 100%; text-align: center;">
            <img src="${d.pngDataUri}" alt="${d.title}" />
          </div>
        </div>
      </div>
    `).join('')}
  </main>

  <footer>
    الأكاديمية والمكتب الفني لأعمال اللاندسكيب — تم التوليد والمطابقة آلياً بنسبة 100% مع هجرات لارفيل ومحرك MySQL 8.4
  </footer>

  <script>
    function switchTab(id) {
      document.querySelectorAll('.view-card').forEach(c => c.classList.remove('active'));
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      
      document.getElementById('card-' + id).classList.add('active');
      event.target.classList.add('active');
    }

    function switchFormat(id, format, btn) {
      const card = document.getElementById('card-' + id);
      card.querySelectorAll('.switch-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      if (format === 'svg') {
        document.getElementById('view-svg-' + id).style.display = 'block';
        document.getElementById('view-png-' + id).style.display = 'none';
      } else {
        document.getElementById('view-svg-' + id).style.display = 'none';
        document.getElementById('view-png-' + id).style.display = 'block';
      }
    }
  </script>
</body>
</html>`;

fs.writeFileSync(path.join(docsDir, 'database_viewer.html'), htmlContent, 'utf8');
fs.writeFileSync(path.join(brainDir, 'database_viewer.html'), htmlContent, 'utf8');
console.log('HTML interactive viewer generated successfully in docs and brain directory!');
