"""Browser smoke test of both generated artifacts. Run after npm test."""
from contextlib import ExitStack
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
import shutil
import threading

from playwright.sync_api import sync_playwright


def launch(stack, target):
    server = ThreadingHTTPServer(("127.0.0.1", 0),
                                 partial(SimpleHTTPRequestHandler, directory="dist/" + target))
    stack.callback(server.server_close)
    stack.callback(server.shutdown)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{server.server_port}/"


with ExitStack() as stack:
    web, mobile = [launch(stack, name) for name in ("web", "mobile")]
    pw = stack.enter_context(sync_playwright())
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"))
    stack.callback(browser.close)
    p = browser.new_page(viewport={"width":390,"height":844}, is_mobile=True, has_touch=True)
    p.set_default_timeout(7000)
    errors = []
    p.on("pageerror", lambda error: errors.append(str(error)))
    p.goto(web)
    assert p.locator("#nativeControls").count() == 0
    p.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
    assert p.evaluate("choose(1,0);put('0-0','11');saveCheckIn(true,MissionHistory.localDay(),750)")
    p.evaluate("view('progress')")
    p.get_by_text("Backup & restore",exact=True).click()
    with p.expect_download() as download:
        p.get_by_text("Export JSON backup").click()
    path = download.value.path()
    record = json.loads(path.read_text())["1-0"]
    assert record["results"]["0-0"] == "11"
    assert list(record["timerSeconds"].values()) == [750]
    p.goto(mobile+"?review=1&illustrated=1")
    assert p.evaluate("localStorage.getItem(key) === null")
    assert p.evaluate("async()=>!(await navigator.serviceWorker.getRegistrations()).length")
    assert p.locator("#downloads").is_hidden()
    assert p.locator("#nativeControls").is_hidden()
    p.evaluate("view('progress')")
    p.on("dialog",lambda d: d.accept())
    p.get_by_text("Backup & restore",exact=True).click()
    p.get_by_label("Import missing sessions").set_input_files(str(path))
    p.wait_for_function("data['1-0']?.results['0-0']==='11'")
    assert p.evaluate("data['1-0'].timerSeconds[MissionHistory.localDay()]") == 750
    p.reload()
    p.evaluate("choose(1,0);guideStart();skipStep()")
    p.wait_for_function("document.querySelector('#guided video')?.videoWidth===960")
    assert p.evaluate("record().results['0-0']") == "11"
    assert not errors, errors
    print("PASS separate origins, backup transfer, reload and bundled guided video")

    native = browser.new_page(viewport={"width":320,"height":667}, is_mobile=True, has_touch=True)
    native.on("pageerror", lambda error: errors.append(str(error)))
    native.add_init_script("""
      window.CapacitorCustomPlatform = {name:"android"};
      window.bridgeCalls = [];
      window.reminders = [{id:7}];
      window.notificationPermission = "denied";
      const methods = {
        KeepAwake:["keepAwake","allowSleep"], Haptics:["impact"],
        LocalNotifications:["getPending","checkPermissions","requestPermissions","schedule","cancel"]
      };
      window.Capacitor = {
        PluginHeaders: Object.entries(methods).map(([name,list])=>({name,
          methods:list.map(name=>({name,rtype:"promise"}))})).concat(
            {name:"App",methods:[{name:"addListener",rtype:"callback"}]}),
        nativeCallback(plugin,method,options,callback) {
          window.nativeAppState = callback;
          return "listener";
        },
        async nativePromise(plugin,method,data) {
          bridgeCalls.push([plugin,method,data]);
          if (method==="getPending") return {notifications:reminders};
          if (method==="checkPermissions") return {display:notificationPermission};
          if (method==="requestPermissions") return {display:notificationPermission="granted"};
          if (method==="schedule") {
            reminders = reminders.filter(old=>!data.notifications.some(n=>n.id===old.id)).concat(data.notifications);
            return {notifications:data.notifications.map(({id})=>({id}))};
          }
          if (method==="cancel") reminders = reminders.filter(old=>!data.notifications.some(n=>n.id===old.id));
        }
      };
    """)
    native.goto(mobile)
    native.get_by_role("button",name="Settings",exact=True).tap()
    haptics = native.get_by_label("Vibrate at interval and side changes")
    awake = native.get_by_label("Keep screen awake while the timer runs")
    assert not haptics.is_checked() and not awake.is_checked()
    native.get_by_text("Workout reminders",exact=True).tap()
    notification_status = native.locator("#nativeReminderStatus")
    native.wait_for_function("nativeReminderStatus.textContent.includes('blocked')")
    native.get_by_role("button",name="Save reminders").tap()
    assert notification_status.inner_text() == "Choose at least one reminder day."
    assert not native.evaluate("bridgeCalls.some(([,method])=>method==='requestPermissions')")
    form = native.locator("#nativeReminderForm")
    form.get_by_label("Monday").check()
    form.get_by_label("Friday").check()
    form.get_by_label("Reminder time").fill("07:15")
    native.get_by_role("button",name="Save reminders").tap()
    native.wait_for_function("nativeReminderStatus.textContent.includes('device settings to save reminders')")
    assert not native.evaluate("bridgeCalls.some(([,method])=>method==='schedule')")
    native.evaluate("notificationPermission = 'prompt'")
    native.get_by_role("button",name="Save reminders").tap()
    native.wait_for_function("nativeReminderStatus.textContent.includes('2 weekly reminders scheduled')")
    assert native.evaluate("""reminders.slice(1).map(r=>[r.id,r.schedule.on,r.isExactNotification])""") == [
        [1502,{"weekday":2,"hour":7,"minute":15},False],
        [1506,{"weekday":6,"hour":7,"minute":15},False],
    ]
    form.get_by_label("Monday").uncheck()
    native.get_by_role("button",name="Save reminders").tap()
    native.wait_for_function("nativeReminderStatus.textContent.includes('1 weekly reminder scheduled')")
    assert native.evaluate("reminders.map(r=>r.id)") == [7,1506]
    native.get_by_role("button",name="Turn off reminders").tap()
    native.wait_for_function("nativeReminderStatus.textContent==='Reminders are off.'")
    assert native.evaluate("reminders.map(r=>r.id)") == [7]
    haptics.check()
    awake.check()
    native.get_by_role("button",name="Done").tap()
    assert native.evaluate("document.documentElement.scrollWidth<=innerWidth")
    native.evaluate("choose(1,0); window.testNow=0; Date.now=()=>testNow; start()")
    native.wait_for_function("bridgeCalls.some(([,method])=>method==='keepAwake')")
    native.evaluate("testNow=120000;tick()")
    native.wait_for_function("bridgeCalls.some(([,method])=>method==='impact')")
    native.evaluate("nativeAppState({isActive:false})")
    native.wait_for_function("bridgeCalls.some(([,method])=>method==='allowSleep')")
    assert native.evaluate("timer === null")
    native.evaluate("nativeAppState({isActive:true}); start(); testNow+=900000;tick()")
    native.wait_for_function("bridgeCalls.filter(([,method])=>method==='keepAwake').length===2 && bridgeCalls.filter(([,method])=>method==='allowSleep').length===2")
    native.get_by_role("button",name="Profile",exact=True).tap()
    native.get_by_role("button",name="Edit",exact=True).press("Enter")
    onboarding = native.get_by_role("dialog",name="Make it yours")
    onboarding.get_by_label("Fitness goal").select_option("Improve mobility")
    onboarding.get_by_role("button",name="Save profile").press("Enter")
    assert onboarding.is_hidden()
    assert native.get_by_role("button",name="Goal Improve mobility ›").is_visible()
    assert not errors, errors
    print("PASS mocked native reminders, haptics, screen wake lifecycle and keyboard onboarding")
