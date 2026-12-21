import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { installLocalApi } from './localApi.js'

// 纯前端模式：部署到 GitHub Pages（无后端）时启用本地 API 适配层（localStorage 模拟数据）
// 判断依据：显式环境变量 VITE_STATIC_MODE=true，或当前域名为 github.io / *.pages.dev
const isStaticHost = typeof window !== 'undefined' && (
  window.location.hostname.endsWith('github.io') ||
  window.location.hostname.endsWith('.pages.dev') ||
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
    new URLSearchParams(window.location.search).get('static') === '1'
);
if (import.meta.env.VITE_STATIC_MODE === 'true' || isStaticHost) {
  installLocalApi();
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
