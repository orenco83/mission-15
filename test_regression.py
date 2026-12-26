"""Run from the checkout with python -m unittest -v."""
import json
import os
import re
import shutil
import tempfile
import threading
import time
import unittest
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        # A worker rewrite can occur within the HTTP timestamp's one-second resolution.
        if self.path.endswith("/sw.js"):
            del self.headers["If-Modified-Since"]
        super().do_GET()

    def log_message(self, *args):
        pass


class Mission(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(tmp.cleanup)
        cls.root = Path(tmp.name) / "mission-15"
        cls.root.mkdir()
        shutil.copytree("illustrated", cls.root / "illustrated")
        shutil.copytree("assets", cls.root / "assets")
        for pattern in ("*.css", "*.js", "*.html", "*.png", "*.webp", "*.svg", "manifest.json"):
            for f in Path(".").glob(pattern):
                shutil.copy(f, cls.root)
        # Allow parallel worker installation and media range requests.
        class TestServer(ThreadingHTTPServer):
            request_queue_size = 64
        server = TestServer(("127.0.0.1", 0), partial(Handler, directory=tmp.name))
        cls.addClassCleanup(server.server_close)
        cls.addClassCleanup(server.shutdown)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        cls.url = f"http://127.0.0.1:{server.server_port}/mission-15/"
        pw = sync_playwright().start()
        cls.addClassCleanup(pw.stop)
        cls.browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"))
        cls.addClassCleanup(cls.browser.close)

    def setUp(self):
        self.ctx = self.browser.new_context(viewport=dict(width=375, height=667),
                                            is_mobile=True, has_touch=True, reduced_motion="reduce", timezone_id="UTC")
        self.addCleanup(self.ctx.close)
        self.errors = []
        self.p = self.ctx.new_page()
        self.p.on("pageerror", lambda e: self.errors.append(str(e)))
        self.p.set_default_timeout(5000)
        self.ev = self.p.evaluate
        worker = self.root / "sw.js"
        if self._testMethodName == "test_offline_upgrade":
            source = worker.read_text()
            self.addCleanup(worker.write_text, source)
            old = os.getenv("OLD_WORKER")
            worker.write_text(Path(old).read_text() if old else re.sub(r"mission15-v[0-9.]+", "mission15-v1.2", source, count=1))
        self.p.goto(self.url)
        self.p.wait_for_function("!!navigator.serviceWorker.controller",timeout=15000)
        self.ev("choose(1,0)")

    def tearDown(self):
        self.assertEqual(self.errors, [])

    def test_training(self):
        p=self.p
        p.set_viewport_size(dict(width=320,height=667))
        self.assertEqual(p.locator(".suggestions").count(),0)
        p.click(".welcome button")
        p.get_by_label("Fitness goal").select_option("Get stronger")
        p.click(".trainingDays summary")
        p.get_by_label("Train on Monday").tap()
        p.get_by_label("Train on Wednesday").tap()
        p.click(".profileSheet .primary")
        p.reload()
        self.ev("choose(7,0)")
        p.click(".suggestions summary")
        self.assertEqual(p.locator(".suggestions time").count(),3)
        self.assertIn("Lower body",p.inner_text(".suggestions summary"))
        self.assertTrue(self.ev("document.documentElement.scrollWidth<=innerWidth"))
        p.locator(".suggestions button").first.tap()
        self.assertEqual(self.ev("[week,day,lighter,timer]"),[7,2,True,None])
        self.assertIn("30s work",p.inner_text(".hero"))
        self.assertIn("suggested for",p.inner_text(".hero").lower())
        self.assertIn("Wednesday routine",p.inner_text(".hero"))
        p.select_option("#pace","standard")
        self.assertIn("45s work",p.inner_text(".hero"))
        p.select_option("#pace","light")
        self.clock()
        self.ev("guideStart();advance(155000);pause()")
        self.assertEqual(self.ev("[idx,remaining]"),[2,25])
        p.reload()
        p.locator("#recovery button").first.tap()
        self.assertEqual(self.ev("[week,day,lighter,steps[1][1],remaining,timer]"),[7,2,True,30,25,None])
        self.ev("guideClose()")
        self.assertTrue(p.locator("#pace").is_disabled())
        self.ev("reset()")
        self.assertEqual(p.input_value("#pace"),"standard")
        p.get_by_label("Effort (1–10)").fill("9")
        p.get_by_label("Effort (1–10)").blur()
        p.get_by_label("Mission complete").check()
        p.click(".suggestions summary")
        self.assertIn("Recovery",p.inner_text(".suggestions summary"))
        self.assertEqual(p.locator(".suggestions button").count(),2)
        self.assertIn("Rest is a good option",p.inner_text(".suggestions"))

    def test_previous_training_profile(self):
        self.ev("""localStorage.setItem(key+'-profile-v1',JSON.stringify({
          name:'Alex',goal:'Improve mobility',target:1,level:'Returning',avatar:'Ocean'}))""")
        self.p.reload()
        self.assertIn("Recovery",self.p.inner_text(".suggestions summary"))
        self.p.click(".suggestions summary")
        self.assertFalse(self.p.locator(".suggestions time").count())
        self.p.locator(".suggestions button").tap()
        self.assertEqual(self.ev("[day,timer]"),[6,None])
        self.p.get_by_label("Mission complete").check()
        self.assertIn("Weekly goal met",self.p.inner_text(".suggestions summary"))

    def test_opt_in_coaching(self):
        p=self.p
        p.set_viewport_size(dict(width=320,height=667))
        p.clock.set_fixed_time("2026-12-30T12:00:00Z")
        self.ev("data['1-0']={results:{},done:true,effort:9};save();view('today')")
        coach=p.locator(".coaching")
        self.assertEqual(coach.count(),0)
        profile=p.get_by_role("button",name="Profile",exact=True)
        home=p.get_by_role("button",name="Home",exact=True)
        preference=p.get_by_role("switch",name="Coaching")
        profile.tap()
        self.assertEqual(preference.get_attribute("aria-checked"),"false")
        preference.tap()
        home.tap()
        self.assertIn("Start when you’re ready",coach.inner_text())
        p.locator(".welcome button").tap()
        p.get_by_label("Weekly target").select_option("2")
        p.locator(".trainingDays summary").tap()
        p.get_by_label("Train on Friday").tap()
        p.get_by_role("button",name="Save profile").tap()
        self.assertIn("A day to rest",coach.inner_text())
        self.assertIn("Friday",coach.text_content())
        self.ev("""choose(1,1);record().effort=9;
            saveCheckIn(true,'2026-12-29');view('today')""")
        self.assertIn("Take time to recover",coach.inner_text())
        self.ev("""localStorage.setItem(customKey(),JSON.stringify({routines:{},positions:{},history:[
            {id:"12345678-1234-1234-1234-123456789abc",name:"Custom session",date:"2026-12-30",seconds:120,finished:1,skipped:0}
        ]}));view('today')""")
        self.assertIn("Weekly goal reached",coach.inner_text())
        self.assertTrue(self.ev("document.documentElement.scrollWidth<=innerWidth"))
        self.ctx.set_offline(True)
        try:
            p.reload()
            self.assertIn("Weekly goal reached",coach.inner_text())
            self.ev("choose(1,1);saveCheckIn(false,'2026-12-29');view('today')")
            self.assertIn("Workout logged today",coach.inner_text())
            profile.tap()
            self.assertEqual(preference.get_attribute("aria-checked"),"true")
            preference.tap()
            home.tap()
            self.assertEqual(coach.count(),0)
            p.reload()
            self.assertEqual(coach.count(),0)
        finally:
            self.ctx.set_offline(False)

    def test_personal_dashboard(self):
        p = self.p
        p.set_viewport_size(dict(width=320,height=667))
        self.assertEqual(self.ev("document.querySelector('#home progress').value"),0)
        p.click(".invitation button:last-child")
        p.reload()
        self.assertFalse(p.locator(".invitation").count())
        self.ev("choose(2,0);record().metrics={weight:150,waist:30};save()")
        p.click(".welcome button")
        self.assertTrue(self.ev("document.querySelector('.profileSheet').scrollWidth<=document.querySelector('.profileSheet').clientWidth"))
        p.click('[aria-label="Ocean"]')
        p.get_by_label("Greeting name").fill("Alex <b>")
        p.get_by_label("Fitness goal").select_option("Improve mobility")
        p.get_by_label("Experience").select_option("Returning")
        p.get_by_label("Weekly target").select_option("1")
        p.click(".profileSheet .primary")
        p.reload()
        self.assertIn("Alex <b>",p.inner_text(".welcome"))
        self.assertIn("Improve mobility",p.inner_text(".welcome"))
        self.assertIn("Returning",p.inner_text(".welcome"))
        p.get_by_label("Week",exact=True).select_option("2")
        p.get_by_role("button",name="Monday",exact=True).click()
        p.get_by_label("Mission complete").check()
        self.assertIn("Goal met",p.inner_text(".week"))
        p.click(".welcome button")
        self.assertEqual(p.get_attribute('[aria-label="Ocean"]',"aria-pressed"),"true")
        p.get_by_text("Edit measurements",exact=False).click()
        form=p.get_by_role("dialog",name="Log measurements")
        self.assertEqual(form.get_by_label("Program week").input_value(),"2")
        self.assertEqual(form.get_by_label("Weight (lb)").input_value(),"150")
        form.get_by_label("Weight (lb)").fill("155")
        form.get_by_role("button",name="Save measurements").tap()
        p.reload()
        self.assertEqual(self.ev("data['2-0'].metrics"),{"weight":155,"waist":30})
        self.assertIn("0 of 1",p.inner_text(".week"))
        p.tap("#guideStart")
        self.assertTrue(self.ev("guided && !!timer"))

    def test_interrupted_guided(self):
        self.clock()
        self.ev("choose(3,1);guideStart();advance(300500);Object.defineProperty(document,'hidden',{value:true});document.dispatchEvent(new Event('visibilitychange'))")
        self.assertEqual(self.ev("[timer,pausedMs]"),[None,34500])
        self.p.reload()
        self.p.locator("#recovery button").first.tap()
        self.assertEqual(self.ev("[week,day,idx,pausedMs,timer,guided,!!record().done]"),
                         [3,1,7,34500,None,True,False])
        self.p.locator("#playPause").tap()
        self.ev("guideClose();reset()")
        self.p.reload()
        self.assertFalse(self.p.locator("#recovery").count())

    def test_recovery_manual(self):
        self.clock()
        self.ev("put('0-0','9');start();advance(500);pause();skipStep()")
        self.p.reload()
        self.p.set_viewport_size(dict(width=320,height=640))
        self.assertTrue(self.ev("document.documentElement.scrollWidth<=innerWidth"))
        self.p.locator("#recovery button").first.tap()
        self.assertEqual(self.ev("[remaining,pausedMs,timer,guided]"),[30,30000,None,False])
        self.p.reload()
        self.p.once("dialog",lambda dialog:dialog.accept())
        self.p.locator("#recovery button").last.tap()
        self.assertEqual(self.ev("data['1-0'].results['0-0']"),"9")
        self.ev("localStorage.setItem(checkpointKey(),JSON.stringify({week:1,day:0,idx:99,ms:1,guided:true}))")
        self.p.reload()
        self.assertFalse(self.p.locator("#recovery").count())
        self.clock()
        self.ev("start();advance(900000)")
        self.assertIsNone(self.ev("localStorage.getItem(checkpointKey())"))

    def test_mobile_layout(self):
        for width in (320, 390):
            self.p.set_viewport_size(dict(width=width, height=667))
            self.p.get_by_role("button", name="Thursday", exact=True).tap()
            self.assertEqual(self.ev("day"), 3)
            exercise = self.p.locator(".exercise").first
            exercise.tap()
            self.assertTrue(self.p.locator("#exercise-0").is_visible())
            exercise.tap()
            self.assertEqual(exercise.get_attribute("aria-expanded"), "false")
            for action in ("guideStart()", "guideClose()", "view('program')",
                           "view('progress')", "choose(1,0)"):
                self.ev(action)
                self.assertTrue(self.ev("document.documentElement.scrollWidth <= innerWidth"), action)
                self.assertTrue(self.ev("!guided || document.getElementById('guided').scrollWidth <= innerWidth"), action)

    def test_program(self):
        self.assertEqual(self.ev("new Set(plan.flat().map(x=>x[0])).size"), 27)
        for week in range(1, 9):
            work = 30 + 5*((week-1)//2)
            rounds = [work, 60-work]*5
            for day in range(7):
                expected = [180]+[120]*6 if day == 6 else [120]+rounds+[60]+rounds+[120]
                actual = self.ev(f"choose({week},{day});build();steps.map(s=>s[1])")
                self.assertEqual(actual, expected)
                self.assertEqual(sum(actual), 900)
                self.assertTrue(self.ev("plan[day].every(([n])=>poses[n]&&cues[n])"))

    def clock(self):
        self.ev("""window.now=0;Date.now=()=>now;window.words=[];
            Object.defineProperty(window,'speechSynthesis',{value:{cancel(){},speak(u){words.push(u.text)}}});
            window.advance=ms=>{now+=ms;tick()}""")

    def test_side_clock(self):
        self.p.goto(self.url+"?review=1&illustrated=1")
        self.clock()
        self.ev("choose(3,1);toggleVoice(true);guideStart();advance(300000)")
        self.assertEqual(self.ev("[idx,remaining,sidePhase().side,gclock.textContent]"),[7,35,"Right","00:18"])
        self.ev("advance(17499);pause();advance(7000);start()")
        self.assertEqual(self.ev("sidePhase().side"),"Right")
        self.ev("advance(1);tick();tick()")
        self.assertEqual(self.ev("[sidePhase().side, demo.classList.contains('mirror'),gclock.textContent]"),["Left",True,"00:18"])
        self.assertEqual(self.ev("words.filter(x=>x.startsWith('Switch sides')).length"),1)
        self.ev("advance(17500)")
        self.assertEqual(self.ev("[idx,remaining]"),[8,25])
        self.ev("guideClose();choose(1,6);guideStart();advance(300000)")
        for name in ["Hip flexor stretch","Hamstring stretch","Thoracic rotations"]:
            self.assertEqual(self.ev("[steps[idx][3],sidePhase().side,gclock.textContent]"),[name,"Right","01:00"])
            before=self.ev("demo.classList.contains('mirror')")
            self.ev("advance(60000)")
            self.assertEqual(self.ev("[sidePhase().side,demo.classList.contains('mirror')]"),["Left",not before])
            self.ev("advance(60000)")
        self.ev("advance(240000)")
        self.assertEqual(self.ev("[timer,remaining]"),[None,0])

    def test_side_plank_palette(self):
        # Sample the centers of both arms and both legs across the complete iOS loop.
        colors = self.ev("""async()=>{
          const sheet = new Image();
          sheet.src = instructorSheet("Side plank");
          await sheet.decode();
          const ctx=document.createElement('canvas').getContext('2d');
          const colors=new Set();
          for(let i=0;i<40;i++) {
            for(const [x,y] of [[128,132],[116,190],[233,173],[235,194]]) {
              ctx.drawImage(sheet,384*(i%5)+x,240*Math.floor(i/5)+y,1,1,0,0,1,1);
              colors.add(ctx.getImageData(0,0,1,1).data.join(','));
            }
          }
          return [...colors];
        }""")
        self.assertEqual(colors,["204,113,69,255"])

    def test_side_logs(self):
        self.p.emulate_media(reduced_motion="no-preference")
        self.p.goto(self.url+"?review=1&illustrated=1")
        self.clock()
        self.ev("choose(1,0);put('1-0','9');guideStart();advance(180000)")
        self.assertIn("10 total · 5 each side", self.p.inner_text("#guideControls").lower())
        self.p.wait_for_function("""() => {
            const video = document.querySelector('#demo video');
            return video?.duration === 6 && video.currentTime > 0 &&
                document.querySelector('#demo .sideCue').textContent.includes('RIGHT');
        }""")
        self.p.wait_for_function("document.querySelector('#demo .sideCue').textContent.includes('LEFT')",
                                 timeout=10000)
        self.p.locator("#guided .sideLog input").first.fill("5")
        self.p.locator("#guided .sideLog input").last.fill("4")
        self.ev("guideClose()")
        self.assertEqual(self.ev("parseHistory(localStorage.getItem(key))['1-0'].sides['1-0']"),{"Right":"5","Left":"4"})
        self.assertEqual(self.ev("record().results['1-0']"),"9")
        self.ev("view('progress')")
        self.assertFalse(self.p.get_by_text("Exercise records",exact=True).is_visible())
        self.p.locator(".workoutHistory > summary").tap()
        self.p.locator(".exerciseRecords > summary").tap()
        self.assertIn("1 round with both sides logged",self.p.locator(".exerciseRecords").inner_text())
        self.ev("choose(1,6)")
        self.p.locator(".exercise").nth(2).tap()
        self.p.locator("#exercise-2 .changeSide").tap()
        self.assertIn("LEFT",self.p.inner_text("#exercise-2 .sideCue"))
        self.ev("start();advance(360000)")
        self.assertIn("LEFT",self.p.inner_text("#phase"))
        self.ev("skipStep()")
        self.assertIn("RIGHT",self.p.inner_text("#phase"))

    def test_legacy_summary_and_failed_save(self):
        self.ev("""localStorage.setItem(checkpointKey(),
          JSON.stringify({week:1,day:0,idx:22,ms:5000,guided:false}))""")
        self.p.reload()
        self.clock()
        self.p.locator("#recovery button").first.tap()
        self.ev("start();advance(5000)")
        self.assertIn("incomplete",self.p.inner_text("#manualFinish"))
        self.assertFalse(self.p.locator(".recap").count())
        self.ev("""localStorage.setItem(key, JSON.stringify({"2-0":{results:{},done:true}}))""")
        self.p.get_by_text("Mark mission complete").tap()
        self.assertFalse(self.ev("record().done"))
        self.assertTrue(self.ev("JSON.parse(localStorage.getItem(key))['2-0'].done"))
        self.assertFalse(self.p.locator(".missionNotice").count())

    def test_calendar(self):
        p=self.p
        p.set_viewport_size(dict(width=320,height=667))
        p.clock.install(time="2026-01-31T23:59:55Z")
        self.ev("choose(1,0)")
        p.get_by_label("Mission complete").check()
        self.ev("choose(1,1)")
        p.get_by_label("Mission complete").check()
        self.ev("view('progress')")
        self.assertEqual(p.locator(".dayLog p").count(),2)
        self.assertEqual(p.locator(".streak strong").all_text_contents(),["1 day","1 day"])
        self.assertTrue(self.ev("document.documentElement.scrollWidth<=innerWidth"))
        p.locator(".workoutHistory > summary").tap()
        p.clock.fast_forward(10000)
        p.wait_for_selector('.month [aria-current=date][aria-label^="February 1, 2026"]')
        self.assertIn("No workouts",p.inner_text(".dayLog"))
        self.ev("choose(1,0)")
        p.get_by_text("Log another workout today").tap()
        self.ev("view('progress')")
        self.assertEqual(p.locator(".streak strong").all_text_contents(),["2 days","2 days"])
        self.assertIn("2 / 56",p.text_content(".totals > summary"))
        p.locator(".workoutHistory > summary").tap()
        p.get_by_label("Previous month").tap()
        p.locator(".trained").tap()
        self.assertEqual(p.locator(".dayLog p").count(),2)
        p.get_by_text("Today",exact=True).tap()
        self.assertIn("Upper body",p.inner_text(".dayLog"))
        self.ev("choose(1,0)")
        p.get_by_label("Mission complete").click()
        self.assertEqual(self.ev("record().workoutDates"),["2026-01-31"])
        self.assertTrue(self.ev("record().done"))

    def test_calendar_legacy_repeat(self):
        self.clock()
        self.ev("record().done=true;save();view('progress')")
        self.p.locator(".workoutHistory > summary").tap()
        self.assertIn("1 undated mission",self.p.inner_text(".calendar"))
        self.assertEqual(self.p.locator(".trained").count(),0)
        self.ev("choose(1,0);guideStart();advance(900000)")
        self.p.get_by_role("button",name="Log today’s workout",exact=True).tap()
        self.p.reload()
        self.ev("view('progress')")
        self.assertEqual(self.p.locator(".trained").count(),1)
        self.assertIn("1 / 56",self.p.text_content(".totals > summary"))
        self.p.locator(".workoutHistory > summary").tap()
        self.assertIn("1 undated mission",self.p.inner_text(".calendar"))

    def test_session_summary(self):
        self.clock()
        self.ev("guideStart();skipStep();skipStep();advance(10000);pause();skipStep()")
        self.p.reload()
        self.clock()
        self.p.locator("#recovery button").first.tap()
        self.ev("start();advance(900000)")
        self.assertEqual(self.p.locator("#guided dd").all_text_contents(),["12:40","9","1"])
        self.assertIn("skipped · 1",self.p.inner_text("#guided .recap"))
        self.assertTrue(self.ev("document.activeElement.matches('#guideControls h2')"))
        self.assertFalse(self.ev("record().done"))
        self.p.get_by_text("Mark mission complete").tap()
        self.assertIn("First mission",self.p.inner_text(".missionNotice"))
        self.p.reload()
        self.clock()
        self.ev("choose(1,0);start();advance(900000)")
        self.assertEqual(self.p.locator("#manualFinish dd").all_text_contents(),["15:00","10","0"])
        self.assertIn("Already counted",self.p.inner_text("#manualFinish"))
        self.p.locator("#manualFinish button").tap()
        self.ev("view('progress')")
        self.assertEqual(self.p.locator(".awards div").count(),1)
        self.assertIn("1 / 56",self.p.text_content(".totals > summary"))
        self.assertEqual(self.p.locator(".weeklyStats dd").all_text_contents(),["1","1","12m 40s"])

    def test_weekly_progress(self):
        p = self.p
        p.set_viewport_size(dict(width=320,height=667))
        p.clock.set_fixed_time("2025-12-31T12:00:00Z")
        self.ev("""localStorage.setItem("mission15-v1",JSON.stringify({
          "1-0":{results:{},done:true,workoutDates:["2025-12-29","2025-12-31","2026-01-03"],
            timerSeconds:{"2025-12-31":610}},
          "1-1":{results:{},done:true,workoutDates:["2025-12-28","2025-12-31"]},
          "1-2":{results:{},done:true}
        }));
        localStorage.setItem(customKey(),JSON.stringify({routines:{},positions:{},history:[
          {id:"12345678-1234-1234-1234-123456789abc",name:"Lunch break",date:"2025-12-29",seconds:180,finished:2,skipped:0}
        ]}))""")
        p.wait_for_function("navigator.serviceWorker.controller !== null")
        self.ctx.set_offline(True)
        try:
            p.reload()
            p.get_by_role("button",name="Progress",exact=True).tap()
            stats = p.locator(".weeklyStats dd")
            self.assertEqual(stats.all_text_contents(),["4","2","13m 10s"])
            self.assertIn("2 of 4 logged workouts",p.locator(".weeklyProgress").inner_text())
            self.assertIn("Dec 29, 2025 – Jan 4, 2026",p.locator(".weeklyNav").inner_text())
            self.assertEqual(p.locator(".weeklyDayActive").count(),2)
            self.assertTrue(self.ev("document.documentElement.scrollWidth<=innerWidth"))
            p.get_by_role("button",name="Previous week").tap()
            self.assertEqual(stats.all_text_contents(),["1","1","—"])
            self.assertTrue(p.get_by_role("button",name="Previous week").is_disabled())
            p.get_by_role("button",name="Next week").tap()
            self.assertEqual(stats.all_text_contents(),["4","2","13m 10s"])
            self.assertTrue(p.get_by_role("button",name="Next week").is_disabled())
            trend=p.locator(".activityTrends")
            self.assertFalse(trend.get_by_text("Activity trends").is_visible())
            p.locator(".workoutHistory > summary").tap()
            trend.locator("summary").tap()
            values=trend.locator(".activityTrendValue")
            self.assertEqual(values.all_text_contents(),["0","0","1","4"])
            self.assertIn("This week so far",trend.inner_text())
            metric=trend.get_by_label("Compare the last four weeks")
            metric.select_option("active")
            self.assertEqual(values.all_text_contents(),["0","0","1","2"])
            metric.select_option("seconds")
            self.assertEqual(values.all_text_contents(),["No timer data","No timer data","No timer data","13m 10s"])
            self.assertIn("2 of 4 workouts timed",trend.inner_text())
            self.assertTrue(self.ev("document.documentElement.scrollWidth<=innerWidth"))
            self.ev("view('today');choose(1,0);checkInMission(false);view('progress')")
            self.assertEqual(stats.all_text_contents(),["3","2","3m"])
            self.assertTrue(self.ev("!JSON.parse(localStorage.getItem('mission15-v1'))['1-0'].timerSeconds"))
        finally:
            self.ctx.set_offline(False)

    def test_skipped_summary(self):
        self.p.set_viewport_size(dict(width=320,height=667))
        self.clock()
        self.ev("choose(1,6);start();pause();for(let i=0;i<7;i++)skipStep()")
        self.assertEqual(self.p.locator("#manualFinish dd").all_text_contents(),["0:00","0","7"])
        self.p.get_by_text("Leave without marking complete").tap()
        self.assertFalse(self.ev("record().done"))
        self.ev("view('progress')")
        self.assertEqual(self.p.locator(".awards div").count(),0)

    def test_timer(self):
        self.clock()
        self.ev("start();advance(500);pause();advance(10000);start();advance(119500)")
        self.assertEqual(self.ev("[idx,remaining,words.length]"), [1,30,0])
        self.ev("toggleVoice(true);advance(25000);tick();tick();advance(30000);tick()")
        self.assertEqual(self.ev("words.filter(x=>x==='Five seconds').length"), 2)
        self.ev("view('program')")
        self.assertIsNone(self.ev("timer"))
        self.ev("view('today');start();now+=800000;document.dispatchEvent(new Event('visibilitychange'))")
        self.assertEqual(self.ev("[remaining,timer,phase.textContent]"), [0,None,'Session summary'])
        self.ev("start();reset()")
        self.assertEqual(self.ev("[steps.length, timer,document.querySelector('#clock').textContent]"),[0,None,'15:00'])

    def test_guided(self):
        self.clock()
        self.p.locator("#guideStart").tap()
        self.ev("advance(120000)")
        self.p.fill("#quick","8")
        self.ev("advance(30000)")
        self.assertEqual(self.p.input_value("#quick"), "8")
        self.ev("advance(630000)")
        self.p.fill("#quick","17")
        self.ev("advance(120000)")
        self.assertEqual(self.p.input_value("#quick"),"17")
        self.p.fill("#quick","18")
        self.p.get_by_text("Mark mission complete").tap()
        self.p.reload()
        self.ev("choose(1,0)")
        today = self.ev("MissionHistory.localDay()")
        self.assertEqual(self.ev("record()"),dict(done=True,results={"0-0":"8","4-1":"18"},
                                                  workoutDates=[today],timerSeconds={today:900}))
        self.clock()
        self.ev("choose(2,6);guideStart();advance(900000)")
        self.p.fill("#quick","120")
        self.ev("guideClose()")
        self.assertEqual(self.ev("record().results['6-0']"),"120")

    def test_import_missing(self):
        self.ev("put('0-0','8')")
        before = self.ev("localStorage.getItem(key)")
        incoming = {"1-0":{"results":{"0-0":"10"}},
                    "2-0":{"results":{},"sides":{"1-0":{"Right":"4"}}}}
        messages = []
        def respond(dialog):
            messages.append(dialog.message)
            if len(messages)==1:
                dialog.dismiss()
            else:
                dialog.accept()
        self.p.on("dialog",respond)
        load = "async d=>await importMissing(new File([JSON.stringify(d)],'old.json'))"
        self.ev(load,incoming)
        self.assertEqual(self.ev("localStorage.getItem(key)"),before)
        self.assertIn("Week 1 Monday",messages[0])
        self.ev("window.write=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error()};void 0")
        self.ev(load,incoming)
        self.assertEqual(self.ev("JSON.stringify(data)"),before)
        self.ev("Storage.prototype.setItem=window.write;void 0")
        self.ev(load,incoming)
        self.ev(load,incoming)
        self.assertIn("No new sessions",messages[-1])
        self.p.reload()
        self.assertEqual(self.ev("data['1-0'].results['0-0']"),"8")
        self.assertEqual(self.ev("data['2-0'].sides['1-0'].Right"),"4")

    def test_import_stale_history(self):
        self.ev("put('0-0','8')")
        messages = []
        def accept(dialog):
            messages.append(dialog.message)
            dialog.accept()
        self.p.on("dialog", accept)
        self.ev("""localStorage.setItem(key,JSON.stringify({'1-0':{results:{'0-0':'12'}}}));
            importMissing(new File(['{"2-0":{"results":{},"done":true}}'],'old.json'))""")
        self.assertIn("another tab",messages[-1])
        self.assertEqual(self.ev("JSON.parse(localStorage.getItem(key))"),{"1-0":{"results":{"0-0":"12"}}})

    def test_restore(self):
        self.p.on("dialog",lambda d:d.accept())
        legacy={"1-0":{"done":True,"results":{"0-0":"8","0-1":"9","1-0":'"><img src=x>'},"effort":"4","metrics":{"fat":20}}}
        self.ev("async d=>await restore(new File([JSON.stringify(d)],'old.json'))", legacy)
        self.assertEqual(self.ev("data"),legacy)
        self.assertFalse(self.p.locator("img").count())
        with self.p.expect_download() as download:
            self.ev("backup()")
        self.assertEqual(json.loads(download.value.path().read_text()),legacy)
        for bad in ['{','null','[]','{"9-0":{"results":{}}}','{"1-0":{"results":[]}}',
                    '{"1-0":{"results":{"0-0":{}}}}','{"1-0":{"results":{},"done":"false"}}',
                    '{"1-0":{"results":{},"metrics":{"fat":101}}}']:
            self.ev("async raw=>await restore(new File([raw],'bad.json'))", bad)
            self.assertEqual(self.ev("JSON.parse(localStorage.getItem(key))"),legacy)

    def test_progress_measurements(self):
        p=self.p
        p.set_viewport_size(dict(width=320,height=667))
        self.ev("view('progress')")
        opener=p.get_by_role("button",name="Log measurements")
        form=p.get_by_role("dialog",name="Log measurements")
        weight=form.get_by_label("Weight (lb)")
        week=form.get_by_label("Program week")
        opener.tap()
        week.select_option("2")
        weight.fill("147.5")
        weight.press("Tab")
        self.assertTrue(self.ev("!data['2-0']?.metrics"))
        form.get_by_role("button",name="Cancel").tap()
        self.assertFalse(form.is_visible())
        self.assertTrue(self.ev("document.activeElement.id === 'logMeasurements'"))
        opener.tap()
        week.select_option("2")
        self.assertEqual(weight.input_value(),"")
        weight.fill("147.5")
        form.get_by_label("Waist (in)").fill("31")
        form.get_by_label("Body fat (%)").fill("101")
        form.get_by_role("button",name="Save measurements").tap()
        self.assertTrue(form.is_visible())
        self.assertTrue(self.ev("!data['2-0']?.metrics"))
        form.get_by_label("Body fat (%)").fill("20.5")
        self.ev("() => { window.originalHistoryWrite=historyStore.write; historyStore.write=()=>{throw new Error('quota')}; }")
        p.once("dialog",lambda alert: alert.accept())
        form.get_by_role("button",name="Save measurements").tap()
        self.assertIn("could not be saved",form.get_by_role("alert").inner_text())
        self.assertTrue(self.ev("!data['2-0']?.metrics"))
        self.assertEqual(weight.input_value(),"147.5")
        self.ev("() => { historyStore.write=originalHistoryWrite; }")
        form.get_by_role("button",name="Save measurements").tap()
        self.assertIn("Week 2",p.get_by_role("status").filter(has_text="Measurements saved").inner_text())
        self.assertEqual(self.ev("data['2-0'].metrics"),{"weight":147.5,"waist":31,"fat":20.5})
        self.ctx.set_offline(True)
        try:
            p.reload()
            p.get_by_role("button",name="Progress",exact=True).tap()
            opener.tap()
            week.select_option("2")
            self.assertEqual(weight.input_value(),"147.5")
            self.assertTrue(self.ev("document.querySelector('.measurementSheet').scrollWidth<=document.querySelector('.measurementSheet').clientWidth"))
            form.get_by_text("Measurement history").tap()
            self.assertIn("Waist 31 in",form.locator(".measurementHistory").inner_text())
            weight.fill("")
            form.get_by_role("button",name="Save measurements").tap()
            self.assertEqual(self.ev("data['2-0'].metrics"),{"waist":31,"fat":20.5})
        finally:
            self.ctx.set_offline(False)

    def test_progress(self):
        p=self.p
        self.ev("""put('0-0','8');put('0-1','7');record().done=true;save();view('progress')""")
        self.assertTrue(p.get_by_role("region",name="Weekly summary").is_visible())
        self.assertEqual(p.locator(".workoutHistory").get_attribute("open"),None)
        self.assertFalse(p.get_by_text("Best single round").is_visible())
        self.assertFalse(p.get_by_role("button",name="Export JSON backup").is_visible())
        p.locator(".workoutHistory > summary").tap()
        p.locator(".activityTrends > summary").tap()
        self.assertTrue(p.get_by_text("No workouts logged in the last four weeks.").is_visible())
        p.locator(".exerciseRecords > summary").tap()
        records=p.locator(".exerciseRecords")
        self.assertIn("1 / 56",p.text_content(".totals > summary"))
        self.assertEqual(records.locator(".progressRecordList dd").all_text_contents(),["8 reps","15"])
        for bad in ["-20"," ","1e3","0x20","NaN","7 reps"]:
            self.ev("s=>{put('0-0',s);showProgress()}",bad)
            self.assertEqual(records.locator(".progressRecordList dd").all_text_contents(),["7 reps"])
            self.assertFalse(records.get_by_text("Monday push-ups").is_visible())
        self.ev("""data['1-2']={results:{'0-0':'12','0-1':'13'}};
            data['2-2']={results:{'0-0':'14'}};
            data['3-2']={results:{'0-0':'14','0-1':'15'}};
            data['2-0']={results:{'0-0':'5','0-1':'6'}};showProgress()""")
        records.get_by_label("Exercise trend").select_option("Wednesday squats")
        self.assertEqual(records.locator(".progressTrend dd").all_text_contents(),["25","29"])
        self.assertEqual(records.locator(".progressTrend svg circle").count(),2)
        self.assertEqual(records.locator(".progressTrend svg path").count(),1)

    def test_indexeddb_migration(self):
        legacy='{"1-0":{"results":{"0-0":"9"},"done":true,"custom":"preserved"}}'
        self.ev("raw=>localStorage.setItem(key,raw)",legacy)
        self.p.reload()
        self.assertEqual(self.ev("MissionDB.read(key)"),legacy)
        self.ev("choose(1,0);put('0-0','10');put('0-0','12')")
        raw=self.ev("localStorage.getItem(key)")
        self.assertEqual(self.ev("MissionDB.read(key)"),raw)
        self.assertEqual(json.loads(raw)["1-0"]["custom"],"preserved")
        self.ev("MissionDB.rollback(key)")
        self.assertIsNone(self.ev("MissionDB.read(key)"))
        self.assertEqual(self.ev("localStorage.getItem(key)"),raw)
        self.p.reload()
        self.assertEqual(self.ev("MissionDB.read(key)"),raw)
        self.ev("localStorage.removeItem(key)")
        self.p.reload()
        self.assertIsNone(self.ev("MissionDB.read(key)"))

    def test_storage(self):
        self.ev("localStorage.setItem(key,'broken')")
        self.p.reload()
        self.ev("put('0-0','1')")
        self.assertEqual(self.ev("localStorage.getItem(key)"),"broken")
        self.p.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw Error()}})")
        self.p.reload()
        self.ev("toggleVoice(false);put('0-0','7')")
        self.assertEqual(self.ev("record().results['0-0']"),"7")

    def test_desktop(self):
        page = self.browser.new_page(viewport=dict(width=1440,height=900))
        self.addCleanup(page.close)
        page.goto(self.url)
        page.get_by_role("button", name="Explore").click()
        page.get_by_text("View 8-week program",exact=False).click()
        self.assertEqual(page.locator("#app button").count(),56)
        page.locator("#app button").last.click()
        self.assertEqual(page.evaluate("[week,day]"),[8,6])
        page.get_by_role("button", name="Start / resume").click()
        self.assertEqual(page.inner_text("#phase"),"Easy walking")
        page.get_by_role("button", name="Pause").click()
        self.assertIsNone(page.evaluate("timer"))

    def test_layout(self):
        for width in (320,390,1280):
            self.p.set_viewport_size(dict(width=width,height=700))
            for tab in ("program","progress","today"):
                self.ev("view('"+tab+"')")
                self.assertLessEqual(self.ev("document.documentElement.scrollWidth"),width)
        self.assertFalse(self.p.locator("video").count())
        self.assertEqual(self.p.get_by_text("Schematic",exact=False).count(),5)

    def test_media(self):
        clip = self.root / "assets/exercises/push-ups.mp4"
        self.addCleanup(clip.write_bytes, clip.read_bytes())
        clip.write_bytes(b"invalid movie")
        self.ev("""library['Push-ups']={name:'Push-ups',review:'pending',seconds:4,
        generator:'fixture',date:'fixture',reference:'fixture',source:'fixture',terms:'fixture',
        reviewer:'fixture',description:'fixture',file:'assets/exercises/push-ups.mp4'};render()""")
        self.assertFalse(self.p.locator("video").count())
        self.ev("library['Push-ups'].review='approved';render()")
        self.assertTrue(self.ev("document.querySelector('video').paused"))
        self.ev("document.querySelector('video').load()")
        self.p.locator("video").wait_for(state="hidden")
        self.p.locator(".exercise").first.click()
        self.assertTrue(self.p.get_by_text("Schematic · realistic video unavailable").first.is_visible())
        self.assertFalse(self.ev("approvedClip('Push-ups',{...library['Push-ups'],file:'https://example.com/x.mp4'})"))

    def wait_async(self, page, condition):
        deadline = time.monotonic()+8
        while not page.evaluate(condition):
            if time.monotonic() >= deadline:
                self.fail(condition)
            page.wait_for_timeout(50)

    def test_offline_upgrade(self):
        self.ev("navigator.serviceWorker.ready.then(()=>true)")
        self.p.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
        old_cache = self.ev("caches.keys().then(keys=>keys[0])")
        self.ev("""async()=>{const c=await caches.open(mediaCache);
            await c.put(studies['Side plank'],new Response('old',{headers:{'X-Mission15-Tone':'1'}}));
            await c.put(library['Push-ups'].file,new Response('keep'))}""")
        self.assertTrue(old_cache.startswith('mission15-v1.2'))
        self.ev("put('0-0','9')")
        worker = self.root / 'sw.js'
        source = worker.read_text()
        try:
            worker.write_text(Path('sw.js').read_text())
            self.ev("navigator.serviceWorker.ready.then(r=>r.update()).then(()=>true)")
            self.wait_async(self.p, "async()=> (await navigator.serviceWorker.ready).waiting?.state==='installed'")
            self.p.close()
            p=self.ctx.new_page()
            p.goto(self.url)
            self.wait_async(p, f"async()=> (await caches.keys()).length===2 && !(await caches.has('{old_cache}'))")
            p.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
            self.assertTrue(p.evaluate("async()=>!!(await caches.match('./app.js'))"))
            self.assertTrue(p.evaluate("""async()=>{
              const c=await caches.open(mediaCache);
              const updated=await c.match(studies['Side plank']);
              return updated.headers.get('X-Mission15-Tone')==='2' && (await updated.blob()).size>1000 &&
                (await (await c.match(library['Push-ups'].file)).text())==='keep' &&
                (await c.keys()).length===2;
            }"""))
            self.ctx.set_offline(True)
            p.close()
            p=self.ctx.new_page()
            p.goto(self.url+'?launch=1')
            self.assertEqual(p.evaluate("choose(1,0);guideStart();record().results['0-0']"),"9")
            self.assertTrue(p.locator('#guided').is_visible())
        finally:
            worker.write_text(source)

    def test_restore_write_failure(self):
        self.ev("put('0-0','12')")
        self.p.on("dialog", lambda d: d.accept())
        self.ev("""Storage.prototype.setItem=()=>{throw new Error('quota')};
            restore(new File(['{}'],'empty.json'))""")
        self.assertEqual(self.ev("record().results['0-0']"), "12")
        self.assertEqual(self.ev("JSON.parse(localStorage.getItem(key))"), self.ev("data"))

    def test_form_controls(self):
        self.p.locator(".exercise").first.click()
        self.p.get_by_label("Push-ups round 1 actual", exact=True).fill("9")
        effort = self.p.get_by_label("Effort (1–10)")
        effort.fill("7")
        effort.blur()
        self.p.get_by_label("Mission complete").check()
        self.p.get_by_text("Progress",exact=True).click()
        self.p.get_by_role("button",name="Log measurements").tap()
        form=self.p.get_by_role("dialog",name="Log measurements")
        form.get_by_label("Weight (lb)").fill("140")
        form.get_by_label("Body fat (%)").tap()
        self.assertTrue(self.ev("document.activeElement.type==='number'"))
        form.get_by_role("button",name="Save measurements").tap()
        self.p.reload()
        self.ev("choose(1,0)")
        self.assertEqual(self.ev("record()"),dict(results={"0-0":"9"},done=True,
                                                  effort="7",metrics={"weight":140},workoutDates=[self.ev("MissionHistory.localDay()")]))

    def test_review_library(self):
        self.p.goto(self.url+"?review=1")
        self.assertTrue(self.ev("""Object.keys(library).length===27 &&
           plan.flat().every(([n])=>available(n)&&!approvedClip(n))"""))
        for day in range(7):
            self.ev("d=>choose(1,d)",day)
            self.assertTrue(self.ev("""plan[day].every(([n],i)=>
              document.querySelectorAll('article .study')[i].getAttribute('src')===library[n].file)"""))
            self.assertTrue(self.ev("document.documentElement.scrollWidth<=375"))
            self.ev("guideStart();pause()")
            self.assertTrue(self.ev("""steps.every((s,i)=>{
              if(!s[3])return true;
              idx=i;paint();
              return document.querySelector('#guided .study').getAttribute('src')===library[s[3]].file
            })"""))
            self.ev("guideClose()")

    def test_review_offline(self):
        self.p.wait_for_function("navigator.serviceWorker.controller?.state==='activated'")
        self.p.goto(self.url+"?review=1")
        self.ev("choose(1,0);put('0-0','7')")
        self.p.get_by_role("button",name="Settings").click()
        self.p.locator("#downloads summary").click()
        self.p.get_by_text("Save offline",exact=True).click()
        self.p.wait_for_function("document.querySelector('output').textContent.includes('27 files saved')")
        self.ctx.set_offline(True)
        self.p.reload()
        self.ev("choose(1,0)")
        for r,status,size in [('0-1',206,2),('-5',206,5),('99999999-',416,0)]:
            result=self.ev("""async r=>{
              const resp=await fetch(library['Push-ups'].file,{headers:{Range:'bytes='+r}});
              return [resp.status,(await resp.blob()).size]
            }""",r)
            self.assertEqual(result,[status,size])
        for day in range(7):
            self.ev("d=>choose(1,d)",day)
            self.assertTrue(self.ev("""async ()=>{
              for(const v of document.querySelectorAll('.study')){
                if(v.tagName==='IMG'){v.loading='eager';await v.decode();continue}
                if(!v.paused||!v.loop||!v.muted)return false;
                await v.play();v.pause();
                if(!v.videoWidth||v.duration!==3)return false;
              }
              return true
            }"""))
        self.ev("choose(1,0);guideStart();idx=1;paint()")
        self.ev("document.querySelector('#guided video').play()")
        self.ev("pause()")
        self.assertTrue(self.ev("document.querySelector('#guided video').paused"))
        self.ev("guideClose();document.querySelector('dialog').showModal();document.querySelector('details').open=true")
        self.p.get_by_text("Remove downloads").click()
        self.wait_async(self.p,"async()=>!(await caches.has(mediaCache))")
        self.assertEqual(self.ev("JSON.parse(localStorage.getItem(key))['1-0'].results['0-0']"),"7")

    def test_gallery(self):
        self.p.goto(self.url+"review.html")
        self.assertEqual(self.p.locator("option").count(),27)
        self.p.get_by_text("Previous", exact=True).click()
        self.assertEqual(self.p.locator("img").get_attribute("alt"),"Deep breathing")
        self.p.get_by_text("Next", exact=True).click()
        self.assertTrue(self.ev("document.querySelector('video').paused"))
        self.p.locator("a").click()
        self.assertTrue(self.ev("reviewing"))
        self.p.get_by_role("button",name="Settings").click()
        self.p.get_by_text("Exit preview",exact=True).click()
        self.assertFalse(self.ev("reviewing"))

    def test_skip(self):
        self.clock()
        skip = self.p.locator("#skip")
        self.assertFalse(skip.is_visible())
        self.ev("start();advance(4500)")
        self.assertEqual(skip.inner_text(), "Skip warm-up")
        skip.tap()
        self.assertEqual(self.ev("[idx,remaining,!!timer]"), [1,30,True])
        self.ev("advance(1575);pause()")
        skip.tap()
        self.assertEqual(self.ev("[idx,remaining,timer]"), [2,30,None])
        self.ev("start();advance(30000)")
        self.assertEqual(self.ev("[idx,remaining]"), [3,30])
        self.ev("reset()")
        self.assertFalse(skip.is_visible())
        self.ev("choose(8,0);guideStart()")
        self.p.locator("#guided").get_by_text("Skip warm-up").tap()
        self.assertTrue(self.ev("preparing()"))
        self.p.get_by_text("Skip prep",exact=True).tap()
        self.p.fill("#quick","6")
        self.p.locator("#guided").get_by_text("Skip step").tap()
        self.assertEqual(self.ev("[remaining,record().results['0-0']]"),[15,"6"])
        self.ev("for(let i=0;i<35 && timer;i++)skipStep()")
        self.assertEqual(self.ev("[idx,remaining,timer,record().done]"),[23,0,None,False])
        self.assertFalse(self.p.locator("#guided").get_by_text("Skip step").count())
        self.ev("guideClose();choose(1,6);start();pause()")
        self.assertEqual(skip.inner_text(),"Skip step")
        self.ev("for(let i=0;i<7;i++)skipStep()")
        self.assertEqual(self.ev("[idx,remaining,timer,record().done]"),[7,0,None,False])

    def test_illustrated(self):
        self.p.emulate_media(reduced_motion="no-preference")
        self.p.goto(self.url+"illustrated/")
        self.assertEqual(self.ev("list.length"),28)
        for i in range(28):
            self.p.select_option("#move",index=i)
            self.p.wait_for_function("player.currentTime>0 && player.loop && player.muted")
            self.assertTrue(self.ev("player.currentSrc === new URL(list.value, location.href).href"))
        self.p.locator("a").tap()
        self.p.wait_for_url("**/?review=1&illustrated=1")
        self.clock()
        self.ev("choose(1,0);guideStart();advance(115000)")
        self.p.wait_for_function("document.querySelector('#guided video')?.currentTime>0")
        self.assertTrue(self.ev("preparing() && document.querySelector('#guided video').src.endsWith('illustrated/push-ups.mp4')"))
        self.ev("advance(5000)")
        self.assertFalse(self.ev("preparing()"))
        self.ev("guideClose();choose(1,2)")
        self.assertTrue(self.ev("document.querySelector('article video').src.endsWith('illustrated/squats.mp4')"))
        self.ev("document.querySelector('article video').dispatchEvent(new Event('error'))")
        self.p.locator(".exercise").first.tap()
        self.p.wait_for_selector("#exercise-0 canvas[data-frame]")
        self.assertTrue(self.ev("studies['Step jacks'].endsWith('/step-jacks.mp4')"))
        self.ev("choose(1,0)")
        self.ev("document.querySelector('article:last-of-type video').dispatchEvent(new Event('error'))")
        self.p.locator(".exercise").last.tap()
        self.p.wait_for_selector("article:last-of-type canvas[data-frame]")

    def test_illustrated_offline(self):
        self.p.wait_for_function("navigator.serviceWorker.controller?.state==='activated'")
        self.p.goto(self.url+"?review=1")
        self.p.get_by_role("button",name="Settings").click()
        self.p.locator("#illustratedSwitch").check()
        self.p.locator("#downloads summary").click()
        self.p.get_by_text("Save offline",exact=True).click()
        self.p.wait_for_function("document.querySelector('output').textContent.includes('27 files saved')")
        self.ctx.set_offline(True)
        self.p.goto(self.url+"?review=1")
        self.assertTrue(self.ev("illustrated && Object.keys(studies).length===27"))
        self.assertTrue(self.ev("""async()=> (await Promise.all(Object.values(studies).map(async file=>{
            const r=await fetch(file,{headers:{Range:'bytes=0-1'}});
            return r.status===206 && (await r.blob()).size===2;
        }))).every(Boolean)"""))
        self.ev("choose(1,0);guideStart();skipStep()")
        self.p.wait_for_function("document.querySelector('#guided video')?.videoWidth===960")
        self.ev("guideClose();setIllustrated(false)")
        self.assertTrue(self.ev("document.querySelector('article video').src.includes('/assets/')"))

    def test_iphone_cards(self):
        p=self.p
        p.emulate_media(reduced_motion="no-preference")
        self.ev("localStorage.setItem(previewKey,'true')")
        p.add_init_script("Object.defineProperty(navigator,'userAgent',{value:'iPhone'})")
        p.goto(self.url)
        self.ev("choose(1,2)")
        self.assertEqual(p.locator("article canvas").count(),0)
        p.locator(".exercise").first.tap()
        p.wait_for_function("Number(document.querySelector('#exercise-0 canvas')?.dataset.frame)>0")
        self.assertEqual(p.locator("article svg,article video").count(),0)
        self.assertIn("Bodyweight squats",p.get_attribute("#exercise-0 canvas","aria-label"))
        p.locator(".cardPlayback").tap()
        frame=self.ev("document.querySelector('#exercise-0 canvas').dataset.frame")
        p.wait_for_timeout(250)
        self.assertEqual(self.ev("document.querySelector('#exercise-0 canvas').dataset.frame"),frame)
        p.locator(".cardPlayback").tap()
        p.locator(".exercise").first.tap()
        self.assertEqual(p.locator(".cardPlayback").text_content(),"Play demonstration")
        self.ctx.set_offline(True)
        p.emulate_media(reduced_motion="reduce")
        self.ev("choose(1,0)")
        p.locator(".exercise").nth(1).tap()
        p.wait_for_selector('#exercise-1 canvas[data-frame="0"]')
        self.assertIn("RIGHT",p.inner_text("#exercise-1 .sideCue"))
        p.locator(".cardPlayback").tap()
        p.wait_for_function("document.querySelector('#exercise-1 .sideCue').textContent.includes('LEFT')")
        self.ev("guideStart()")
        self.assertEqual(p.locator(".cardPlayback").text_content(),"Play demonstration")
        self.ev("guideClose();reset();setPreview(false)")
        self.assertEqual(p.locator("article canvas, article [data-frames]").count(),0)

    def test_card_realistic_failure(self):
        self.p.goto(self.url+"?review=1&illustrated=0")
        self.ev("choose(1,2)")
        self.p.locator(".exercise").first.tap()
        self.ev("document.querySelector('article video').dispatchEvent(new Event('error'))")
        self.p.wait_for_selector("#exercise-0 canvas[data-frame]")
        self.assertFalse(self.p.locator("#exercise-0 svg").count())
        self.assertIn("Illustrated",self.p.inner_text("#exercise-0"))

    def test_iphone_bird_dogs(self):
        self.p.emulate_media(reduced_motion="no-preference")
        self.p.goto(self.url+"?review=1&illustrated=1")
        self.clock()
        self.ev("""Object.defineProperty(navigator,'userAgent',{value:'iPhone'});
            choose(1,1);guideStart();advance(151000)""")
        self.p.wait_for_function("document.querySelector('#guided').preparedDemo.image.naturalWidth>0")
        self.ev("advance(24000)")
        self.assertEqual(self.ev("[remaining,preparing()]"),[5,True])
        self.assertIn("Bird dogs",self.p.inner_text("#guideControls"))
        self.assertEqual(self.p.locator("#guided video").count(),0)
        self.p.wait_for_function("Number(document.querySelector('#demo canvas').dataset.frame)>0")
        self.p.locator("#playPause").tap()
        frame = self.ev("document.querySelector('#demo canvas').dataset.frame")
        self.p.wait_for_timeout(300)
        self.assertEqual(self.ev("document.querySelector('#demo canvas').dataset.frame"),frame)
        self.p.locator("#playPause").tap()
        self.ev("advance(5000)")
        self.p.wait_for_function("Number(document.querySelector('#demo canvas').dataset.frame)>1")
        self.assertEqual(self.ev("[idx,remaining]"),[3,30])

    def test_guided_prep(self):
        self.p.emulate_media(reduced_motion="no-preference")
        self.p.goto(self.url+"?review=1")
        self.clock()
        self.ev("choose(1,0);guideStart();window.bufferedDemo=document.querySelector('#guided').preparedDemo.node.querySelector('video');advance(115000)")
        self.assertEqual(self.ev("[idx,remaining,preparing()]"),[0,5,True])
        self.p.wait_for_function("document.querySelector('#guided video')?.currentTime>0")
        self.ev("window.demoClip=document.querySelector('#guided video');pause()")
        self.assertTrue(self.ev("demoClip.paused&&demoClip.muted"))
        self.assertTrue(self.ev("demoClip===bufferedDemo && !demoClip.controls && demoClip.playsInline"))
        self.assertTrue(self.ev("document.querySelector('article video').controls"))
        self.ev("start()")
        self.p.wait_for_function("!demoClip.paused")
        self.ev("demoClip.pause()")
        self.p.wait_for_function("demoClip.dataset.manual==='yes'")
        self.ev("advance(5000)")
        self.assertEqual(self.ev("[idx,remaining,demoClip.isConnected,demoClip.paused]"),[1,30,True,True])
        self.p.fill("#quick","9")
        self.ev("advance(30000);pause()")
        self.ev("window.upcoming=document.querySelector('#guided').preparedDemo.node.querySelector('video')")
        self.assertTrue(self.ev("upcoming.paused && upcoming.preload==='auto' && !upcoming.controls"))
        self.ev("skipStep()")
        self.assertTrue(self.ev("upcoming===document.querySelector('#demo video') && upcoming.paused"))
        self.assertEqual(self.ev("[idx,remaining,timer,preparing()]"),[2,5,None,True])
        self.assertEqual(self.p.input_value("#quick"),"9")
        self.ev("start();advance(5000)")
        self.assertEqual(self.ev("[idx,remaining,record().results['0-0']]"),[3,30,"9"])
        self.ev("advance(720000)")
        self.assertEqual(self.ev("[idx,remaining,timer]"),[23,0,None])

    def test_guided_autoplay_fallback(self):
        self.p.goto(self.url+"?review=1")
        self.clock()
        self.ev("choose(1,0);guideStart();skipStep()")
        self.assertTrue(self.ev("document.querySelector('#guided video').paused"))
        self.p.emulate_media(reduced_motion="no-preference")
        self.ev("""window.attempts=0;HTMLMediaElement.prototype.play=()=>{
          attempts++;return Promise.reject(new Error('blocked'))};
          advance(35000);skipStep();tick();tick()""")
        self.p.wait_for_function("Number(document.querySelector('#demo canvas')?.dataset.frame)>0")
        self.assertEqual(self.ev("[attempts,remaining]"),[1,5])

    def test_guided_stalled_media(self):
        self.p.emulate_media(reduced_motion="no-preference")
        self.p.goto(self.url+"?review=1&illustrated=1")
        self.clock()
        self.ev("""Object.defineProperty(HTMLVideoElement.prototype, 'readyState', {get:()=>0});
            HTMLVideoElement.prototype.play=()=>new Promise(()=>{});
            choose(1,0);guideStart();advance(180000)""")
        self.p.wait_for_function("Number(document.querySelector('#demo canvas')?.dataset.frame)>0")
        self.assertEqual(self.ev("[idx,remaining]"),[3,30])

    def test_guided_video_failure(self):
        self.p.emulate_media(reduced_motion="no-preference")
        self.p.wait_for_function("!!navigator.serviceWorker.controller")
        self.assertEqual(self.ev("""async()=>{const r=await fetch(studies['Push-ups'],
            {headers:{Range:'bytes=0-1'}});return [r.status,(await r.blob()).size]}"""),[206,2])
        self.ctx.set_offline(True)
        self.p.goto(self.url+"?review=1&illustrated=1")
        self.clock()
        self.ev("""choose(1,0);guideStart();advance(180000);
            document.querySelector('#demo video')?.dispatchEvent(new Event('error'))""")
        self.p.wait_for_function("Number(document.querySelector('#demo canvas')?.dataset.frame)>0")
        self.assertIn("Shoulder taps", self.p.inner_text("#guideControls"))
        self.assertEqual(self.p.locator('#demo svg').count(),0)
        self.ev("pause()")
        frame = self.ev("document.querySelector('#demo canvas').dataset.frame")
        self.p.wait_for_timeout(400)
        self.assertEqual(self.ev("document.querySelector('#demo canvas').dataset.frame"),frame)
        self.ev("start()")
        self.p.wait_for_function("document.querySelector('#demo .sideCue').textContent.includes('LEFT')")

    def test_instructor_relaunch(self):
        self.p.goto(self.url+"?review=1&illustrated=1")
        self.ev("choose(1,0);guideStart();skipStep();pause()")
        self.p.goto(self.url)
        self.p.locator("#recovery button").first.tap()
        self.assertTrue(self.ev("document.querySelector('#guided video').src.endsWith('illustrated/push-ups.mp4')"))
        self.ev("guideClose();reset();setPreview(false)")
        self.p.goto(self.url)
        self.assertFalse(self.ev("reviewing"))
        self.p.get_by_text("Use illustrated instructor",exact=True).filter(visible=True).tap()
        self.assertTrue(self.ev("illustrated && reviewing"))

    def test_preview_switch(self):
        self.clock()
        self.p.emulate_media(reduced_motion="no-preference")
        self.ev("choose(1,0);put('0-0','8');guideStart();skipStep()")
        self.assertTrue(self.p.locator("#guided svg").is_visible())
        self.p.locator("#guided").get_by_text("Use illustrated instructor").tap()
        self.p.wait_for_function("document.querySelector('#guided video')?.currentTime>0")
        self.assertEqual(self.ev("[remaining,idx,record().results['0-0']]"),[5,0,"8"])
        self.p.goto(self.url)
        self.ev("choose(1,0)")
        self.assertTrue(self.p.locator("#previewSwitch").is_checked())
        self.p.locator(".exercise").first.click()
        self.assertTrue(self.p.locator("article video").first.is_visible())
        self.assertFalse(self.ev("approvedClip('Push-ups')"))
        self.p.get_by_role("button",name="Settings").click()
        self.p.locator("#previewSwitch").uncheck()
        self.p.reload()
        self.assertFalse(self.ev("reviewing"))
        self.assertEqual(self.ev("JSON.parse(localStorage.getItem(key))['1-0'].results['0-0']"),"8")

    def test_multiple_workouts(self):
        p = self.p
        self.clock()
        p.tap("#guideStart")
        self.ev("advance(130500)")
        p.fill("#quick","8")
        p.tap("#playPause")
        p.tap('[aria-label="Exit / pause"]')
        p.tap("#exitSheet .primary")
        self.assertIn("Upper body",p.inner_text("#recovery"))
        p.get_by_text("Choose another workout",exact=False).tap()
        p.get_by_role("button",name="Mobility").tap()
        p.tap(".routine")
        p.tap(".routineSheet .primary")
        self.ev("advance(42000)")
        p.tap('[aria-label="Exit / pause"]')
        p.tap("#exitSheet .primary")
        p.reload()
        self.assertIn("Recovery",p.inner_text("#recovery"))
        p.get_by_role("button",name="Progress",exact=True).tap()
        self.assertEqual(p.locator(".unfinished progress").count(),2)
        self.clock()
        p.locator(".unfinished button").nth(2).tap()
        self.assertEqual(self.ev("[day,idx,pausedMs,!!timer,quick.value]"),[0,1,19500,False,"8"])
        self.ev("advance(4900)")
        self.assertEqual(self.ev("pausedMs"),19500)
        self.ev("advance(100)")
        p.wait_for_function("!!timer")
        self.assertEqual(self.ev("timeLeftMs"),19500)
        self.ev("advance(900000)")
        p.get_by_text("Mark mission complete").tap()
        self.assertEqual(self.ev("Object.keys(readPositions())"),["1-6"])
        self.assertEqual(self.ev("record().workoutDates.length"),1)

    def test_resume_after_break(self):
        self.clock()
        self.ev("guideStart();advance(140000);pause();guideClose();choose(1,0);advance(1800000)")
        self.p.once("dialog",lambda d:d.accept())
        self.p.tap("#recovery .primary")
        self.assertIn("March gently",self.p.inner_text("#resumePrep"))
        self.p.tap("#resumePrep button")
        self.assertIn("Get ready",self.p.inner_text("#resumePrep"))
        self.assertEqual(self.ev("[idx,pausedMs]"),[1,10000])
        self.p.tap('[aria-label="Exit / pause"]')
        self.p.once("dialog",lambda d:d.accept())
        self.p.tap("#exitSheet .danger")
        self.assertEqual(self.ev("savedWorkouts()"),[])

    def test_home_week_dates(self):
        page = self.p
        page.set_viewport_size(dict(width=320,height=667))
        page.clock.set_fixed_time("2025-12-31T12:00:00Z")
        self.ev("choose(1,2)")
        strip = page.locator(".days")
        self.assertEqual(strip.locator("time").all_text_contents(),["29","30","31","1","2","3","4"])
        self.assertEqual(strip.locator('[aria-current="date"]').get_attribute("aria-label"),"Wednesday")
        friday = strip.get_by_role("button",name="Friday")
        friday.tap()
        self.assertEqual(friday.get_attribute("aria-pressed"),"true")
        self.assertEqual(self.ev("[week,day]"),[1,4])
        page.get_by_label("Mission complete").check()
        self.assertEqual(friday.locator("time").text_content(),"2✓")
        self.assertIn("workout complete",friday.get_attribute("aria-description"))
        page.get_by_label("Week",exact=True).select_option("2")
        self.assertEqual(friday.locator("time").text_content(),"2")
        self.assertTrue(self.ev("document.documentElement.scrollWidth<=innerWidth"))

    def test_exercise_library(self):
        p = self.p
        p.set_viewport_size(dict(width=320,height=667))
        p.add_init_script("Object.defineProperty(navigator, 'userAgent', {value:'iPhone'})")
        p.goto(self.url+"?review=1&illustrated=1")
        self.ev("choose(1,0);put('0-0','8');start();pause()")
        before=self.ev("[localStorage.getItem(historyNamespace),localStorage.getItem(positionsKey())]")
        p.get_by_role("button",name="Explore",exact=True).tap()
        p.get_by_role("button",name="Exercises",exact=True).tap()
        search=p.get_by_role("searchbox",name="Search exercises")
        results=p.locator(".exerciseResults button")
        self.assertEqual(results.count(),27)
        self.assertEqual(p.locator(".exerciseResults :is(video,canvas)").count(),0)
        search.fill(" PUSH UPS ")
        self.assertEqual(results.count(),2)
        search.fill("lower body")
        self.assertEqual(results.count(),5)
        search.fill("<missing>")
        self.assertIn("No exercises found",p.locator(".exerciseCount").inner_text())
        self.assertEqual(results.count(),0)
        search.fill("side plank")
        results.first.tap()
        details=p.get_by_role("dialog",name="Side plank")
        canvas=details.locator("canvas")
        p.wait_for_function("document.querySelector('.exerciseSheet canvas')?.dataset.frame === '0'")
        details.get_by_role("button",name="Switch sides").tap()
        self.assertIn("LEFT",details.locator(".sideCue").inner_text())
        details.get_by_role("button",name="Close").tap()
        self.assertEqual(search.input_value(),"side plank")
        self.assertTrue(self.ev("document.activeElement.matches('.exerciseResults button')"))
        self.assertTrue(self.ev("document.documentElement.scrollWidth<=innerWidth"))
        self.ctx.set_offline(True)
        try:
            p.reload()
            p.get_by_role("button",name="Explore",exact=True).tap()
            p.get_by_role("button",name="Exercises",exact=True).tap()
            search.fill("bird dogs")
            results.first.tap()
            p.wait_for_function("document.querySelector('.exerciseSheet canvas')?.dataset.frame === '0'")
            self.assertEqual(self.ev("[localStorage.getItem(historyNamespace),localStorage.getItem(positionsKey())]"),before)
            self.assertFalse(self.ev("Boolean(timer || guided)"))
        finally:
            self.ctx.set_offline(False)

    def test_exercise_favorites(self):
        p = self.p
        p.set_viewport_size(dict(width=320,height=667))
        p.get_by_role("button",name="Explore",exact=True).tap()
        p.get_by_role("button",name="Exercises",exact=True).tap()
        favorites=p.get_by_role("button",name="Favorites",exact=True)
        favorites.tap()
        self.assertIn("No favorites yet",p.locator(".exerciseCount").inner_text())
        favorites.tap()
        search=p.get_by_role("searchbox")
        search.fill("bird dogs")
        result=p.locator(".exerciseResults button")
        result.tap()
        p.get_by_role("button",name="Save to favorites").tap()
        p.get_by_role("dialog").get_by_role("button",name="Close").tap()
        p.wait_for_selector('.exerciseResults button[aria-description="Saved to favorites"]')
        self.assertEqual(self.ev("document.activeElement.value"),"Bird dogs")
        favorites.tap()
        search.fill("side plank")
        self.assertEqual(result.count(),0)
        self.assertIn("No favorites match",p.locator(".exerciseCount").inner_text())
        self.ctx.set_offline(True)
        try:
            p.reload()
            p.get_by_role("button",name="Explore",exact=True).tap()
            p.get_by_role("button",name="Exercises",exact=True).tap()
            favorites.tap()
            self.assertEqual(result.count(),1)
            self.assertIn("Bird dogs",result.inner_text())
            result.tap()
            p.get_by_role("button",name="Remove from favorites").tap()
            p.get_by_role("dialog").get_by_role("button",name="Close").tap()
            p.wait_for_function("document.activeElement.matches('.favoritesFilter')")
            self.assertEqual(result.count(),0)
            self.assertEqual(self.ev("JSON.parse(localStorage.getItem(favoritesKey()))"),[])
            self.assertTrue(self.ev("document.documentElement.scrollWidth<=innerWidth"))
        finally:
            self.ctx.set_offline(False)

    def test_custom_routine_lifecycle(self):
        p = self.p
        p.set_viewport_size(dict(width=320,height=667))
        p.add_init_script("Object.defineProperty(navigator, 'userAgent', {value:'iPhone'})")
        p.goto(self.url+"?review=1&illustrated=1")
        self.ev("choose(1,0);put('0-0','8');start();pause()")
        self.ev("localStorage.setItem(favoritesKey(), JSON.stringify(['Side plank']))")
        program = self.ev("[localStorage.getItem(historyNamespace),localStorage.getItem(positionsKey())]")
        p.get_by_role("button",name="Explore",exact=True).tap()
        p.get_by_role("button",name="Create routine").tap()
        editor = p.get_by_role("dialog",name="Create routine")
        editor.get_by_label("Routine name").fill("Lunch break")
        editor.get_by_label("Choose from favorites").check()
        self.assertEqual(editor.locator("option").all_text_contents(),["Choose an exercise","Side plank"])
        editor.get_by_label("Exercise",exact=True).select_option("Side plank")
        editor.get_by_role("button",name="Add exercise").tap()
        editor.get_by_label("Choose from favorites").uncheck()
        editor.get_by_label("Exercise",exact=True).select_option("Push-ups")
        editor.get_by_role("button",name="Add exercise").tap()
        editor.get_by_role("button",name="Move up").last.tap()
        self.assertIn("Push-ups",editor.locator("legend").first.inner_text())
        editor.get_by_role("button",name="Move down").first.tap()
        editor.get_by_label("Work (sec)").first.fill("21")
        self.assertFalse(self.ev("document.querySelector('.customTiming input').validity.valid"))
        editor.get_by_label("Work (sec)").first.fill("20")
        editor.get_by_label("Rest after (sec)").fill("7")
        self.assertTrue(self.ev("document.querySelector('.customEditor').scrollWidth <= document.querySelector('.customEditor').clientWidth"))
        editor.get_by_role("button",name="Save routine").tap()
        self.clock()
        card=p.locator(".customRoutineCard")
        p.wait_for_function("document.activeElement.matches('.customRoutineCard')")
        self.assertIn("3 min 2 sec · 2 exercises",card.inner_text())
        self.assertTrue(card.locator(".scene").is_visible())
        card.tap()
        detail=p.get_by_role("dialog",name="Lunch break")
        self.assertEqual(detail.locator(".customRoutinePreview b").all_text_contents(),["Side plank","Push-ups"])
        self.assertIn("20 sec work · 7 sec rest",detail.inner_text())
        self.assertTrue(self.ev("document.querySelector('.customRoutineSheet').scrollWidth <= document.querySelector('.customRoutineSheet').clientWidth"))
        self.assertFalse(self.ev("Boolean(timer || guided)"))
        detail.get_by_role("button",name="Close").tap()
        p.wait_for_function("document.activeElement.matches('.customRoutineCard')")
        card.tap()
        detail.get_by_role("button",name="Start workout").tap()
        self.assertEqual(self.ev("steps.map(s=>s[1])"),[120,20,12,30])
        self.ev("advance(126000)")
        self.assertEqual(self.ev("[idx,timeLeftMs,sidePhase().side]"),[1,14000,"Right"])
        p.locator("#guideControls button").first.tap()
        p.get_by_role("button",name="Save & exit").tap()
        self.assertIn("In progress",card.inner_text())
        card.tap()
        p.locator(".customRoutineSheet").get_by_role("button",name="Edit routine").tap()
        editor = p.get_by_role("dialog",name="Edit routine")
        editor.get_by_label("Work (sec)").first.fill("40")
        editor.get_by_role("button",name="Save routine").tap()
        p.wait_for_selector(".customEditor",state="hidden")
        self.ctx.set_offline(True)
        try:
            p.reload()
            self.clock()
            p.get_by_role("button",name="Progress",exact=True).tap()
            p.locator(".unfinished").get_by_role("button",name="Resume routine").tap()
            self.assertEqual(self.ev("[idx,pausedMs,steps[1][1]]"),[1,14000,20])
            p.wait_for_function("document.querySelector('#demo canvas')?.dataset.frame==='0'")
            p.tap("#playPause")
            self.ev("advance(4000)")
            self.assertEqual(self.ev("sidePhase().side"),"Left")
            self.ev("advance(52000)")
            self.assertEqual(p.locator("#demo dd").nth(1).inner_text(),"2")
            p.get_by_role("button",name="Save summary for later").tap()
            p.reload()
            p.get_by_role("button",name="Progress",exact=True).tap()
            self.assertIn("Ready to save",p.locator(".unfinished").inner_text())
            p.locator(".unfinished").get_by_role("button",name="Resume routine").tap()
            p.get_by_role("button",name="Save workout",exact=True).tap()
            self.ev("finishCustomRoutine()")
            p.reload()
            p.get_by_role("button",name="Progress",exact=True).tap()
            p.locator(".workoutHistory > summary").tap()
            p.locator(".customProgress > summary").tap()
            self.assertIn("Lunch break",p.locator(".customProgress").inner_text())
            self.assertIn("2 finished",p.locator(".customProgress").inner_text())
            self.assertEqual(self.ev("[localStorage.getItem(historyNamespace),localStorage.getItem(positionsKey())]"),program)
            self.assertEqual(self.ev("[Object.keys(readCustom().positions).length,readCustom().history.length]"),[0,1])
            self.assertTrue(self.ev("document.documentElement.scrollWidth<=innerWidth"))
        finally:
            self.ctx.set_offline(False)

    def test_custom_routine_prevents_repeated_exercises(self):
        p = self.p
        self.ev("localStorage.setItem(favoritesKey(), JSON.stringify(['Deep breathing']))")
        p.get_by_role("button",name="Explore",exact=True).tap()
        p.get_by_role("button",name="Create routine").tap()
        editor = p.get_by_role("dialog")
        picker = editor.get_by_label("Exercise",exact=True)
        add = editor.get_by_role("button",name="Add exercise")
        editor.get_by_label("Choose from favorites").check()
        self.assertTrue(add.is_disabled())
        picker.select_option("Deep breathing")
        self.ev("document.querySelector('.addCustomMove').click();document.querySelector('.addCustomMove').click()")
        self.assertEqual(editor.locator("legend").all_text_contents(),["1. Deep breathing"])
        self.assertTrue(picker.is_disabled())
        self.assertTrue(add.is_disabled())
        editor.get_by_label("Choose from favorites").uncheck()
        self.assertNotIn("Deep breathing",picker.locator("option").all_text_contents())
        self.assertEqual(picker.input_value(),"")
        editor.get_by_role("button",name="Remove",exact=True).tap()
        self.assertIn("Deep breathing",picker.locator("option").all_text_contents())
        editor.get_by_role("button",name="Close").tap()

    def test_legacy_custom_repeats_remain_resumable(self):
        p = self.p
        self.ev("""updateCustom(store => {
            const id=crypto.randomUUID();
            store.routines[id]={id,name:'Older routine',moves:[
                {name:'Deep breathing',work:30,rest:10},{name:'Deep breathing',work:44,rest:0}
            ]};
        })""")
        p.get_by_role("button",name="Explore",exact=True).tap()
        card=p.locator(".customRoutineCard")
        self.assertTrue(card.locator(".scene").is_visible())
        card.tap()
        p.locator(".customRoutineSheet").get_by_role("button",name="Start workout").tap()
        p.locator("#guideControls button").first.tap()
        p.get_by_role("button",name="Save & exit").tap()
        self.assertIn("In progress",card.inner_text())
        card.tap()
        p.locator(".customRoutineSheet").get_by_role("button",name="Edit routine").tap()
        editor=p.get_by_role("dialog",name="Edit routine")
        editor.get_by_role("button",name="Save routine").tap()
        editor.get_by_text("Remove repeated exercises before saving.").wait_for()
        editor.get_by_role("button",name="Remove",exact=True).last.tap()
        editor.get_by_role("button",name="Save routine").tap()
        p.wait_for_selector(".customEditor",state="hidden")
        card.tap()
        p.get_by_text("Your paused workout keeps its original exercises and timing.").wait_for()
        p.locator(".customRoutineSheet").get_by_role("button",name="Resume workout").tap()
        self.assertEqual(self.ev("steps.filter(step=>step[3]==='Deep breathing').map(step=>step[1])"),[30,44])
        self.assertEqual(self.ev("Object.values(readCustom().routines)[0].moves.length"),1)

    def test_android_collapsed_cards_defer_video_requests(self):
        context=self.browser.new_context(
            viewport=dict(width=393,height=741),is_mobile=True,has_touch=True,
            user_agent="Mozilla/5.0 (Linux; Android 14) Chrome/140.0.0.0 Mobile Safari/537.36",
            service_workers="block",
        )
        self.addCleanup(context.close)
        p=context.new_page()
        videos=[]
        p.on("request",lambda request: videos.append(request.url) if request.url.endswith(".mp4") else None)
        p.goto(self.url+"?review=1&illustrated=1")
        p.get_by_role("button",name="Wednesday",exact=True).tap()
        p.wait_for_function("""() => {
            const videos = [...document.querySelectorAll('article video')];
            return videos.length > 0 && videos.every(video => video.preload === 'none' &&
                video.networkState === HTMLMediaElement.NETWORK_IDLE);
        }""")
        self.assertEqual(videos,[])
        self.assertIn("routines.webp",p.locator(".hero .scene").evaluate("(el) => getComputedStyle(el).backgroundImage"))
        p.locator(".exercise").first.tap()
        p.wait_for_function("document.querySelector('#exercise-0 video')?.readyState >= 1")
        self.assertTrue(videos)
        self.assertTrue(all(url.endswith("/illustrated/squats.mp4") for url in videos),videos)
