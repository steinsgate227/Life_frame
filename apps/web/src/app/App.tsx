import { useEffect, useRef, useState } from 'react';
import './studio.css';

type Asset = { id: string; name: string; url: string; video: boolean };
const initialIdea = '把这次旅行剪成一支温暖的生活短片，保留朋友之间自然的互动。节奏轻快一些，结尾慢下来。';

/** Browser-local prototype: media stays on this device; demo generation never calls AI. */
export default function App() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [selected, setSelected] = useState('');
  const [idea, setIdea] = useState(initialIdea);
  const [duration, setDuration] = useState('60 秒');
  const [ratio, setRatio] = useState('16:9');
  const [style, setStyle] = useState('生活纪实');
  const [tab, setTab] = useState('旁白文案');
  const [copy, setCopy] = useState('');
  const [publishCopy, setPublishCopy] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const urls = useRef(new Set<string>());
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => { urls.current.forEach(URL.revokeObjectURL); clearTimeout(timer.current); }, []);
  const current = assets.find(a => a.id === selected) ?? assets[0];
  function upload(files: FileList | null) {
    if (!files) return;
    const accepted = Array.from(files).filter(f => /^(image|video)\//.test(f.type));
    const added = accepted.map(f => { const url = URL.createObjectURL(f); urls.current.add(url); return { id: crypto.randomUUID(), name: f.name, url, video: f.type.startsWith('video/') }; });
    setAssets(a => [...a, ...added]); if (added.length) setSelected(added[0].id);
    setNotice(accepted.length === files.length ? `已添加 ${added.length} 份素材，仅保存在当前页面` : '部分文件格式不支持，请选择照片或视频');
  }
  function remove(id: string) { const a = assets.find(x => x.id === id); if (a) { URL.revokeObjectURL(a.url); urls.current.delete(a.url); } setAssets(a => a.filter(x => x.id !== id)); }
  function generate() {
    if (!assets.length || !idea.trim()) { setNotice('请先上传素材并填写创作想法'); return; }
    setBusy(true);
    timer.current = setTimeout(() => { setCopy(`【演示文案 · 未调用 AI】\n\n创作方向：${idea.trim()}\n\n开场｜把平凡的一天，留给值得记住的人。\n\n展开｜有些瞬间没有提前安排，却成为后来最想重看的画面。一路上的笑声、停留和相遇，都藏在这些记录里。\n\n结尾｜我们把日子过成回忆，也把回忆留给下一次相见。\n\n建议：使用 ${assets.length} 份素材，目标 ${duration}，${ratio} 画幅，${style} 风格。\n\n此内容是固定结构的界面演示，尚未分析素材，也未生成剪辑视频。`); setPublishCopy(`【发布文案演示】\n把普通的日子，过成值得回看的故事。\n\n${idea}`); setBusy(false); setNotice('演示草稿已就绪，可编辑文案；实际剪辑服务待接入'); }, 900);
  }
  function download() { const url = URL.createObjectURL(new Blob([tab === '旁白文案' ? copy : publishCopy], { type: 'text/plain;charset=utf-8' })); const a = document.createElement('a'); a.href = url; a.download = 'LifeFrame-创作文案.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
  return <div className="workspace">
    <aside className="rail"><a className="brand" href="#" aria-label="Life Frame 首页">lf<span>✦</span></a><div className="rail-item active">◈<small>创作</small></div><div className="rail-bottom">LF</div></aside>
    <div className="shell">
      <header><div className="breadcrumb">工作空间 <span>/</span> <b>新的生活故事</b><span className="draft">草稿</span></div><span className="local-tag"><i/> 本地创作</span></header>
      <main>
        <section className="heading"><div><div className="eyebrow">YOUR LIFE, YOUR STORY</div><h1>让生活片段，<span>成为故事。</span></h1><p>放入你的影像，说说你的想法。剩下的，我们一起创作。</p></div><div className="edition">创作工作台 <span>01 / STUDIO</span></div></section>
        <div className="studio-grid">
          <section className="panel materials"><div className="panel-title"><h2><span>01</span> 我的素材</h2><span className="count">{assets.length} 份</span></div>
            <input ref={input} type="file" accept="image/*,video/*" multiple hidden onChange={e => { upload(e.target.files); e.target.value = ''; }}/>
            <button className="dropzone" onClick={() => input.current?.click()} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); upload(e.dataTransfer.files); }}><span className="upload-icon">↥</span><b>把生活放进来</b><span>拖入照片、视频，或点击上传</span><small>照片与视频可混合选择</small></button>
            <div className="asset-list">{assets.map((a, i) => <div className={`asset ${current?.id === a.id ? 'chosen' : ''}`} key={a.id}><button className="asset-select" onClick={() => setSelected(a.id)}>{a.video ? <video src={a.url} muted preload="metadata"/> : <img src={a.url} alt=""/>}<span><b>{a.name}</b><small>{a.video ? '视频' : '照片'} · 素材 {String(i+1).padStart(2,'0')}</small></span></button><button className="remove" aria-label={`移除 ${a.name}`} onClick={() => remove(a.id)}>×</button></div>)}</div>
            {!assets.length && <div className="empty-list"><span>▧</span><p>故事，从第一份素材开始</p></div>}<div className="privacy">♧ 素材仅在当前浏览器预览，刷新后清除</div>
          </section>
          <section className="panel intent"><div className="panel-title"><h2><span>02</span> 你的创作想法</h2><span className="spark">✦</span></div><label className="field-label" htmlFor="idea">你想讲一个怎样的故事？</label><textarea id="idea" className="idea" value={idea} onChange={e => setIdea(e.target.value)} placeholder="说说发生了什么，你想保留哪些瞬间……"/><div className="suggestions">{['周末旅行','朋友聚会','校园日常'].map(t => <button key={t} onClick={() => setIdea(`用这些素材记录${t}，突出自然互动和现场氛围，文案真诚简短。`)}>＋ {t}</button>)}</div>
            <div className="divider"/><label className="field-label" htmlFor="style">作品风格</label><select id="style" value={style} onChange={e=>setStyle(e.target.value)}>{['生活纪实','温暖治愈','轻快活力','电影叙事'].map(x=><option key={x}>{x}</option>)}</select><div className="settings"><label>目标时长<select value={duration} onChange={e=>setDuration(e.target.value)}>{['30 秒','60 秒','90 秒'].map(x=><option key={x}>{x}</option>)}</select></label><label>画幅比例<select value={ratio} onChange={e=>setRatio(e.target.value)}>{['16:9','9:16','1:1'].map(x=><option key={x}>{x}</option>)}</select></label></div><div className="intent-bottom"><div className="demo-note">✧ 原型演示 · AI 剪辑服务待接入</div><button className="primary" disabled={busy} onClick={generate}>{busy ? '正在准备演示草稿…' : '✦ 生成创作草稿'}<span>↗</span></button></div>
          </section>
          <section className="panel result"><div className="panel-title"><h2><span>03</span> 作品预览</h2><span className="preview-badge">原始素材</span></div><div className="preview" style={{aspectRatio:ratio.replace(':','/')}}>{current ? current.video ? <video key={current.id} src={current.url} controls/> : <img src={current.url} alt={current.name}/> : <div className="preview-empty"><div className="frame-corners">▷</div><h3>你的故事，即将在这里发生</h3><p>上传素材，开始第一段创作</p></div>}</div><div className="preview-caption"><span>{current?.name ?? '等待添加素材'}</span><span>{ratio}</span></div><div className="copy-head"><div className="tabs">{['旁白文案','发布文案'].map(t=><button className={tab===t?'selected':''} onClick={()=>setTab(t)} key={t}>{t}</button>)}</div><button className="text-button" disabled={!copy} onClick={async()=>{try {await navigator.clipboard.writeText(tab === '旁白文案' ? copy : publishCopy);setNotice('文案已复制');} catch {setNotice('复制失败，可手动选中文案复制');}}}>复制 ↗</button></div><textarea className="copy-editor" aria-label={tab} value={tab === '旁白文案' ? copy : publishCopy} onChange={e => tab === '旁白文案' ? setCopy(e.target.value) : setPublishCopy(e.target.value)} placeholder="创作文案将在这里呈现，你也可以直接书写……"/><div className="result-bottom"><span>文案可直接编辑</span><button disabled={!copy} onClick={download}>下载文案 ↓</button></div></section>
        </div>
        <footer><span>Life Frame <i>·</i> 留住瞬间，也留住感受。</span><span>WEB STUDIO / PREVIEW</span></footer>
      </main>
      <div className="notice" role="status">{notice || '准备好了，就从上传素材开始吧。'}</div>
    </div>
  </div>;
}
