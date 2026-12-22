"""Run against the built release module with local fixtures and a mock HA host."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def serve(route):
    url = route.request.url
    if url == "https://dashboard.test/":
        return route.fulfill(content_type="text/html", body="""<!doctype html>
        <meta charset=utf-8><style>body{margin:0;background:#101118}
        main{width:480px;padding:12px}aside{width:320px}</style>
        <main></main><aside></aside>""")
    if url.startswith("https://dashboard.test/local/"):
        return route.fulfill(content_type="image/svg+xml", path=ROOT / "tests/showcar.svg")
    raise AssertionError(f"Unexpected request to {url}")


SETUP = """() => {
  customElements.define('ha-selector', class extends HTMLElement {});
  const Type=customElements.get('autopulse-card');
  window.main=document.querySelector('main');
  window.card=new Type();
  window.editor=Type.getConfigElement();
  window.calls=[];
  window.media=[];
  window.details=[];
  window.ha={
    states:{},
    callService:(d,s,data)=>calls.push([d,s,data.entity_id]),
    callWS:async q=>{media.push(q);return {url:'/local/vehicle.svg?signed=1'}}
  };
  window.config={type:'custom:autopulse-card',image:'/local/vehicle.svg'};
  for(const [key,domain,state] of [
    ['soc','sensor','76'],['range','sensor','284'],['odometer','sensor','18432'],
    ['charge','sensor','yes'],['cabin','sensor','20.5'],['pressure','sensor','2.4'],
    ['lock','lock','locked'],['climate','switch','on'],['defrost','switch','off'],
    ['port','cover','open'],['driver','switch','on'],['passenger','switch','off'],
    ['wheel','switch','on'],['trunk','cover','closed'],['windows','cover','closed'],
    ['lights','light','off'],['mirrors','switch','off'],['alarm','switch','on']]){
    const id=domain+'.vehicle_'+key;
    ha.states[id]={entity_id:id,state,attributes:{friendly_name:key}};
    config[key]=id;
  }
  main.append(card);
  document.querySelector('aside').append(editor);
  document.addEventListener('hass-more-info',e=>details.push(e.detail.entityId));
  document.addEventListener('config-changed',e=>{
    window.config=e.detail.config;
    card.setConfig(config);
  });
  card.hass=ha;
  card.setConfig(Type.getStubConfig());
  editor.setConfig(config);
  editor.hass=ha;
}"""


def layouts(page):
    assert page.locator("autopulse-card .setup").count() == 1
    page.evaluate("card.setConfig(config)")
    assert page.locator("autopulse-card .d14").count() == 1
    page.locator(".vehicle img").evaluate("img=>img.decode()")
    if "--preview" in sys.argv:
        page.locator("main").screenshot(path=ROOT / "assets/preview.png")
    issues = page.evaluate("""() => {
      const bad=[];
      for (const width of [300,360,400,480,620]) {
        main.style.width=width+'px';
        for (let design=1; design<=30; design++){
          card.setConfig({...config,design});
          const root=card.shadowRoot, box=root.querySelector('.ap');
          const picture=root.querySelector('.vehicle img');
          const buttons=[...root.querySelectorAll('.control')];
          const sensors=[...root.querySelectorAll('.info')];
          if (buttons.length!==12 || sensors.length!==6 || box.scrollWidth>width+1 ||
              sensors.some(b=>!b.querySelector('.ico')?.getBoundingClientRect().width) ||
              picture.clientHeight===0 || getComputedStyle(picture).objectFit!=='contain' ||
              card.getCardSize()!==Math.ceil(card.getBoundingClientRect().height/50))
            bad.push([width,design,'geometry']);
          const area=box.getBoundingClientRect();
          for(const b of [...buttons,...sensors]){
            const r=b.getBoundingClientRect();
            if(r.width<1 || r.height<1 || r.right>area.right+1 || r.left<area.left-1)
              bad.push([width,design,b.dataset.key]);
          }
        }
      }
      main.style.width='480px';
      card.setConfig(config);
      return bad;
    }""")
    assert not issues, issues
    print("All 30 designs, five column widths, 12 controls and six readings passed.")


def actions(page):
    page.locator(".info.soc").click()
    assert page.evaluate("details") == ["sensor.vehicle_soc"]
    page.locator(".control.climate").click()
    assert page.evaluate("calls") == [["switch", "turn_off", "switch.vehicle_climate"]]
    page.once("dialog", lambda dialog: dialog.dismiss())
    page.locator(".control.lock").click()
    assert page.evaluate("calls.length") == 1
    page.once("dialog", lambda dialog: dialog.accept())
    page.locator(".control.lock").click()
    assert page.evaluate("calls.at(-1)") == ["lock", "unlock", "lock.vehicle_lock"]
    page.evaluate("ha.states[config.lock].state='unlocked'; card.hass=ha")
    assert page.locator(".control.lock .status").inner_text() == "Ulåst"
    print("Sensor events, confirmed actions and live updates passed.")


def settings(page):
    def field(name):
        return page.locator(f'autopulse-editor [data-key="{name}"]')

    def group(name):
        page.locator(f'details[data-section="{name}"] summary').click()

    assert field("design").input_value() == "14"
    assert field("design").locator("option").count() == 30
    group("design")
    field("design").select_option("11")
    assert page.locator(".d11").count() == 1
    page.locator("ha-selector").evaluate("""el=>el.dispatchEvent(new CustomEvent('value-changed',
      {detail:{value:{media_content_id:'media-source://image_upload/test'}}}))""")
    page.wait_for_selector('autopulse-card img[src*="signed"]')
    page.evaluate("card.hass=ha")
    assert page.evaluate("config.image") == "media-source://image_upload/test"
    assert page.evaluate("media") == [
        {"type": "media_source/resolve_media", "media_content_id": "media-source://image_upload/test"}
    ]
    field("image").fill("/local/vehicle.svg")
    group("margins")
    for side, value in zip(["top", "right", "bottom", "left"], [8, 12, 16, 20]):
        field("appearance.margin_" + side).fill(str(value))
    assert page.locator(".outer").evaluate("el=>el.style.padding") == "8px 12px 16px 20px"
    assert page.locator(".frame").evaluate("el=>el.clientWidth") == 448
    group("size")
    field("auto_width").uncheck()
    field("width").fill("400")
    field("scale_x").fill("80")
    assert page.locator(".frame").evaluate("el=>el.clientWidth") == 320
    group("controls")
    field("control").select_option("port")
    field("labels.port").fill("Stik")
    assert page.locator(".control.port .label").inner_text() == "Stik"
    field("hidden.port").check()
    assert page.locator(".control").count() == 11
    group("sensors")
    field("sensor").select_option("pressure")
    field("hidden.pressure").check()
    assert page.locator(".info").count() == 5
    assert page.locator("aside").evaluate("el=>el.scrollWidth<=el.clientWidth")
    print("Editor, images, scaling, margins and hidden fields passed.")


def vehicle_buttons(page):
    # Reconfigure the same card and editor to check legacy settings and new slots.
    page.evaluate("""() => {
      Object.assign(ha.states,{
        'lock.cargo':{state:'locked',attributes:{friendly_name:'Cargo'}},
        'select.target':{state:'20 °C',attributes:{options:['Low','20 °C','22 °C','High']}},
        'number.target':{state:'21',attributes:{min:16,max:30,step:.5,unit_of_measurement:'°C'}}
      });
      ha.states[config.lock].state='locked';
      ha.states[config.climate].state='off';
      window.config={design:16,lock:config.lock,climate:config.climate,soc:config.soc,
                     image:config.image,actions:{lock:'confirm'}};
      window.calls=[];
      ha.callService=(d,s,data)=>calls.push([d,s,data]);
      card.setConfig(config);
      editor.setConfig(config);
    }""")
    def field(name):
        return page.locator(f'autopulse-editor [data-key="{name}"]')

    def tap(key):
        page.locator(f'autopulse-card button[data-key="{key}"]').click()

    page.locator('details[data-section="controls"] summary').click()
    field("control").select_option("lock")
    assert field("actions.lock").input_value() == "confirm"
    field("actions.lock").select_option("toggle")
    tap("lock")
    assert page.evaluate("calls.shift()") == ["lock", "unlock", {"entity_id": "lock.vehicle_lock"}]
    field("control").select_option("lock_2")
    field("lock_2").select_option("lock.cargo")
    field("labels.lock_2").fill("Bagagerum")
    assert field("actions.lock_2").input_value() == "confirm"
    page.once("dialog", lambda dialog: dialog.accept())
    tap("lock_2")
    assert page.evaluate("calls.shift()") == ["lock", "unlock", {"entity_id": "lock.cargo"}]
    page.locator('[data-type="control"][data-move="up"]').click()
    assert page.evaluate("config.order") == ["lock", "lock_2", "climate"]
    field("control").select_option("cabin_temp")
    field("cabin_temp").select_option("select.target")
    field("control").select_option("climate")
    field("ac_targets.climate").select_option("cabin_temp")
    tap("climate")
    modal = page.locator("dialog.ap-temperature")
    modal.locator(".plus").click()
    assert modal.locator("output").inner_text() == "22 °C"
    modal.locator(".cancel").click()
    page.wait_for_function("!card.pending")
    assert page.evaluate("calls.length") == 0
    tap("climate")
    modal.locator("select").select_option("22 °C")
    modal.locator(".apply").click()
    page.wait_for_function("!card.pending")
    assert page.evaluate("calls.splice(0)") == [
        ["select", "select_option", {"entity_id": "select.target", "option": "22 °C"}],
        ["switch", "turn_on", {"entity_id": "switch.vehicle_climate"}]
    ]
    page.evaluate("ha.states[config.climate].state='on'; card.hass=ha")
    tap("climate")
    assert page.evaluate("calls.shift()") == ["switch", "turn_off", {"entity_id": "switch.vehicle_climate"}]
    field("control").select_option("cabin_temp_2")
    field("cabin_temp_2").select_option("number.target")
    tap("cabin_temp_2")
    modal.locator(".minus").click()
    modal.locator(".apply").click()
    page.wait_for_function("!card.pending")
    assert page.evaluate("calls.shift()") == ["number", "set_value", {"entity_id":"number.target","value":20.5}]
    field("control").select_option("cabin_temp")
    page.locator('[data-remove="cabin_temp"]').click()
    assert page.evaluate("!config.ac_targets && !config.cabin_temp && !!config.cabin_temp_2")
    assert page.locator("aside").evaluate("el=>el.scrollWidth<=el.clientWidth")
    for design in [16, 17]:
        page.evaluate("design=>card.setConfig({...config,design})", design)
        assert page.locator(".info.soc .ico-soc").is_visible()
    print("Repeated controls, direct locks, AC setpoints and battery icons passed.")


def remote_climate(page):
    # The dashboard shows labels, the integration expects its raw option keys.
    page.evaluate("""() => {
      const climate='switch.fordpass_vehicle_ignition', cabin_temp='select.fordpass_vehicle_rcctemperature';
      ha.states[climate]={state:'off',attributes:{}};
      ha.states[cabin_temp]={state:'20_0',attributes:{options:['lo','16_0','20_0','20_5','30_0','hi']}};
      window.config={design:16,climate,cabin_temp,actions:{climate:'confirm'},ac_targets:{climate:'cabin_temp'}};
      window.calls=[];
      card.setConfig(config);
    }""")
    cabin = page.locator('autopulse-card button[data-key="cabin_temp"]')
    modal = page.locator("dialog.ap-temperature")
    assert cabin.locator(".status").inner_text() == "20.0 °C"
    cabin.click()
    modal.locator("select").select_option("lo")
    assert modal.locator("output").inner_text() == "❄|MIN"
    modal.locator(".apply").click()
    page.wait_for_function("!card.pending")
    assert page.evaluate("calls.splice(0)") == [
        ["select", "select_option", {"entity_id": "select.fordpass_vehicle_rcctemperature", "option": "lo"}]
    ]
    page.locator('autopulse-card button[data-key="climate"]').click()
    assert modal.locator(".apply").inner_text() == "Fjernstart"
    modal.locator(".plus").click()
    assert modal.locator("output").inner_text() == "20.5 °C"
    modal.locator(".apply").click()
    page.wait_for_function("!card.pending")
    assert page.evaluate("calls.splice(0)") == [
        ["select", "select_option", {"entity_id": "select.fordpass_vehicle_rcctemperature", "option": "20_5"}],
        ["switch", "turn_on", {"entity_id": "switch.fordpass_vehicle_ignition"}],
    ]
    print("Remote climate, raw temperature options and explicit start confirmation passed.")


def free_placement(page):
    page.evaluate("""() => {
      Object.assign(ha.states,{'sensor.outside':{state:'-3.5',attributes:{friendly_name:'Ude',unit_of_measurement:'°C'}}});
      window.config={design:21,image:'/local/vehicle.svg',lock:'lock.vehicle_lock',actions:{lock:'toggle'}};
      for (const key of ['soc','range','odometer','charge','cabin','pressure'])config[key]='sensor.vehicle_'+key;
      editor.setConfig(config);editor.hass=ha;card.setConfig(config);
      window.calls=[];window.details=[];
    }""")
    summary = page.locator('[data-section="placement"] summary')
    summary.click()
    panel = page.locator('[data-section="placement"]')
    switch = panel.locator('[data-key="free_layout.enabled"]')
    switch.check()
    assert panel.locator('.free-object').count() == 7
    assert panel.locator('.control:visible').count() == 0
    chip = panel.locator('[data-object="soc"]')
    chip.scroll_into_view_if_needed()
    box = chip.bounding_box()
    x, y = box["x"]+box["width"]/2, box["y"]+box["height"]/2
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x+65, y+64, steps=6)
    page.evaluate("editor.hass={...ha}")
    page.mouse.up()
    pos = page.evaluate("config.free_layout.items.soc")
    assert 20 < pos["x"] < 60 and 28 < pos["y"] < 80, pos
    chip.press("ArrowRight")
    assert page.evaluate("config.free_layout.items.soc.x") == pos["x"]+1
    panel.locator('[data-place-action="undo"]').click()
    assert page.evaluate("config.free_layout.items.soc") == pos
    panel.locator('[data-place="style"]').select_option("pill")
    panel.locator('[data-place="size"]').fill("115")
    assert page.locator('main .free-pill').count() == 1
    panel.locator('[data-place="snap"]').check()
    # Touch input uses the same captured pointer and never reaches the live card.
    chip.scroll_into_view_if_needed()
    box = chip.bounding_box()
    x, y = box["x"]+12, box["y"]+8
    client = page.context.new_cdp_session(page)
    for event, points in [('touchStart',[{'x':x,'y':y}]),('touchMove',[{'x':x+51,'y':y+28}]),('touchEnd',[])]:
        client.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':points})
    client.detach()
    moved = page.evaluate("config.free_layout.items.soc")
    assert moved["x"] > pos["x"] and moved["x"] % 5 == moved["y"] % 5 == 0, moved
    panel.locator('[data-place="target"]').select_option("vehicle")
    panel.locator('[data-place="x"]').fill("12")
    assert page.evaluate("config.free_layout.items.vehicle.x") == 12
    panel.locator('[data-place-action="add"]').click()
    page.locator('autopulse-editor [data-key="custom_1"]').select_option('sensor.outside')
    new_reading = page.locator('main .info[data-key="custom_1"]')
    assert '-3,5' in new_reading.inner_text()
    assert page.evaluate("[calls,details]") == [[],[]]
    new_reading.click()
    assert page.evaluate("[calls,details]") == [[],['sensor.outside']]
    summary.click()
    switch.uncheck()
    assert page.locator("main .info").count() == 6
    assert page.locator("main .free-stage").count() == 0
    switch.check()
    assert page.evaluate("config.free_layout.items.soc") == moved
    panel.locator('[data-place="preset"]').select_option("sides")
    assert page.evaluate("config.free_layout.items") == {"soc":{"size":115,"style":"pill"}}
    panel.locator('[data-place-action="undo"]').click()
    assert page.evaluate("config.free_layout.items.soc") == moved
    bad = page.evaluate("""() => {
      const bad=[], cfg={...config};
      for(let i=1;i<=6;i++)cfg['custom_'+i]='sensor.outside';
      for(const width of [280,420,680]) {
        main.style.width=width+'px';
        for(let design=1; design<=30; design++) {
          card.setConfig({...cfg,design,free_layout:{enabled:true,items:{vehicle:{x:100,y:100}}}});
          const zone=card.frame.querySelector('.free-zone').getBoundingClientRect();
          const fields=Array.from(card.frame.querySelectorAll('.free-object'),el=>el.getBoundingClientRect());
          if(fields.length!==13 || fields.some(r=>r.left<zone.left-1 || r.right>zone.right+1 ||
            r.top<zone.top-1 || r.bottom>zone.bottom+1 || !r.width || !r.height))bad.push([design,width,'edge']);
          const boxes=fields.slice(1);
          if(boxes.some((a,i)=>boxes.slice(i+1).some(b=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)))
            bad.push([design,width,'overlap']);
        }
      }
      return bad;
    }""")
    assert not bad, bad
    print("Free placement, edit isolation, mouse, touch, keyboard, undo and 12 readings passed.")



with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    page = browser.new_page(device_scale_factor=2, reduced_motion="reduce")
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/*", serve)
    page.goto("https://dashboard.test/")
    page.add_script_tag(path=ROOT / "dist/autopulse-card.js", type="module")
    page.evaluate(SETUP)
    layouts(page)
    actions(page)
    settings(page)
    vehicle_buttons(page)
    remote_climate(page)
    free_placement(page)
    assert not errors, errors
    browser.close()
