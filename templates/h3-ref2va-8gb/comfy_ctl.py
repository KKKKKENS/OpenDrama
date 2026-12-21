"""
Small ComfyUI control layer for the H3 Ref2VA 8GB runner.

Everything machine-specific comes from the runner config (see config.example.json);
there are no hard-coded user paths. Start/stop/restart are only used when you give
the runner a ComfyUI python + main.py; otherwise the runner expects ComfyUI to be
running already and never touches the process.
"""

from __future__ import annotations

import os
import shutil
import subprocess
import sys
import time

import requests

IS_WINDOWS = sys.platform == "win32"
# Hide console windows for background helpers on Windows (no-op elsewhere).
CREATE_NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0)
CREATE_NEW_PROCESS_GROUP = getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0)


class Comfy:
    def __init__(self, cfg: dict, log_dir: str):
        self.url = cfg.get("comfy_url", "http://127.0.0.1:8188").rstrip("/")
        self.python = cfg.get("comfy_python") or ""
        self.main = cfg.get("comfy_main") or ""
        self.args = list(cfg.get("comfy_args") or [])
        self.output_dir = cfg.get("comfy_output_dir") or ""
        self.input_dir = cfg.get("comfy_input_dir") or ""
        self.temp_dir = cfg.get("comfy_temp_dir") or ""
        self.log_dir = log_dir
        self.pid_file = os.path.join(log_dir, "comfyui_pid.txt")

    # ---------- status ----------
    def stats(self, timeout_s: float = 4.0) -> dict | None:
        try:
            r = requests.get(f"{self.url}/system_stats", timeout=timeout_s)
            return r.json() if r.status_code == 200 else None
        except requests.RequestException:
            return None

    def can_manage_process(self) -> bool:
        return bool(self.python and self.main and os.path.exists(self.python) and os.path.exists(self.main))

    def missing_nodes(self, class_types: set[str]) -> list[str]:
        """Return class types the server does not know (preflight before spending GPU time)."""
        try:
            info = requests.get(f"{self.url}/object_info", timeout=30).json()
        except requests.RequestException as e:
            raise RuntimeError(f"Could not read {self.url}/object_info: {e}")
        return sorted(c for c in class_types if c not in info)

    def free_vram(self) -> bool:
        try:
            r = requests.post(f"{self.url}/free", json={"unload_models": True, "free_memory": True}, timeout=20)
            print(f"[COMFY] /free -> {r.status_code}", flush=True)
            return r.status_code == 200
        except requests.RequestException as e:
            print(f"[COMFY] /free failed: {e}", flush=True)
            return False

    # ---------- process management (optional) ----------
    def start(self, wait_timeout_s: int = 240) -> dict:
        s = self.stats()
        if s is not None:
            return s
        if not self.can_manage_process():
            raise RuntimeError(
                f"ComfyUI is not reachable at {self.url}. Start it yourself, or set comfy_python and "
                "comfy_main in the config so the runner can start it in the background."
            )
        os.makedirs(self.log_dir, exist_ok=True)
        cmd = [self.python, self.main, *self.args]
        log_path = os.path.join(self.log_dir, "comfyui_server.log")
        print(f"[COMFY] Starting ComfyUI in the background (log: {log_path})", flush=True)
        log_f = open(log_path, "a", encoding="utf-8", errors="replace")
        kwargs: dict = dict(cwd=os.path.dirname(self.main), stdout=log_f, stderr=subprocess.STDOUT, close_fds=True)
        if IS_WINDOWS:
            si = subprocess.STARTUPINFO()
            si.dwFlags |= subprocess.STARTF_USESHOWWINDOW
            si.wShowWindow = 0  # SW_HIDE
            kwargs["startupinfo"] = si
            kwargs["creationflags"] = CREATE_NO_WINDOW | CREATE_NEW_PROCESS_GROUP
        else:
            kwargs["start_new_session"] = True
        proc = subprocess.Popen(cmd, **kwargs)
        log_f.close()
        with open(self.pid_file, "w", encoding="utf-8") as f:
            f.write(str(proc.pid))
        t0 = time.time()
        while time.time() - t0 < wait_timeout_s:
            s = self.stats(timeout_s=3.0)
            if s is not None:
                print(f"[COMFY] Ready after {time.time() - t0:.0f}s", flush=True)
                return s
            time.sleep(2.0)
        raise TimeoutError(f"ComfyUI did not come up within {wait_timeout_s}s; see {log_path}")

    def stop(self) -> None:
        """Stop only the ComfyUI process this runner started (tracked by its PID file)."""
        if not os.path.exists(self.pid_file):
            return
        try:
            pid = int(open(self.pid_file, encoding="utf-8").read().strip())
        except (OSError, ValueError):
            return
        print(f"[COMFY] Stopping ComfyUI PID {pid}", flush=True)
        if IS_WINDOWS:
            subprocess.run(["taskkill", "/F", "/T", "/PID", str(pid)], stdout=subprocess.DEVNULL,
                           stderr=subprocess.DEVNULL, creationflags=CREATE_NO_WINDOW)
        else:
            try:
                os.killpg(pid, 15)
            except OSError:
                pass
        try:
            os.remove(self.pid_file)
        except OSError:
            pass
        t0 = time.time()
        while time.time() - t0 < 15 and self.stats(timeout_s=1.5) is not None:
            time.sleep(0.5)

    def ensure(self) -> dict:
        return self.stats() or self.start()

    def restart(self, reason: str) -> dict:
        if not self.can_manage_process():
            print(f"[COMFY] Restart skipped ({reason}): runner does not manage the ComfyUI process", flush=True)
            return self.ensure()
        print(f"[COMFY] Restarting ComfyUI silently ({reason})", flush=True)
        self.stop()
        return self.start()

    # ---------- files ----------
    def upload_image(self, local_path: str, prefix: str) -> str:
        name = f"{prefix}{os.path.basename(local_path)}"
        with open(local_path, "rb") as f:
            r = requests.post(f"{self.url}/upload/image", files={"image": (name, f, "image/png")},
                              data={"overwrite": "true"}, timeout=60)
        r.raise_for_status()
        return r.json()["name"]

    def cleanup(self, output_subdir: str, input_prefix: str, clean_temp: bool = True) -> dict:
        """Remove ONLY this episode's ComfyUI output subfolder, temp files and uploaded copies."""
        removed_mb = 0.0

        def size_mb(p: str) -> float:
            if os.path.isfile(p):
                return os.path.getsize(p) / 1048576
            total = 0
            for root, _, files in os.walk(p):
                for fn in files:
                    try:
                        total += os.path.getsize(os.path.join(root, fn))
                    except OSError:
                        pass
            return total / 1048576

        if self.output_dir and output_subdir.strip("/\\"):
            base = os.path.abspath(self.output_dir)
            target = os.path.abspath(os.path.join(base, output_subdir.strip("/\\")))
            if not target.startswith(base + os.sep):
                raise ValueError(f"Refusing to clean outside the ComfyUI output folder: {target}")
            if os.path.isdir(target):
                removed_mb += size_mb(target)
                shutil.rmtree(target, ignore_errors=True)
        if clean_temp and self.temp_dir and os.path.isdir(self.temp_dir):
            for name in os.listdir(self.temp_dir):
                p = os.path.join(self.temp_dir, name)
                removed_mb += size_mb(p)
                shutil.rmtree(p, ignore_errors=True) if os.path.isdir(p) else os.remove(p)
        if self.input_dir and input_prefix and os.path.isdir(self.input_dir):
            for name in os.listdir(self.input_dir):
                p = os.path.join(self.input_dir, name)
                if name.startswith(input_prefix) and os.path.isfile(p):
                    removed_mb += size_mb(p)
                    os.remove(p)
        print(f"[CLEANUP] Reclaimed {removed_mb:.1f} MB", flush=True)
        return {"reclaimed_mb": round(removed_mb, 1)}
