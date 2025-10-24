/*
A4 Math PDF Editor
Single-file React component (replace src/App.jsx) — includes CSS injected via a <style> tag so you don't need a separate App.css.

Features:
- Right half: large editor textarea (monospace) for writing markdown-like content
- Left half: A4 preview (210mm x 297mm) that updates live
- Custom markup:
  - **bold** works (standard markdown)
  - __underline__ -> renders as underlined text (custom behavior)
  - ##...## -> wraps content into a problem box (custom behavior)
  - $$...$$ and inline math supported via remark-math + rehype-katex
- Export to A4 PDF using html2canvas + jsPDF
- Uses react-markdown, remark-gfm, remark-math, rehype-katex, rehype-raw

Install dependencies in your project folder first:

npm install react-markdown remark-gfm remark-math rehype-katex rehype-raw katex html2canvas jspdf

Then replace src/App.jsx with this file and run:

npm run dev

*/

import React, { useRef, useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeRaw from "rehype-raw";
import "katex/dist/katex.min.css";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

export default function App() {
  const [text, setText] = useState(`# サンプル問題集

**太字の例:** **重要**

__下線の例__

##問題1##
次の式を計算せよ。

$$\int_0^1 x^2 \, dx$$

##問題2##
画像の挿入例:

![](https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/Circle_-_black_simple.svg/768px-Circle_-_black_simple.svg.png)


`);

  const previewRef = useRef(null);

  // Preprocess custom markup before feeding to ReactMarkdown
  const preprocess = (raw) => {
    let s = raw;
    // ##...## -> problem box
    s = s.replace(/##([\s\S]*?)##/g, (m, p1) => `\n<div class="problem-box">${p1.trim()}</div>\n`);
    // __text__ -> <u>text</u>
    // Avoid interfering with markdown bold (**) by using a negative lookahead/lookbehind for **
    s = s.replace(/__([^_]+?)__/g, (m, p1) => `<u>${p1}</u>`);
    return s;
  };

  const handleExportPDF = async () => {
  if (!previewRef.current) return;

  // html2canvasで高解像度キャプチャ
  const canvas = await html2canvas(previewRef.current, { scale: 3, useCORS: true });
  const imgData = canvas.toDataURL("image/png");

  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const pageWidth = pdf.internal.pageSize.getWidth();   // 210mm
  const pageHeight = pdf.internal.pageSize.getHeight(); // 297mm

  // キャンバスの縦横比
  const imgWidthPx = canvas.width;
  const imgHeightPx = canvas.height;
  const ratio = imgWidthPx / imgHeightPx;

  // A4の縦横比
  const a4Ratio = pageWidth / pageHeight;

  let renderWidth, renderHeight;
  if (ratio > a4Ratio) {
    // 横長 → 幅いっぱいに合わせる
    renderWidth = pageWidth;
    renderHeight = pageWidth / ratio;
  } else {
    // 縦長 → 高さいっぱいに合わせる
    renderHeight = pageHeight;
    renderWidth = pageHeight * ratio;
  }

  // 中央に配置
  const marginX = (pageWidth - renderWidth) / 2;
  const marginY = (pageHeight - renderHeight) / 2;

  pdf.addImage(imgData, "PNG", marginX, marginY, renderWidth, renderHeight);
  pdf.save("document.pdf");
};


  // auto-resize textarea rows based on content
  const textareaRef = useRef(null);
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "0px";
    ta.style.height = Math.min(window.innerHeight - 120, ta.scrollHeight) + "px";
  }, [text]);

  return (
    <div style={{ height: "100vh", fontFamily: 'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial' }}>
      {/* Inject styles locally so there's no extra CSS file needed */}
      <style>{`
        :root{ --bg:#f3f4f6; --panel:#ffffff; --accent:#2563eb; }
        *{ box-sizing: border-box; }
        body, html, #root { height: 100%; }
        .app-split { display:flex; height:100vh; gap:24px; padding:16px; background:var(--bg); }
        /* Left: preview */
        .preview-wrap { flex:1; display:flex; align-items:center; justify-content:center; overflow:auto; }
        .a4 { width:210mm; height:297mm; background:var(--panel); box-shadow:0 8px 24px rgba(0,0,0,0.12); padding:20mm; position:relative; }
        .a4 .generated-date { position:absolute; top:8mm; right:16mm; font-size:10px; color:#666; }
        .a4-content { width:100%; height:100%; overflow:auto; }

        /* Problem box rendered from ##...## */
        .problem-box { border:2px solid #374151; background:#f9fafb; border-radius:12px; padding:12px; margin:12px 0; box-shadow: 2px 2px 6px rgba(0,0,0,0.06); }

        /* Right: editor */
        .editor { width:48%; display:flex; flex-direction:column; border-left:1px solid rgba(0,0,0,0.06); }
        .editor-header { padding:12px 16px; display:flex; gap:12px; align-items:center; justify-content:space-between; background:transparent; }
        .editor-main { padding:16px; flex:1; display:flex; flex-direction:column; }
        textarea.editor-ta { width:100%; resize:none; padding:18px; border:1px solid rgba(0,0,0,0.08); border-radius:8px; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, "Roboto Mono", monospace; font-size:14px; line-height:1.6; background:#fff; }
        .controls { display:flex; gap:8px; margin-top:12px; }
        .btn { padding:10px 14px; border-radius:8px; border:none; cursor:pointer; font-weight:600; }
        .btn.primary { background:var(--accent); color:#fff; }
        .btn.ghost { background:transparent; border:1px solid rgba(0,0,0,0.06); }

        /* Markdown content styles inside A4 */
        .a4-content h1 { font-size:20px; margin-bottom:8px; }
        .a4-content p { margin:8px 0; color:#111827; }
        .a4-content strong { font-weight:700; }
        .a4-content u { text-decoration: underline; text-decoration-thickness: 2px; }
        .a4-content img { max-width:100%; display:block; margin:10px auto; border:1px solid #e5e7eb; }

        /* make math blocks a bit larger */
        .katex-display { margin:8px 0; }

        @media (max-width: 900px) {
          .app-split { flex-direction:column; padding:8px; }
          .editor { width:100%; height:40vh; }
          .preview-wrap { order: -1; }
        }
      `}</style>

      <div className="app-split">
        {/* Left preview */}
        <div className="preview-wrap">
          <div className="a4" ref={previewRef} id="a4-preview">
            <div className="generated-date">Generated: {new Date().toLocaleString()}</div>
            <div className="a4-content">
              <ReactMarkdown
                children={preprocess(text)}
                remarkPlugins={[remarkGfm, remarkMath]}
                rehypePlugins={[rehypeKatex, rehypeRaw]}
                components={{
                  // default mapping; images and headings will render fine
                }}
              />
            </div>
          </div>
        </div>

        {/* Right editor */}
        <div className="editor">
          <div className="editor-header">
            <div style={{ fontWeight:700 }}>Editor</div>
            <div style={{ display: 'flex', gap:8 }}>
              <button className="btn ghost" onClick={() => setText('')}>Clear</button>
              <button className="btn primary" onClick={handleExportPDF}>Export PDF</button>
            </div>
          </div>

          <div className="editor-main">
            <textarea
              ref={textareaRef}
              className="editor-ta"
              value={text}
              onChange={(e) => setText(e.target.value)}
              spellCheck={false}
            />

            <div className="controls">
              <button className="btn ghost" onClick={() => setText(text + '\n\n**強調**')}>Add Bold</button>
              <button className="btn ghost" onClick={() => setText(text + '\n\n__下線__')}>Add Underline</button>
              <button className="btn ghost" onClick={() => setText(text + '\n\n##問題例##\nここに問題文を入力')}>Add Problem Box</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
