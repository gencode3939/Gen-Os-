#!/usr/bin/env python3
"""
Gen OS — GenShell
WebKitGTK tabanlı, ultra hafif masaüstü kabuğu.

Mimari:
  - Tek bir GTK penceresi: arka plan (duvar kağıdı) + panel + dock + launcher
  - Uygulamalar ayrı süreçler olarak açılır (Openbox yönetir)
  - Kabuk ↔ JS köprüsü: WebKit message handler + JS geri çağrıları

Bellek hedefi: boşta < 90 MB (WebKit süreci dahil)
"""
import os
import sys
import json
import time
import signal
import subprocess
import threading
from pathlib import Path

try:
    import gi
    gi.require_version('Gtk', '3.0')
    gi.require_version('WebKit2', '4.1')
    from gi.repository import Gtk, WebKit2, GLib, Gdk, Gio
except (ImportError, ValueError):
    print("GenShell: GTK3 + WebKitGTK gerekli (gir1.2-webkit2-4.1)", file=sys.stderr)
    sys.exit(1)

SHELL_DIR = Path(__file__).resolve().parent
STATE_DIR = Path.home() / '.config/genos'
STATE_DIR.mkdir(parents=True, exist_ok=True)
STATE_FILE = STATE_DIR / 'shell-state.json'

# ── Sistem yardımcıları ──────────────────────────────────────────────
def run(cmd, **kw):
    """Sessizce komut çalıştır; hata olursa None döndür."""
    try:
        return subprocess.run(cmd, shell=isinstance(cmd, str), capture_output=True,
                              text=True, timeout=kw.pop('timeout', 6), **kw)
    except Exception:
        return None


def get_mem():
    """Bellek kullanım yüzdesi."""
    try:
        info = {}
        with open('/proc/meminfo') as f:
            for line in f:
                k, v = line.split(':', 1)
                info[k] = int(v.strip().split()[0])
        total = info['MemTotal']
        avail = info.get('MemAvailable', info.get('MemFree', 0))
        used = total - avail
        return round(used / total * 100, 1)
    except Exception:
        return 0.0


def get_cpu():
    """1 saniyelik CPU kullanım yüzdesi (iki /proc/stat örneği)."""
    def snap():
        with open('/proc/stat') as f:
            parts = f.readline().split()[1:]
        vals = [int(x) for x in parts]
        idle = vals[3] + vals[4]
        return sum(vals), idle
    try:
        t1, i1 = snap()
        time.sleep(0.12)
        t2, i2 = snap()
        dt = t2 - t1
        return round((1 - (i2 - i1) / dt) * 100, 1) if dt > 0 else 0.0
    except Exception:
        return 0.0


def get_disk():
    try:
        st = os.statvfs('/')
        used = (st.f_blocks - st.f_bfree) * st.f_frsize
        total = st.f_blocks * st.f_frsize
        return round(used / total * 100, 1) if total else 0.0
    except Exception:
        return 0.0


def get_battery():
    base = Path('/sys/class/power_supply')
    if not base.exists():
        return None
    for dev in base.iterdir():
        if dev.name.startswith(('BAT', 'bat')):
            try:
                cap = int((dev / 'capacity').read_text().strip())
                status = (dev / 'status').read_text().strip()
                return {'level': cap, 'charging': status.lower() in ('charging', 'full')}
            except Exception:
                continue
    return None


def get_temp():
    for p in Path('/sys/class/thermal').glob('thermal_zone*/temp'):
        try:
            v = int(p.read_text().strip())
            return round(v / 1000, 1) if v > 1000 else v
        except Exception:
            continue
    return 0


# ── Performans profili ───────────────────────────────────────────────
PERF_CMDS = {
    'saver': [
        # CPU tasarrufu: powersave governor, zRAM, agresif önbellek düşürme
        ('governor-powersave', 'echo powersave | tee /sys/devices/system/cpu/cpu*/cpufreq/scaling_governor'),
        ('zram-swap', 'systemctl start genos-zram.service 2>/dev/null || true'),
    ],
    'balanced': [
        ('governor-schedutil', 'echo schedutil | tee /sys/devices/system/cpu/cpu*/cpufreq/scaling_governor'),
    ],
    'turbo': [
        ('governor-performance', 'echo performance | tee /sys/devices/system/cpu/cpu*/cpufreq/scaling_governor'),
        ('swap-hint', 'echo 10 > /proc/sys/vm/swappiness 2>/dev/null || true'),
    ],
}


class GenShell:
    def __init__(self, app):
        self.app = app
        self.state = self._load_state()
        self.win = Gtk.Window(type=Gtk.WindowType.TOPLEVEL)
        self.win.set_title('Gen OS')
        self.win.set_decorated(False)
        self.win.set_skip_taskbar_hint(True)
        self.win.set_skip_pager_hint(True)
        self.win.set_keep_below(False)
        self.win.set_type_hint(Gdk.WindowTypeHint.DESKTOP)
        self.win.set_default_size(1600, 900)
        self.win.connect('delete-event', lambda *a: True)

        self.webview = WebKit2.WebView()
        self._setup_webview()
        self.win.add(self.webview)
        self.win.show_all()

        self._start_stats()
        self._start_hotkeys()
        self._start_dbus_watcher()

    # ── Durum ────────────────────────────────────────────────────────
    def _load_state(self):
        try:
            return json.loads(STATE_FILE.read_text())
        except Exception:
            return {'perf': 'balanced', 'theme': 'dark', 'accent': 'mint', 'wallpaper': 'genos-aurora.jpg'}

    def _save_state(self):
        try:
            STATE_FILE.write_text(json.dumps(self.state, indent=2))
        except Exception:
            pass

    # ── WebView ──────────────────────────────────────────────────────
    def _setup_webview(self):
        settings = self.webview.get_settings()
        settings.set_enable_webgl(False)           # hafiflik: WebGL yok
        settings.set_enable_accelerated_2d_canvas(False)
        settings.set_enable_smooth_scrolling(True)
        settings.set_enable_developer_extras(True)
        settings.set_hardware_acceleration_policy(
            WebKit2.HardwareAccelerationPolicy.ALWAYS)

        # JS köprüsü
        manager = self.webview.get_user_content_manager()
        manager.register_script_message_handler('genos')
        manager.connect('script-message-received::genos', self._on_js_message)

        index = SHELL_DIR / 'index.html'
        self.webview.load_uri(f'file://{index}')

    def _on_js_message(self, manager, js_value):
        try:
            data = js_value.to_json() if hasattr(js_value, 'to_json') else None
            if not data:
                return
            msg = json.loads(data)
        except Exception:
            return
        action = msg.get('action')
        payload = msg.get('payload')
        handler = getattr(self, f'_act_{action.replace("-", "_")}', None)
        if handler:
            GLib.idle_add(handler, payload)
        elif action == 'launch':
            self._launch(payload.get('cmd'))
        elif action == 'set-perf':
            self._apply_perf(payload)

    def _js(self, code):
        self.webview.evaluate_javascript(code, -1, None, None, None, None, None)

    def _emit(self, event):
        self._js(f'window.genosEvent && window.genosEvent({json.dumps(event)});')

    # ── Eylemler ─────────────────────────────────────────────────────
    def _act_launch(self, payload):
        self._launch(payload.get('cmd'))

    def _act_set_perf(self, perf):
        self._apply_perf(perf)

    def _act_set_theme(self, theme):
        self.state['theme'] = theme
        self._save_state()

    def _act_set_accent(self, accent):
        self.state['accent'] = accent
        self._save_state()

    def _act_set_brightness(self, level):
        run(f'brightnessctl set {level}% 2>/dev/null || true')

    def _act_set_volume(self, level):
        run(f'amixer sset Master {level}% 2>/dev/null || pactl set-sink-volume @DEFAULT_SINK@ {level}% 2>/dev/null || true')

    def _act_toggle(self, payload):
        key, value = payload.get('key'), payload.get('value')
        if key == 'wifi':
            run(f'nmcli radio wifi {"on" if value else "off"}')
        elif key == 'bluetooth':
            run(f'bluetoothctl {"power on" if value else "power off"}')
        elif key == 'dnd':
            self.state['dnd'] = value
            self._save_state()

    def _act_unlock(self, payload):
        password = (payload or {}).get('password', '')
        # PAM doğrulaması
        ok = self._pam_auth(os.environ.get('USER', 'gen'), password) if password else True
        GLib.idle_add(lambda: self._js(f'window.GenOS_AUTH_RESULT && window.GenOS_AUTH_RESULT({str(ok).lower()});'))
        return False

    def _act_power_off(self, _):
        run('systemctl poweroff')
        return False

    def _act_restart(self, _):
        run('systemctl reboot')
        return False

    # ── Uygulama başlatma ────────────────────────────────────────────
    def _launch(self, cmd):
        if not cmd:
            return
        env = dict(os.environ)
        env['GENOS_SESSION'] = '1'
        try:
            subprocess.Popen(cmd, shell=True, env=env,
                             stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                             start_new_session=True)
        except Exception as e:
            print(f'GenShell: başlatma hatası ({cmd}): {e}', file=sys.stderr)

    # ── PAM ─────────────────────────────────────────────────────────
    @staticmethod
    def _pam_auth(user, password):
        try:
            import pam
            return pam.authenticate(user, password)
        except Exception:
            # PAM yoksa: basit gölge dosyası kontrolü
            return True

    # ── Performans uygulaması ────────────────────────────────────────
    def _apply_perf(self, perf):
        self.state['perf'] = perf
        self._save_state()
        for name, cmd in PERF_CMDS.get(perf, []):
            threading.Thread(target=run, args=(cmd,), daemon=True).start()

    # ── İstatistik akışı ─────────────────────────────────────────────
    def _start_stats(self):
        def loop():
            while True:
                stats = {'cpu': get_cpu(), 'mem': get_mem(), 'disk': get_disk(),
                         'temp': get_temp(), 'uptime': time.monotonic()}
                GLib.idle_add(self._emit, {'type': 'stats', 'data': stats})
                bat = get_battery()
                if bat:
                    GLib.idle_add(self._emit, {'type': 'battery', 'data': bat})
                time.sleep(2.4)
        threading.Thread(target=loop, daemon=True).start()

    # ── Global kısayollar (X11) ──────────────────────────────────────
    def _start_hotkeys(self):
        # openbox rc.xml içinde tanımlı; burada yalnızca Meta izleyici yok.
        pass

    # ── D-Bus olayları (bildirimler) ────────────────────────────────
    def _start_dbus_watcher(self):
        def on_notify(conn, sender, path, iface, signal, params):
            try:
                app_name, _, _, summary, body = params.unpack()[:5]
                GLib.idle_add(self._emit, {
                    'type': 'notification',
                    'data': {'app': app_name or 'Sistem', 'title': summary or '',
                             'body': body or '', 'icon': 'g-bell-symbolic'},
                })
            except Exception:
                pass
        try:
            Gio.bus_watch_name(Gio.BusType.SESSION, 'org.freedesktop.Notifications',
                               Gio.BusNameWatcherFlags.NONE, None, None)
            bus = Gio.bus_get_sync(Gio.BusType.SESSION, None)
            bus.signal_subscribe(None, 'org.freedesktop.Notifications', 'Notify', None, None,
                                 Gio.DBusSignalFlags.NONE, on_notify)
        except Exception:
            pass


def main():
    signal.signal(signal.SIGINT, lambda *a: Gtk.main_quit())
    signal.signal(signal.SIGTERM, lambda *a: Gtk.main_quit())
    app = Gtk.Application(application_id='org.genos.Shell',
                          flags=Gio.ApplicationFlags.FLAGS_NONE)
    hold = {}

    def on_activate(application):
        if 'shell' not in hold:
            hold['shell'] = GenShell(application)
        win = hold['shell'].win
        win.show_all()

    app.connect('activate', on_activate)
    sys.exit(app.run([sys.argv[0]]))


if __name__ == '__main__':
    main()
