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
  RotateCcw,
} from "lucide-react";
import "./studio.css";

type Clip = { name: string; url: string; video: boolean };
const demo: Clip[] = [7, 6, 5, 3, 2, 0, 4].map((id, i) => ({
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
  const pool = useRef(new Set<string>()),
    moving = useRef(-1);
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
  useEffect(
    () => () => pool.current.forEach((url) => URL.revokeObjectURL(url)),
    [],
  );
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
      video.current?.play().catch(() => play(false));
      return;
    }
    const id = setTimeout(advance, delay);
    return () => clearTimeout(id);
  }, [playing, current, index, delay]);
  function replace(next: Clip[]) {
    pool.current.forEach((url) => {
      if (!next.some((c) => c.url === url)) {
        URL.revokeObjectURL(url);
        pool.current.delete(url);
      }
    });
    set(next);
    jump(0);
    show("全部");
  }
  function upload(files: FileList) {
    const added = Array.from(files)
      .filter((f) => /^(image|video)\//.test(f.type))
      .map((f) => {
        const url = URL.createObjectURL(f);
        pool.current.add(url);
        return { url, name: f.name, video: f.type.startsWith("video/") };
      });
    if (!added.length) return notify("请选择照片或视频");
    if (!clips.length || sample) {
      replace(added);
      rename("未命名作品");
      write("");
      edit(["", ""]);
      open(0);
    } else {
      set([...clips, ...added]);
      jump(clips.length);
      show("全部");
    }
    notify("已导入 " + added.length + " 份本地素材");
  }
  function move(from: number, to: number) {
    if (!clips[from] || !clips[to]) return;
    const next = [...clips];
    next.splice(to, 0, next.splice(from, 1)[0]);
    set(next);
    jump(to);
  }
  function generate() {
    if (!idea.trim() || !clips.length)
      return notify("请添加素材并填写创作想法");
    if (drafts.some(Boolean) && !confirm("用演示文案替换现有的两份文案？"))
      return;
    const line =
      style === "轻快"
        ? "今天的好心情，从按下快门开始。"
        : style === "纪实"
          ? "回看这些画面，才发现那一天留下了这么多细节。"
          : style === "治愈"
            ? "让时间慢一点，再慢一点。"
            : "镜头亮起来的那一刻，故事就开始了。";
    edit([
      line +
        "\n\n" +
        (sample
          ? "船头轻轻划开湖面。等雾从山谷里散去，我们又听到了远处的海浪。"
          : "有些瞬间，回头看才知道有多珍贵。") +
        "\n\n把这一刻，留给以后。",
      title + "｜" + line + "\n\n#生活记录 #" + style,
    ]);
    open(1);
    switchTo(0);
    notify("已生成模板示例，未调用 AI 或剪辑视频");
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
        accept="image/*,video/*"
        onChange={(e) => {
          if (e.target.files) upload(e.target.files);
          e.target.value = "";
        }}
      />
      <header>
        <strong>
          <Aperture />
          Life Frame
        </strong>
        <label className="name">
          <input
            aria-label="作品名称"
            value={title}
            onChange={(e) => rename(e.target.value)}
            style={{
              width: Math.max(5, Math.min(16, title.length + 1)) + "em",
            }}
          />
          <Pencil />
        </label>
        <button className="download" onClick={save}>
          <Download />
          导出文案
        </button>
      </header>
      <main>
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
            {sample ? "导入照片或视频后替换示例" : "拖放到此处 · 刷新后清除"}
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
                    onClick={() => {
                      const next = clips.filter((x) => x !== c);
                      replace(next);
                      select(Math.max(0, next.indexOf(current)));
                    }}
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
          {!clips.length && (
            <button
              onClick={() => {
                replace(demo);
                write(prompt);
                rename("山海之间");
              }}
            >
              <RotateCcw />
              载入示例
            </button>
          )}
        </aside>
        <section>
          <div className="bar">
            <b>画布预览</b>
            {sample && <small>示例项目</small>}
            <select
              aria-label="画幅"
              value={ratio}
              onChange={(e) => aspect(e.target.value)}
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
                    onEnded={advance}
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
                  onChange={(e) => write(e.target.value)}
                  placeholder="描述想保留的瞬间、情绪和节奏…"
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
                    onClick={() => choose(v)}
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
                    onClick={() => time(d)}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <button className="generate" onClick={generate}>
                <Sparkles />
                生成文案草稿
              </button>
              <p>模板演示 · 暂未接入 AI 剪辑</p>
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
                aria-label="编辑文案"
                value={text}
                placeholder="在此输入文案…"
                onChange={(e) =>
                  edit(drafts.map((v, i) => (i === tab ? e.target.value : v)))
                }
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
              <p>文案仅保存在当前页面</p>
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
      {msg && <output>{msg}</output>}
    </>
  );
}
