import { base, request, type Project, type Asset, type Studio } from "./api";
import { useEffect, useRef, useState } from "react";
import {
  Aperture,
  Upload,
  Download,
  Sparkles,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Maximize,
  Copy,
  X,
  Film,
  Images,
  ChevronLeft,
  ChevronRight,
  Plus,
  Check,
  Pencil,
  SlidersHorizontal,
  Captions,
  Video,
} from "lucide-react";
import "./studio.css";

type Clip = { id: string; name: string; url: string; video: boolean };
const demo: Clip[] = [7, 6, 5, 3, 2, 0, 4].map((id, i) => ({
  id: String(id),
  name: [
    "湖上泛舟",
    "山谷远眺",
    "雾中山脊",
    "日落时分",
    "浪花特写",
    "傍晚海岸",
    "清晨沙滩",
  ][i],
  url: "/demo/" + id + ".jpg",
  video: false,
}));
const prompt =
  "把这次旅行剪成一支有电影感的短片，从湖面出发，穿过山谷，最后停在海边。文案自然一点，留一些空白。";
function Media({ clip }: { clip: Clip }) {
  return clip.video ? (
    <video src={clip.url} muted preload="metadata" />
  ) : (
    <img draggable={false} src={clip.url} alt={clip.name} />
  );
}
export default function App() {
  const [clips, set] = useState(demo),
    [index, select] = useState(0),
    [playing, play] = useState(false);
  const [title, rename] = useState("山海之间"),
    [idea, write] = useState(prompt),
    [style, choose] = useState("电影感");
  const [duration, time] = useState("30 秒"),
    [ratio, aspect] = useState("16:9"),
    [panel, open] = useState(0);
  const [drafts, edit] = useState([
      "船头划开湖面，山的倒影跟着晃了晃。",
      "从山间到海边，收集了一路的风。",
    ]),
    [tab, switchTo] = useState(0);
  const [msg, notify] = useState(""),
    [drag, hover] = useState(false),
    [filter, show] = useState("全部");
  const picker = useRef<HTMLInputElement>(null),
    screen = useRef<HTMLDivElement>(null),
    video = useRef<HTMLVideoElement>(null);
  const moving = useRef(-1);
  const current = clips[index],
    sample = current?.url.startsWith("/demo/"),
    text = drafts[tab];
  const delay = (parseInt(duration) * 1000) / Math.max(1, clips.length);
  function jump(i: number) {
    select(i);
    play(false);
  }
  function advance() {
    if (index + 1 < clips.length) select(index + 1);
    else play(false);
  }
  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(() => notify(""), 3200);
    return () => clearTimeout(id);
  }, [msg]);
  useEffect(() => {
    if (!playing) {
      video.current?.pause();
      return;
    }
    if (current?.video) {
      if (video.current?.ended) video.current.currentTime = 0;
      video.current?.play().catch(() => play(false));
    }
    const id = setTimeout(advance, delay);
    return () => clearTimeout(id);
  }, [playing, current, index, delay]);
  function replace(next: Clip[]) {
    set(next);
    jump(0);
    show("全部");
  }
  const [project, setProject] = useState("");
  const [projects, list] = useState<Project[]>([]);
  const [busy, setBusy] = useState("");
  const [dirty, mark] = useState(false);
  const locked = useRef(false);

  async function run(label: string, action: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true;
    setBusy(label);
    notify("");
    play(false);
    try {
      await action();
    } catch (e) {
      notify(e instanceof TypeError ? "请先启动后端服务" : (e as Error).message);
    } finally {
      locked.current = false;
      setBusy("");
    }
  }

  function clip(id: string, a: Asset): Clip {
    return { id: a.id, name: a.original_name, video: a.media_type === "video",
      url: base + "/" + id + "/assets/" + a.id + "/content" };
  }

  function activate(id: string) {
    setProject(id);
    history.replaceState(null, "", location.pathname + (id ? "#" + id : ""));
  }

  async function load(id: string) {
    if (dirty && !confirm("放弃尚未保存的修改？")) return;
    if (!id) {
      activate("");
      replace([]);
      rename("未命名作品");
      write("");
      edit(["", ""]);
      time("30 秒");
      choose("电影感");
      aspect("16:9");
    } else {
      const [p, items] = await Promise.all([
        request<Project>("/" + id), request<Asset[]>("/" + id + "/assets"),
      ]);
      const st = p.studio;
      const position = (a: Asset) => st.order.includes(a.id) ? st.order.indexOf(a.id) : Infinity;
      replace(items.sort((a,b) => position(a) - position(b)).map(a => clip(id, a)));
      activate(id);
      rename(p.title);
      write(p.intent);
      choose(st.style);
      aspect(st.ratio);
      time(st.duration + " 秒");
      edit([st.narration, st.caption]);
    }
    mark(false);
    open(0);
    switchTo(0);
  }

  useEffect(() => {
    void run("读取项目…", async () => {
      const all = await request<Project[]>("");
      list(all);
      const id = location.hash.slice(1);
      if (all.some(p => p.id === id)) await load(id);
    });
  }, []);
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) { e.preventDefault(); e.returnValue = true; }
    if (dirty) window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function create() {
    const p = await request<Project>("", "POST", {
      title: sample && title === "山海之间" ? "未命名作品" : title.trim() || "未命名作品",
      intent: sample && idea === prompt ? "" : idea
    });
    list(prev => [p, ...prev]);
    activate(p.id);
    if (sample) {
      replace([]);
      rename(p.title);
      write(p.intent);
      edit(["", ""]);
      open(0);
      mark(false);
    }
    return p.id;
  }

  async function persist(id = project, items = clips) {
    if (!id) id = await create();
    const p = await request<Project>("/" + id, "PUT", {
      title: title.trim() || "未命名作品", intent: idea,
      studio: { style, ratio, duration: parseInt(duration), order: items.map(c => c.id),
        narration: drafts[0], caption: drafts[1] }
    });
    rename(p.title);
    list(prev => prev.map(item => item.id === id ? p : item));
    mark(false);
  }

  function upload(files: FileList) {
    const batch = Array.from(files);
    if (!batch.length) return;
    void run("上传中…", async () => {
      const id = project || await create();
      const next = sample ? [] : [...clips];
      const start = next.length;
      for (const [i, file] of batch.entries()) {
        setBusy("上传 " + (i + 1) + " / " + batch.length);
        const body = new FormData();
        body.append("file", file);
        const a = await request<Asset>("/" + id + "/assets", "POST", body);
        next.push(clip(id, a));
        set([...next]);
        jump(start);
        show("全部");
      }
      if (sample) {
        const p = await request<Project>("/" + id);
        await request("/" + id, "PUT", { ...p, studio: { ...p.studio, ratio, style,
          duration: parseInt(duration), order: next.map(c => c.id) } });
      } else await persist(id, next);
      notify("已上传 " + batch.length + " 份素材");
    });
  }

  function remove(c: Clip) {
    if (project && !confirm("从项目和本地存储中删除「" + c.name + "」？")) return;
    void run("移除中…", async () => {
      if (project) await request("/" + project + "/assets/" + c.id, "DELETE");
      const next = clips.filter(x => x !== c);
      replace(next);
      select(Math.max(0, next.indexOf(current)));
    });
  }

  function generate() {
    if (!project || !idea.trim() || !clips.length) return notify("请导入自己的素材并填写创作想法");
    if (drafts.some(Boolean) && !confirm("重新生成会替换两份文案，继续吗？")) return;
    void run("生成草稿…", async () => {
      await persist();
      const st = await request<Studio>("/" + project + "/draft", "POST");
      edit([st.narration, st.caption]);
      open(1);
      switchTo(0);
      notify("已生成并保存草稿");
    });
  }

  function renderVideo() {
    void run("正在导出无声视频…", async () => {
      await persist();
      const blob = await request<Blob>("/" + project + "/export", "POST");
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = title + ".mp4";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    });
  }
  function move(from: number, to: number) {
    if (!clips[from] || !clips[to]) return;
    const next = [...clips];
    next.splice(to, 0, next.splice(from, 1)[0]);
    set(next);
    jump(to);
    mark(true);
  }
  function save() {
    if (!text.trim()) {
      open(1);
      return notify("请先填写文案");
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([text], { type: "text/plain;charset=utf-8" }),
    );
    a.download = (title || "未命名") + (tab ? "发布文案" : "旁白") + ".txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <>
      <input
        ref={picker}
        hidden
        multiple
        type="file"
        accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"
        onChange={(e) => {
          if (e.target.files) upload(e.target.files);
          e.target.value = "";
        }}
      />
      <header inert={!!busy}>
        <strong>
          <Aperture />
          Life Frame
        </strong>
        <select className="projects" aria-label="切换项目" value={project || "local"}
          onChange={e => {
            const id = e.target.value;
            void run("打开项目…", () => load(id));
          }}>
          {!project && <option value="local" disabled>{sample ? "示例项目" : "新作品"}</option>}
          <option value="">＋ 新建作品</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.title} · {p.id.slice(0,4)}</option>)}
        </select>
        <label className="name">
          <input
            aria-label="作品名称" maxLength={160}
            value={title}
            onChange={(e) => { rename(e.target.value); mark(true); }}
            style={{
              width: Math.max(5, Math.min(16, title.length + 1)) + "em",
            }}
          />
          <Pencil />
        </label>
        <button className="store" disabled={!!sample} onClick={() => run("保存中…", async () => {
          await persist();
          notify("项目已保存");
        })}>保存{dirty && !sample ? " *" : ""}</button>
        <button className="download" onClick={save}>
          <Download />
          导出文案
        </button>
        <button className="movie" disabled={!project || !clips.length} onClick={renderVideo}
          title="均分时长，导出无声 MP4">导出 MP4</button>
      </header>
      <main inert={!!busy}>
        <aside
          onDragOver={(e) => {
            e.preventDefault();
            hover(true);
          }}
          onDragLeave={() => hover(false)}
          onDrop={(e) => {
            e.preventDefault();
            hover(false);
            upload(e.dataTransfer.files);
          }}
        >
          <h2>
            <Images />
            素材库 <small>{clips.length}</small>
          </h2>
          <button
            className={"import " + (drag ? "over" : "")}
            onClick={() => picker.current?.click()}
          >
            <Upload />
            导入素材
          </button>
          <p>
            {sample ? "导入照片或视频后替换示例" : "拖放上传 · 单个文件 ≤ 512 MB"}
          </p>
          <nav>
            {["全部", "照片", "视频"].map((f, i) => (
              <button
                key={f}
                className={filter === f ? "on" : ""}
                onClick={() => show(f)}
              >
                {f}
              </button>
            ))}
          </nav>
          <div className="grid">
            {clips.map((c, i) =>
              filter === "全部" || filter === (c.video ? "视频" : "照片") ? (
                <article key={c.url}>
                  <button
                    className={i === index ? "thumb active" : "thumb"}
                    onClick={() => jump(i)}
                  >
                    <Media clip={c} />
                    {c.video && <Video />}
                  </button>
                  <button
                    className="remove"
                    aria-label={"移除" + c.name}
                    onClick={() => remove(c)}
                  >
                    <X />
                  </button>
                  <span title={c.name}>{c.name}</span>
                </article>
              ) : null,
            )}
          </div>
          {!clips.some(
            (c) => filter === "全部" || filter === (c.video ? "视频" : "照片"),
          ) && <p>暂无匹配素材</p>}
        </aside>
        <section>
          <div className="bar">
            <b>画布预览</b>
            {sample && <small>示例项目</small>}
            <select
              aria-label="画幅"
              value={ratio}
              onChange={(e) => { aspect(e.target.value); mark(true); }}
            >
              {["16:9", "9:16", "1:1"].map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </div>
          <div className="stage" ref={screen}>
            <div
              className="canvas"
              style={{
                aspectRatio: ratio.replace(":", "/"),
                width:
                  "min(100%, " +
                  { "16:9": 177.77, "9:16": 56.25, "1:1": 100 }[ratio] +
                  "cqh)",
              }}
            >
              {current ? (
                current.video ? (
                  <video
                    ref={video}
                    key={current.url}
                    src={current.url}
                    controls
                    onPlay={() => play(true)}
                    onPause={(e) => {
                      if (!e.currentTarget.ended) play(false);
                    }}
                  />
                ) : (
                  <Media clip={current} />
                )
              ) : (
                <button onClick={() => picker.current?.click()}>
                  <Plus />
                  添加第一份素材
                </button>
              )}
            </div>
          </div>
          <div className="controls">
            <span>
              {current ? index + 1 : 0} / {clips.length}
            </span>
            <button
              aria-label="上一镜"
              disabled={!index}
              onClick={() => jump(index - 1)}
            >
              <SkipBack />
            </button>
            <button
              className="play"
              aria-label="播放或暂停"
              disabled={!current}
              onClick={() => play(!playing)}
            >
              {playing ? <Pause /> : <Play />}
            </button>
            <button
              aria-label="下一镜"
              disabled={index >= clips.length - 1}
              onClick={() => jump(index + 1)}
            >
              <SkipForward />
            </button>
            <button
              aria-label="全屏"
              onClick={() => screen.current?.requestFullscreen()}
            >
              <Maximize />
            </button>
          </div>
        </section>
        <aside className="right">
          <nav>
            {["创作设置", "文案编辑"].map((n, i) => (
              <button
                key={n}
                className={panel === i ? "on" : ""}
                onClick={() => open(i)}
              >
                {i ? <Captions /> : <SlidersHorizontal />}
                {n}
              </button>
            ))}
          </nav>
          {!panel ? (
            <>
              <h3>创作想法</h3>
              <div className="field">
                <textarea
                  aria-label="创作想法"
                  maxLength={500}
                  value={idea}
                  onChange={(e) => { write(e.target.value); mark(true); }}
                  placeholder="用自己的话写下经历，作为旁白正文…"
                />
                <small>{idea.length} / 500</small>
              </div>
              <h3>叙事风格</h3>
              <div className="styles">
                {["电影感", "治愈", "轻快", "纪实"].map((v, i) => (
                  <button
                    key={v}
                    style={{
                      backgroundImage:
                        "linear-gradient(transparent,#000b),url(" +
                        demo[[0, 2, 6, 3][i]].url +
                        ")",
                    }}
                    className={v === style ? "active" : ""}
                    onClick={() => { choose(v); mark(true); }}
                  >
                    {v}
                    {v === style && <Check />}
                  </button>
                ))}
              </div>
              <h3>目标时长</h3>
              <div className="choices">
                {["30 秒", "60 秒", "90 秒"].map((d) => (
                  <button
                    key={d}
                    className={duration === d ? "on" : ""}
                    onClick={() => { time(d); mark(true); }}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <button className="generate" onClick={generate}>
                <Sparkles />
                生成文案草稿
              </button>
              <p>本地模板 · 导出均分时长，无声无字幕</p>
            </>
          ) : (
            <>
              <h3>文案类型</h3>
              <div className="choices">
                {["旁白", "发布文案"].map((t, i) => (
                  <button
                    key={t}
                    className={i === tab ? "on" : ""}
                    onClick={() => switchTo(i)}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <textarea
                className="editor"
                aria-label="编辑文案" maxLength={20000}
                value={text}
                placeholder="在此输入文案…"
                onChange={(e) => { edit(drafts.map((v, i) => (i === tab ? e.target.value : v))); mark(true); }}
              />
              <button
                className="generate"
                disabled={!text}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(text);
                    notify("已复制");
                  } catch {
                    notify("请手动选择文案复制");
                  }
                }}
              >
                <Copy />
                复制当前文案
              </button>
              <p>修改后点击顶部保存</p>
            </>
          )}
        </aside>
        <footer>
          <div className="bar">
            <Film />
            <b>分镜序列</b>
            <small>拖动调整顺序</small>
            <button disabled={!index} onClick={() => move(index, index - 1)}>
              <ChevronLeft />
              前移
            </button>
            <button
              disabled={index >= clips.length - 1}
              onClick={() => move(index, index + 1)}
            >
              后移
              <ChevronRight />
            </button>
          </div>
          <div className="strip">
            {clips.map((c, i) => (
              <button
                draggable
                key={c.url}
                onDragStart={() => (moving.current = i)}
                onDragEnd={() => (moving.current = -1)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => move(moving.current, i)}
                className={i === index ? "active" : ""}
                onClick={() => jump(i)}
              >
                <Media clip={c} />
                <em>{String(i + 1).padStart(2, "0")}</em>
              </button>
            ))}
            <button
              aria-label="添加素材"
              onClick={() => picker.current?.click()}
            >
              <Plus />
            </button>
          </div>
        </footer>
      </main>
      {(busy || msg) && <output>{busy || msg}</output>}
    </>
  );
}
