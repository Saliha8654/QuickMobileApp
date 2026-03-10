import subprocess
import re
import os
import time

exe = os.path.join(os.environ.get('TEMP', ''), 'cloudflared.exe')
print(f"Starting {exe}...")
p = subprocess.Popen([exe, 'tunnel', '--url', 'http://127.0.0.1:5000'], stderr=subprocess.PIPE, text=True, encoding='utf-8')

for line in p.stderr:
    match = re.search(r'https://[a-zA-Z0-9-]+\.trycloudflare\.com', line)
    if match:
        with open('url.txt', 'w') as f:
            f.write(match.group(0))
        break
