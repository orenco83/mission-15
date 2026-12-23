"""Run from the repository root after staging, or supply a deployed /preview/ URL."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import shutil
import sys
import threading

from playwright.sync_api import sync_playwright

if len(sys.argv) > 1:
    url = sys.argv[1]
else:
    handler = partial(SimpleHTTPRequestHandler, directory="dist/web")
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/preview/"

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=b.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True)
    p.set_default_timeout(7000)
    errors=[]
    p.on('pageerror',lambda e:print(e,flush=True) or errors.append(str(e)))
    p.goto(url)
    for w,h in [(390,844),(320,667),(430,932)]:
        p.set_viewport_size(dict(width=w,height=h))
        for tab in ['Home','Workout','Explore','Progress','Profile']:
            p.goto(url+'#'+tab)
            p.wait_for_timeout(400)
            p.wait_for_selector('h1')
            if tab=='Workout':
                p.wait_for_function('session.lastFrame>0')
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,tab)
            if tab=='Home':
                assert p.locator('.action').bounding_box()['y']+54<p.locator('nav').bounding_box()['y']
    p.click('.identity button')
    p.fill('input','Taylor')
    p.click('dialog .action')
    p.get_by_role('button',name='Home',exact=True).tap()
    p.wait_for_function("document.querySelector('h1').textContent.includes('Taylor')")
    p.tap('.action')
    p.wait_for_selector('#pause')
    p.get_by_text('Skip',exact=True).tap()
    p.wait_for_function("session.lastFrame>0")
    p.tap('#pause')
    assert p.evaluate('session.paused')
    p.tap('#pause')
    p.get_by_label('Exit workout').tap()
    p.get_by_text('Choose another workout').tap()
    p.get_by_text('Mobility',exact=True).tap()
    p.tap('.routine')
    p.get_by_text('Choose for today').tap()
    p.wait_for_function("document.querySelector('.desc h2')?.textContent==='Recovery'")
    assert p.evaluate("localStorage.length===0 && sessionStorage.length===0")
    assert not errors,errors
    p.reload()
    p.wait_for_function("document.querySelector('h1')?.textContent.includes('Alex')")
    print("PASS", url)
