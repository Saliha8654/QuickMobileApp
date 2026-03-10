import subprocess
import re
import os
import time

exe = os.path.join(os.environ.get('TEMP', ''), 'cloudflared.exe')
api_file = r'D:\smartcart\smartcart\services\api.ts'

print(f"Starting tunnel with {exe}...")
# Redirect stderr to pipe to capture logs where URL is printed
p = subprocess.Popen([exe, 'tunnel', '--url', 'http://localhost:5000'], stderr=subprocess.PIPE, text=True, encoding='utf-8')

found_url = None
for line in p.stderr:
    # Look for the trycloudflare.com URL
    match = re.search(r'https://[a-zA-Z0-9-]+\.trycloudflare\.com', line)
    if match:
        found_url = match.group(0)
        print(f"FOUND TUNNEL URL: {found_url}")
        break

if found_url:
    # Update api.ts
    with open(api_file, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Replace BASE_URL line
    new_content = re.sub(
        r"export const BASE_URL = 'https?://[^']+';",
        f"export const BASE_URL = '{found_url}/api';",
        content
    )
    
    with open(api_file, 'w', encoding='utf-8') as f:
        f.write(new_content)
    print(f"Successfully updated {api_file} with new URL.")
    
    print("Keeping tunnel alive...")
    try:
        while True:
            time.sleep(60)
    except KeyboardInterrupt:
        p.terminate()
else:
    print("Failed to find tunnel URL in logs.")
    p.terminate()
