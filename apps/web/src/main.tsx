// Web 挂载入口。当前展示占位页，后续在 app 层装配路由与全局 Provider。
import React from 'react';
import { createRoot } from 'react-dom/client';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <main>
      <h1>Life Frame</h1>
      <p>AI 生活影像创作平台 · 项目骨架</p>
    </main>
  </React.StrictMode>,
);
