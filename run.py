"""Run this file in the IDE to start Life Frame locally."""
import shutil
import subprocess
import time
import webbrowser
from pathlib import Path
from urllib.request import build_opener, ProxyHandler
from urllib.error import HTTPError, URLError

ROOT = Path(__file__).resolve().parent
WEB = ROOT / "apps/web"
PYTHON = ROOT / "life-frame/Scripts/python.exe"
API_URL = "http://127.0.0.1:8000/openapi.json"
WEB_URL = "http://localhost:5173/"
local_http = build_opener(ProxyHandler({}))


def running(url, signature):
    try:
        with local_http.open(url, timeout=2) as response:
            if signature in response.read():
                return True
    except HTTPError as error:
        raise RuntimeError(f"地址已被其他服务占用 {url}") from error
    except (URLError, TimeoutError):
        return False
    raise RuntimeError(f"地址已被其他服务占用 {url}")


def prepare_database():
    configured = subprocess.run(
        [PYTHON, "-c", "from dotenv import load_dotenv; import os; load_dotenv('.env'); "
         "print(bool(os.getenv('DATABASE_URL')))"],
        cwd=ROOT, stdout=subprocess.PIPE, check=True, text=True,
    )
    if configured.stdout.strip() != "True":
        print("正在启动本地 PostgreSQL…", flush=True)
        if subprocess.run(["docker", "info"], stdout=subprocess.DEVNULL,
                          stderr=subprocess.DEVNULL).returncode:
            subprocess.run(["docker", "desktop", "start", "--timeout", "120"], check=True)
        subprocess.run(["docker", "compose", "-f", "infra/compose.yaml",
                        "up", "-d", "--wait", "postgres"], cwd=ROOT, check=True)
    subprocess.run([PYTHON, "-m", "alembic", "upgrade", "head"], cwd=ROOT, check=True)


def launch(children, command, cwd, url, signature):
    process = subprocess.Popen(command, cwd=cwd)
    children.append(process)
    deadline = time.monotonic() + 45
    while process.poll() is None and time.monotonic() < deadline:
        if running(url, signature):
            return
        time.sleep(0.4)
    raise RuntimeError(f"服务未能启动，请查看上方日志 {url}")


def main():
    children = []
    try:
        api_ready = running(API_URL, b"Life Frame API")
        web_ready = running(WEB_URL, b"<title>Life Frame</title>")
        if not api_ready:
            prepare_database()
            launch(children, [PYTHON, "-m", "uvicorn", "lifeframe.main:app",
                              "--app-dir", "services/backend/src", "--port", "8000"],
                   ROOT, API_URL, b"Life Frame API")
        if not web_ready:
            node = shutil.which("node")
            vite = WEB / "node_modules/vite/bin/vite.js"
            if not node or not vite.exists():
                raise RuntimeError("请安装 Node.js 并在项目根目录执行 pnpm install")
            launch(children, [node, vite, "--port", "5173", "--strictPort"],
                   WEB, WEB_URL, b"<title>Life Frame</title>")
        print("Life Frame 已就绪", WEB_URL, flush=True)
        webbrowser.open(WEB_URL)
        while children:
            if any(child.poll() is not None for child in children):
                raise RuntimeError("服务进程已退出，请查看上方日志")
            time.sleep(0.5)
    finally:
        for child in reversed(children):
            if child.poll() is None:
                child.terminate()
                try:
                    child.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    child.kill()
                    child.wait()


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        pass
    except (OSError, RuntimeError, subprocess.CalledProcessError) as error:
        raise SystemExit(f"启动失败 {error}") from error
